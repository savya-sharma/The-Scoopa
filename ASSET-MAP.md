# Scoopa — where things live

**Pages:** Home (`/`, the seven chapters), Products (`/products`), About
(`/about`), Enquiry (`/enquiry`). The navigation links to these four pages
only; the homepage chapters are not navigation items.

**Homepage chapters:** Hero (the logo and the mascot crowd) → Our Story → Products & Flavours →
Manufacturing Setup → Jamshedpur (3D terrain) → Scoopa by NAV → Enquiry →
footer.

All copy and placeholder content lives in `src/data/`, so approved client
material replaces it without touching components.

## ⚠️ Demonstration content (replace before launch)

Nothing below is a verified fact about Scoopa, NAV or the plant.

| What | Where | Notes |
|---|---|---|
| Section copy | `src/data/content.js` | Every chapter and page |
| Products | `src/data/products.js` | Two families from the brief (**Bulk**, **Milk-based**). Flavour names come from the project's original data; which flavour sits in which family is a placeholder |
| Packaging | `src/data/products.js` → `PACK`, `pack` | Tall Scoopa box (0.62 : 1 : 0.42) drawn in CSS 3D (`src/components/product/PackBox.js`). Front/back: `public/images/packaging/scoopa-wrapper.webp`, straightened from the reference render by `scripts/extract-wrapper.mjs` (low resolution: replace with production art). Sides: product panel + ingredients/nutrition/storage, all "to be supplied" until real data |
| Product photos | `src/data/products.js` → `photo` | Stock-style bowl photos already in the project, shown in the box's window |
| Manufacturing | `src/data/content.js` → `manufacturing` | An **illustrative** process; the page says so. Photos show schematic line drawings until supplied |
| Jamshedpur | `src/data/content.js` → `location` | Plant marked **planned / not yet operational**; the marker shows the **city**, labelled "Illustrative marker" |
| NAV logo | `parentBrand.navLogo` | `null` = typographic "NAV" placeholder |
| Contact, socials | `src/data/site.js` | Empty fields are hidden / shown as "soon" |

## Swapping in real assets

**Packaging renders** (per product, `src/data/products.js`):
```js
pack: { image: { src: "/products/vanilla-bulk.webp", width: 1200, height: 1200 }, sequence: null, colors: {…} }
```
Optional 360° turn: `sequence: ["/products/vanilla/000.webp", …]`.

**3D models (GLB/GLTF, square packs)** — put files in `public/models/`:
```js
model: { src: "/models/vanilla-bulk.glb", scale: 1, position: [0, -0.9, 0], rotation: [0, 0, 0],
         camera: { position: [0, 0.4, 4.2], fov: 32 }, floorY: -1 }
```
`src/components/product/ProductModelViewer.js` loads it lazily, keeps the image
visible while loading and falls back to it on error. Models, renders and the
drawn box all fill the same square slot and follow the same turn angle, so
nothing needs re-laying out. Compress models first (e.g.
`gltf-transform optimize in.glb out.glb --compress draco --texture-compress webp`).

**Photos** — replace `src: null` with `{ src, width, height, alt }`
(all photos go through `src/components/ui/Photo.js`).

**Verified plant location** — the 3D marker uses the city centre
(`terrainPlaces.jamshedpur` in `src/data/map/terrain.js`, from
`scripts/build-terrain.mjs`). Change the coordinates there (and rerun the
script), then update `location.markerNote` and the "Illustrative marker" label.

## The signature pieces

**Opening screen** — `src/components/sections/ScoopHero.js`: "Welcome to the
sunny side", a painted summer landscape. The landscape is a Three.js scene
with an orthographic camera (`src/components/hero/summerScene.js`) on two
canvases, so the headline sits inside it: behind, the sky, sun, clouds and
hazy far ridges; in front, the village hill, the meadow and its gravel path,
a fence, two trees, grass and wildflowers, all moving in the wind (shaders,
no image files). GSAP still drives the entrance, the cursor parallax and the
scroll; the scene follows the layer wrappers in `ScoopHero.js`. Without
WebGL a painted CSS still stands in. The characters and small lives are
original Lottie animations in `public/lottie/` — `birds.json`,
`bee.json`, `bluebird.json`, `smoke.json` — played by `src/components/ui/LottiePlayer.js` (lottie-web,
light SVG player, loaded after the page paints). Their art and animation are
written in code, so edit them there and rebuild:
```
npm run lottie
```
Each file has a `loop` marker (entrance ends, seamless loop begins) and a
`still` marker (the pose shown with reduced motion). The output is standard
Lottie JSON, so After Effects or LottieFiles can open it too, but a rebuild
overwrites hand edits.

**Mascots** — `src/components/mascot/`: the 3D Scoopa mascot, built from a signed
distance field (`model/`), with blinks, waves and a "Hello!" bubble
(`mascotAnimations.js`). `ScoopaCrowd` puts eight of them around the logo
in the chapter right after the opening screen (`MascotHero.js`, popping in
as it scrolls into view), six in photo flavour skins (`model/photoFlavour.js`, textures in
`public/textures/`); `ScoopaMascot` is the single one in the Joy chapter,
wearing every flavour swirled together (`model/flavourMix.js`). Without WebGL
both show still pictures of the same mascots (`public/images/mascot/`):
re-render them if the mascots change.

**Jamshedpur terrain**: `src/components/sections/Location.js` +
`src/components/map/terrainScene.js` (Three.js, loaded only near the chapter).
3D from the first frame: India as terrain from an aerial camera, then
Jharkhand, then down to Jamshedpur, all on scroll and identical in both
directions. Two elevation layers share one coordinate system, vertical scale
and shader: `public/terrain/india.webp` (whole country) and
`public/terrain/region.webp` (Jharkhand in detail, fading in as the camera
descends). Built by:
```
node scripts/build-terrain.mjs <DataMeet india-composite.geojson> <DataMeet states.geojson> <Overpass rivers.json>
```
Camera keyframes are `K` in `terrainScene.js`. Phones, no WebGL2 and reduced
motion get `public/terrain/jamshedpur-still.webp` (a render of the finished
view: regenerate it if the scene changes). The map credits (AWS Terrain Tiles,
DataMeet CC BY 4.0, OpenStreetMap ODbL) are required; keep `location.mapCredit`.

## Enquiry form

Posts to `src/app/api/enquiry/route.js`, which forwards valid enquiries to the
webhook in `ENQUIRY_WEBHOOK_URL` (see `.env.example`). Until that is set, the
visitor is told plainly that the message was **not** delivered.

## Code map

| Folder | Holds |
|---|---|
| `src/app/` | `layout.js` (shell), `page.js` (home), `products/`, `about/`, `enquiry/`, `api/enquiry/`, `fonts.js`, `globals.css` |
| `src/app/styles/` | `tokens.css`, `base.css`, `tailwind.css` (Tailwind theme), then `core/`, `ui/`, `sections/`, `layout/`: one file per component group, imported in cascade order by `globals.css` |
| `src/components/core/` | `Loader` (first load only), `TransitionLayer` + `TransitionProvider` + `TransitionLink` (every navigation), `SmoothScroll` (Lenis), `SiteNav` |
| `src/components/layout/` | `Footer`, `FooterBounce`, `PageHeader` |
| `src/components/sections/` | One file per chapter, plus `ProductGrid` and `EnquiryForm` |
| `src/components/product/` | `ProductCarousel`, `ProductExperience` (product page), `ProductFlight`, `PackBox`, `ProductModelViewer`, `ProductScene` (R3F), `ModelFallback` |
| `src/components/mascot/` | `ScoopaMascot`, `ScoopaCrowd`, `mascotAnimations`; `model/` builds the 3D mascot |
| `src/components/map/` | `terrainScene` (the 3D map) |
| `src/components/ui/` | `LottiePlayer`, `Reveal`, `Photo`, `Sticker`, `IngredientArt`, `ProcessArt`, `RadialBurst`, `Magnetic`, `Eyebrow`, `Icons` |
| `src/hooks/` | `useGsap` (GSAP context bound to a component), `useSpin` (drag-to-turn) |
| `src/lib/` | `gsap.js` (plugins), `motion.js` (eases, durations, reusable animations), `appState.js`, `productFlight.js`, `prewarm.js`, `enquiry.js`, `webgl.js` |
| `src/data/` | All content; `map/` holds generated map data |
| `public/images/` | Site images by kind: `backgrounds/`, `flavours/`, `illustrations/`, `ingredients/`, `logo/`, `mascot/`, `packaging/`, `photos/`, `stickers/` |
| `public/` (other) | `lottie/` (the opening screen's animations), `fonts/`, `terrain/` (map data), `textures/` (mascot flavour skins), `logo.svg` (favicon) |
| `scripts/` | Asset builders: `build-lottie.mjs` (the Lottie animations, no extra packages), `build-terrain.mjs`, `extract-wrapper.mjs` (these two need `sharp`: `npm i -D sharp`) |

Design tokens: `src/app/styles/tokens.css` (palette, the four typefaces and
their roles, type scale, `--section-pad`, `--content-max`). Motion values:
`src/lib/motion.js`.

## Styling: hand-written CSS + Tailwind

The site's styles are hand-written CSS in `src/app/styles/` (BEM-style class
names, one file per component group). Tailwind CSS v4 is set up alongside
for new work: its utilities use the same tokens (`bg-navy`, `text-cream`,
`font-display`, `rounded-pill`, `ease-pop`, `tablet:`/`desktop:`; see
`src/app/styles/tailwind.css`). The site's CSS sits in the `components`
cascade layer and Tailwind's utilities in `utilities`, so a utility class
always wins over a component rule. No Tailwind preflight reset is loaded:
`base.css` is the reset.
