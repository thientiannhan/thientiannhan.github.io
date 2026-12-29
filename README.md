# Huỳnh Thiện Nhân (Tian) — Interactive 3D Logistics & AI Portfolio

Live site: **[https://thientiannhan.github.io/](https://thientiannhan.github.io/)**

<p align="center">
  <a href="https://thientiannhan.github.io/">
    <img src="./docs/media/portfolio-preview.gif" alt="Interactive 3D Logistics & AI Portfolio — 8s Scroll Preview" width="100%" />
  </a>
  <br />
  <sub>
    8-second real scroll preview (reach-stacker &rarr; 3D truck sweep &rarr; gantry transfer onto ULCV) &middot;
    <a href="https://thientiannhan.github.io/">Open live interactive portfolio &nearr;</a> &middot;
    <a href="./docs/media/portfolio-preview.mp4">30 fps HD clip (8s, silent MP4)</a>
  </sub>
</p>

A bilingual (`EN` / `VI`, English default) scrollytelling portfolio following a single freight container (`TIAN-2026`) across an unbroken six-phase 3D journey — from yard stack to reach-stacker swivel, highway turn, ship-to-shore gantry load, ocean voyage, and cloud-to-cargo-jet reveal into **About**, **Wefy AI Workflow**, and **five public-safe case studies**.

## Highlights

- **Continuous 6-Phase 3D Voyage:** Single persistent Three.js PBR canvas with GLSL ocean/cloud shaders and 6 optimized procedural `.glb` models (`hero-container`, `semi-truck-cab`, `semi-truck-trailer`, `reach-stacker`, `container-ship`, `cargo-jet`).
- **Graceful Multi-Tier Rendering:** Automatic HTML5 Canvas 2D fallback (`?engine=2d` or WebGL context loss) and a static `prefers-reduced-motion` view backed by a licensed twilight port photograph.
- **Scroll Architecture:** Smooth scrolling powered by Lenis and a unified `requestAnimationFrame` timeline (`evaluateVoyage(p)`) with zero React scroll `setState`.
- **Bilingual Editorial Craft:** Full English and Vietnamese copy across navigation, chapters, Wefy AI Workflow overview, dialogs, and five case studies (`eFMS Freight ERP`, `Wefy AI Assistant`, `Tianlane Delivery OS`, `AI-Center & Harness²`, and `Logistics Ecosystem Integration`).

## Tech Stack

- **UI & Build:** React 19, TypeScript, Vite 6
- **3D & Motion:** Three.js (`GLTFLoader`, custom GLSL shaders), Lenis, GSAP
- **Icons & Type:** Lucide React, Be Vietnam Pro, Cormorant Garamond, JetBrains Mono

## Local Development

```bash
npm ci
npm run dev
```

## Production Build & Preview

```bash
npx tsc --noEmit && npm run build
npm run preview
```

## Regenerating Procedural 3D Models

All 6 `.glb` models are exported from original procedural Three.js factories in `src/3d-item/models/*.js`:

```bash
node scripts/export-3d-models.mjs
```

## Project Structure

- `src/App.tsx` — Thin root shell wiring language state, navigation, voyage canvas/overlay, finale section, and dialogs.
- `src/components/` — TopNav, VoyageCanvas, VoyageOverlay, FinaleSection, WefyWorkflowSection, and native `<dialog>` modals.
- `src/data/` — Owner profile (`profile.ts`) and bilingual copy deck, case studies, and media credits (`content.ts`).
- `src/engine/` — Pure scroll timeline (`voyageTimeline.ts`), Lenis coordinator (`useVoyageScroll.ts`), and Canvas 2D fallback (`Voyage2DScene.ts`).
- `src/three/` — Three.js scene controller, GLB loader/overrides, shaders, textures, and procedural baselines.
- `src/3d-item/` — Original procedural Three.js model sources and specs (ISC license).
- `public/assets/` — Optimized `.glb` models, sanitized case visuals, portraits, avatars, and `gantry-sunset.jpg`.
- `docs/ASSET_LICENSES.md` — Attribution and license details for every bundled media asset.

## Deployment

Pushes to `main` build and deploy automatically to GitHub Pages via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).

## License

Source code is licensed under the [MIT License](LICENSE). Personal portraits, illustrations, brand icons, and CC-licensed photography carry separate rights noted in [`LICENSE`](LICENSE) and [`docs/ASSET_LICENSES.md`](docs/ASSET_LICENSES.md).
