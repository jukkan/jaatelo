// Fetches the Finnish national highway network (valtatiet / kantatiet) from OSM
// via Overpass and bakes it into a simplified GeoJSON asset.
//
// Why pre-baked instead of a live routing API: the app is static, ships to GitHub
// Pages, and is meant to work in the car on the west coast where coverage is
// patchy. A snapped-to-highway corridor is accurate enough for "what's on my way"
// without a runtime routing dependency.
//
// Writes data/highways.js -> window.JAATELOTUTKA_HIGHWAYS (GeoJSON FeatureCollection)

import fs from "fs";
import path from "path";

const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const outFile = path.join(repoRoot, "data", "highways.js");
const rawCache = path.join(repoRoot, "geocoded", "overpass-highways.json");

const ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

// motorway + trunk is the long-distance valtatie network; primary adds kantatiet,
// which matter for reaching places like Kristiinankaupunki off the main corridors.
const QUERY = `
[out:json][timeout:300];
area["ISO3166-1"="FI"][admin_level=2]->.fi;
(
  way(area.fi)["highway"~"^(motorway|trunk|primary)$"]["ref"];
);
out geom;
`;

const SIMPLIFY_TOLERANCE_M = 400;

// ~11 m at Finnish latitudes. A corridor test works in kilometres, so this is
// far finer than anything the feature can observe, and it halves the file size.
const COORD_DECIMALS = 4;

async function fetchOverpass() {
  if (fs.existsSync(rawCache)) {
    console.log("Using cached Overpass response.");
    return JSON.parse(fs.readFileSync(rawCache, "utf8"));
  }

  let lastError = null;
  for (const endpoint of ENDPOINTS) {
    try {
      console.log(`Querying ${endpoint} (this takes a minute)...`);
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": "jaatelotutka/0.2 (highway network bake)",
        },
        body: new URLSearchParams({ data: QUERY }).toString(),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const body = await response.json();
      fs.mkdirSync(path.dirname(rawCache), { recursive: true });
      fs.writeFileSync(rawCache, JSON.stringify(body), "utf8");
      return body;
    } catch (error) {
      console.warn(`  failed: ${error.message}`);
      lastError = error;
    }
  }
  throw lastError || new Error("All Overpass endpoints failed");
}

// Douglas-Peucker on a local equirectangular projection (metres).
function simplify(points, toleranceM) {
  if (points.length < 3) return points;

  const latRef = points[Math.floor(points.length / 2)][1];
  const mPerDegLat = 111132;
  const mPerDegLon = 111320 * Math.cos((latRef * Math.PI) / 180);
  const proj = points.map(([lon, lat]) => [lon * mPerDegLon, lat * mPerDegLat]);

  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;

  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [first, last] = stack.pop();
    if (last <= first + 1) continue;

    const [ax, ay] = proj[first];
    const [bx, by] = proj[last];
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy);

    let maxDist = -1;
    let maxIndex = -1;
    for (let i = first + 1; i < last; i += 1) {
      const [px, py] = proj[i];
      const dist =
        len === 0
          ? Math.hypot(px - ax, py - ay)
          : Math.abs(dy * px - dx * py + bx * ay - by * ax) / len;
      if (dist > maxDist) {
        maxDist = dist;
        maxIndex = i;
      }
    }

    if (maxDist > toleranceM) {
      keep[maxIndex] = 1;
      stack.push([first, maxIndex], [maxIndex, last]);
    }
  }

  return points.filter((_, i) => keep[i]);
}

function round(coords) {
  const f = 10 ** COORD_DECIMALS;
  return coords.map(([lon, lat]) => [Math.round(lon * f) / f, Math.round(lat * f) / f]);
}

// OSM refs come through as "8", "E8;8", "63;E63". Normalise to the primary Finnish
// number so all segments of valtatie 8 group together instead of splitting across
// every E-road spelling variant.
function primaryRef(ref) {
  if (!ref) return null;
  const parts = ref.split(";").map((p) => p.trim());
  const national = parts.find((p) => /^\d+$/.test(p));
  return national || parts[0] || null;
}

async function main() {
  const body = await fetchOverpass();
  const ways = (body.elements || []).filter((e) => e.type === "way" && e.geometry);
  console.log(`${ways.length} highway ways returned.`);

  let rawPoints = 0;
  let keptPoints = 0;

  // One feature per road number, not per OSM way. 25k features each repeating a
  // properties object dominated the file size; grouping collapses that overhead.
  const byRef = new Map();

  for (const way of ways) {
    const ref = primaryRef(way.tags?.ref);
    if (!ref) continue;

    const coords = way.geometry
      .filter((p) => p && typeof p.lon === "number" && typeof p.lat === "number")
      .map((p) => [p.lon, p.lat]);
    if (coords.length < 2) continue;

    rawPoints += coords.length;
    const simplified = round(simplify(coords, SIMPLIFY_TOLERANCE_M));
    if (simplified.length < 2) continue;
    keptPoints += simplified.length;

    if (!byRef.has(ref)) {
      byRef.set(ref, {
        type: "Feature",
        properties: {
          ref,
          // Rank matters for corridor snapping: valtatiet (1-39) carry long-distance
          // traffic, kantatiet (40-99) connect regions, the rest are local.
          luokka: Number(ref) <= 39 ? "valtatie" : Number(ref) <= 99 ? "kantatie" : "seututie",
          highway: way.tags?.highway || null,
        },
        geometry: { type: "MultiLineString", coordinates: [] },
      });
    }
    byRef.get(ref).geometry.coordinates.push(simplified);
  }

  const features = [...byRef.values()].sort(
    (a, b) => Number(a.properties.ref) - Number(b.properties.ref),
  );
  const collection = { type: "FeatureCollection", features };
  fs.writeFileSync(
    outFile,
    `window.JAATELOTUTKA_HIGHWAYS = ${JSON.stringify(collection)};\n`,
    "utf8",
  );

  const bytes = fs.statSync(outFile).size;
  const byClass = {};
  features.forEach((f) => {
    byClass[f.properties.luokka] = (byClass[f.properties.luokka] || 0) + 1;
  });
  console.log(
    `\n${features.length} roads (${JSON.stringify(byClass)}).\n` +
      `Points: ${rawPoints} -> ${keptPoints} (${((1 - keptPoints / rawPoints) * 100).toFixed(1)}% reduction)\n` +
      `data/highways.js = ${(bytes / 1024 / 1024).toFixed(2)} MB`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
