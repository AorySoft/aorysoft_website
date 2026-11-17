# Hold-to-blast hero (inspired by trionn.com)

Status: **v1 implemented** on `feat/hold-to-blast-hero` (`three@0.187.0` approved 2026-11-15). Code: `src/components/hero/blast/`.

**v2 (2026-11-15), reference layout requested by the owner:**
- Full-bleed hero under a transparent nav (`.shell-wide`). Headline and mono CTAs top-left, the A centred, and a bottom rail: scroll cue, blast cue, studio card + lead.
- Nav: logo left, then "Let's talk" + "Menu" pills. Links live in the Menu panel at every width. `--nav-h` is 5rem from lg up.
- "Touch the lines" shipped: `hero/ropes/` has wave-equation ropes. A swipe across one plucks it, flashes it and throws sparks. Physics is tested in `ropePhysics.test.ts`.
- The blast cue is a `[data-blast-trigger]` button in the rail. BlastHero sets `data-blast-ready` on the section to reveal it.

v1 deviations from the plan below:
- **Desktop only:** fine pointer, no touch long-press. Mobile keeps the SVG sculpture, avoiding GPU cost and scroll conflicts. Long-press is a follow-up.
- **Mark sways (±0.32 rad) instead of spinning 360°,** so the A never shows its mirrored back and the signal lines stay aligned.
- **No hover-flash or drag-rotate yet.** Sound and "touch the lines" are still phase 2.
- **Keyboard parity:** the "Hold to break it apart" hint is a button (pointer hold, or hold Space/Enter).
- **Measured:** the three.js chunk is 144 KB gz. It loads lazily and isn't referenced by the homepage HTML.

## 1. What trionn.com actually does (from their production bundle)

Reverse-read from `/_next/static/chunks/04srvx…js` (their `TrionnSymbol` component, used on the hero and the 404).

| Piece | How it's built |
|---|---|
| Renderer | `three` `WebGLRenderer` (antialias, pixelRatio capped at 1.5, ACES filmic tone mapping, exposure 1.1), bg `#0C0C0C`, full viewport (`h-dvh`). |
| Logo | Their SVG path strings → `THREE.Shape` → `ExtrudeGeometry({ depth: .42, bevelSize: .006, bevelThickness: .008 })`. Each extruded glyph is then **split into shards by grouping triangles by face normal** (rounded to 0.1). Every shard becomes its own mesh, so the logo can fly apart. |
| Material | `MeshPhysicalMaterial`: metalness 1, roughness .08, clearcoat 1, transmission .35, ior 2.4, opacity .88, `envMap` from a `WebGLCubeRenderTarget` (dark chrome look). Plus faint `EdgesGeometry` line overlays. |
| Lighting | About 8 cool directional lights, plus 3 **orange/red point lights** (`#ff3300`, `#ff2200`, `#ff5500`) orbiting on sin/cos paths. That's the warm rim glow on the chrome. |
| Idle | Slow auto-rotate on Y, eased tilt toward the pointer (`0.22 * mouse`), drag to rotate. Raycast hover gives a shard a brief "flash" (env intensity and transmission bump) plus a beep. |
| **Hold to blast** | **Left** button (`button === 0`), not right-click. Holding on a link or button is ignored. Right-click only gets `contextmenu` prevented on the canvas. A per-frame state machine runs: |
| 0–0.5 s | **Earthquake.** `vibrateAmt = 1`. The listed DOM elements (`nav`, tagline, CTAs) get `translate(sin(phase)*2.5px, cos(1.3*phase)*1.5px)` with `phase += 1.1` each frame. Shards jitter by the same amount. A rumble sound plays. |
| ≥ 0.5 s | **Blast.** `clickBurst` ramps 0→1 (+0.02/frame). Each shard moves along its precomputed `explodeDir * 5.5 * (burst - delay)` and spins on a random axis. The DOM elements switch to a wobblier `perspective(600px) translate + rotateX/Y/Z` drift (up to 25°). Explode and whoosh sounds play. |
| Release | `clickBurst` decays (−0.025/frame) so the shards fly back together. DOM eases back over 0.6–0.7 s with `cubic-bezier(.25,.46,.45,.94)`. A "join" sound plays if it had fully exploded. |
| Intro | `introAmt` starts at 1 and decays ×0.975 per frame, so the logo **assembles from the exploded state** on page load. |
| "Touch the lines" | A 2D canvas overlay (as a `CanvasTexture`) draws 3 quadratic curves from the screen edges into the logo center, with travelling pulses. When the pointer comes within 14 px of a curve: spark particles and a spark sound. |
| Copy cue | "hold to 💥 blast" / "Dare ⚡ to touch the lines." shown bottom-center, md+ only. |
| A11y | Respects `prefers-reduced-motion` (slower rotation). Sound is opt-in through a site sound toggle. |

## 2. What we build (AorySoft version, not a clone)

Same *mechanic*, our identity: the **AorySoft A** (`markGeometry.ts`, 2 paths) extruded in our blue→cyan gradient on our black canvas. We do **not** copy trionn's copy, colours, sounds or layout.

- Chrome-blue physical material tinted from `MARK_STOPS`, with **cyan (`signal` #06b6d4) and deep-blue orbiting point lights** instead of their orange.
- Hero copy, CTAs and the service nodes stay as they are. The 3D A replaces the SVG `HeroSculpture` on capable devices.
- Hint: "Hold to break it apart", in our voice and shown only with a fine pointer.

### Shard count
Our A has only 2 paths. Normal-grouping alone gives about 6–8 shards per stroke, which is too few for a satisfying blast. Add a step that **slices each stroke into 3–4 bands along Y before extruding** (clip the shape polygon at fixed y-values). That gives about 40–60 shards.

## 3. Architecture

```
src/components/hero/blast/
  BlastHero.tsx          client wrapper: lazy-loads the scene, falls back to HeroSculpture (≤120 lines)
  createScene.ts         renderer, camera, lights, env map, resize, dispose (≤250)
  shards.ts              MARK_PATHS → sliced shapes → extrude → normal-split shards + explodeDir (≤200)
  blastState.ts          PURE per-frame state machine: hold → quake → burst → reassemble (≤150)
  quakeDom.ts            applies quake/wobble transforms to [data-quake] elements (≤80)
  blastState.test.ts     timing thresholds, decay, release-before-0.5s, reduced-motion
  shards.test.ts         shard count > N, every explodeDir normalized, centroid ≈ origin
  BlastHero.test.tsx     fallback renders when WebGL / fine pointer missing
```

- **State machine is pure** (`step(state, dtSeconds, input) → state`). Use real `dt`, not `1/60`, so 120 Hz screens don't blast twice as fast (a bug in trionn's version). This is the part we test.
- **DOM quake target:** mark the elements with `data-quake` (nav, h1, lead, actions) instead of hard-coded ids. Transforms are written in rAF only, using `transform` only (no layout).
- **Input:** `pointerdown` with `button === 0` on the hero section only, not `window`. Ignore `a, button, [data-no-blast]`. Also support **touch long-press** (`pointerType === "touch"`, `touch-action: none` on the canvas only). Release on `pointerup`, `pointercancel` and `blur`.
- **Right-click option:** the user asked about the right button. Trionn uses left. Recommend **left-hold + touch long-press**. Right-button hold is easy to add (`button === 2` plus `contextmenu` preventDefault on the hero), but it hijacks the browser menu and is undiscoverable, so we won't ship it by default.
- **Keyboard parity:** a visually-minimal "Break it" toggle button (Space/Enter hold) so the effect is reachable without a mouse.

## 4. Performance & safety gates

- `next/dynamic(() => import("./blast/BlastScene"), { ssr: false })`, loaded after `requestIdleCallback`. SSR and LCP stay the current SVG hero, so no CLS and no LCP regression.
- Import from `three` with named imports only (tree-shaken, about 130 KB gz). **No** postprocessing, GSAP or Lenis.
- Fallback to the existing `HeroSculpture` when: `prefers-reduced-motion`, no WebGL2, `navigator.hardwareConcurrency <= 4` on mobile, or `saveData`.
- Pause the render loop via `IntersectionObserver` plus `visibilitychange`. On unmount, dispose geometries, materials, the render target and the renderer.
- DPR cap 1.5. Env map: tiny procedural cube (6 gradient faces), with no HDR download.
- Sound: **out of scope for v1** (needs a site sound toggle and assets). Leave `onPhase(phase)` hooks for it.
- CSP: WebGL needs nothing new. Verify `worker-src`/`blob:` isn't needed by `three` (it isn't for this usage).

## 5. Steps

1. **Approve** adding `three` and `@types/three` (exact pinned versions).
2. `blastState.ts` + tests (TDD: hold < 0.5 s quakes only; ≥ 0.5 s bursts; release decays to 0; dt-independence).
3. `shards.ts` + tests (slice → extrude → split; deterministic seeded random for `explodeDir`/spin).
4. `createScene.ts`: lights, material, env, camera framing per breakpoint (mirror the existing hero art box).
5. `quakeDom.ts` + `data-quake` attributes in `HeroSection.tsx`.
6. `BlastHero.tsx`: capability detection, lazy load, fallback. Swap it in for `<HeroSculpture>`.
7. Intro assemble (start at burst = 1, ease to 0 once the scene is ready).
8. Phase 2 (optional): "touch the lines". Reuse our existing signal lines to the 4 service nodes and add a spark on pointer proximity.
9. Verify: `npm run lint && npm run typecheck && npm run test && npm run build`. Lighthouse mobile/desktop before vs after (LCP, TBT within ±5%). Manual test on Chrome, Safari, Firefox, iOS long-press, and reduced-motion.

## 6. Risks

- **Bundle and TBT:** mitigated by idle lazy-load and fallback. Measure in step 9.
- **Motion sickness:** the quake shakes page text. Cap the amplitude (≤ 3 px), never auto-trigger it, and disable it under reduced-motion.
- **Mobile scroll conflict** with long-press: only arm after 250 ms without movement > 8 px.
- **Brand distance:** keep our own colour, copy and mark so it reads as AorySoft, not a trionn copy.
