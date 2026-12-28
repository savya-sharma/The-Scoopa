# The Scoopa

The website for Scoopa, an ice cream brand by NAV.

Built with Next.js, GSAP, Lenis, Three.js and Tailwind CSS.

## Run it locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Build

```bash
npm run build
npm start
```

## Project structure

```
src/
  app/          routes, layout, fonts and styles (app/styles/, imported by globals.css)
  components/   core (app shell), layout, sections (homepage chapters), product,
                mascot (the 3D Scoopa mascots), map (3D terrain), ui (shared pieces)
  hooks/        React hooks
  lib/          GSAP setup, motion helpers, shared state and utilities
  data/         all copy and content
public/         images/ (site images by kind), fonts/, terrain/, textures/
scripts/        one-off asset builders
```

Imports use the `@/` alias for `src/` (e.g. `import { gsap } from "@/lib/gsap"`).
Config files (`next.config.mjs`, `postcss.config.mjs`, `jsconfig.json`) stay at the root.

Where each thing lives, and how to swap in real assets: [ASSET-MAP.md](ASSET-MAP.md).
