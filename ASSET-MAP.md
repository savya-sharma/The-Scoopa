# Scoopa — where things live

**Pages:** Home (`/`, the seven chapters), Products (`/products`), About
(`/about`), Enquiry (`/enquiry`). The navigation links to these four pages
only; the homepage chapters are not navigation items.

**Homepage chapters:** Hero (the logo) → Our Story → Products & Flavours →
Manufacturing Setup → Jamshedpur (3D terrain) → Scoopa by NAV → Enquiry →
footer.

All copy and placeholder content lives in `data/`, so approved client
material replaces it without touching components.

## ⚠️ Demonstration content (replace before launch)

Nothing below is a verified fact about Scoopa, NAV or the plant.

| What | Where | Notes |
|---|---|---|
| Section copy | `data/content.js` | Every chapter and page |
| Products | `data/products.js` | Two families from the brief (**Bulk**, **Milk-based**). Flavour names come from the project's original data; which flavour sits in which family is a placeholder |
| Packaging | `data/products.js` → `PACK`, `pack` | Tall Scoopa box (0.62 : 1 : 0.42) drawn in CSS 3D (`components/product/PackBox.js`). Front/back: `public/packaging/scoopa-wrapper.webp`, straightened from the reference render by `scripts/extract-wrapper.mjs` (low resolution: replace with production art). Sides: product panel + ingredients/nutrition/storage, all "to be supplied" until real data |
| Product photos | `data/products.js` → `photo` | Stock-style bowl photos already in the project, shown in the box's window |
| Manufacturing | `data/content.js` → `manufacturing` | An **illustrative** process; the page says so. Photos show schematic line drawings until supplied |
| Jamshedpur | `data/content.js` → `location` | Plant marked **planned / not yet operational**; the marker shows the **city**, labelled "Illustrative marker" |
| NAV logo | `parentBrand.navLogo` | `null` = typographic "NAV" placeholder |
| Contact, socials | `data/site.js` | Empty fields are hidden / shown as "soon" |

## Swapping in real assets

**Packaging renders** (per product, `data/products.js`):
```js
pack: { image: { src: "/products/vanilla-bulk.webp", width: 1200, height: 1200 }, sequence: null, colors: {…} }
```
Optional 360° turn: `sequence: ["/products/vanilla/000.webp", …]`.

**3D models (GLB/GLTF, square packs)** — put files in `public/models/`:
```js
model: { src: "/models/vanilla-bulk.glb", scale: 1, position: [0, -0.9, 0], rotation: [0, 0, 0],
         camera: { position: [0, 0.4, 4.2], fov: 32 }, floorY: -1 }
```
`components/product/ProductModelViewer.js` loads it lazily, keeps the image
visible while loading and falls back to it on error. Models, renders and the
drawn box all fill the same square slot and follow the same turn angle, so
nothing needs re-laying out. Compress models first (e.g.
`gltf-transform optimize in.glb out.glb --compress draco --texture-compress webp`).

**Photos** — replace `src: null` with `{ src, width, height, alt }`
(all photos go through `components/ui/Photo.js`).

**Verified plant location** — the 3D marker uses the city centre
(`terrainPlaces.jamshedpur` in `data/map/terrain.js`, from
`scripts/build-terrain.mjs`). Change the coordinates there (and rerun the
script), then update `location.markerNote` and the "Illustrative marker" label.

## The two signature pieces

**Hero logo** — `components/sections/Hero.js` + `logoRenderer.js`: the real
wordmark drawn by a small WebGL shader that moves each letter with a smooth
field (letters rise and bounce in, breathe, lift towards the pointer, jiggle
on click). Letter centres are in `LETTERS` (fractions of the logo's width): if
the logo artwork changes, re-measure them. Fallback: the plain image.

**Jamshedpur terrain**: `components/sections/Location.js` +
`components/map/terrainScene.js` (Three.js, loaded only near the chapter).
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

Posts to `app/api/enquiry/route.js`, which forwards valid enquiries to the
webhook in `ENQUIRY_WEBHOOK_URL` (see `.env.example`). Until that is set, the
visitor is told plainly that the message was **not** delivered.

## Code map

| Folder | Holds |
|---|---|
| `app/` | `layout.js` (shell), `page.js` (home), `products/`, `about/`, `enquiry/`, `api/enquiry/`, `fonts.js`, `styles/` |
| `components/core/` | `Loader` (first load only), `TransitionLayer` + `TransitionProvider` + `TransitionLink` (every navigation), `SmoothScroll` (Lenis), `SiteNav` |
| `components/sections/` | One file per chapter, plus `ProductGrid`, `EnquiryForm`, `logoRenderer` |
| `components/product/` | `ProductModelViewer`, `ProductScene` (R3F), `ModelFallback`, `PackBox`, `ProductCarousel`, `useSpin` |
| `components/map/` | `terrainScene` (the 3D map) |
| `components/ui/` | `Reveal`, `Photo`, `Sticker`, `IngredientArt`, `ProcessArt`, `Magnetic`, `Eyebrow`, `Icons` |
| `lib/` | `motion.js` (eases, durations, reusable animations), `useGsap.js`, `gsap.js`, `drips.js`, `appState.js`, `enquiry.js` |
| `data/` | All content; `map/` holds generated map data |

Design tokens: `app/styles/tokens.css` (palette, the four typefaces and
their roles, type scale, `--section-pad`, `--content-max`). Motion values:
`lib/motion.js`.

## Unused files kept in `public/`

`products/web/ice_cream.webp` (another brand's box), `images/pd-img2–4.webp`
(foreign-language overlay text), the PNG originals in `background-img/`,
`flavours/web/`, `stickers/`, `ingredients/`, and illustrations no longer
shown. Safe to delete once you have your own copies.
