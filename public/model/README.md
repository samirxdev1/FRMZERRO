# `/public/model` — asset spec

The pinned hero ("Dress the Model") stacks transparent garment layers on top of a
single base image. **Every file here must share one canvas**, so a layer is simply
`absolute inset-0` and lands on the body with zero manual positioning.

## Canvas

| Property     | Value                                       |
| ------------ | ------------------------------------------- |
| Size         | **1200 × 1600 px** (3:4 portrait)           |
| Format       | PNG (WebP/AVIF are fine too), transparent   |
| Colour space | sRGB, exported at 2× for retina             |
| Alignment    | Same camera, same pose, same crop every time |

## What ships today (placeholders)

Flat SVG stand-ins on the exact same `0 0 1200 1600` viewBox, so the whole
animation runs before the photography exists:

| File                    | Layer                                   |
| ----------------------- | --------------------------------------- |
| `base.svg`              | the model, plain tank + simple pants    |
| `tee-bone.svg`          | oversized tee                           |
| `hoodie-graphite.svg`   | pullover hoodie                         |
| `jersey-slate.svg`      | jersey-style tee                        |
| `jeans-indigo.svg`      | straight jeans                          |
| `cap-bone.svg`          | six-panel cap                           |

## Producing the real assets

1. **Shoot or render the model once.** Straight-on, front-facing, arms relaxed at
   the sides, framed so the whole body fits inside a 3:4 crop with a little headroom.
   Keep the light and the camera locked for the whole session — layers are cut from
   this same frame.
2. **Base pass.** Export the model in the plain base outfit (black fitted tank +
   simple pants). No shadow baked in — the floor shadow is drawn in the UI.
3. **Garment passes.** For each outfit, shoot the model wearing it. Then mask the
   garment against the *same* reference frame and export it on the identical
   1200 × 1600 canvas — the garment must sit exactly where it does on the body.
   Transparent everywhere the garment is not.
4. **Verify.** Drop a garment PNG into a 1200 × 1600 artboard over `base.png`; it
   should land without nudging.
5. **Optimise.** Export WebP (or AVIF). Keep the pixel dimensions; let Next.js
   handle the responsive sizes.

## Switching to the PNGs

One line each in `lib/outfits.ts`:

```ts
// before
src: "/model/tee-bone.svg"
// after
src: "/model/tee-bone.png"
```

`MODEL_BASE` points at `base.svg`; change it to `/model/base.png` when the base
render is ready. Nothing else in the codebase needs to change.
