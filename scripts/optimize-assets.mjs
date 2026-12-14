#!/usr/bin/env node
/**
 * "Dress the Model" asset pipeline.
 *
 *   node scripts/optimize-assets.mjs --probe     metadata only, writes nothing
 *   node scripts/optimize-assets.mjs --preview   small JPEG previews in the OS temp dir
 *   node scripts/optimize-assets.mjs             writes public/model/optimized/*.webp
 *
 * Sources are treated as read-only and are never regenerated:
 *   public/model/base/base-png.png            the plain base render
 *   public/model/base/base-with-<color>.png   the same render wearing that colourway
 *   public/model/t-shirt/tee-<color>.png      flat tee product shot, 4000 x 4000
 *
 * The tee shots ship with a lot of empty padding, and must never reach the
 * browser at their source size. Every output is WebP.
 */
import { mkdir, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const BASE_SRC = path.join(ROOT, "public", "model", "base");
const TEE_SRC = path.join(ROOT, "public", "model", "t-shirt");
const OUT_DIR = path.join(ROOT, "public", "model", "optimized");
const PREVIEW_DIR = path.join(os.tmpdir(), "wtflex-assets");

/** The supplied plain base render is named `base-png.png`. */
const BASES = [
  { file: "base-png.png", name: "base" },
  { file: "base-with-purple.png", name: "base-with-purple" },
  { file: "base-with-black.png", name: "base-with-black" },
  { file: "base-with-green.png", name: "base-with-green" },
  { file: "base-with-pink.png", name: "base-with-pink" },
];

const COLORS = ["purple", "black", "green", "pink"];
const TEES = COLORS.map((color) => ({ file: `tee-${color}.png`, name: `tee-${color}` }));

const BASE_SIZE = { width: 1200, height: 1600 };
const TEE_WIDTH = 1100;
const BASE_QUALITY = 85;
const TEE_QUALITY = 72;
/** Per-file budgets, checked at the end of a run. */
const LIMITS = { base: 250 * 1024, tee: 150 * 1024 };
/** A pixel counts as background when it is within this distance of the frame colour. */
const BG_TOLERANCE = 26;
const TRIM_THRESHOLD = 8;
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };

const arg = process.argv[2] ?? "";
const MODE =
  arg === "--probe"
    ? "probe"
    : arg === "--preview"
      ? "preview"
      : arg === "--fit"
        ? "fit"
        : "optimize";

const fmt = (bytes) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(2)} MB`
    : `${(bytes / 1024).toFixed(1)} KB`;

const src = (dir, file) => path.join(dir, file);

/* ------------------------------------------------------------------ */
/*  Inspection                                                         */
/* ------------------------------------------------------------------ */

/** Real transparency means the alpha channel actually dips below opaque. */
async function hasRealAlpha(file) {
  const stats = await sharp(file).ensureAlpha().extractChannel("alpha").stats();
  return { real: stats.channels[0].min < 255, min: stats.channels[0].min };
}

async function describe(file) {
  const meta = await sharp(file).metadata();
  const { real, min } = await hasRealAlpha(file);
  const corner = await sharp(file)
    .ensureAlpha()
    .extract({ left: 0, top: 0, width: 1, height: 1 })
    .raw()
    .toBuffer();
  const bytes = (await stat(file)).size;

  return { meta, real, min, corner: [...corner], bytes };
}

/* ------------------------------------------------------------------ */
/*  Background removal                                                 */
/* ------------------------------------------------------------------ */

/**
 * Replaces the frame's flat background with real transparency.
 *
 * The colour is sampled from the frame's border, then a connected flood fill
 * from the border clears only what is reachable from the outside — so artwork
 * or highlights *inside* the garment are never punched through.
 */
async function cutBackground(file) {
  const { data, info } = await sharp(file)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const step = info.channels;
  const total = width * height;

  const border = new Map();
  const tally = (x, y) => {
    const o = (y * width + x) * step;
    const key = (data[o] << 16) | (data[o + 1] << 8) | data[o + 2];
    border.set(key, (border.get(key) ?? 0) + 1);
  };
  for (let x = 0; x < width; x += 1) {
    tally(x, 0);
    tally(x, height - 1);
  }
  for (let y = 0; y < height; y += 1) {
    tally(0, y);
    tally(width - 1, y);
  }

  let key = 0;
  let hits = -1;
  for (const [candidate, count] of border) {
    if (count > hits) {
      hits = count;
      key = candidate;
    }
  }
  const bg = { r: (key >> 16) & 255, g: (key >> 8) & 255, b: key & 255 };

  const near = (o) =>
    Math.abs(data[o] - bg.r) <= BG_TOLERANCE &&
    Math.abs(data[o + 1] - bg.g) <= BG_TOLERANCE &&
    Math.abs(data[o + 2] - bg.b) <= BG_TOLERANCE;

  const seen = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  const push = (pixel) => {
    if (!seen[pixel]) {
      seen[pixel] = 1;
      queue[tail] = pixel;
      tail += 1;
    }
  };

  for (let x = 0; x < width; x += 1) {
    push(x);
    push((height - 1) * width + x);
  }
  for (let y = 0; y < height; y += 1) {
    push(y * width);
    push(y * width + width - 1);
  }

  let cleared = 0;
  while (head < tail) {
    const pixel = queue[head];
    head += 1;
    const o = pixel * step;
    if (!near(o)) continue;

    data[o + 3] = 0;
    cleared += 1;

    const x = pixel % width;
    const y = (pixel - x) / width;
    if (x > 0) push(pixel - 1);
    if (x < width - 1) push(pixel + 1);
    if (y > 0) push(pixel - width);
    if (y < height - 1) push(pixel + width);
  }

  const buffer = await sharp(data, { raw: { width, height, channels: step } })
    .png()
    .toBuffer();

  return {
    buffer,
    width,
    height,
    /** share of the frame that was background */
    coverage: cleared / total,
    /** the frame was fully opaque, so nothing could be cut */
    opaque: cleared === 0,
  };
}

/**
 * Returns an opaque-source file as RGBA with the flat background removed,
 * plus a note describing what had to change.
 */
async function normaliseAlpha(file, label) {
  const { real, min } = await hasRealAlpha(file);
  if (real) return { buffer: file, note: "already transparent", min };

  const cut = await cutBackground(file);
  if (cut.opaque) return { buffer: file, note: "opaque: no flat frame colour found", min };

  return {
    buffer: cut.buffer,
    note: `background removed (${(cut.coverage * 100).toFixed(0)}% of the frame was flat ${label})`,
    min,
  };
}

/* ------------------------------------------------------------------ */
/*  Verification                                                       */
/* ------------------------------------------------------------------ */

const BANDS = [
  { name: "head/shoulders", from: 0, to: 0.22 },
  { name: "torso", from: 0.34, to: 0.62 },
  { name: "legs/feet", from: 0.78, to: 1 },
];

/** Mean + max absolute channel difference between two images, per vertical band. */
async function compareBands(a, b) {
  const [left, right] = await Promise.all([
    sharp(a).ensureAlpha().raw().toBuffer({ resolveWithObject: true }),
    sharp(b).ensureAlpha().raw().toBuffer({ resolveWithObject: true }),
  ]);

  if (left.info.width !== right.info.width || left.info.height !== right.info.height) {
    return { mismatch: true, left: left.info, right: right.info, bands: [] };
  }

  const { width, height } = left.info;
  const step = left.info.channels;

  const bands = BANDS.map((band) => {
    const startY = Math.floor(band.from * height);
    const endY = Math.floor(band.to * height);
    let sum = 0;
    let max = 0;
    let count = 0;

    for (let y = startY; y < endY; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const o = (y * width + x) * step;
        for (let c = 0; c < 3; c += 1) {
          const delta = Math.abs(left.data[o + c] - right.data[o + c]);
          sum += delta;
          if (delta > max) max = delta;
          count += 1;
        }
      }
    }

    return { name: band.name, mean: sum / count, max };
  });

  return { mismatch: false, bands };
}

async function grid(tiles, tileWidth, file) {
  const parts = await Promise.all(
    tiles.map(async (tile) => ({
      input: await sharp(tile.source)
        .resize({ width: tileWidth })
        .flatten({ background: tile.background ?? { r: 245, g: 245, b: 245 } })
        .toBuffer(),
      ...tile,
    })),
  );

  const metas = await Promise.all(parts.map((part) => sharp(part.input).metadata()));
  const height = Math.max(...metas.map((meta) => meta.height));
  const columns = Math.min(parts.length, Math.ceil(Math.sqrt(parts.length)) || 1);

  await sharp({
    create: {
      width: tileWidth * columns,
      height: height * Math.ceil(parts.length / columns),
      channels: 3,
      background: { r: 245, g: 245, b: 245 },
    },
  })
    .composite(
      parts.map((part, index) => ({
        input: part.input,
        left: (index % columns) * tileWidth,
        top: Math.floor(index / columns) * height,
      })),
    )
    .jpeg({ quality: 82 })
    .toFile(file);
}

/* ------------------------------------------------------------------ */
/*  Tee geometry                                                       */
/* ------------------------------------------------------------------ */

/**
 * The trimmed size of a flat tee, plus the tilt baked into the photo.
 *
 * The tilt is read off the bottom hem: the lowest opaque pixel of the middle
 * 60% of columns is a straight edge, so a least-squares line through those
 * points gives the rotation the photo was shot/exported with. The flying tee
 * counter-rotates by exactly this much so it reads level when it lands.
 */
async function teeGeometry(file) {
  const trimmed = await sharp(file)
    .trim({ background: TRANSPARENT, threshold: TRIM_THRESHOLD })
    .png()
    .toBuffer();
  const { data, info } = await sharp(trimmed)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;

  const xs = [];
  const ys = [];
  for (let x = Math.floor(width * 0.2); x < Math.ceil(width * 0.8); x += 1) {
    for (let y = height - 1; y >= 0; y -= 1) {
      if (data[(y * width + x) * 4 + 3] > 16) {
        xs.push(x);
        ys.push(y);
        break;
      }
    }
  }

  const n = xs.length;
  const meanX = xs.reduce((sum, x) => sum + x, 0) / n;
  const meanY = ys.reduce((sum, y) => sum + y, 0) / n;
  let covariance = 0;
  let variance = 0;
  for (let i = 0; i < n; i += 1) {
    covariance += (xs[i] - meanX) * (ys[i] - meanY);
    variance += (xs[i] - meanX) ** 2;
  }

  // The sleeves are spread wide; the hem is the body panel alone, so its width
  // is the measurement that has to match the torso on the model.
  let hemLeft = width;
  let hemRight = -1;
  for (let y = Math.floor(height * 0.8); y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] > 16) {
        if (x < hemLeft) hemLeft = x;
        if (x > hemRight) hemRight = x;
      }
    }
  }

  return {
    width,
    height,
    /** width of the body panel (hem) as a share of the trimmed width */
    body: (hemRight - hemLeft) / width,
    /** CSS rotation of the source photo, in degrees. Counter-rotate by -tilt. */
    tilt: (Math.atan(covariance / variance) * 180) / Math.PI,
  };
}

/* ------------------------------------------------------------------ */
/*  Worn-tee geometry                                                  */
/* ------------------------------------------------------------------ */

/**
 * How much of each 5% band of the canvas changed between the plain base and the
 * same pose wearing a colour. Solid blocks (the garment) light up; a one-pixel
 * silhouette edge from a sub-pixel shift barely registers. This is what makes
 * the garment's real extents readable instead of a saturated bounding box.
 */
async function wearProfile(plainFile, wornFile) {
  const DELTA = 45;
  const [plain, worn] = await Promise.all([
    sharp(plainFile).ensureAlpha().raw().toBuffer({ resolveWithObject: true }),
    sharp(wornFile).ensureAlpha().raw().toBuffer({ resolveWithObject: true }),
  ]);
  const { width, height } = plain.info;
  const step = plain.info.channels;
  const BANDS = 20;

  const rows = new Array(BANDS).fill(0);
  const cols = new Array(BANDS).fill(0);
  const rowTotals = new Array(BANDS).fill(0);
  const colTotals = new Array(BANDS).fill(0);

  for (let y = 0; y < height; y += 1) {
    const band = Math.min(BANDS - 1, Math.floor((y / height) * BANDS));
    rowTotals[band] += width;
    for (let x = 0; x < width; x += 1) {
      const o = (y * width + x) * step;
      const delta =
        Math.abs(plain.data[o] - worn.data[o]) +
        Math.abs(plain.data[o + 1] - worn.data[o + 1]) +
        Math.abs(plain.data[o + 2] - worn.data[o + 2]);
      if (delta > DELTA) {
        rows[band] += 1;
        cols[Math.min(BANDS - 1, Math.floor((x / width) * BANDS))] += 1;
      }
    }
  }
  for (let x = 0; x < width; x += 1) {
    colTotals[Math.min(BANDS - 1, Math.floor((x / width) * BANDS))] += height;
  }

  return {
    rows: rows.map((count, i) => ({ from: i / BANDS, share: count / rowTotals[i] })),
    cols: cols.map((count, i) => ({ from: i / BANDS, share: count / colTotals[i] })),
  };
}

function bars(list, colour) {
  const width = 26;
  return list
    .filter((band, i) => i % 2 === 0 || colour === "cols")
    .map((band) => {
      const filled = Math.round(band.share * width);
      return `${(band.from * 100).toFixed(0).padStart(3)}% ${"█".repeat(filled).padEnd(width)}`;
    });
}

/* ------------------------------------------------------------------ */
/*  Preview mode                                                       */
/* ------------------------------------------------------------------ */

/**
 * Renders the flat tee at a proposed landing transform (scale, chest height,
 * rotation) onto the plain base — so the transform can be checked against the
 * real worn render. The transform the hero ships lives in
 * `lib/shirt-targets.json`; this is a diagnostic only.
 */
async function landingComposite(scale, chestY, rotate) {
  const canvas = { width: 1200, height: 1600 };
  const teeWidth = Math.round(canvas.width * scale);

  const flat = await sharp(src(TEE_SRC, "tee-purple.png"))
    .trim({ background: TRANSPARENT, threshold: TRIM_THRESHOLD })
    .rotate(rotate, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .resize({ width: teeWidth })
    .png()
    .toBuffer();
  const meta = await sharp(flat).metadata();

  return sharp(src(BASE_SRC, "base-png.png"))
    .resize(canvas.width, canvas.height)
    .composite([
      {
        input: flat,
        left: Math.max(0, Math.round((canvas.width - meta.width) / 2)),
        top: Math.max(0, Math.round(chestY * canvas.height - meta.height / 2)),
      },
    ])
    .png()
    .toBuffer();
}

async function preview() {
  await mkdir(PREVIEW_DIR, { recursive: true });
  const paper = { r: 245, g: 245, b: 245 };

  // Rotation check: the flat tee at the landing transform, averaged 50/50 with
  // the real worn render. A wrong rotation shows up as doubled shoulders/hem.
  const wornFull = await sharp(src(BASE_SRC, "base-with-purple.png"))
    .resize(1200, 1600)
    .png()
    .toBuffer();
  const ghosts = [];
  for (const rotate of [5.2, -5.2]) {
    const placed = await landingComposite(0.5, 0.4, rotate);
    const [a, b] = await Promise.all([
      sharp(placed).flatten({ background: paper }).raw().toBuffer({ resolveWithObject: true }),
      sharp(wornFull).flatten({ background: paper }).raw().toBuffer({ resolveWithObject: true }),
    ]);
    const data = Buffer.allocUnsafe(a.data.length);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.round((a.data[i] + b.data[i]) / 2);
    ghosts.push({
      source: await sharp(data, { raw: a.info }).png().toBuffer(),
      width: 420,
      background: paper,
    });
  }
  await grid(ghosts, 420, path.join(PREVIEW_DIR, "05-rotation.jpg"));

  // The man alone, so the chest target can be read off his frame.
  await sharp(src(BASE_SRC, "base-png.png"))
    .resize({ width: 480 })
    .flatten({ background: paper })
    .jpeg({ quality: 85 })
    .toFile(path.join(PREVIEW_DIR, "01-base.jpg"));

  // The flat tees, trimmed, next to each other: shows the source tilt.
  const tees = [];
  for (const tee of TEES) {
    const trimmed = await sharp(src(TEE_SRC, tee.file))
      .trim({ background: TRANSPARENT, threshold: TRIM_THRESHOLD })
      .png()
      .toBuffer();

    await sharp(trimmed)
      .resize({ width: 420 })
      .flatten({ background: paper })
      .jpeg({ quality: 85 })
      .toFile(path.join(PREVIEW_DIR, `tee-${tee.name}.jpg`));

    tees.push({ source: trimmed, width: 260, background: paper });
  }
  await grid(tees, 260, path.join(PREVIEW_DIR, "02-tees.jpg"));

  // Each base-with-colour blended 50/50 onto the plain base: drift shows as ghosting.
  const blends = [];
  for (const base of BASES.slice(1)) {
    const plain = await sharp(src(BASE_SRC, "base-png.png"))
      .flatten({ background: paper })
      .resize({ width: 300 })
      .raw()
      .toBuffer({ resolveWithObject: true });
    const other = await sharp(src(BASE_SRC, base.file))
      .flatten({ background: paper })
      .resize({ width: 300 })
      .raw()
      .toBuffer({ resolveWithObject: true });

    const data = Buffer.allocUnsafe(plain.data.length);
    for (let i = 0; i < data.length; i += 1) {
      data[i] = Math.round((plain.data[i] + other.data[i]) / 2);
    }

    blends.push({
      source: await sharp(data, { raw: plain.info }).png().toBuffer(),
      width: 300,
      background: paper,
    });
  }
  await grid(blends, 300, path.join(PREVIEW_DIR, "03-align.jpg"));

  // Tile 1 is the real worn render; tiles 2 and 3 place the flat tee at the
  // measured landing transform, rotated both ways to settle the sign.
  const worn = await sharp(src(BASE_SRC, "base-with-purple.png"))
    .resize(1200, 1600)
    .png()
    .toBuffer();
  await grid(
    [
      { source: worn, width: 300, background: paper },
      { source: await landingComposite(0.5, 0.4, 5.2), width: 300, background: paper },
      { source: await landingComposite(0.5, 0.4, -5.2), width: 300, background: paper },
    ],
    300,
    path.join(PREVIEW_DIR, "04-landing.jpg"),
  );

  console.log(`previews written to ${PREVIEW_DIR}`);
}

/* ------------------------------------------------------------------ */
/*  Fit mode — what scale + rotation actually lands on the torso        */
/* ------------------------------------------------------------------ */

/**
 * Scans landing scale and rotation and scores each against the real worn
 * render. The landing box the hero actually uses now lives in
 * `lib/shirt-targets.json`, measured per colour by `scripts/measure-shirt.mjs`;
 * this mode is a diagnostic that visualises the IoU of the flat tee against the
 * worn silhouette.
 *
 * The score is the intersection-over-union of two masks on the shared 3:4
 * canvas: the worn tee (plain base diffed against the colourway) and the flat
 * tee placed at that transform. Run at a reduced resolution — enough to read
 * a 5° difference off the silhouette, cheap enough to scan a whole grid.
 */
async function fit() {
  const W = 360;
  const H = 480;
  const DELTA = 45;
  const [plain, worn] = await Promise.all([
    sharp(src(BASE_SRC, "base-png.png")).resize(W, H).ensureAlpha().raw().toBuffer({ resolveWithObject: true }),
    sharp(src(BASE_SRC, "base-with-purple.png")).resize(W, H).ensureAlpha().raw().toBuffer({ resolveWithObject: true }),
  ]);

  const wornMask = new Uint8Array(W * H);
  for (let pixel = 0; pixel < W * H; pixel += 1) {
    const o = pixel * 4;
    const delta =
      Math.abs(plain.data[o] - worn.data[o]) +
      Math.abs(plain.data[o + 1] - worn.data[o + 1]) +
      Math.abs(plain.data[o + 2] - worn.data[o + 2]);
    if (delta > DELTA) wornMask[pixel] = 1;
  }

  const trimmed = await sharp(src(TEE_SRC, "tee-purple.png"))
    .trim({ background: TRANSPARENT, threshold: TRIM_THRESHOLD })
    .png()
    .toBuffer();

  const rotations = [-8, -6, -4, -2, 0, 2, 4, 6, 8];
  const scales = [0.42, 0.46, 0.5, 0.54, 0.58];
  const best = { iou: -1 };

  console.log(`\n== Landing fit (IoU of flat tee vs worn render) ==\n`);
  console.log(`rotate\\scale${scales.map((s) => String(s).padStart(8)).join("")}`);

  for (const rotate of rotations) {
    const tee = await sharp(trimmed)
      .rotate(rotate, { background: TRANSPARENT })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const cells = [];
    for (const scale of scales) {
      const width = Math.round(W * scale);
      const resized = await sharp(tee.data, { raw: tee.info })
        .resize({ width })
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

      const tw = resized.info.width;
      const th = resized.info.height;
      const left = Math.round((W - tw) / 2);
      const top = Math.round(0.4 * H - th / 2);

      let intersection = 0;
      let union = 0;
      for (let y = 0; y < H; y += 1) {
        for (let x = 0; x < W; x += 1) {
          const tx = x - left;
          const ty = y - top;
          const inTee =
            tx >= 0 && tx < tw && ty >= 0 && ty < th && resized.data[(ty * tw + tx) * 4 + 3] > 16;
          const inWorn = wornMask[y * W + x] === 1;
          if (inTee || inWorn) union += 1;
          if (inTee && inWorn) intersection += 1;
        }
      }

      const iou = union === 0 ? 0 : intersection / union;
      cells.push(iou);
      if (iou > best.iou) Object.assign(best, { iou, rotate, scale });
    }

    console.log(
      `${String(rotate).padStart(6)}deg${cells.map((iou) => iou.toFixed(3).padStart(8)).join("")}`,
    );
  }

  console.log(
    `\nbest: scale ${best.scale} at ${best.rotate}deg (IoU ${best.iou.toFixed(3)})` +
      `\n(chest height held at 0.40 of the canvas for every cell)`,
  );
  console.log("");

  // Visual check: each candidate flat tee averaged 50/50 with the real worn
  // render. Misalignment shows up immediately as doubled edges.
  const paper = { r: 245, g: 245, b: 245 };
  const wornFull = await sharp(src(BASE_SRC, "base-with-purple.png"))
    .resize(1200, 1600)
    .png()
    .toBuffer();
  const candidates = [
    { scale: 0.5, chestY: 0.4, rotate: 0, caption: "0.50 / 40% / 0" },
    { scale: 0.44, chestY: 0.4, rotate: 0, caption: "0.44 / 40% / 0" },
    { scale: 0.38, chestY: 0.4, rotate: 0, caption: "0.38 / 40% / 0" },
    { scale: 0.44, chestY: 0.36, rotate: 0, caption: "0.44 / 36% / 0" },
    { scale: 0.44, chestY: 0.44, rotate: 0, caption: "0.44 / 44% / 0" },
    { scale: 0.44, chestY: 0.4, rotate: 5.2, caption: "0.44 / 40% / +5.2" },
    { scale: 0.44, chestY: 0.4, rotate: -5.2, caption: "0.44 / 40% / -5.2" },
    { scale: 0.4, chestY: 0.42, rotate: 0, caption: "0.40 / 42% / 0" },
  ];

  const tiles = [{ source: wornFull, width: 420, background: paper }];
  const wornFlat = await sharp(wornFull).flatten({ background: paper }).raw().toBuffer({ resolveWithObject: true });
  for (const candidate of candidates) {
    const placed = await landingComposite(candidate.scale, candidate.chestY, candidate.rotate);
    const a = await sharp(placed).flatten({ background: paper }).raw().toBuffer({ resolveWithObject: true });
    const data = Buffer.allocUnsafe(a.data.length);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.round((a.data[i] + wornFlat.data[i]) / 2);
    tiles.push({
      source: await sharp(data, { raw: a.info }).png().toBuffer(),
      width: 420,
      background: paper,
    });
  }
  await grid(tiles, 420, path.join(PREVIEW_DIR, "06-fit.jpg"));
  console.log(`06-fit.jpg: real worn, then ` + candidates.map((c) => c.caption).join(", ") + `\n`);
}

/* ------------------------------------------------------------------ */
/*  Probe mode                                                         */
/* ------------------------------------------------------------------ */

async function probe() {
  console.log(`\nSources (mode: probe — nothing written)\n`);

  for (const [title, dir, list] of [
    ["base", BASE_SRC, BASES],
    ["t-shirt", TEE_SRC, TEES],
  ]) {
    console.log(`${title}/`);
    for (const item of list) {
      const info = await describe(src(dir, item.file));
      const { width, height } = info.meta;
      console.log(
        `  ${item.file.padEnd(24)} ${String(width).padStart(5)}x${String(height).padEnd(5)} ` +
          `alpha=${info.real ? `real (min ${info.min})` : "none"} ` +
          `corner=rgba(${info.corner.join(",")}) ${fmt(info.bytes)}`,
      );
    }
    console.log("");
  }
}

/* ------------------------------------------------------------------ */
/*  Optimize mode                                                      */
/* ------------------------------------------------------------------ */

async function optimize() {
  await mkdir(OUT_DIR, { recursive: true });

  const report = [];
  const affected = [];

  for (const base of BASES) {
    const file = src(BASE_SRC, base.file);
    const before = (await stat(file)).size;
    const alpha = await normaliseAlpha(file, "light");
    if (alpha.note !== "already transparent") affected.push(`${base.file} — ${alpha.note}`);

    const output = path.join(OUT_DIR, `${base.name}.webp`);
    const info = await sharp(alpha.buffer)
      .resize({ width: BASE_SIZE.width, height: BASE_SIZE.height, fit: "cover", position: "center" })
      .webp({ quality: BASE_QUALITY, effort: 5 })
      .toFile(output);

    const after = (await stat(output)).size;
    report.push({ kind: "base", name: base.name, before, after, w: info.width, h: info.height });
  }

  for (const tee of TEES) {
    const file = src(TEE_SRC, tee.file);
    const before = (await stat(file)).size;
    const alpha = await normaliseAlpha(file, "light");
    if (alpha.note !== "already transparent") affected.push(`${tee.file} — ${alpha.note}`);

    const output = path.join(OUT_DIR, `${tee.name}.webp`);
    const info = await sharp(alpha.buffer)
      .trim({ background: TRANSPARENT, threshold: TRIM_THRESHOLD })
      .resize({ width: TEE_WIDTH, withoutEnlargement: true })
      .webp({ quality: TEE_QUALITY, effort: 5 })
      .toFile(output);

    const after = (await stat(output)).size;
    report.push({ kind: "tee", name: tee.name, before, after, w: info.width, h: info.height });
  }

  console.log(`\n== Optimised output (${path.relative(ROOT, OUT_DIR)}) ==\n`);
  console.log(
    `${"file".padEnd(26)}${"before".padStart(11)}${"after".padStart(11)}${"limit".padStart(9)}  size`,
  );
  for (const row of report) {
    const limit = LIMITS[row.kind];
    const verdict = row.after <= limit ? "ok" : "OVER";
    console.log(
      `${`${row.name}.webp`.padEnd(26)}${fmt(row.before).padStart(11)}${fmt(row.after).padStart(11)}` +
        `${fmt(limit).padStart(9)}  ${row.w}x${row.h}  ${verdict}`,
    );
  }

  const totalBefore = report.reduce((sum, row) => sum + row.before, 0);
  const totalAfter = report.reduce((sum, row) => sum + row.after, 0);
  console.log(
    `\ntotal: ${fmt(totalBefore)} -> ${fmt(totalAfter)} ` +
      `(${(100 - (totalAfter / totalBefore) * 100).toFixed(1)}% smaller)`,
  );

  console.log(`\n== Alpha ==\n`);
  if (affected.length === 0) {
    console.log("every source already had real transparency — nothing removed");
  } else {
    console.log("these sources had no transparency; the flat frame colour was removed:");
    for (const line of affected) console.log(`  - ${line}`);
  }

  console.log(`\n== Alignment: plain base vs each base-with-colour ==\n`);
  for (const base of BASES.slice(1)) {
    const result = await compareBands(
      src(BASE_SRC, "base-png.png"),
      src(BASE_SRC, base.file),
    );

    if (result.mismatch) {
      console.log(`${base.file}: CANVAS MISMATCH — do not crossfade`);
      continue;
    }

    const drift = result.bands
      .map((band) => `${band.name} mean=${band.mean.toFixed(1)} max=${band.max}`)
      .join(" | ");
    console.log(`${base.file.padEnd(24)} ${drift}`);
  }
  console.log(
    "\n(head/shoulders and legs/feet are the drift check: a pose shift shows up there,\n" +
      " while the torso is expected to differ — that is the garment itself.)",
  );

  console.log(`\n== Flat tee geometry (drives the landing transform) ==\n`);
  const geometry = new Map();
  for (const tee of TEES) {
    const geo = await teeGeometry(src(TEE_SRC, tee.file));
    geometry.set(tee.name, geo);
    console.log(
      `${tee.file.padEnd(20)} trimmed ${geo.width}x${geo.height} ` +
        `(ratio ${(geo.height / geo.width).toFixed(3)})  ` +
        `body panel ${(geo.body * 100).toFixed(0)}% of width  tilt=${geo.tilt.toFixed(2)}deg`,
    );
  }

  const profile = await wearProfile(
    src(BASE_SRC, "base-png.png"),
    src(BASE_SRC, "base-with-purple.png"),
  );
  console.log(`\nrows changed, per 5% band (base-png -> base-with-purple)`);
  for (const line of bars(profile.rows, "rows")) console.log(`  ${line}`);
  console.log(`\ncolumns changed, per 5% band`);
  for (const line of bars(profile.cols, "cols")) console.log(`  ${line}`);

  const extent = (list, floor) => {
    const kept = list.filter((band) => band.share >= floor);
    if (kept.length === 0) return null;
    const first = kept[0].from;
    const last = kept[kept.length - 1].from;
    return { first, last: last + 1 / list.length, size: last - first + 1 / list.length };
  };
  const wornW = extent(profile.cols, 0.12);
  const wornH = extent(profile.rows, 0.12);

  console.log(`\n== Landing recommendation ==\n`);
  if (wornW && wornH) {
    console.log(
      `worn garment spans x ${(wornW.first * 100).toFixed(0)}%-${(wornW.last * 100).toFixed(0)}% ` +
        `(width ${(wornW.size * 100).toFixed(0)}%), ` +
        `y ${(wornH.first * 100).toFixed(0)}%-${(wornH.last * 100).toFixed(0)}% ` +
        `(centre ${(((wornH.first + wornH.last) / 2) * 100).toFixed(0)}% down)`,
    );
    const geo = geometry.get("tee-purple");
    const body = geo.body;
    const scale = wornW.size / body;
    console.log(
      `flat tee: to make its body panel cover ${(wornW.size * 100).toFixed(0)}% of the model width, ` +
        `the element must be ${(100 / body).toFixed(0)}% of the model width for the panel alone, ` +
        `so end scale = ${scale.toFixed(2)} (x model width).`,
    );
    console.log(
      `chest target = centre ${(((wornH.first + wornH.last) / 2) * 100).toFixed(0)}% down the model, ` +
        `landing rotation = ${(-geo.tilt).toFixed(1)}deg to cancel the photo's bake.`,
    );
  }
  console.log("");
}

if (MODE === "probe") await probe();
else if (MODE === "preview") await preview();
else if (MODE === "fit") await fit();
else await optimize();
