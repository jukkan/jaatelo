import fs from "fs";
import path from "path";
import vm from "vm";

const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const dataFile = path.join(repoRoot, "data", "kiosks.js");
const cacheDir = path.join(repoRoot, "geocoded");
const cacheFile = path.join(cacheDir, "nominatim-cache.json");
const summaryFile = path.join(cacheDir, "summary.json");
const delayMs = 300;
const userAgent = "jaatelotutka/0.1 (local prototype geocoding)";

fs.mkdirSync(cacheDir, { recursive: true });

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function loadKiosks() {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(dataFile, "utf8"), ctx);
  return ctx.window.JAATELOTUTKA_KIOSKS || [];
}

function loadCache() {
  if (!fs.existsSync(cacheFile)) {
    return {};
  }
  return JSON.parse(fs.readFileSync(cacheFile, "utf8"));
}

function saveCache(cache) {
  fs.writeFileSync(cacheFile, JSON.stringify(cache, null, 2), "utf8");
}

function isMobileKiosk(kiosk) {
  return /liikkuva|siirrettävä/i.test(kiosk.osoite || "");
}

function locality(kiosk) {
  if (kiosk.postitoimipaikka && kiosk.postitoimipaikka !== "TUNTEMATON") {
    return kiosk.postitoimipaikka;
  }
  return kiosk.kunta || "";
}

function hasStreetNumber(address) {
  return /\d/.test(address || "");
}

function buildQueries(kiosk) {
  const city = locality(kiosk);
  const queries = [];
  const fullAddress = [kiosk.osoite, kiosk.postinumero, city, "Finland"]
    .filter(Boolean)
    .join(", ");
  queries.push({
    kind: "full_address",
    structured: {
      street: kiosk.osoite || "",
      postalcode: kiosk.postinumero || "",
      city,
      country: "Finland",
    },
    freeform: fullAddress,
  });

  if (kiosk.kunta && kiosk.kunta !== city) {
    queries.push({
      kind: "municipality_variant",
      freeform: [kiosk.osoite, kiosk.postinumero, kiosk.kunta, "Finland"]
        .filter(Boolean)
        .join(", "),
    });
  }

  queries.push({
    kind: "address_only",
    freeform: [kiosk.osoite, city, "Finland"].filter(Boolean).join(", "),
  });

  queries.push({
    kind: "name_plus_address",
    freeform: [kiosk.nimi, kiosk.osoite, city, "Finland"].filter(Boolean).join(", "),
  });

  return queries;
}

function makeCacheKey(kiosk) {
  return [
    kiosk.kohdetoimintatunnus,
    kiosk.nimi,
    kiosk.osoite,
    kiosk.postinumero,
    kiosk.postitoimipaikka,
    kiosk.kunta,
  ].join(" | ");
}

function scoreResult(kiosk, result, queryKind) {
  let score = 0;
  const display = (result.display_name || "").toLowerCase();
  const city = locality(kiosk).toLowerCase();
  const municipality = (kiosk.kunta || "").toLowerCase();
  const postalcode = (kiosk.postinumero || "").toLowerCase();
  const address = kiosk.osoite.toLowerCase();

  if (postalcode && display.includes(postalcode)) {
    score += 6;
  }
  if (city && display.includes(city)) {
    score += 5;
  }
  if (municipality && municipality !== city && display.includes(municipality)) {
    score += 3;
  }
  const tokens = address
    .split(/[ ,/()-]+/)
    .map((token) => token.trim().toLowerCase())
    .filter((token) => token.length >= 4);

  for (const token of tokens.slice(0, 3)) {
    if (display.includes(token)) {
      score += 2;
    }
  }

  if (queryKind === "full_address") {
    score += 5;
  } else if (queryKind === "municipality_variant") {
    score += 3;
  } else if (queryKind === "name_plus_address") {
    score += 1;
  }

  if (result.addresstype === "house" || result.addresstype === "building") {
    score += 5;
  } else if (result.addresstype === "road" || result.addresstype === "amenity") {
    score += 3;
  } else if (["square", "suburb", "quarter", "neighbourhood", "hamlet", "village"].includes(result.addresstype)) {
    score += 2;
  }

  if (hasStreetNumber(kiosk.osoite) && /\d/.test(result.display_name || "")) {
    score += 4;
  }

  if (result.importance) {
    score += Math.min(4, result.importance * 4);
  }

  return score;
}

function classifyConfidence(kiosk, picked) {
  if (!picked) {
    return "none";
  }
  if (isMobileKiosk(kiosk)) {
    return "mobile";
  }
  const exactAddress = hasStreetNumber(kiosk.osoite);
  const preciseType = ["house", "building", "amenity", "road", "commercial"].includes(
    picked.addresstype || "",
  );

  if (exactAddress && preciseType) {
    return "exact";
  }
  if (picked.score >= 14) {
    return "exact";
  }
  return "approximate";
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: {
      "User-Agent": userAgent,
      "Accept-Language": "fi,en;q=0.8",
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${url}`);
  }

  return response.json();
}

function photonDisplayName(properties) {
  return [
    properties.name,
    [properties.street, properties.housenumber].filter(Boolean).join(" "),
    properties.city || properties.locality,
    properties.state,
    properties.postcode,
    properties.country,
  ]
    .filter(Boolean)
    .join(", ");
}

async function geocodeViaPhoton(kiosk) {
  const queries = buildQueries(kiosk);
  const candidates = [];

  for (const query of queries) {
    const queryText = query.freeform || [kiosk.osoite, locality(kiosk), "Finland"].filter(Boolean).join(", ");
    const params = new URLSearchParams({
      q: queryText,
      limit: "5",
    });
    const url = `https://photon.komoot.io/api/?${params.toString()}`;
    const results = await fetchJson(url);
    let bestThisRound = null;
    for (const feature of results.features || []) {
      const props = feature.properties || {};
      const candidate = {
        provider: "photon",
        query_kind: query.kind,
        query_text: queryText,
        lat: Number(feature.geometry.coordinates[1]),
        lon: Number(feature.geometry.coordinates[0]),
        display_name: photonDisplayName(props),
        importance: 0,
        type: props.osm_value || props.type,
        category: props.osm_key,
        addresstype: props.type,
        osm_type: props.osm_type,
        osm_id: props.osm_id,
        score: scoreResult(
          kiosk,
          { display_name: photonDisplayName(props), addresstype: props.type, importance: 0 },
          query.kind,
        ),
      };
      candidates.push(candidate);
      if (!bestThisRound || candidate.score > bestThisRound.score) {
        bestThisRound = candidate;
      }
    }

    if (
      bestThisRound &&
      (
        bestThisRound.score >= 18 ||
        (
          hasStreetNumber(kiosk.osoite) &&
          ["house", "building", "amenity"].includes(bestThisRound.addresstype || "")
        )
      )
    ) {
      break;
    }

    await sleep(delayMs);
  }

  candidates.sort((a, b) => b.score - a.score);
  const best = candidates[0] || null;

  return {
    status: best ? "matched" : "unmatched",
    best,
    candidates: candidates.slice(0, 5),
  };
}

async function geocodeViaNominatim(kiosk) {
  const queries = buildQueries(kiosk);
  const candidates = [];

  for (const query of queries) {
    let url;
    if (query.structured) {
      const params = new URLSearchParams({
        format: "jsonv2",
        limit: "5",
        addressdetails: "1",
        countrycodes: "fi",
        street: query.structured.street,
        postalcode: query.structured.postalcode,
        city: query.structured.city,
        country: query.structured.country,
      });
      url = `https://nominatim.openstreetmap.org/search?${params.toString()}`;
    } else {
      const params = new URLSearchParams({
        format: "jsonv2",
        limit: "5",
        addressdetails: "1",
        countrycodes: "fi",
        q: query.freeform,
      });
      url = `https://nominatim.openstreetmap.org/search?${params.toString()}`;
    }

    const results = await fetchJson(url);
    let bestThisRound = null;
    for (const result of results) {
      const candidate = {
        provider: "nominatim",
        query_kind: query.kind,
        query_text: query.freeform || JSON.stringify(query.structured),
        lat: Number(result.lat),
        lon: Number(result.lon),
        display_name: result.display_name,
        importance: result.importance,
        type: result.type,
        category: result.category,
        addresstype: result.addresstype,
        osm_type: result.osm_type,
        osm_id: result.osm_id,
        score: scoreResult(kiosk, result, query.kind),
      };
      candidates.push(candidate);
      if (!bestThisRound || candidate.score > bestThisRound.score) {
        bestThisRound = candidate;
      }
    }

    if (
      bestThisRound &&
      (
        bestThisRound.score >= 18 ||
        (
          hasStreetNumber(kiosk.osoite) &&
          ["house", "building", "amenity"].includes(bestThisRound.addresstype || "")
        )
      )
    ) {
      break;
    }

    await sleep(delayMs);
  }

  candidates.sort((a, b) => b.score - a.score);
  const best = candidates[0] || null;

  return {
    status: best ? "matched" : "unmatched",
    best,
    candidates: candidates.slice(0, 5),
  };
}

function toBrowserDataset(kiosks) {
  return `window.JAATELOTUTKA_KIOSKS = ${JSON.stringify(kiosks, null, 2)};\n`;
}

async function main() {
  const kiosks = loadKiosks();
  const cache = loadCache();
  let fetched = 0;
  let reused = 0;

  for (let i = 0; i < kiosks.length; i += 1) {
    const kiosk = kiosks[i];
    const key = makeCacheKey(kiosk);

    if (isMobileKiosk(kiosk)) {
      kiosk.geocode_status = "mobile";
      kiosk.geocode_confidence = "mobile";
      kiosk.geocode_source = "source-data";
      kiosk.location_label = "Liikkuva kioski";
      kiosk.location_query = null;
      delete kiosk.lat;
      delete kiosk.lon;
      continue;
    }

    if (cache[key]) {
      reused += 1;
    } else {
      fetched += 1;
      console.log(`[${i + 1}/${kiosks.length}] Geocoding ${kiosk.nimi}`);
      cache[key] = await geocodeViaPhoton(kiosk);
      saveCache(cache);
    }

    const match = cache[key];
    const best = match.best || null;

    kiosk.geocode_status = match.status;
    kiosk.geocode_confidence = classifyConfidence(kiosk, best);
    kiosk.geocode_source = best ? (best.provider || "nominatim") : null;
    kiosk.location_query = best ? best.query_text : null;
    kiosk.location_label = best ? best.display_name : null;
    kiosk.geocode_candidates = match.candidates || [];

    if (best) {
      kiosk.lat = best.lat;
      kiosk.lon = best.lon;
      kiosk.geocode_score = best.score;
      kiosk.geocode_type = best.type;
      kiosk.geocode_addresstype = best.addresstype;
    } else {
      delete kiosk.lat;
      delete kiosk.lon;
    }
  }

  fs.writeFileSync(dataFile, toBrowserDataset(kiosks), "utf8");

  const summary = {
    generated_at: new Date().toISOString(),
    total: kiosks.length,
    mobile: kiosks.filter((k) => k.geocode_status === "mobile").length,
    matched: kiosks.filter((k) => k.geocode_status === "matched").length,
    unmatched: kiosks.filter((k) => k.geocode_status === "unmatched").length,
    exact: kiosks.filter((k) => k.geocode_confidence === "exact").length,
    approximate: kiosks.filter((k) => k.geocode_confidence === "approximate").length,
    reused_cache: reused,
    fetched_now: fetched,
  };

  fs.writeFileSync(summaryFile, JSON.stringify(summary, null, 2), "utf8");
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
