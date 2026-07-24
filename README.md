# Jäätelötutka

Static GitHub Pages friendly map app for browsing Finnish ice cream kiosks and their latest Oiva inspection ratings.

<img width="3435" height="1845" alt="image" src="https://github.com/user-attachments/assets/a0a14c4d-ee4a-4ba2-8947-bcbd9f1c945a" />

## What this is

This project turns the Yle `2026-07-jaatelokioskit` visualisation data into a standalone browser app that:

- shows kiosks on a map
- lists latest inspection results
- supports search, filtering, sorting, and distance ranking
- links directly to the original Oiva report PDF-style endpoint
- opens mapped kiosks in a navigation app on mobile, with a web directions fallback on desktop

The current app is built as a plain static front end with no backend.

## Source data

The underlying kiosk dataset comes from Yle's published visualisation bundle for the article:

- https://yle.fi/a/74-20235304

The original Yle app data appears to be based on Oivahymy / Ruokavirasto inspection data, filtered to kiosks matching `jäätelökioski` and limited to recent inspection years.

In this repo, the browser-ready dataset lives in:

- `data/kiosks.js`

It is exposed as:

```js
window.JAATELOTUTKA_KIOSKS
```

## What has been built

Current app features:

- MapLibre map view with clustered ice cream cone markers, rendered as GPU symbol layers
- Results panel with kiosk cards
- Search by kiosk name, operator, municipality, or locality
- Filters for grade, location mode, inspection age, and sorting
- User geolocation for nearby kiosk ranking
- Inspection freshness badges: grades older than 18 months are marked and visually recede
- Installable as a PWA, with the app shell and browsed map tiles cached for offline use
- Oiva rating display using the same smiley-style visuals and labels as the Yle app:
  - `Oivallinen`
  - `Hyvä`
  - `Korjattavaa`
  - `Huono`
- Direct report links using the Oivahymy report endpoint format:
  - `https://oivahymy.fi/api/raportti/{oivatapahtumatunnus}`
- Navigation links:
  - mobile deep links to the device map app
  - desktop fallback to web directions
- Info dialog describing the source and method

## Geocoding and map logic

The original extracted rows were not uniformly ready for map use, so the repo includes a geocoding step for fixed-address kiosks.

Implemented approach:

- fixed-address kiosks were geocoded from address fields
- the geocoder uses cached lookups so repeat runs do not hammer external services
- exact vs approximate match confidence is stored per kiosk

Mobile kiosks are handled as a third, explicitly weaker tier rather than being dropped
from the map. Where a mobile row names a municipality, it is drawn at that
municipality's centroid as a hollow-scoop cone labelled *"sijainti vaihtelee, piste on kunnan
keskusta"*, and the Navigoi button is withheld so no one is ever routed to a guess.
Several mobile kiosks in one municipality are fanned around the centre on a
golden-angle spiral so they stay individually clickable.

Relevant files:

- `scripts/geocode_kiosks.mjs`
- `scripts/geocode_municipalities.mjs`
- `geocoded/nominatim-cache.json`
- `geocoded/summary.json`

As of the latest generated summary, the dataset contains:

- `242` total kiosks
- `181` mapped fixed-address matches (`179` exact, `2` approximate, `1` unmatched)
- `60` mobile rows, of which `45` carry a municipality and are shown at centroid accuracy
- `226` kiosks visible on the map in total; the remaining `15` are list-only

Inspection dates skew older than the app used to admit: `69` rows were last inspected in
2024, `111` in 2025 and `62` in 2026, which is why freshness is surfaced in the UI.

## Tech stack

This is intentionally lightweight:

- `index.html` for the shell
- `styles.css` for the UI
- `app.js` for all client-side logic
- `MapLibre GL JS` for the map
- no framework
- no build step
- no backend

That keeps the app easy to deploy to GitHub Pages or any other static host.

## File overview

- `index.html` - app shell and modal content
- `styles.css` - layout, theme, and responsive UI
- `app.js` - filtering, sorting, map rendering, navigation/report links, and interaction logic
- `sw.js` - service worker: precached app shell, runtime-cached map tiles
- `manifest.webmanifest`, `icon.svg`, `icon-*.png` - PWA install metadata
- `og-image.png` - 1200x630 social share card
- `data/kiosks.js` - browser dataset
- `data/municipalities.js` - municipality centroids for mobile kiosks
- `data/highways.js` - simplified Finnish highway network (see below)
- `scripts/` - the build scripts behind each generated asset
- `geocoded/summary.json` - latest enrichment summary
- `test/` - reference screenshots used during UI iteration

## Regenerating the generated assets

Each of these writes committed output, so the served app still has no build step.

```bash
node scripts/geocode_kiosks.mjs         # data/kiosks.js, geocoded/nominatim-cache.json, summary.json
node scripts/geocode_municipalities.mjs # data/municipalities.js
node scripts/fetch_highways.mjs         # data/highways.js
node scripts/make_icons.mjs             # icon.svg, icon-180/192/512.png, og-image.png
```

`make_icons.mjs` rasterises and encodes PNGs itself using only Node's `zlib` — there is
no image dependency and no `node_modules`. Re-run it only when the icon design changes.

All four cache their network responses under `geocoded/`, so re-runs are cheap and an
interrupted run resumes.

## Highway network

`data/highways.js` holds the Finnish valtatie / kantatie network from OpenStreetMap,
simplified to ~400 m tolerance and grouped one feature per road number (0.94 MB raw,
~238 kB gzipped). It exists to support a future route mode without a runtime routing
dependency, so a corridor search can work offline in the car.

**Nothing loads it yet.** It is deliberately not referenced from `index.html` and not
precached by the service worker, so it costs nothing until route mode ships.

## Deployment model

The app is designed to work as a static repo, so the intended deployment path is:

1. keep everything in this folder as plain static assets
2. publish the folder as a GitHub Pages repo
3. refresh `data/kiosks.js` whenever the source dataset changes

All asset paths are relative (`./`), including the service worker scope and the
manifest `start_url`, so the app works from either a project-page subpath or a custom
domain root without changes.

### Custom domain

The site is served from **https://jaatelo.jukkan.com/**, configured by the `CNAME` file
in the repo root. The matching DNS record is:

| Type  | Name      | Value              |
| ----- | --------- | ------------------ |
| CNAME | `jaatelo` | `jukkan.github.io` |

Once DNS resolves, enable *Enforce HTTPS* in the repository's Pages settings.

### Social card URLs are absolute

`index.html` hardcodes `https://jaatelo.jukkan.com/` in three places (`og:url`,
`og:image`, `twitter:image`). Link scrapers do not resolve relative paths and do not run
JavaScript, so these cannot be made relative — update them if the domain ever changes,
or shared links will show a broken preview.

Verify after the first deploy with the Facebook Sharing Debugger or
`cards-dev.twitter.com/validator`.

## Notes

- The Oiva report endpoint opens a direct report for the latest inspection event ID in the kiosk row.
- Approximate geocodes should be reviewed manually before treating them as reliable map points.
- Mobile kiosks are still useful in search and list results even when they are not safe to interpret as exact map locations.
- The service worker needs a secure context, so offline support works over `https://` or
  `localhost` but not from `file://`. Bump `CACHE_VERSION` in `sw.js` whenever a
  precached file changes, or returning visitors keep the old copy.
- The list and summary render independently of the map. If WebGL is unavailable or the
  tile style fails, the kiosk list still works.
- The dataset only covers venues with `jäätelökioski` in the name, so an empty area on
  the map means "no inspected kiosk under that name", not "no ice cream".
