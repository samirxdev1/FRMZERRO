#!/usr/bin/env node
/**
 * Measures where the worn shirt sits in every `base-with-<color>.png` render.
 *
 *   node scripts/measure-shirt.mjs             measure, writes lib/shirt-targets.json
 *   node scripts/measure-shirt.mjs --preview   …and drops annotated JPEGs in the temp dir
 *
 * "Dress the Model" squeezes the flat tee onto the box this reports, so the
 * numbers have to come from the pixels rather than from an eye.
 *
 * Method, per colour:
 *   1. The flat shot's dominant colour — the median of its opaque pixels, with
 *      the white screen print discarded.
 *   2. The base render is resized onto the shared canvas, then every pixel in
 *      the torso band (15%–65% of the height) is matched against that colour.
 *   3. The largest *connected* run of matches is the shirt: skin, hair and
 *      pants are excluded both by the colour and by being smaller, separate
 *      regions. Its rows give `cy` / `h`; the matched columns inside those rows
 *      give `cx` / `w` (sleeves included, so the box is the full garment).
 *
 * Everything is reported as a fraction of the canvas, which is what the hero
 * needs. Sources are read-only.
 */
import { mkdir, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const BASE_SRC = path.join(ROOT, "public", "model", "base");
const TEE_SRC = path.join(ROOT, "public", "model", "t-shirt");
const TEE_OUT = path.join(ROOT, "public", "model", "optimized");
const OUT_FILE = path.join(ROOT, "lib", "shirt-targets.json");
const PREVIEW_DIR = path.join(os.tmpdir(), "wtflex-shirt");

const COLORS = ["purple", "black", "green", "pink"];

/** Every render in the pipeline shares this canvas — see scripts/optimize-assets.mjs. */
const CANVAS = { width: 1200, height: 1600 };

/** Only the torso lives in this band: the head is above it, the legs below. */
const BAND = [0.15, 0.65];

/** RGB distance from the tee's dominant colour that still counts as "the shirt". */
const TOLERANCE = 30;
/** Near-white pixels are the screen print, not the garment colour. */
const WHITE = 215;
/** Below this alpha a pixel is background, not the man. */
const OPAQUE = 200;

/** Used when a colour cannot be measured — the values measured off the violet sample. */
const FALLBACK = { cx: 0.5, cy: 0.38, w: 0.38, h: 0.33 };

/** Anything outside these bounds is a failed measurement, not a shirt. */
const PLAUSIBLE = {
  cx: [0.42, 0.58],
  cy: [0.28, 0.5],
  w: [0.26, 0.5],
  h: [0.2, 0.46],
};

const PREVIEW = process.argv.slice(2).includes("--preview");

const round = (value) => Math.round(value * 1000) / 1000;
const hex = ({ r, g, b }) =>
  "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");

/* ------------------------------------------------------------------ */
/*  Colour                                                            */
/* ------------------------------------------------------------------ */

/** Median channel of the flat shot's opaque pixels, minus the white print. */
async function dominantColor(file) {
  const { data } = await sharp(file)
    .resize(512, 512, { fit: "inside", kernel: "nearest" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const channels = [[], [], []];

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    if (data[i + 3] < OPAQUE) continue;
    if (r > WHITE && g > WHITE && b > WHITE) continue;

    channels[0].push(r);
    channels[1].push(g);
    channels[2].push(b);
  }

  if (channels[0].length === 0) return null;

  const median = (values) => {
    values.sort((a, b) => a - b);
    return values[values.length >> 1];
  };

  return { r: median(channels[0]), g: median(channels[1]), b: median(channels[2]) };
}

/* ------------------------------------------------------------------ */
/*  Measurement                                                       */
/* ------------------------------------------------------------------ */

/** Column counts and the row range of the largest connected run of matches. */
function largestRun(mask, y0, y1) {
  const { width: w } = CANVAS;
  const seen = new Uint8Array(w * CANVAS.height);

  let best = null;
  const stack = [];

  for (let y = y0; y < y1; y++) {
    for (let x = 0; x < w; x++) {
      const seed = y * w + x;
      if (!mask[seed] || seen[seed]) continue;

      let count = 0;
      let minY = y;
      let maxY = y;

      seen[seed] = 1;
      stack.push(seed);

      while (stack.length) {
        const index = stack.pop();
        const py = (index / w) | 0;
        const px = index - py * w;

        count++;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;

        const left = px > 0 ? index - 1 : -1;
        const right = px < w - 1 ? index + 1 : -1;
        const up = py > y0 ? index - w : -1;
        const down = py < y1 - 1 ? index + w : -1;

        for (const next of [left, right, up, down]) {
          if (next >= 0 && mask[next] && !seen[next]) {
            seen[next] = 1;
            stack.push(next);
          }
        }
      }

      if (!best || count > best.count) best = { count, minY, maxY };
    }
  }

  return best;
}

/** The shirt box for one colour, as canvas fractions, plus the raw pixel facts. */
async function measure(color, target) {
  const file = path.join(BASE_SRC, `base-with-${color}.png`);

  const { data } = await sharp(file)
    .resize(CANVAS.width, CANVAS.height, { fit: "fill" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = CANVAS.width;
  const y0 = Math.round(BAND[0] * CANVAS.height);
  const y1 = Math.round(BAND[1] * CANVAS.height);
  const mask = new Uint8Array(w * CANVAS.height);

  for (let y = y0; y < y1; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (data[i + 3] < OPAQUE) continue;

      const dr = data[i] - target.r;
      const dg = data[i + 1] - target.g;
      const db = data[i + 2] - target.b;

      if (Math.sqrt(dr * dr + dg * dg + db * db) <= TOLERANCE) mask[y * w + x] = 1;
    }
  }

  const run = largestRun(mask, y0, y1);
  if (!run) return null;

  // Sleeves reach past the torso body, and folds can cut the sleeve off the run,
  // so the horizontal extent comes from every match inside the run's own rows.
  let minX = w;
  let maxX = -1;

  for (let y = run.minY; y <= run.maxY; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
    }
  }

  if (maxX < 0) return null;

  return {
    box: {
      cx: round((minX + maxX + 1) / 2 / w),
      cy: round((run.minY + run.maxY + 1) / 2 / CANVAS.height),
      w: round((maxX - minX + 1) / w),
      h: round((run.maxY - run.minY + 1) / CANVAS.height),
    },
    pixels: run.count,
    cover: round(run.count / ((y1 - y0) * w)),
  };
}

const plausible = (box) =>
  Object.entries(PLAUSIBLE).every(([key, [min, max]]) => box[key] >= min && box[key] <= max);

/* ------------------------------------------------------------------ */
/*  Preview (--preview)                                               */
/* ------------------------------------------------------------------ */

/** Annotation that proves the box — and the flat tee squeezed onto it. */
async function preview(color, box) {
  await mkdir(PREVIEW_DIR, { recursive: true });

  // Everything is composited on the shared canvas, then shrunk for the eye.
  const { width: w, height: h } = CANVAS;
  const x = Math.round(box.cx * w - (box.w * w) / 2);
  const y = Math.round(box.cy * h - (box.h * h) / 2);
  const mark = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
       <rect x="${x}" y="${y}" width="${Math.round(box.w * w)}" height="${Math.round(box.h * h)}"
             fill="none" stroke="#ff2d55" stroke-width="5"/>
       <text x="24" y="56" fill="#ff2d55" font-family="monospace" font-size="36">
         ${color} ${box.cx} ${box.cy} ${box.w} ${box.h}
       </text>
     </svg>`,
  );

  const base = sharp(path.join(BASE_SRC, `base-with-${color}.png`)).resize(w, h, { fit: "fill" });

  const boxed = await base.clone().composite([{ input: mark }]).png().toBuffer();
  await sharp(boxed)
    .resize(600, 800)
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 82 })
    .toFile(path.join(PREVIEW_DIR, `box-${color}.jpg`));

  // The same squeeze the hero performs: the flat tee scaled onto w × h at cx/cy.
  const tee = await sharp(path.join(TEE_OUT, `tee-${color}.webp`))
    .resize({ width: Math.round(box.w * w), height: Math.round(box.h * h), fit: "fill" })
    .png()
    .toBuffer();

  const landed = await base
    .clone()
    .composite([{ input: tee, left: x, top: y }])
    .png()
    .toBuffer();
  await sharp(landed)
    .resize(600, 800)
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 82 })
    .toFile(path.join(PREVIEW_DIR, `land-${color}.jpg`));
}

/* ------------------------------------------------------------------ */
/*  Run                                                               */
/* ------------------------------------------------------------------ */

const targets = {};
let failed = false;

for (const color of COLORS) {
  const target = await dominantColor(path.join(TEE_SRC, `tee-${color}.png`));
  const measured = target ? await measure(color, target) : null;

  if (measured && plausible(measured.box)) {
    targets[color] = measured.box;
    console.log(
      `${color.padEnd(6)} tee ${hex(target)}  shirt ` +
        `cx ${measured.box.cx}  cy ${measured.box.cy}  w ${measured.box.w}  h ${measured.box.h}  ` +
        `(${measured.pixels} px, ${(measured.cover * 100).toFixed(1)}% of the band)`,
    );
    if (PREVIEW) await preview(color, measured.box);
  } else {
    targets[color] = { ...FALLBACK };
    failed = true;
    console.log(`${color.padEnd(6)} detection failed — using the fallback ${JSON.stringify(FALLBACK)}`);
  }
}

await writeFile(OUT_FILE, `${JSON.stringify(targets, null, 2)}\n`, "utf8");
console.log(`\nwrote ${path.relative(ROOT, OUT_FILE)}`);
if (PREVIEW) console.log(`previews in ${PREVIEW_DIR}`);
if (failed) process.exitCode = 1;
