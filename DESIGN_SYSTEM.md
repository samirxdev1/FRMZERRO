# FRMZERO — Design System

The single source of truth for the FRMZERO (premium Indian streetwear) web experience.
Everything in the codebase must trace back to a token defined here. If a value is
missing, **add it here first**, then use it.

---

## A. Brand feel

Modern, clean, premium and confident streetwear. The product is T-shirts that feel
alive, so motion is a first-class material — never decoration.

Principles:

- **Whitespace over ornament.** Let the type and the product breathe.
- **Strong typography, restrained color.** Black and white carry almost everything.
- **One accent, used sparingly.** Red is a scalpel, not a paint bucket.
- **Motion with purpose.** Every animation does one of three jobs: reveal content,
  guide the eye, or confirm a user action.
- **Confident, not loud.** No bounce, no wobble, no shimmer.

---

## B. Color tokens

Raw tokens live as CSS variables in `app/globals.css` (`:root`) and are mapped into
the Tailwind theme via `@theme inline`.

| Token        | Value                     | Tailwind utility(s)        | Purpose                          |
| ------------ | ------------------------- | -------------------------- | -------------------------------- |
| `--ink`      | `#000000`                 | `text-ink` `bg-ink`        | Primary dark, main text on light |
| `--paper`    | `#FFFFFF`                 | `text-paper` `bg-paper`    | Primary light surface            |
| `--ink-soft` | `#2E2A39`                 | `text-ink-soft`            | Secondary text                   |
| `--muted`    | `rgba(0,0,0,0.6)`         | `text-muted` `bg-muted`    | De-emphasized text               |
| `--line`     | `rgba(0,0,0,0.1)`         | `border-line` `bg-line`    | Hairline borders / dividers      |
| `--accent`   | `#CE0000`                 | `text-accent` `bg-accent`  | Sale tags, cart badge, highlights|
| `--surface`  | `#F5F5F5`                 | `bg-surface`               | Very light neutral tint behind product photography |
| `--ink-raised`| `#111111`                | `bg-ink-raised`            | Raised surface on dark (colour-spotlight stage) |

Rules:

- **No purple or blue gradients.** No gradient washes at all except very subtle
  black-to-black scrims (e.g. the drawer backdrop).
- **No extra colors.** If it is not in the table above, it does not ship.
- **One accent per screen area.** Never two red elements competing in the same
  viewport region.
- **Header exception.** The header is the single allowed case of two accents: the
  `Sale` link (primary-nav cluster) and the cart badge (utility cluster) sit in
  two separate clusters. No third accent may appear anywhere in the header.
- **On dark surfaces** (e.g. the hero), `--muted` is replaced by `--paper` at 70%
  opacity — this is a value of an existing token, not a new color. **70% is the
  floor for text**: lower opacities drop below the WCAG AA 4.5:1 contrast ratio.
- **Accent only on light surfaces.** `--accent` (#CE0000) reaches only 3.6:1 on
  `--ink`, below WCAG AA. So while the header is transparent over the dark hero,
  the `Sale` link borrows `--paper`; it takes the accent the moment the bar turns
  solid white. The cart badge stays compliant because it is white on accent (5.8:1).
- **Surface states** may transition `background-color` / `color` (e.g. the navbar
  going solid on scroll) using the tokens in §E. This never triggers layout.
- **Product imagery is exempt.** Photographs and product artwork (e.g. the model
  renders in `/public/model`, garment fills) carry real-world colours. The
  `colorHex` on an outfit is product data for the **swatch** only — it is never
  used for UI chrome, type, or surfaces. UI stays inside the table above.
- **`--surface` is a photographic backdrop.** It is the only tinted neutral: it
  carries product shots (the card image area) and never carries text or chrome.

---

## C. Typography

**Poppins only** (loaded with `next/font/google`, weights 400 / 500 / 600 / 700).
Exposed as `--font-poppins` and mapped to `--font-sans`.

| Role     | Token / utility   | Size                                   | Weight | Line-height | Tracking |
| -------- | ----------------- | -------------------------------------- | ------ | ----------- | -------- |
| Display  | `text-display`    | `clamp(48px, 7vw, 72px)`               | 600    | 1.02        | 0.02em   |
| H1       | `text-h1`         | `36px`                                 | 600    | 1.15        | 0.02em   |
| H2       | `text-h2`         | `28px`                                 | 500    | 1.2         | 0.02em   |
| H3       | `text-h3`         | `22px`                                 | 500    | 1.3         | 0.02em   |
| Body     | `text-body`       | `16px`                                 | 400    | 1.7         | 0        |
| Small    | `text-small`      | `14px`                                 | 400    | 1.5         | 0        |
| Nav link | `text-nav`        | `13px` (14px ≥1024px)                  | 500    | 1           | 0.08em   |
| Micro    | `text-micro`      | `11px`                                 | 600    | 1           | 0        |
| Badge    | `text-badge`      | `12px`                                 | 600    | 1           | 0.08em   |

Rules:

- Headings: weight **500–600**, tracking **0.02em**.
- Body: weight **400**.
- Nav links: **uppercase**, 13–14px, tracking **0.08em**.
- Never fake a font — no `font-family: Impact` fallbacks for "streetwear" flavor.
- No orphan words in headings (keep the last line ≥ 2 words; adjust copy or width).

---

## D. Spacing, radius & layout

**Spacing** follows Tailwind's 4/8px scale (`--spacing: 0.25rem` ⇒ `p-1 = 4px`,
`p-2 = 8px`, `p-4 = 16px`, `p-8 = 32px`, `p-12 = 48px`, `p-16 = 64px`, …).
Prefer the scale; avoid arbitrary pixel values.

**Layout**

| Token               | Value   | Utility        |
| ------------------- | ------- | -------------- |
| `--container-content` | `1440px` | `max-w-content` |

Section horizontal padding:

- Mobile: **16px** (`px-4`)
- Tablet (`md`, ≥768px): **32px** (`md:px-8`)
- Desktop (`lg`, ≥1024px): **48px** (`lg:px-12`)

Combined helper: `mx-auto w-full max-w-content px-4 md:px-8 lg:px-12`.

**Radius**

| Token           | Value    | Utility        | Use                          |
| --------------- | -------- | -------------- | ---------------------------- |
| `--radius-btn`  | `8px`    | `rounded-btn`  | Buttons, inputs              |
| `--radius-media`| `12px`   | `rounded-media`| Media / image containers     |
| `--radius-pill` | `9999px` | `rounded-pill` | Pills, badges                |

**Depth:** no heavy shadows. Separate surfaces with **1px** (`border-line`) borders.

---

## E. Motion rules

The most important section. Motion is defined once in `lib/motion.ts` and reused.

### Allowed animated properties

Animate **`transform`** and **`opacity`** only, plus **`clip-path`** for reveals.
**Never** animate `width`, `height`, `top`, `left`, or other layout properties.

The one non-layout exception is **`background-color` / `color`** for surface state
changes (e.g. the navbar going solid on scroll). These must use the duration and
easing tokens below and must never cause reflow.

### Easing tokens

| Token          | Value                   | Use                        |
| -------------- | ----------------------- | -------------------------- |
| `easeOutExpo`  | `[0.16, 1, 0.3, 1]`     | Entrances / reveals        |
| `easeInOut`    | `[0.65, 0, 0.35, 1]`    | State transitions          |

### Duration tokens

| Token          | Value  | Use                                  |
| -------------- | ------ | ------------------------------------ |
| `duration.fast`| `0.2s` | Hover / tap feedback                 |
| `duration.base`| `0.4s` | Standard transitions                 |
| `duration.slow`| `0.8s` | Large reveals (hero, drawer)         |
| `duration.intro`| `2.4s`| Total intro sequence budget          |

### Stagger

Between sibling items: **0.06–0.1s** (`stagger.tight = 0.06`, `base = 0.08`, `loose = 0.1`).

### Scroll-driven timelines

Long-form, scroll-linked sequences (the "Dress the Model" pin) use **progress
fractions**, not seconds. They are defined once in `lib/motion.ts` and consumed
through `buildTimeline(total)` — never hand-rolled in components.

**One master timeline.** `buildTimeline(total)` gives every outfit `i` the
segment `[i/total, (i+1)/total]` of the pinned range and splits that segment into
five phases, in absolute track progress:

| Phase      | Fraction of the segment | What happens                                                        |
| ---------- | ----------------------- | ------------------------------------------------------------------- |
| **EXIT**   | `0.00 – 0.30`           | "Taking it off": the previous flat tee fades back in on top of the worn shirt, that look fades out underneath, then the tee travels off to the right. Skipped for outfit 0. |
| **BEAT**   | `0.30 – 0.34`           | Only `base.png` — a short pause so the change reads.                 |
| **ENTER**  | `0.34 – 0.64`           | The new flat tee flies in from the left, in a near-straight line at chest height, and squeezes onto the measured shirt box. |
| **WEAR**   | `0.64 – 0.82`           | Hand-off: this outfit's look fades in **under** the tee, the tee then fades out on top of it, and the body micro-settles. No flash, no bare frame. |
| **HOLD**   | `0.82 – 1.00`           | Fully worn and static, so the info panel can be read.                |

Every layer value is a keyframed `useTransform(progress, inputArray, outputArray,
{ ease })` produced by the `track()` reducer — multi-point keyframes with a
per-segment easing **function** (`easeOutExpo` for ENTER, `easeInOut` for the
squeeze and for EXIT, identity elsewhere). Progress is never divided by hand
inside a render: it exists only as one `MotionValue` read by `useTrack`.

`SCROLL_PER_OUTFIT` (`lib/constants.ts`) is how much scroll one outfit is worth,
in `svh`. The pinned track is therefore
`outfits.length * SCROLL_PER_OUTFIT + 100svh` — CSS paints that from
`--scroll-per-outfit` (440, or 520 from `lg`) `× --pin-outfits` (set by the
component), so one wheel notch only nudges the timeline. ENTER is `0.30 × 520svh`,
which is why lengthening the track does **not** change how fast the tee flies in.

| Token                     | Value    | Meaning                                                        |
| ------------------------- | -------- | -------------------------------------------------------------- |
| `SCROLL_PER_OUTFIT`       | `440` / `520` | Scroll per outfit, `svh` — mobile / desktop.              |
| `SCROLL_TIMELINE.spring`  | `stiffness 60, damping 22, mass 0.6, restDelta 0.0001` | Smoothing applied to `scrollYProgress`; **all** transforms read from the smoothed value. |
| `SCROLL_TIMELINE.exitAt`  | `0.90`   | Info fades / model scales down from 90% of the pin.            |
| `SCROLL_TIMELINE.hintFadeAt` | `0.05` | The scroll hint is gone after the first scroll.                |
| `SCROLL_TIMELINE.exitScale` | `0.96` | Model settles into the hand-off.                              |
| `TEE_MOTION.enterRotate`  | `-10deg` | A new tee always enters from the **left**, tipped back this far. |
| `TEE_MOTION.exitRotate`   | `+10deg` | …and the old tee always leaves to the **right** at the mirror angle. |
| `TEE_MOTION.skew`         | `6deg`   | Fabric skew in motion — negated on the way in, positive on the way out. |
| `TEE_MOTION.flatScale`    | `1.25`   | Entry / exit size, as a multiple of the **landing** scales: the flat shot. |
| `TEE_MOTION.squeezeAt`    | `0.60`   | The X/Y squeeze opens here and runs to the end of ENTER.       |
| `TEE_MOTION.rotateAt`     | `0.85`   | Rotation has settled to `0` by this point in ENTER.            |
| `TEE_MOTION.arc`          | `0.012`  | The whole of the mid-flight lift, as a share of the model height; well inside the `0.03` ceiling, so the tee never crosses the face. |
| `TEE_MOTION.enterFade`    | `0.10`   | Opacity ramps 0→1 over the first 10% of ENTER.                 |
| `TEE_MOTION.wearScale`    | `0.97`   | The tee shrinks by this while dissolving into the look.        |
| `TEE_MOTION.lookIn`       | `0.45`   | WEAR: the look fades in underneath over the first 45% of the phase, while the tee is still opaque. |
| `TEE_MOTION.wearOut`      | `0.35`   | WEAR: the tee fades `1 → 0` from here to the end of the phase. |
| `TEE_MOTION.exitIn`       | `0.12`   | EXIT: the outgoing tee fades back in at the target over the first 12%. |
| `TEE_MOTION.exitLookOut`  | `[0.10, 0.35]` | EXIT: the look fades out underneath across this window.   |
| `TEE_MOTION.exitTravelStart` | `0.30` | EXIT: the tee holds the target until here, then travels right — 70% of the phase, so the exit is as readable as the enter. |
| `TEE_MOTION.exitFade`     | `0.10`   | EXIT: opacity reaches 0 over the last 10% of the travel, once the tee is off-screen. |
| `TEE_MOTION.settleScale`  | `1.012`  | Body micro-settle across each WEAR: an extra stack scale.      |
| `TEE_MOTION.settleY`      | `3px`    | …and a 3px drop. No bounce, no spring.                         |
| `shirt-targets.json`      | see file | The measured landing box per colour — `cx`, `cy` (centre) and `w`, `h` (size, sleeves included) as fractions of the 3:4 canvas, produced by `node scripts/measure-shirt.mjs`. |

The landing box and the fly distances are measured in **px** (`ResizeObserver` on
the model frame) and handed to `buildTeeTracks` as `TeeGeometry`; a `useTransform`
output never carries a `vw` or `%` string. The tee is laid out at the trimmed
shot's own pixel size and scaled **per axis**
(`landScaleX = w × modelWidth / teeNaturalWidth`,
`landScaleY = h × modelHeight / teeNaturalHeight`), because the flat shot is wider
than tall and the worn shirt is taller than wide.

The layer order is `base.png` → every `look` → every flying tee, so a tee is
always **above** the worn look. During WEAR the look therefore rises beneath the
tee and the tee then dissolves on top of it; during EXIT the tee comes back on top
and the look drops away beneath it. There is never a frame without a shirt.

The last look is not replaced, so nothing exits after it: its look stays at
opacity 1 and its tee simply never reappears. Because every value is keyframed on
the one progress value, scrolling up replays the whole sequence exactly in
reverse — no state, no timers, no CSS transitions.

### Purpose

Every animation must **reveal**, **guide the eye**, or **give feedback**.
No bounce or spring wobble on UI chrome. The only continuous loops allowed are the
showcase effects: the per-card idle float (§E "Component reveals & hover") and the
brand logo marquee — both pause off-screen and under reduced motion.

### Reuse & tokens

All shared variants live in `lib/motion.ts` (`fadeIn`, `fadeUp`, `maskUp`, `navContainer`,
`navItem`, `drawerContainer`, `drawerItem`, …). **No inline magic numbers** for
easing/duration in components.

### Component reveals & hover

The product grid and the brand marquee reuse named tokens from `lib/motion.ts`:

| Token                  | Value         | Use                                                    |
| ---------------------- | ------------- | ------------------------------------------------------ |
| `cardReveal`           | `opacity 0→1, y 32→0` | Grid card entrance; ease-out-expo, `stagger.base`. |
| `maskReveal`           | `clip-path inset(0 0 100% 0)→inset(0)` | The image-area wipe, nested inside a card. |
| `cardContainer`        | `staggerChildren 0.08` | The grid's scroll-reveal parent (`whileInView`, `once`, `margin -80px`). |
| `hoverTilt.max`        | `6deg`        | Card tee tilt toward the pointer (rotateX/rotateY).    |
| `hoverTilt.perspective`| `800px`       | Perspective on the tilt wrapper.                       |
| `hoverTilt.spring`     | `stiffness 150, damping 18, mass 0.4` | The tilt's `useSpring`.                    |
| `cardFloat`            | `y 0→-6→0`, `5s`, `easeInOut`, repeat | Idle tee float; delay is per card index so cards never sync. |
| `MARQUEE.speed`        | `60px/s`      | Base marquee travel.                                   |
| `MARQUEE.velocityFactor` | `2`         | Extra travel at full scroll velocity ⇒ a `3×` ceiling. |
| `MARQUEE.velocityReference` | `1200px/s` | Scroll velocity that reaches the ceiling.           |
| `MARQUEE.spring`       | `stiffness 300, damping 40, mass 0.6` | Scroll-velocity smoothing.            |
| `MARQUEE.height`       | `96px`        | Strip height; logos `28–36px`, `64px` gaps.            |

### Add to cart, cart UI & colour spotlight

The shared `useAddToCart()` flow and the cart surfaces read their values from
these `lib/motion.ts` tokens — never from inline numbers.

| Token                  | Value         | Use                                                    |
| ---------------------- | ------------- | ------------------------------------------------------ |
| `ADD_TO_CART_SPEED`    | `1`           | One multiplier for the whole add-to-cart body. Every duration below is already scaled by it — set `1.25` for 25% slower. Geometry never scales. |
| `ADD_TO_CART`          | `press .18`, `pickup .27`, `flight {min 1.1, max 1.7, perPx 1/900}`, `land .15`, `settle .25`, `badge .35`, `nudge 3px`, `settleFade .4`, `addedMs 2000`, `reducedAdding .4`; `pressScale 1.04`, `pressLift 6px`, `pickupRotate -4°`, `pickupScale 1.06`, `arc {60,120,0.12}`, `rotate {-14°, -6°}`, `fadeAt .88` | The five-phase add-to-cart choreography (press → pick up → flight → land → settle). `addToCartTimings(m)` resolves the numbers; `flightDuration(distance)` gives the flight time. Dev-only `?slowmo=3` multiplies the durations. |
| `NAVBAR_PIN_RELEASE_MS`| `1500`        | How long the navbar stays pinned after a flight lands, ms. |
| `drawerSlide`          | `x 100%→0`, `0.6s`, ease-out-expo | The mini-cart drawer.                     |
| `rowEnter`             | `opacity 0→1, y 24→0`; `exit` `opacity→0, x 24` | One cart row / the spotlight detail column arriving — and the cart page's remove. |
| `summaryEnter`         | `opacity 0→1, x 24→0`  | The cart summary arriving once the rows have landed.   |
| `numberRoll`           | `0.5s`, ease-out-expo | Masked number roll for quantities and totals. |
| `countSpring`          | `duration 0.5s, bounce 0` | The counting price/total numbers (`useSpring` + `useTransform`). |
| `shake`                | `x [0,-6,6,-4,4,0]`, `0.35s` | The size-check shake.                     |
| `badgePulse`           | `scale [1, 1.25, 1]`, `0.35s`, ease-out-expo, icon nudge `y 0→-3px→0` | The cart badge (and icon nudge) on landing. |
| `CART_FEEDBACK.toastMs`| `5000`        | The cart page's undo toast lifetime.                   |
| `CART_FEEDBACK.highlightMs` | `1200`   | How long a just-added line stays outlined (the 1px `--accent` ring). |
| `SPOTLIGHT.slide`      | `0.18`        | Colour-change travel, as a share of the stage width.   |
| `SPOTLIGHT.wordShift`  | `0.1`         | Outlined colour word parallax against the tee, as a share. |
| `SPOTLIGHT.colourDuration` | `0.6s`    | Colour-change duration (clip-path wipe).               |
| `SPOTLIGHT.reducedDuration` | `0.3s`   | Reduced-motion colour crossfade.                       |
| `SPOTLIGHT.rotate`     | `-4deg … 4deg`| Scroll-linked tee rotation band.                       |
| `SPOTLIGHT.drift`      | `24px`        | Scroll-linked vertical drift.                          |
| `SPOTLIGHT.spring`     | `stiffness 120, damping 24, mass 0.5` | Smoothing for the scroll-linked values.   |
| `spotlightTee`         | `enter` left / `exit` right (+ `clip-path` inset); reversed for an earlier colour | The tee through a colour change; `AnimatePresence` reads `custom`. |
| `spotlightWord`        | crossfade + opposite parallax (`wordShift`) | The huge outlined colour name.              |
| `spotlightFade`        | plain crossfade, `reducedDuration` | The reduced-motion colour change.    |

`useTiltOnPointer(max)` wraps `hoverTilt` into a reusable pointer-tilt hook —
the same tilt the product cards use, now shared with the colour spotlight.

### Lookbook (horizontal pinned strip)

The lookbook joins `OUTFITS` (`lib/outfits.ts`) with `PRODUCTS` by slug and shows
one card per look. From `lg` the section pins and the track is scrubbed by scroll
progress; phones, tablets and reduced motion fall back to a native snap scroller.
Every value below is a `LOOKBOOK.*` record in `lib/motion.ts`.

| Token                       | Value      | Meaning                                                     |
| --------------------------- | ---------- | ----------------------------------------------------------- |
| `LOOKBOOK.offset`           | `["start start", "end end"]` | The `useScroll` offset the pin spans.      |
| `LOOKBOOK.spring`           | `stiffness 70, damping 24, mass 0.6` | Smoothing on the scrub progress.  |
| `LOOKBOOK.gap`              | `24px`     | Gap between track items.                                    |
| `LOOKBOOK.cardWidth`        | `400px`    | Desktop card width.                                         |
| `LOOKBOOK.headerWidth`      | `460px`    | Desktop header block — the first item in the strip.         |
| `LOOKBOOK.edge`             | `48px`     | Track leading / trailing padding (matches `lg:px-12`).      |
| `LOOKBOOK.panelRatio`       | `3 / 4`    | The card's image panel ratio.                               |
| `LOOKBOOK.parallax`         | `0.06`     | Card image drift, as a share of the card width (opposite to the track). |
| `LOOKBOOK.parallaxSpan`     | `0.3`      | Progress units either side of a card's centre the drift spans. |
| `LOOKBOOK.focusScale` / `restScale` | `1` / `0.96` | The card nearest the viewport centre, and its neighbours. |
| `LOOKBOOK.focusOpacity` / `restOpacity` | `1` / `0.7` | The same cards' opacity.         |
| `LOOKBOOK.hoverScale`       | `1.04`     | Card image zoom, `(hover: hover)` only, over `duration.slow`. |
| `LOOKBOOK.stagger`          | `0.08s`    | Card reveal stagger on first view.                          |
| `LOOKBOOK.snapCardVw`       | `78vw`     | Phone / tablet snap-scroller card width.                    |
| `LOOKBOOK.focusScrollMs`    | `0`        | Keyboard focus scroll to an off-screen card (`0` = instant). |
| `lookbookHeader`            | `y 115%→0`, `duration.slow`, ease-out-expo | The header's masked slide-up. |
| `useMediaQuery(query)` / `useIsDesktop()` | — | `matchMedia` as an external store (server snapshot `false`), the breakpoint the pin starts at. |

### Product detail page (gallery, tabs, sticky bar)

`/products/[slug]` renders one product at a time. The gallery stage, the
information tabs and the mobile bar all take their geometry and timings from the
`PRODUCT.*` and `GALLERY.*` records in `lib/motion.ts` — no component carries its
own pixel or percentage.

| Token                          | Value      | Meaning                                              |
| ------------------------------ | ---------- | ----------------------------------------------------- |
| `PRODUCT.stickyTop`            | `96px`     | The details column sticks below the 72px navbar.       |
| `PRODUCT.stageRatio`           | `4 / 5`    | The gallery stage ratio.                               |
| `PRODUCT.thumb` / `thumbGap`   | `64px` / `12px` | Desktop thumbnail rail box and gap.                |
| `PRODUCT.zoomScale`            | `1.8`      | Hover zoom on the stage, `(hover: hover)` only.         |
| `PRODUCT.zoomSpring`           | `stiffness 150, damping 22, mass 0.4` | The zoom + pan follow.        |
| `PRODUCT.panelOffset` / `panelDuration` | `12px` / `0.4s` | Tab panel slide + fade.        |
| `PRODUCT.indicatorDuration`    | `0.2s`     | The `layoutId` tab underline's slide.                  |
| `PRODUCT.barDuration`          | `0.4s`     | The sticky mobile bar's slide.                         |
| `PRODUCT.stagger`              | `0.08s`    | Breadcrumb / details reveal stagger.                   |
| `tabPanel` / `tabPanelReduced` | `opacity 0→1, y 12→0` / plain fade | The tab panel. Panels share one grid cell, so switching never changes the column height. |
| `stickyBar`                    | `y 100%→0`, `0.4s`, ease-out-expo | The mobile add-to-cart bar.  |
| `GALLERY.slide`                | `0.08`     | Wipe travel, as a share of the stage width.            |
| `GALLERY.swapDuration`         | `0.6s`     | The view-change wipe duration.                         |
| `GALLERY.printFocus` / `printZoom` | `50% 34%` / `2.2` | The print-detail crop's focus point and zoom. |
| `GALLERY.containPadding`       | `11%`      | The `object-contain` flat shot's inset.                |
| `GALLERY.shadowOpacity` / `shadowHoverOpacity` | `0.12` / `0.18` | The floor shadow at rest and under the pointer. |
| `GALLERY.shadowBottom` / `shadowHeight` / `shadowWidth` / `shadowHoverScaleX` | `9%` / `20px` / `46%` / `0.86` | The floor shadow's box, and its narrowing on hover. |
| `GALLERY.velocityFactor` / `dragThreshold` / `dragElastic` | `0.15` / `0.2` / `0.18` | The phone carousel: projected swipe from release velocity, the share of the stage a swipe must pass, and its rubber-band. |
| `gallerySlide` / `galleryFade` | direction-aware `clip-path` inset + `slide` shift / plain crossfade | The stage wipe; `AnimatePresence` reads `custom` (the direction), so an earlier view reverses it. |

### Reduced motion

Use `useReducedMotion()`. When it returns `true`, drop to simple opacity fades
(≈ `duration.fast`) and disable transforms/clip-path reveals.

### Pointer capability

- Hover effects apply only under `@media (hover: hover)` — implemented via Tailwind's
  `hover:` (which is already hover-capable gated) and explicit `motion-safe` usage.
- Touch devices get **tap feedback**: `whileTap={{ scale: 0.97 }}`.

---

## F. Components & interaction rules

**Buttons**

| Variant   | Rest                                    | Hover                                   | Focus                        | Active / Disabled           |
| --------- | --------------------------------------- | --------------------------------------- | ---------------------------- | --------------------------- |
| Primary   | `bg-ink text-paper`                     | `bg-ink-soft`                           | 2px ink ring, 2px offset     | `scale 0.97` / `opacity 50%`|
| Secondary | transparent, `border border-ink text-ink`| `bg-ink text-paper`                    | 2px ink ring, 2px offset     | `scale 0.97` / `opacity 50%`|

- Radius: `rounded-btn` (8px). Height ≥ 44px (min tap target).
- **Link underline animation:** underline grows from left (`scaleX 0 → 1`, `transform-origin: left`).

**Focus**

- `:focus-visible` ring: **2px `--ink`** with **2px offset** (`focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2`).

**Tap targets**

- Minimum **44 × 44px** for every interactive element.

---

## G. Quality rules ("no AI slop" checklist)

- No emojis in the UI.
- No lorem ipsum — write realistic streetwear copy.
- No generic stock-gradient blobs, no glassmorphism everywhere.
- No centered-everything layouts; no cards with random shadows.
- Consistent alignment to the grid and consistent spacing.
- No orphan words in headings.
- Every interactive element has **hover, focus, active and disabled** states.
- Semantic HTML, proper ARIA labels, keyboard accessible.
- Every color, spacing and motion value comes from a token in this file.

---

## H. File & folder conventions

```
/app
  globals.css            # CSS variable tokens + @theme mapping + base layer
  layout.tsx             # Poppins, metadata, <html>/<body> shell
  page.tsx               # composes IntroLoader + Navbar + sections
  cart/page.tsx          # the /cart route
  products/[slug]/
    page.tsx             # product detail — data, JSON-LD + generateMetadata
    not-found.tsx        # the in-segment product 404
/components
  IntroLoader.tsx        # session-scoped intro overlay
  Navbar.tsx             # responsive, scroll-aware navigation
  Footer.tsx             # global footer: newsletter, link columns, legal row
  DressTheModel.tsx      # pinned scroll-driven "outfit" section
  GarmentLayer.tsx       # one garment layer (fly-in / hold / fade-out)
  OutfitInfo.tsx         # per-outfit info block (desktop + mobile)
  FeaturedProducts.tsx   # product grid after the pin
  ProductCard.tsx        # one product card (image, badge, wishlist, quick add)
  BrandMarquee.tsx       # seamless, scroll-reactive brand logo strip
  ColourSpotlight.tsx    # scroll-linked colour spotlight stage
  Lookbook.tsx           # pinned horizontal lookbook strip
  CartPage.tsx           # the /cart composition
  MiniCart.tsx           # the mini-cart drawer
  CartFlights.tsx        # the add-to-cart flight layer
  Toaster.tsx            # toast host (undo, checkout demo)
  FreeShippingBar.tsx    # free-shipping progress bar
  CartEmptyState.tsx     # the empty-cart view
  product/
    ProductDetail.tsx    # the client shell for /products/[slug]
    ProductGallery.tsx   # the 3-view stage (flat / worn / print)
    ProductInfo.tsx      # details column: colour, size, qty, tabs
  ui/                    # Button, Badge, Price, Swatch, SizeSelector,
                         # QuantityStepper, AddToCartLabel, CountUp, LineLoader
  brand-logos/           # the placeholder wordmark SVGs, one per partner
/lib
  motion.ts              # easing, duration, stagger tokens, variants + scroll hooks
  constants.ts           # nav links, brand data, shipping rules
  content.ts             # all UI copy (nav, product, cart, footer)
  outfits.ts             # Outfit type, the looks, formatPrice
  products.ts            # Product type, the catalogue + slug/sibling/related helpers
  brands.ts              # Brand type + the marquee logo list
  cart.ts                # cart store (zustand) + totals/hydration helpers
  use-add-to-cart.ts     # the one staged add-to-cart timeline
  use-modal.ts           # scroll lock, focus trap, Escape, focus restore
/public
  model/                 # base.svg + garment layers + README (asset spec)
/DESIGN_SYSTEM.md        # this file
```

Naming: components `PascalCase.tsx`; utilities/variants/hooks `camelCase`; CSS custom
properties `--kebab-case`.
