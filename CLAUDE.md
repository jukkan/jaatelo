# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Jäätelötutka — a static, build-free map app showing Finnish ice cream kiosks and their Oiva (Ruokavirasto) inspection grades. Data originates from Yle's `2026-07-jaatelokioskit` visualisation bundle (article: https://yle.fi/a/74-20235304). UI copy is Finnish; keep new user-facing strings in Finnish.

There is no package.json, no bundler, no test runner, and no backend.

## Commands

Serve the folder — don't open `index.html` over `file://`, since the service worker needs a secure context:

```bash
python3 -m http.server 8000    # then http://localhost:8000
```

Regenerate the committed build outputs (all need network, all cache under `geocoded/`):

```bash
node scripts/geocode_kiosks.mjs         # rewrites data/kiosks.js wholesale
node scripts/geocode_municipalities.mjs # data/municipalities.js
node scripts/fetch_highways.mjs         # data/highways.js (~1 MB)
node scripts/make_icons.mjs             # icon.svg + icon-180/192/512.png + og-image.png
```

`make_icons.mjs` contains a hand-rolled PNG encoder (`encodePngSized`) because there is no rasteriser available and no `node_modules`. The OG card reuses the icon's `CONE`/`SCOOPS` geometry by mapping the 1200x630 canvas into the icon's unit square.

There is no test suite. To verify UI changes, serve the folder and drive headless Chrome — it's installed on the Windows side and reachable from WSL:

```bash
"/mnt/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu \
  --no-sandbox --use-gl=swiftshader --enable-unsafe-swiftshader --virtual-time-budget=20000 \
  --window-size=1280,900 --screenshot="C:\some\writable\path\shot.png" "http://localhost:8000/"
```

Traps, all learned the hard way:

- The screenshot path must be a **Windows** path.
- `--window-size` does not set the layout viewport (it clamps to ~500px minimum). Measure `window.innerWidth` before concluding anything about narrow-viewport layout — a "cut off" screenshot is usually just this.
- `--virtual-time-budget` fast-forwards timers while real network I/O still takes real time. Polling loops therefore exhaust instantly, and it does **not** advance the Cache API or Web Worker round-trips. Since the geojson source is processed in a worker, both clusters and markers render as nothing under virtual time even when the map is perfectly correct.

**To verify anything involving map rendering, use the real-time harness instead.** Drop `--virtual-time-budget` entirely and hold the `load` event open with a stalled request, which makes Chrome's `--screenshot` / `--dump-dom` wait in real wall-clock time:

```bash
node /path/to/scratchpad/serve.mjs   # static server + a /slow?ms= endpoint that stalls
```

Then in a copy of `index.html`, add `<img src="/slow?ms=16000">`, drive the UI from a `DOMContentLoaded` handler with real `setTimeout` delays, and write findings into `document.title`. This is how the cone markers were confirmed (16 rendered points across 4 icon variants at zoom 13); every "the map is blank" result before it was the harness, not the app.
- The remote basemap style is flaky headless; a blank map with a populated list is usually the tile fetch losing the race, not a regression. `map.getSource("kiosks")._data` is not the GeoJSON you passed in v5 — don't assert on it.

## Architecture

Load order is fixed by `index.html`: MapLibre GL JS (unpkg CDN) → `data/kiosks.js` → `app.js`. Everything communicates through globals — `data/kiosks.js` is a single generated statement assigning `window.JAATELOTUTKA_KIOSKS`, which `app.js` reads at line 1.

**`app.js` — the render pipeline.** All UI state lives in the `state` object (search / grade / mode / freshness / sort) plus `userLocationState`. Every event handler mutates state then calls `render()`, which re-runs the whole pipeline:

`activeRows()` (filter → attach `distance` → sort) → `summary()` + `renderMap()` + `renderResults()`

There is no diffing and no row caps — add a filter to `activeRows()` and it flows everywhere. `renderMap()` just hands a fresh FeatureCollection to `setData()` on the clustered source; `renderResults()` rebuilds the list HTML, and a single delegated listener on `#results` handles card clicks, so nothing is rebound per keystroke. Cards resolve to map points through `recordsById`, never by coordinate matching.

`initLayout()` and `render()` run immediately at startup; only `addMapLayers()` and the first `renderMap()` wait for `map.on("load")`. **Keep it that way** — the list must survive a map that never loads (no WebGL, dead tile style, offline with a cold cache), and an earlier version that rendered everything inside the load handler showed a blank app whenever that event didn't fire.

`normalizeKiosk()` derives what the UI keys off, from the raw Finnish-named columns:
- `mobile` — regex on `osoite` for `liikkuva|siirrettävä` (duplicated in `scripts/geocode_kiosks.mjs`; change both together)
- `locationKind` — `exact` | `approximate` | `kunta` | `none`, the single source of truth for marker styling, popup wording, and whether Navigoi is offered
- `preciseLocation` — only `exact`/`approximate`. Distance maths and navigation links must gate on this, never on "has coordinates", because `kunta` rows have coordinates that are a guess
- `stale` — inspection older than `STALE_MONTHS` (18)
- `latestInspection` — newest entry of `tarkastukset`, source of the Oiva report URL

**Markers.** Kiosk pins are ice cream cones drawn to a canvas in `coneMarkerImage()`, registered via `map.addImage()` in `registerMarkerImages()`, and painted by a **symbol** layer whose `icon-image` reads a per-feature `icon` property (built by `iconIdFor()`). Doing it this way keeps the art GPU-rendered inside the clustered source — DOM markers would cost clustering and reintroduce the desync-from-canvas artifact. Two variants per grade: solid for geocoded points, hollow-scoop for `kunta` ones. `icon-anchor` is `bottom` so the cone's tip marks the location, which is why popups use the per-anchor `POPUP_OFFSET` rather than a single radial offset.

**Mobile kiosks.** Rows with no address but a municipality get their municipality centroid from `data/municipalities.js`, drawn as a hollow-scoop cone. `spreadFromCentroid()` fans multiple kiosks in one municipality around the centre on a golden-angle spiral, keyed off a module-level counter — Kuopio has 10, which would otherwise stack on one unclickable pixel. The offset is index-derived so a kiosk never moves between renders.

**Geocoding (`scripts/geocode_kiosks.mjs`) — offline enrichment, not part of the app.** It loads `data/kiosks.js` through `vm.runInNewContext` with a fake `window`, geocodes each non-mobile kiosk, then re-serialises the enriched array back over the same file. Per kiosk it tries up to four query shapes (`buildQueries`), scores every candidate (`scoreResult`: postal code, locality, address tokens, address type, query kind), and stops early on a strong hit. `classifyConfidence` produces `exact` / `approximate` / `mobile` / `none`, which drives marker styling, the location-mode filter, and popup wording.

Mobile kiosks are deliberately kept in the dataset with `lat`/`lon` **deleted** — they belong in search and list results but must never be treated as physical points.

Caching is per-kiosk, keyed by identity + address fields, and saved after every fetch, so reruns are cheap and interrupted runs resume. Note `geocoded/` is gitignored: a fresh checkout has no cache and a full run will re-fetch all ~242 rows at ~300 ms spacing.

## Gotchas

- `geocodeViaNominatim()` exists but is unused — `main()` calls `geocodeViaPhoton()`. Older rows in `data/kiosks.js` still carry `"geocode_source": "nominatim"` from an earlier run.
- Photon rejects `lang=fi` with a 400. It only accepts a handful of languages; omit the param.
- The datasets are generated output. Hand-editing `data/kiosks.js` is lost on the next geocode run — fix the script or the upstream extract instead.
- Dynamic HTML is built with template literals and `innerHTML`; interpolated dataset values go through `esc()`. Keep new interpolations escaped.
- `data/highways.js` is built and committed but **nothing loads it** — not from `index.html`, not precached in `sw.js`. It's staged for a future route mode. Wiring it up means paying ~1 MB, so load it lazily.
- Bump `CACHE_VERSION` in `sw.js` when any precached file changes, or returning visitors keep the stale copy.
- The Open Graph / Twitter tags in `index.html` hardcode `https://jaatelo.jukkan.com/` in three places. They **must** be absolute (scrapers don't resolve relative URLs or run JS), so they need updating if the domain changes. The `CNAME` file in the repo root pins that domain for GitHub Pages — deleting it silently reverts the site to `jukkan.github.io`.
- `map` is constructed with `attributionControl: false` and an expanded `AttributionControl` added manually. Don't re-enable the default, or attribution renders twice.
- Writing to `.gitignore` via the Write/Edit tools reports `ENOENT` on this WSL mount but actually succeeds — it appended three times before I noticed. Use a shell heredoc for dotfiles here.
- The flex rules in the two media queries fight the base rules. `.brandbar` switches to `flex-direction: column` under 640px, where the base `flex: 1 1 12rem` / `flex: 1 1 100%` bases would size *height* instead of width; both are reset to `flex: 0 0 auto` there. Re-check the header at both breakpoints after touching brandbar flex.
- `test/` holds reference screenshots from UI iteration, not automated tests.
