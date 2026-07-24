const kiosks = window.JAATELOTUTKA_KIOSKS || [];
const kuntaCentroids = window.JAATELOTUTKA_KUNNAT || {};

const gradeRank = { A: 1, B: 2, C: 3, D: 4 };
const gradeLabels = { A: "Oivallinen", B: "Hyvä", C: "Korjattavaa", D: "Huono" };
const gradeColors = { A: "#7ed957", B: "#ffd166", C: "#f4975c", D: "#ef476f" };
const gradeIcons = {
  A: "data:image/svg+xml,%3Csvg%20width='50'%20height='50'%20viewBox='0%200%2050%2050'%20fill='none'%20xmlns='http://www.w3.org/2000/svg'%3E%3Cpath%20d='M41.0979%2025.0001C41.0979%2016.1097%2033.8906%208.90253%2025.0002%208.90247C16.1098%208.90247%208.90259%2016.1097%208.90259%2025.0001C8.90265%2033.8905%2016.1099%2041.0978%2025.0002%2041.0978C33.8906%2041.0977%2041.0978%2033.8904%2041.0979%2025.0001ZM44.0979%2025.0001C44.0978%2035.5473%2035.5474%2044.0977%2025.0002%2044.0978C14.453%2044.0978%205.90265%2035.5473%205.90259%2025.0001C5.90259%2014.4528%2014.453%205.90247%2025.0002%205.90247C35.5475%205.90253%2044.0979%2014.4529%2044.0979%2025.0001Z'%20fill='black'/%3E%3Cpath%20d='M32.4635%2027.5749C32.6853%2026.7767%2033.512%2026.3092%2034.3102%2026.5309C35.1083%2026.7527%2035.5757%2027.5795%2035.3541%2028.3776C34.0944%2032.9111%2029.9374%2036.2409%2024.9996%2036.2409C20.062%2036.2407%2015.9059%2032.911%2014.6461%2028.3776C14.4245%2027.5795%2014.892%2026.7527%2015.6901%2026.5309C16.4882%2026.3093%2017.315%2026.7768%2017.5367%2027.5749C18.4452%2030.8436%2021.4444%2033.2407%2024.9996%2033.2409C28.555%2033.2409%2031.5551%2030.8437%2032.4635%2027.5749Z'%20fill='black'/%3E%3Cpath%20d='M22.7178%2019.0608C22.7178%2020.4415%2021.5985%2021.5608%2020.2178%2021.5608C18.8371%2021.5608%2017.7178%2020.4415%2017.7178%2019.0608C17.7178%2017.6801%2018.8371%2016.5608%2020.2178%2016.5608C21.5985%2016.5608%2022.7178%2017.6801%2022.7178%2019.0608Z'%20fill='black'/%3E%3Cpath%20d='M32.2825%2019.0608C32.2825%2020.4415%2031.1632%2021.5608%2029.7825%2021.5608C28.4018%2021.5608%2027.2825%2020.4415%2027.2825%2019.0608C27.2825%2017.6801%2028.4018%2016.5608%2029.7825%2016.5608C31.1632%2016.5608%2032.2825%2017.6801%2032.2825%2019.0608Z'%20fill='black'/%3E%3C/svg%3E",
  B: "data:image/svg+xml,%3csvg%20width='50'%20height='50'%20viewBox='0%200%2050%2050'%20fill='none'%20xmlns='http://www.w3.org/2000/svg'%3e%3cpath%20d='M41.0979%2025.0001C41.0979%2016.1097%2033.8906%208.90253%2025.0002%208.90247C16.1098%208.90247%208.90259%2016.1097%208.90259%2025.0001C8.90265%2033.8905%2016.1099%2041.0978%2025.0002%2041.0978C33.8906%2041.0977%2041.0978%2033.8904%2041.0979%2025.0001ZM44.0979%2025.0001C44.0978%2035.5473%2035.5474%2044.0977%2025.0002%2044.0978C14.453%2044.0978%205.90265%2035.5473%205.90259%2025.0001C5.90259%2014.4528%2014.453%205.90247%2025.0002%205.90247C35.5475%205.90253%2044.0979%2014.4529%2044.0979%2025.0001Z'%20fill='black'/%3e%3cpath%20d='M32.2885%2028.2748C32.7987%2027.6222%2033.7413%2027.5069%2034.394%2028.017C35.0466%2028.5272%2035.1619%2029.4698%2034.6518%2030.1225C29.5886%2036.6008%2020.3136%2036.7309%2015.3305%2030.1C14.8328%2029.4378%2014.9662%2028.4971%2015.6283%2027.9994C16.2906%2027.5018%2017.2312%2027.6351%2017.7289%2028.2973C21.477%2033.2849%2028.3901%2033.2631%2032.2885%2028.2748Z'%20fill='black'/%3e%3cpath%20d='M22.7175%2019.0608C22.7175%2020.4415%2021.5982%2021.5608%2020.2175%2021.5608C18.8368%2021.5608%2017.7175%2020.4415%2017.7175%2019.0608C17.7175%2017.6801%2018.8368%2016.5608%2020.2175%2016.5608C21.5982%2016.5608%2022.7175%2017.6801%2022.7175%2019.0608Z'%20fill='black'/%3e%3cpath%20d='M32.2822%2019.0608C32.2822%2020.4415%2031.1629%2021.5608%2029.7822%2021.5608C28.4015%2021.5608%2027.2822%2020.4415%2027.2822%2019.0608C27.2822%2017.6801%2028.4015%2016.5608%2029.7822%2016.5608C31.1629%2016.5608%2032.2822%2017.6801%2032.2822%2019.0608Z'%20fill='black'/%3e%3c/svg%3e",
  C: "data:image/svg+xml,%3csvg%20width='50'%20height='50'%20viewBox='0%200%2050%2050'%20fill='none'%20xmlns='http://www.w3.org/2000/svg'%3e%3cpath%20d='M41.0979%2025.0001C41.0979%2016.1097%2033.8906%208.90253%2025.0002%208.90247C16.1098%208.90247%208.90259%2016.1097%208.90259%2025.0001C8.90265%2033.8905%2016.1099%2041.0978%2025.0002%2041.0978C33.8906%2041.0977%2041.0978%2033.8904%2041.0979%2025.0001ZM44.0979%2025.0001C44.0978%2035.5473%2035.5474%2044.0977%2025.0002%2044.0978C14.453%2044.0978%205.90265%2035.5473%205.90259%2025.0001C5.90259%2014.4528%2014.453%205.90247%2025.0002%205.90247C35.5475%205.90253%2044.0979%2014.4529%2044.0979%2025.0001Z'%20fill='black'/%3e%3cpath%20d='M33.4702%2027.6986C34.2986%2027.6986%2034.9702%2028.3702%2034.9702%2029.1986C34.9702%2030.027%2034.2986%2030.6986%2033.4702%2030.6986H16.5298C15.7014%2030.6986%2015.0298%2030.027%2015.0298%2029.1986C15.0298%2028.3702%2015.7014%2027.6986%2016.5298%2027.6986H33.4702Z'%20fill='black'/%3e%3cpath%20d='M22.7178%2019.0608C22.7178%2020.4415%2021.5985%2021.5608%2020.2178%2021.5608C18.8371%2021.5608%2017.7178%2020.4415%2017.7178%2019.0608C17.7178%2017.6801%2018.8371%2016.5608%2020.2178%2016.5608C21.5985%2016.5608%2022.7178%2017.6801%2022.7178%2019.0608Z'%20fill='black'/%3e%3cpath%20d='M32.2825%2019.0608C32.2825%2020.4415%2031.1632%2021.5608%2029.7825%2021.5608C28.4018%2021.5608%2027.2825%2020.4415%2027.2825%2019.0608C27.2825%2017.6801%2028.4018%2016.5608%2029.7825%2016.5608C31.1632%2016.5608%2032.2825%2017.6801%2032.2825%2019.0608Z'%20fill='black'/%3e%3c/svg%3e",
  D: "data:image/svg+xml,%3csvg%20width='50'%20height='50'%20viewBox='0%200%2050%2050'%20fill='none'%20xmlns='http://www.w3.org/2000/svg'%3e%3cpath%20d='M41.0979%2025.0001C41.0979%2016.1097%2033.8906%208.90253%2025.0002%208.90247C16.1098%208.90247%208.90259%2016.1097%208.90259%2025.0001C8.90265%2033.8905%2016.1099%2041.0978%2025.0002%2041.0978C33.8906%2041.0977%2041.0978%2033.8904%2041.0979%2025.0001ZM44.0979%2025.0001C44.0978%2035.5473%2035.5474%2044.0977%2025.0002%2044.0978C14.453%2044.0978%205.90265%2035.5473%205.90259%2025.0001C5.90259%2014.4528%2014.453%205.90247%2025.0002%205.90247C35.5475%205.90253%2044.0979%2014.4529%2044.0979%2025.0001Z'%20fill='black'/%3e%3cpath%20d='M17.7117%2033.451C17.2016%2034.1036%2016.259%2034.2189%2015.6063%2033.7088C14.9536%2033.1987%2014.8384%2032.256%2015.3485%2031.6033C20.4116%2025.125%2029.6867%2024.9949%2034.6697%2031.6258C35.1674%2032.288%2035.0341%2033.2287%2034.3719%2033.7264C33.7097%2034.224%2032.769%2034.0907%2032.2713%2033.4285C28.5232%2028.4409%2021.6101%2028.4627%2017.7117%2033.451Z'%20fill='black'/%3e%3cpath%20d='M22.7178%2019.0608C22.7178%2020.4415%2021.5985%2021.5608%2020.2178%2021.5608C18.8371%2021.5608%2017.7178%2020.4415%2017.7178%2019.0608C17.7178%2017.6801%2018.8371%2016.5608%2020.2178%2016.5608C21.5985%2016.5608%2022.7178%2017.6801%2022.7178%2019.0608Z'%20fill='black'/%3e%3cpath%20d='M32.2825%2019.0608C32.2825%2020.4415%2031.1632%2021.5608%2029.7825%2021.5608C28.4018%2021.5608%2027.2825%2020.4415%2027.2825%2019.0608C27.2825%2017.6801%2028.4018%2016.5608%2029.7825%2016.5608C31.1632%2016.5608%2032.2825%2017.6801%2032.2825%2019.0608Z'%20fill='black'/%3e%3c/svg%3e",
};

// Oiva grades age quietly: a 2024 inspection rendered identically to a June 2026 one
// implies a freshness the data does not have. 69 of 242 rows are from 2024.
const STALE_MONTHS = 18;

const userLocationState = { current: null };

const state = {
  search: "",
  grade: "",
  mode: "",
  freshness: "",
  sort: "distance",
};

const els = {
  locateBtn: document.getElementById("locate-btn"),
  infoButton: document.getElementById("info-button"),
  infoDialog: document.getElementById("info-dialog"),
  locateStatus: document.getElementById("locate-status"),
  search: document.getElementById("search"),
  grade: document.getElementById("grade-filter"),
  mode: document.getElementById("mode-filter"),
  freshness: document.getElementById("freshness-filter"),
  sort: document.getElementById("sort"),
  legendInline: document.getElementById("legend-inline"),
  filtersToggle: document.getElementById("filters-toggle"),
  filtersPanel: document.getElementById("filters-panel"),
  bottomSheet: document.getElementById("bottom-sheet"),
  sheetToggle: document.getElementById("sheet-toggle"),
  summary: document.getElementById("summary"),
  results: document.getElementById("results"),
  resultsCount: document.getElementById("results-count"),
  mapEmpty: document.getElementById("map-empty"),
};

function esc(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
}

/* ---------- data shaping ---------- */

function isMobileKiosk(kiosk) {
  return /liikkuva|siirrettävä/i.test(kiosk.osoite || "");
}

function hasCoordinates(kiosk) {
  return typeof kiosk.lon === "number" && typeof kiosk.lat === "number";
}

function monthsSince(dateString) {
  if (!dateString) return null;
  const then = new Date(dateString);
  if (Number.isNaN(then.getTime())) return null;
  const now = new Date();
  return (now.getFullYear() - then.getFullYear()) * 12 + (now.getMonth() - then.getMonth());
}

function formatInspectionDate(dateString) {
  if (!dateString) return "ei tiedossa";
  const [y, m, d] = String(dateString).split("-");
  return d && m ? `${Number(d)}.${Number(m)}.${y}` : String(dateString);
}

function distanceKm(a, b) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const r = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * r * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

// Three tiers of positional truth, kept explicit so the UI never implies more
// precision than the row actually has:
//   exact/approximate -> geocoded from a street address
//   kunta             -> mobile kiosk, shown at its municipality centre
//   none              -> no usable location at all, list only
function locationKind(kiosk) {
  if (hasCoordinates(kiosk)) {
    return kiosk.geocode_confidence === "approximate" ? "approximate" : "exact";
  }
  if (isMobileKiosk(kiosk) && kiosk.kunta && kuntaCentroids[kiosk.kunta.trim()]) {
    return "kunta";
  }
  return "none";
}

// Kuopio alone has 10 mobile kiosks, and a shared centroid would stack them on one
// unclickable pixel. Fan them around the centre on a golden-angle spiral: the offset
// is a few hundred metres, well inside the "municipality accuracy" the pin claims,
// and it is derived from the index so a kiosk never moves between renders.
const kuntaSeen = new Map();

function spreadFromCentroid(centroid, kunta) {
  const n = kuntaSeen.get(kunta) || 0;
  kuntaSeen.set(kunta, n + 1);
  if (n === 0) return { lat: centroid.lat, lon: centroid.lon };

  const angle = n * 2.39996; // golden angle in radians
  const radiusKm = 0.35 + 0.22 * Math.sqrt(n);
  const dLat = (radiusKm / 111.32) * Math.cos(angle);
  const dLon =
    (radiusKm / (111.32 * Math.cos((centroid.lat * Math.PI) / 180))) * Math.sin(angle);
  return { lat: centroid.lat + dLat, lon: centroid.lon + dLon };
}

function normalizeKiosk(kiosk, index) {
  const kind = locationKind(kiosk);
  const centroid =
    kind === "kunta"
      ? spreadFromCentroid(kuntaCentroids[kiosk.kunta.trim()], kiosk.kunta.trim())
      : null;
  const months = monthsSince(kiosk.viimeisin_tarkastus);

  return {
    ...kiosk,
    id: index,
    mobile: isMobileKiosk(kiosk),
    locationKind: kind,
    plotted: kind !== "none",
    // Exact distance maths should only ever run against real geocodes.
    preciseLocation: kind === "exact" || kind === "approximate",
    lat: centroid ? centroid.lat : kiosk.lat,
    lon: centroid ? centroid.lon : kiosk.lon,
    monthsSinceInspection: months,
    stale: months != null && months > STALE_MONTHS,
    latestInspection: kiosk.tarkastukset
      ? [...kiosk.tarkastukset].sort((a, b) =>
          String(b.tarkastuspaiva).localeCompare(String(a.tarkastuspaiva)),
        )[0]
      : null,
  };
}

const records = kiosks.map(normalizeKiosk);
const recordsById = new Map(records.map((r) => [r.id, r]));

/* ---------- filtering ---------- */

function activeRows() {
  const q = state.search.trim().toLowerCase();

  return records
    .filter((row) => {
      if (q) {
        const haystack = [row.nimi, row.toimija, row.kunta, row.osoite, row.postitoimipaikka]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (state.grade && row.viimeisin_arvosana !== state.grade) return false;
      if (state.mode === "fixed" && row.mobile) return false;
      if (state.mode === "mobile" && !row.mobile) return false;
      if (state.mode === "exact" && row.locationKind !== "exact") return false;
      if (state.freshness && row.monthsSinceInspection != null) {
        if (row.monthsSinceInspection > Number(state.freshness)) return false;
      }
      return true;
    })
    .map((row) => ({
      ...row,
      distance:
        userLocationState.current && row.preciseLocation
          ? distanceKm(userLocationState.current, { lat: row.lat, lon: row.lon })
          : null,
    }))
    .sort((a, b) => {
      switch (state.sort) {
        case "date":
          return String(b.viimeisin_tarkastus).localeCompare(String(a.viimeisin_tarkastus));
        case "grade":
          return (
            gradeRank[b.viimeisin_arvosana] - gradeRank[a.viimeisin_arvosana] ||
            String(b.viimeisin_tarkastus).localeCompare(String(a.viimeisin_tarkastus))
          );
        case "name":
          return String(a.nimi).localeCompare(String(b.nimi), "fi");
        default:
          if (a.distance == null && b.distance == null) {
            return String(b.viimeisin_tarkastus).localeCompare(String(a.viimeisin_tarkastus));
          }
          if (a.distance == null) return 1;
          if (b.distance == null) return -1;
          return a.distance - b.distance;
      }
    });
}

/* ---------- map ---------- */

const map = new maplibregl.Map({
  container: "map",
  style: "https://tiles.openfreemap.org/styles/liberty",
  center: [25.7482, 62.2415],
  zoom: 5.1,
  // Off here so the expanded control added below is not a duplicate.
  attributionControl: false,
});

map.addControl(new maplibregl.NavigationControl(), "top-right");

// Expanded rather than collapsed behind an "i": OpenStreetMap and OpenFreeMap both
// expect visible credit, and this is a public site.
map.addControl(new maplibregl.AttributionControl({ compact: false }), "bottom-right");

const SOURCE_ID = "kiosks";
let mapReady = false;
let userMarker = null;
let openPopup = null;

/* ---------- cone markers ---------- */

const WAFFLE = "#e0a05c";
const UNKNOWN_GRADE_COLOR = "#9bb4bf";

// Marker art is drawn to a canvas and registered with map.addImage, so the icons stay
// GPU-rendered inside the clustered symbol layer. Drawing them as DOM markers would
// mean giving up clustering and reintroducing the desync-from-canvas problem.
function coneMarkerImage(scoopColor, { vague = false } = {}) {
  const ratio = 3; // fixed, so the sprite is crisp on phones regardless of DPR
  const w = 30;
  const h = 40;

  const canvas = document.createElement("canvas");
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const cx = w / 2;
  const coneTopY = 21;
  const halfW = 7.5;
  const scoopY = 13.5;
  const scoopR = 9;

  // Stroke first, fill second: the fill covers the inner half of the stroke and
  // leaves a white halo that keeps the marker legible over any basemap colour.
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.moveTo(cx - halfW, coneTopY);
  ctx.lineTo(cx + halfW, coneTopY);
  ctx.lineTo(cx, h - 2);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = vague ? "rgba(224, 160, 92, 0.5)" : WAFFLE;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, scoopY, scoopR, 0, Math.PI * 2);
  ctx.stroke();
  if (vague) {
    // Hollow scoop keeps the "this location is a guess" language the rings had.
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.fill();
    ctx.strokeStyle = scoopColor;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  } else {
    ctx.fillStyle = scoopColor;
    ctx.fill();
  }

  return {
    data: ctx.getImageData(0, 0, canvas.width, canvas.height),
    pixelRatio: ratio,
  };
}

function iconIdFor(grade, kind) {
  const key = gradeColors[grade] ? grade : "tuntematon";
  return `kiosk-${key}${kind === "kunta" ? "-kunta" : ""}`;
}

function registerMarkerImages() {
  const variants = [...Object.keys(gradeColors), "tuntematon"];
  for (const grade of variants) {
    const color = gradeColors[grade] || UNKNOWN_GRADE_COLOR;
    for (const vague of [false, true]) {
      const id = `kiosk-${grade}${vague ? "-kunta" : ""}`;
      if (map.hasImage(id)) continue;
      const img = coneMarkerImage(color, { vague });
      map.addImage(id, img.data, { pixelRatio: img.pixelRatio });
    }
  }
}

function rowsToGeoJson(rows) {
  return {
    type: "FeatureCollection",
    features: rows
      .filter((row) => row.plotted)
      .map((row) => ({
        type: "Feature",
        id: row.id,
        properties: {
          id: row.id,
          grade: row.viimeisin_arvosana || "",
          kind: row.locationKind,
          stale: row.stale ? 1 : 0,
          icon: iconIdFor(row.viimeisin_arvosana, row.locationKind),
        },
        geometry: { type: "Point", coordinates: [row.lon, row.lat] },
      })),
  };
}

function addMapLayers() {
  registerMarkerImages();

  map.addSource(SOURCE_ID, {
    type: "geojson",
    data: { type: "FeatureCollection", features: [] },
    cluster: true,
    clusterRadius: 48,
    clusterMaxZoom: 11,
    // Carried through so a cluster can say how many of its kiosks scored an A.
    clusterProperties: {
      aCount: ["+", ["case", ["==", ["get", "grade"], "A"], 1, 0]],
    },
  });

  map.addLayer({
    id: "clusters",
    type: "circle",
    source: SOURCE_ID,
    filter: ["has", "point_count"],
    paint: {
      "circle-color": "#1597c3",
      "circle-opacity": 0.9,
      "circle-radius": ["step", ["get", "point_count"], 16, 5, 21, 15, 27, 40, 34],
      "circle-stroke-width": 3,
      "circle-stroke-color": "#ffffff",
    },
  });

  map.addLayer({
    id: "cluster-count",
    type: "symbol",
    source: SOURCE_ID,
    filter: ["has", "point_count"],
    layout: {
      "text-field": ["get", "point_count_abbreviated"],
      "text-font": ["Noto Sans Bold"],
      "text-size": 13,
      "text-allow-overlap": true,
    },
    paint: { "text-color": "#ffffff" },
  });

  map.addLayer({
    id: "kiosk-points",
    type: "symbol",
    source: SOURCE_ID,
    filter: ["!", ["has", "point_count"]],
    layout: {
      "icon-image": ["get", "icon"],
      // The cone's tip is the actual location, so the sprite hangs above the point.
      "icon-anchor": "bottom",
      // Kiosks cluster tightly in city centres; hiding collisions would silently
      // drop half of Helsinki from the map.
      "icon-allow-overlap": true,
      "icon-ignore-placement": true,
    },
    paint: {
      "icon-opacity": ["case", ["==", ["get", "stale"], 1], 0.72, 1],
    },
  });

  mapReady = true;
}

function popupHtml(row) {
  const pdfUrl = reportUrl(row);
  const nav = navigationLinks(row);
  const place = [row.osoite, row.kunta].filter(Boolean).join(", ");

  const precision =
    row.locationKind === "exact"
      ? "Tarkka piste"
      : row.locationKind === "approximate"
        ? "Likimääräinen piste"
        : "Liikkuva kioski — sijainti vaihtelee, piste on kunnan keskusta";

  return `<p class="popup-title">${esc(row.nimi)}</p>
    <p class="popup-body">${esc(row.toimija || "")}<br>${esc(place)}<br>
      <span class="popup-precision${row.locationKind === "kunta" ? " is-vague" : ""}">${esc(precision)}</span>
    </p>
    <div class="popup-grade">${gradeBadgeHtml(row.viimeisin_arvosana)}</div>
    <p class="popup-date${row.stale ? " is-stale" : ""}">Tarkastettu ${esc(
      formatInspectionDate(row.viimeisin_tarkastus),
    )}${row.stale ? " · tieto vanhenemassa" : ""}</p>
    <div class="popup-actions">
      ${nav ? `<a class="mini-action" href="${esc(nav.href)}"${nav.external ? ` target="_blank" rel="noreferrer"` : ""}>Navigoi</a>` : ""}
      ${pdfUrl ? `<a class="mini-action mini-action-primary" href="${esc(pdfUrl)}" target="_blank" rel="noreferrer">Avaa raportti</a>` : ""}
    </div>`;
}

// Per-anchor offsets: the marker occupies ~40px directly above its coordinate, so a
// single radial offset would tuck the popup underneath the cone whenever MapLibre
// decided to anchor downwards.
const POPUP_OFFSET = {
  top: [0, 6],
  "top-left": [0, 6],
  "top-right": [0, 6],
  bottom: [0, -42],
  "bottom-left": [0, -42],
  "bottom-right": [0, -42],
  left: [14, -20],
  right: [-14, -20],
};

function showPopupFor(row) {
  if (openPopup) openPopup.remove();
  openPopup = new maplibregl.Popup({ offset: POPUP_OFFSET, maxWidth: "300px" })
    .setLngLat([row.lon, row.lat])
    .setHTML(popupHtml(row))
    .addTo(map);
}

function focusRow(row) {
  if (!row.plotted) return;
  // Must clear clusterMaxZoom, or focusing a card leaves its point hidden inside
  // a cluster bubble with a popup floating over it.
  map.flyTo({
    center: [row.lon, row.lat],
    zoom: Math.max(map.getZoom(), row.locationKind === "exact" ? 13 : 12),
    duration: 800,
  });
  showPopupFor(row);
  maybeCollapseSheet();
}

function renderMap(rows) {
  if (!mapReady) return;
  const data = rowsToGeoJson(rows);
  map.getSource(SOURCE_ID).setData(data);
  els.mapEmpty.classList.toggle("visible", data.features.length === 0);
}

/* ---------- links ---------- */

function reportUrl(row) {
  const latestEventId = row.latestInspection?.oivatapahtumatunnus;
  return latestEventId ? `https://oivahymy.fi/api/raportti/${latestEventId}` : null;
}

function isIosDevice() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent);
}

function isAndroidDevice() {
  return /Android/i.test(navigator.userAgent);
}

function navigationLinks(row) {
  // Never hand a turn-by-turn destination to a municipality centroid.
  if (!row.preciseLocation) return null;

  const label = encodeURIComponent(row.nimi || "Jäätelökioski");
  const destination = `${row.lat},${row.lon}`;
  const webUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;

  if (isIosDevice()) {
    return { href: `maps://?daddr=${encodeURIComponent(destination)}&q=${label}`, external: false };
  }
  if (isAndroidDevice()) {
    return { href: `geo:0,0?q=${destination}(${label})`, external: false };
  }
  return { href: webUrl, external: true };
}

/* ---------- rendering ---------- */

function markerColor(grade) {
  return gradeColors[grade] || "#9bb4bf";
}

function gradeBadgeHtml(grade, compact = false) {
  const label = gradeLabels[grade] || grade || "?";
  const icon = gradeIcons[grade];
  return `<span class="grade-badge ${compact ? "compact" : ""}" data-grade="${esc(grade)}">
    <span class="grade-badge-icon" style="background-color:${markerColor(grade)}">
      ${icon ? `<img src="${icon}" alt="" aria-hidden="true">` : ""}
    </span>
    <span class="grade-badge-label">${esc(label)}</span>
  </span>`;
}

function summary(rows) {
  const counts = { A: 0, B: 0, C: 0, D: 0 };
  let mapped = 0;
  let fresh = 0;
  rows.forEach((row) => {
    if (counts[row.viimeisin_arvosana] != null) counts[row.viimeisin_arvosana] += 1;
    if (row.plotted) mapped += 1;
    if (!row.stale) fresh += 1;
  });

  els.summary.innerHTML = [
    { value: rows.length, label: "Näkyvissä" },
    { value: mapped, label: "Kartalla" },
    { value: fresh, label: "Tuoreita" },
    { value: counts.A, label: "Oivallisia" },
  ]
    .map((item) => `<div class="stat"><strong>${item.value}</strong><span>${esc(item.label)}</span></div>`)
    .join("");
}

function locationPill(row) {
  switch (row.locationKind) {
    case "exact":
      return `<span class="pill">Tarkka sijainti</span>`;
    case "approximate":
      return `<span class="pill pill-soft">Likimääräinen sijainti</span>`;
    case "kunta":
      return `<span class="pill pill-soft">Kunnan tarkkuudella</span>`;
    default:
      return `<span class="pill pill-soft">Ei sijaintia</span>`;
  }
}

function renderResults(rows) {
  els.resultsCount.textContent = `${rows.length} kohdetta`;

  if (!rows.length) {
    els.results.innerHTML = `<p class="empty-state">Ei tuloksia nykyisillä suodattimilla.</p>`;
    return;
  }

  els.results.innerHTML = rows
    .map((row) => {
      const notes = row.latestInspection
        ? [...(row.latestInspection.huomiot_fi || []), ...(row.latestInspection.observationer_sv || [])]
        : [];
      const nav = navigationLinks(row);
      const pdfUrl = reportUrl(row);

      const pills = [
        gradeBadgeHtml(row.viimeisin_arvosana),
        `<span class="pill">${esc(row.kunta || "Kunta puuttuu")}</span>`,
        `<span class="pill">${row.mobile ? "Liikkuva" : "Kiinteä"}</span>`,
        locationPill(row),
        row.stale ? `<span class="pill pill-warn">Tieto yli ${Math.floor(STALE_MONTHS / 12)} v vanha</span>` : "",
        row.distance != null
          ? `<span class="pill pill-distance">${row.distance.toFixed(1).replace(".", ",")} km</span>`
          : "",
      ]
        .filter(Boolean)
        .join("");

      // "Ei huomioita" on every one of the 135 spotless kiosks was pure noise, so
      // the line only appears when an inspector actually wrote something.
      const notesHtml = notes.length
        ? `<br><strong>Huomiot:</strong> ${esc(notes.slice(0, 2).join(" | "))}`
        : "";

      return `<article class="result-card${row.stale ? " is-stale" : ""}" data-id="${row.id}"${
        row.plotted ? ` tabindex="0" role="button" aria-label="Näytä kartalla: ${esc(row.nimi)}"` : ""
      }>
        <h3>${esc(row.nimi)}</h3>
        <div class="muted">${esc(row.toimija || "")}</div>
        <div class="muted">${esc(row.osoite || "")}${row.kunta ? `, ${esc(row.kunta)}` : ""}</div>
        <div class="result-meta">${pills}</div>
        <div class="notes">
          <strong>Viimeisin tarkastus:</strong> ${esc(formatInspectionDate(row.viimeisin_tarkastus))}${notesHtml}
        </div>
        <div class="result-actions">
          ${nav ? `<a class="mini-action" href="${esc(nav.href)}"${nav.external ? ` target="_blank" rel="noreferrer"` : ""} data-action="navigate">Navigoi</a>` : ""}
          ${pdfUrl ? `<a class="mini-action mini-action-primary" href="${esc(pdfUrl)}" target="_blank" rel="noreferrer" data-action="pdf">Avaa raportti</a>` : ""}
        </div>
      </article>`;
    })
    .join("");
}

function render() {
  const rows = activeRows();
  summary(rows);
  renderMap(rows);
  renderResults(rows);
}

/* ---------- interaction ---------- */

function maybeCollapseSheet() {
  if (window.innerWidth < 900) {
    els.bottomSheet.classList.add("is-peek");
    els.sheetToggle.setAttribute("aria-expanded", "false");
  }
}

// One delegated listener for the whole results list, instead of rebinding every
// card on every keystroke.
function activateCard(target) {
  const card = target.closest(".result-card");
  if (!card) return;
  const row = recordsById.get(Number(card.dataset.id));
  if (row) focusRow(row);
}

els.results.addEventListener("click", (event) => {
  if (event.target.closest("[data-action='navigate'], [data-action='pdf']")) return;
  activateCard(event.target);
});

// The card is the only "show on map" affordance now that the button is gone, so it
// has to answer to the keyboard too.
els.results.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  if (event.target.closest("[data-action='navigate'], [data-action='pdf']")) return;
  if (!event.target.closest(".result-card")) return;
  event.preventDefault();
  activateCard(event.target);
});

function bindMapInteractions() {
  map.on("click", "clusters", (event) => {
    const feature = map.queryRenderedFeatures(event.point, { layers: ["clusters"] })[0];
    if (!feature) return;
    const zoomTo = (zoom) =>
      map.easeTo({ center: feature.geometry.coordinates, zoom: zoom ?? map.getZoom() + 2 });

    // MapLibre v5 returns a promise here; guard so a rejection still zooms sensibly.
    const result = map.getSource(SOURCE_ID).getClusterExpansionZoom(feature.properties.cluster_id);
    if (result && typeof result.then === "function") {
      result.then(zoomTo).catch(() => zoomTo(null));
    } else {
      zoomTo(result);
    }
  });

  map.on("click", "kiosk-points", (event) => {
    const feature = event.features?.[0];
    if (!feature) return;
    const row = recordsById.get(Number(feature.properties.id));
    if (row) showPopupFor(row);
  });

  ["clusters", "kiosk-points"].forEach((layer) => {
    map.on("mouseenter", layer, () => {
      map.getCanvas().style.cursor = "pointer";
    });
    map.on("mouseleave", layer, () => {
      map.getCanvas().style.cursor = "";
    });
  });
}

function apply_safe(promise, apply) {
  promise.then(apply).catch(() => apply(null));
}

// The standing privacy notice was removed from the UI (it lives in the info dialog
// now), so the button itself carries the state and #locate-status stays as a
// visually hidden live region for screen readers.
const LOCATE_LABELS = {
  idle: "Paikanna",
  loading: "Haetaan…",
  active: "Sijainti päällä",
  error: "Ei onnistunut",
};

let locateResetTimer = null;

function setLocateState(state, srMessage) {
  clearTimeout(locateResetTimer);
  els.locateBtn.textContent = LOCATE_LABELS[state];
  els.locateBtn.dataset.state = state;
  els.locateBtn.disabled = state === "loading";
  els.locateStatus.textContent = srMessage || "";

  if (state === "error") {
    locateResetTimer = setTimeout(() => setLocateState("idle"), 5000);
  }
}

function setLocation(position) {
  userLocationState.current = {
    lat: position.coords.latitude,
    lon: position.coords.longitude,
  };
  setLocateState("active", "Sijainti haettu. Etäisyydet lasketaan nykyisestä sijainnista.");
  map.flyTo({
    center: [userLocationState.current.lon, userLocationState.current.lat],
    zoom: 11,
  });
  if (userMarker) userMarker.remove();
  userMarker = new maplibregl.Marker({ color: "#0f766e" })
    .setLngLat([userLocationState.current.lon, userLocationState.current.lat])
    .addTo(map);
  render();
}

els.locateBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    setLocateState("error", "Selaimesi ei tue paikannusta.");
    return;
  }
  setLocateState("loading", "Haetaan sijaintia.");
  navigator.geolocation.getCurrentPosition(
    setLocation,
    () => setLocateState("error", "Sijainnin haku epäonnistui tai lupa evättiin."),
    { enableHighAccuracy: true, timeout: 8000 },
  );
});

els.infoButton.addEventListener("click", () => {
  if (typeof els.infoDialog.showModal === "function") els.infoDialog.showModal();
});

els.infoDialog.addEventListener("click", (event) => {
  const box = els.infoDialog.getBoundingClientRect();
  const inside =
    event.clientX >= box.left &&
    event.clientX <= box.right &&
    event.clientY >= box.top &&
    event.clientY <= box.bottom;
  if (!inside) els.infoDialog.close();
});

els.search.addEventListener("input", (event) => {
  state.search = event.target.value;
  render();
});

[
  ["grade", "grade"],
  ["mode", "mode"],
  ["freshness", "freshness"],
  ["sort", "sort"],
].forEach(([elKey, stateKey]) => {
  els[elKey]?.addEventListener("change", (event) => {
    state[stateKey] = event.target.value;
    render();
  });
});

els.filtersToggle.addEventListener("click", () => {
  const open = els.filtersPanel.hidden;
  els.filtersPanel.hidden = !open;
  els.filtersToggle.setAttribute("aria-expanded", String(open));
});

els.sheetToggle.addEventListener("click", () => {
  if (window.innerWidth >= 900) return;
  const collapsed = els.bottomSheet.classList.toggle("is-peek");
  els.sheetToggle.setAttribute("aria-expanded", String(!collapsed));
});

window.addEventListener("resize", () => {
  if (window.innerWidth >= 900) {
    els.bottomSheet.classList.remove("is-peek");
    els.sheetToggle.setAttribute("aria-expanded", "true");
    els.filtersPanel.hidden = false;
    els.filtersToggle.setAttribute("aria-expanded", "true");
  } else {
    els.filtersPanel.hidden = true;
    els.filtersToggle.setAttribute("aria-expanded", "false");
    els.bottomSheet.classList.add("is-peek");
    els.sheetToggle.setAttribute("aria-expanded", "false");
  }
});

function initLayout() {
  if (els.legendInline) {
    els.legendInline.innerHTML = ["A", "B", "C", "D"]
      .map((grade) => gradeBadgeHtml(grade))
      .join("");
  }
  if (window.innerWidth >= 900) {
    els.filtersPanel.hidden = false;
    els.filtersToggle.setAttribute("aria-expanded", "true");
    els.bottomSheet.classList.remove("is-peek");
    els.sheetToggle.setAttribute("aria-expanded", "true");
  }
}

// The list and summary must never wait on the map. If WebGL is unavailable, the
// style fails, or we are offline with no cached tiles, the kiosks still render.
initLayout();
render();

map.on("load", () => {
  addMapLayers();
  bindMapInteractions();
  renderMap(activeRows());
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      /* offline support is a bonus; never block the app on it */
    });
  });
}
