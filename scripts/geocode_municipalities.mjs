// Geocodes municipality centroids for kiosks that have no fixed address.
//
// Mobile kiosks ("liikkuva" / "siirrettävä") deliberately carry no lat/lon, so they
// never appeared on the map at all. A municipality centroid is the honest middle
// ground: it says "this kiosk works somewhere in Kuopio" without pretending to be
// a street address. The UI must label these differently from geocoded points.
//
// Writes data/municipalities.js -> window.JAATELOTUTKA_KUNNAT

import fs from "fs";
import path from "path";
import vm from "vm";

const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const dataFile = path.join(repoRoot, "data", "kiosks.js");
const outFile = path.join(repoRoot, "data", "municipalities.js");
const cacheFile = path.join(repoRoot, "geocoded", "municipality-cache.json");
const delayMs = 300;

function loadKiosks() {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(dataFile, "utf8"), ctx);
  return ctx.window.JAATELOTUTKA_KIOSKS || [];
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function geocodeMunicipality(name) {
  // No lang param: Photon only accepts a handful of languages and rejects "fi" with a 400.
  const params = new URLSearchParams({
    q: `${name}, Finland`,
    limit: "5",
  });
  const response = await fetch(`https://photon.komoot.io/api/?${params.toString()}`, {
    headers: {
      "User-Agent": "jaatelotutka/0.2 (municipality centroids)",
      "Accept-Language": "fi,en;q=0.8",
    },
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${name}`);
  }
  const body = await response.json();

  // Prefer an administrative/city hit over a random POI that happens to share the name.
  const ranked = (body.features || [])
    .map((feature) => {
      const props = feature.properties || {};
      let score = 0;
      if (["city", "town", "municipality", "district"].includes(props.type)) score += 10;
      if (props.osm_key === "place" || props.osm_key === "boundary") score += 5;
      if ((props.name || "").toLowerCase() === name.toLowerCase()) score += 6;
      if ((props.country || "") === "Suomi" || (props.country || "") === "Finland") score += 3;
      return { feature, props, score };
    })
    .sort((a, b) => b.score - a.score);

  const best = ranked[0];
  if (!best) return null;

  return {
    lat: Number(best.feature.geometry.coordinates[1]),
    lon: Number(best.feature.geometry.coordinates[0]),
    label: best.props.name || name,
    type: best.props.type || null,
    score: best.score,
  };
}

async function main() {
  const kiosks = loadKiosks();

  // Only municipalities that actually need a fallback point.
  const needed = [
    ...new Set(
      kiosks
        .filter((k) => typeof k.lat !== "number" && k.kunta && k.kunta.trim())
        .map((k) => k.kunta.trim()),
    ),
  ].sort();

  const cache = fs.existsSync(cacheFile)
    ? JSON.parse(fs.readFileSync(cacheFile, "utf8"))
    : {};

  let fetched = 0;
  for (const name of needed) {
    if (cache[name]) continue;
    console.log(`Geocoding municipality: ${name}`);
    cache[name] = await geocodeMunicipality(name);
    fs.mkdirSync(path.dirname(cacheFile), { recursive: true });
    fs.writeFileSync(cacheFile, JSON.stringify(cache, null, 2), "utf8");
    fetched += 1;
    await sleep(delayMs);
  }

  const out = {};
  for (const name of needed) {
    if (cache[name]) out[name] = cache[name];
  }

  fs.writeFileSync(
    outFile,
    `window.JAATELOTUTKA_KUNNAT = ${JSON.stringify(out, null, 2)};\n`,
    "utf8",
  );

  console.log(
    `\n${needed.length} municipalities needed, ${Object.keys(out).length} resolved, ${fetched} fetched now.`,
  );
  const missing = needed.filter((n) => !out[n]);
  if (missing.length) console.log("Unresolved:", missing.join(", "));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
