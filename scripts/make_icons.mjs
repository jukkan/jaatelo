// Generates the PWA icons (SVG + PNG) with no image dependencies.
//
// There is no rasteriser on this machine and the repo has no node_modules, so the
// PNGs are drawn into an RGBA buffer here and encoded with Node's built-in zlib.
// Re-run only when the icon design changes; the outputs are committed.

import fs from "fs";
import path from "path";
import zlib from "zlib";

const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const SIZES = [180, 192, 512];

/* ---------- icon geometry, in 0..1 units so it scales to any size ---------- */

const CONE = [
  [0.355, 0.545],
  [0.645, 0.545],
  [0.5, 0.875],
];
const SCOOPS = [
  { x: 0.415, y: 0.5, r: 0.115, color: [255, 214, 232] }, // strawberry
  { x: 0.585, y: 0.5, r: 0.115, color: [255, 243, 200] }, // vanilla
  { x: 0.5, y: 0.395, r: 0.128, color: [184, 236, 216] }, // mint
];
const CONE_COLOR = [232, 176, 106];
const BG_TOP = [42, 181, 217];
const BG_BOTTOM = [14, 111, 144];

function pointInTriangle(px, py, [a, b, c]) {
  const sign = (p, q, r) => (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1]);
  const d1 = sign([px, py], a, b);
  const d2 = sign([px, py], b, c);
  const d3 = sign([px, py], c, a);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

// Returns [r,g,b,a] for a point in unit space, or null for transparent.
function sampleIcon(x, y) {
  // Full-bleed background: maskable icons get cropped to a circle on some launchers.
  const t = y;
  let color = [
    Math.round(BG_TOP[0] + (BG_BOTTOM[0] - BG_TOP[0]) * t),
    Math.round(BG_TOP[1] + (BG_BOTTOM[1] - BG_TOP[1]) * t),
    Math.round(BG_TOP[2] + (BG_BOTTOM[2] - BG_TOP[2]) * t),
  ];

  if (pointInTriangle(x, y, CONE)) color = CONE_COLOR;

  // Painter's order: later scoops sit in front.
  for (const scoop of SCOOPS) {
    if ((x - scoop.x) ** 2 + (y - scoop.y) ** 2 <= scoop.r ** 2) color = scoop.color;
  }

  return color;
}

function renderRGBA(size) {
  const ss = 4; // supersampling factor for smooth edges
  const buf = Buffer.alloc(size * size * 4);

  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let sy = 0; sy < ss; sy += 1) {
        for (let sx = 0; sx < ss; sx += 1) {
          const x = (px + (sx + 0.5) / ss) / size;
          const y = (py + (sy + 0.5) / ss) / size;
          const c = sampleIcon(x, y);
          r += c[0];
          g += c[1];
          b += c[2];
        }
      }
      const n = ss * ss;
      const i = (py * size + px) * 4;
      buf[i] = Math.round(r / n);
      buf[i + 1] = Math.round(g / n);
      buf[i + 2] = Math.round(b / n);
      buf[i + 3] = 255;
    }
  }
  return buf;
}

/* ---------- minimal PNG encoder ---------- */

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const body = Buffer.concat([typeBuf, data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

function encodePngSized(rgba, width, height) {
  // Each scanline is prefixed with filter byte 0 (None).
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y += 1) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type: RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const encodePng = (rgba, size) => encodePngSized(rgba, size, size);

/* ---------- svg twin ---------- */

function buildSvg() {
  const pts = CONE.map(([x, y]) => `${(x * 100).toFixed(1)},${(y * 100).toFixed(1)}`).join(" ");
  const scoops = SCOOPS.map(
    (s) =>
      `<circle cx="${(s.x * 100).toFixed(1)}" cy="${(s.y * 100).toFixed(1)}" r="${(s.r * 100).toFixed(1)}" fill="rgb(${s.color.join(",")})"/>`,
  ).join("\n  ");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="rgb(${BG_TOP.join(",")})"/>
      <stop offset="1" stop-color="rgb(${BG_BOTTOM.join(",")})"/>
    </linearGradient>
  </defs>
  <rect width="100" height="100" fill="url(#bg)"/>
  <polygon points="${pts}" fill="rgb(${CONE_COLOR.join(",")})"/>
  ${scoops}
</svg>
`;
}

/* ---------- open graph share card ---------- */

// 1200x630 is the size Facebook, X, WhatsApp and LinkedIn all render cleanly.
const OG_W = 1200;
const OG_H = 630;

// Grade-coloured map dots, scattered so the card reads as "kiosks on a map"
// without needing any text — the platforms show og:title beside the image anyway.
const OG_DOTS = [
  { x: 0.09, y: 0.22, c: [126, 217, 87] },
  { x: 0.19, y: 0.62, c: [255, 209, 102] },
  { x: 0.13, y: 0.85, c: [126, 217, 87] },
  { x: 0.28, y: 0.34, c: [126, 217, 87] },
  { x: 0.31, y: 0.8, c: [244, 151, 92] },
  { x: 0.72, y: 0.21, c: [255, 209, 102] },
  { x: 0.79, y: 0.58, c: [126, 217, 87] },
  { x: 0.88, y: 0.31, c: [126, 217, 87] },
  { x: 0.91, y: 0.78, c: [255, 209, 102] },
  { x: 0.66, y: 0.86, c: [126, 217, 87] },
];
const OG_DOT_R = 0.035;
const CONE_SCALE = 0.72; // fraction of card height the cone occupies

function sampleOg(x, y) {
  const aspect = OG_W / OG_H;

  let color = [
    Math.round(BG_TOP[0] + (BG_BOTTOM[0] - BG_TOP[0]) * y),
    Math.round(BG_TOP[1] + (BG_BOTTOM[1] - BG_TOP[1]) * y),
    Math.round(BG_TOP[2] + (BG_BOTTOM[2] - BG_TOP[2]) * y),
  ];

  // Dots first so the cone always sits in front of them.
  for (const dot of OG_DOTS) {
    const dx = (x - dot.x) * aspect;
    const dy = y - dot.y;
    const d2 = dx * dx + dy * dy;
    if (d2 <= (OG_DOT_R + 0.011) ** 2) color = [255, 255, 255];
    if (d2 <= OG_DOT_R ** 2) color = dot.c;
  }

  // Reuse the icon geometry by mapping the card into the icon's unit square.
  const lx = ((x - 0.5) * aspect) / CONE_SCALE + 0.5;
  const ly = (y - 0.52) / CONE_SCALE + 0.5;
  if (lx >= 0 && lx <= 1 && ly >= 0 && ly <= 1) {
    if (pointInTriangle(lx, ly, CONE)) color = CONE_COLOR;
    for (const scoop of SCOOPS) {
      if ((lx - scoop.x) ** 2 + (ly - scoop.y) ** 2 <= scoop.r ** 2) color = scoop.color;
    }
  }

  return color;
}

function renderOgRGBA() {
  const ss = 3;
  const buf = Buffer.alloc(OG_W * OG_H * 4);
  for (let py = 0; py < OG_H; py += 1) {
    for (let px = 0; px < OG_W; px += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let sy = 0; sy < ss; sy += 1) {
        for (let sx = 0; sx < ss; sx += 1) {
          const c = sampleOg((px + (sx + 0.5) / ss) / OG_W, (py + (sy + 0.5) / ss) / OG_H);
          r += c[0];
          g += c[1];
          b += c[2];
        }
      }
      const n = ss * ss;
      const i = (py * OG_W + px) * 4;
      buf[i] = Math.round(r / n);
      buf[i + 1] = Math.round(g / n);
      buf[i + 2] = Math.round(b / n);
      buf[i + 3] = 255;
    }
  }
  return buf;
}

/* ---------- write everything ---------- */

fs.writeFileSync(path.join(repoRoot, "icon.svg"), buildSvg(), "utf8");
console.log("icon.svg");

for (const size of SIZES) {
  const png = encodePng(renderRGBA(size), size);
  const name = `icon-${size}.png`;
  fs.writeFileSync(path.join(repoRoot, name), png);
  console.log(`${name} (${(png.length / 1024).toFixed(1)} kB)`);
}

const og = encodePngSized(renderOgRGBA(), OG_W, OG_H);
fs.writeFileSync(path.join(repoRoot, "og-image.png"), og);
console.log(`og-image.png (${(og.length / 1024).toFixed(1)} kB)`);
