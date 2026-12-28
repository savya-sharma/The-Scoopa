// ============================================================================
// SCOOPA PRODUCTS — the two product families and their products.
// Used by the homepage Products chapter and the /products page.
// ============================================================================
// ⚠️ TEMPORARY DEMONSTRATION CONTENT.
// • The two families (Bulk / Milk-based) come from the client brief.
// • The flavour names are the ones already in the project's original data;
//   which flavour sits in which family is a placeholder: confirm the real
//   range with the client.
// • Descriptions are placeholder copy. No ingredient, nutrition or dietary
//   claim is made anywhere.
// • Packaging: a tall rectangular Scoopa box (taller than it is wide), drawn
//   in 3D by components/product/PackBox.js with the temporary wrapper artwork
//   (public/images/packaging/scoopa-wrapper.webp, from the approved reference via
//   scripts/extract-wrapper.mjs) on front and back, and printed-style product
//   panels on the sides, filled from the data below.
//
// Replacing with real packaging, per product (or for all, in PACK):
//   pack.art     front/back wrapper artwork { front, back } — image paths,
//                portrait, at the box's front proportions (0.62 : 1)
//   pack.band    show the editable bottom band over the art (false once the
//                real artwork carries its own product text)
//   pack.details the side panels (see PACK.details for the fields)
//   pack.image   a single packaging render instead of the 3D box
//   pack.sequence  optional 360° frames (array of image paths)
//
// The /products grid (ProductGrid.js) reads:
//   card         { bg, ink, glow }: the card's panel colour, the colour of
//                its big name and button (ink needs to read on bg), and the
//                light tint of the flavour that blooms behind the pack
//
// Each product's own page (/products/[slug], ProductExperience.js) also reads:
//   accent       the colour of its big flavour name (needs to read on cream)
//   editorial    optional { left: [lines], right: [lines] }: the two small
//                texts either side of the box. Default: the family and pack
//                size on the left, productPage.asideRight (content.js) on the
//                right. ⚠️ Don't state an origin, ingredient or certification
//                here until it is confirmed.
//   model        a GLB/GLTF box model:
//                { src: "/models/x.glb", scale, position: [x,y,z],
//                  rotation: [x,y,z], camera: { position, fov }, floorY }
//                See components/product/ProductModelViewer.js
// ============================================================================

export const categories = [
  {
    id: "bulk",
    name: "Bulk Ice Cream",
    short: "Bulk",
    // ⚠️ placeholder description
    description: "Generous packs made for sharing, serving and scooping again and again.",
    theme: { bg: "#FFE7A6", accent: "#FF7138" },
    badge: "BULK",
    // ⚠️ placeholder: the reference pack reads "4 Litres / Party Pack"; confirm sizes
    packSize: "4 L Party Pack",
  },
  {
    id: "milk",
    name: "Milk-Based Ice Cream",
    short: "Milk-based",
    // ⚠️ placeholder description
    description: "Creamy, milk-based favourites, ready for every happy moment.",
    theme: { bg: "#D9F0EA", accent: "#16A995" },
    badge: "MILK-BASED",
    // ⚠️ placeholder: pack size not yet supplied
    packSize: "Pack size TBC",
  },
];

// ---------------------------------------------------------------- packaging
// The box every product uses: proportions (taller than wide, like the
// reference pack) and the defaults for its wrapper and side panels.
// ⚠️ Every value marked "to be supplied" is a placeholder, shown as such on
// the pack: no ingredients, nutrition values or certifications are invented.
export const PACK = {
  // width : height : depth (the front face is 0.62 × 1)
  box: { w: 0.62, h: 1, d: 0.42 },
  art: { front: "/images/packaging/scoopa-wrapper.webp", back: "/images/packaging/scoopa-wrapper.webp" },
  band: true,
  details: {
    ingredients: null, // e.g. "Milk solids, sugar, …" — null shows "to be supplied"
    allergens: null,
    nutrition: null, // e.g. [["Energy", "— kcal"], …] per 100 g — null shows the empty table
    storage: null, // null shows "Storage instructions to be supplied"
    bestBefore: null,
    manufacturer: null,
  },
};
const NUTRITION_ROWS = ["Energy", "Protein", "Carbohydrate", "of which sugars", "Total fat", "of which saturates"];
export const nutritionRows = NUTRITION_ROWS;

// a product's full packaging: PACK defaults ← the product's own overrides
export function packFor(product) {
  const pk = product.pack || {};
  return {
    ...PACK,
    ...pk,
    art: { ...PACK.art, ...(pk.art || {}) },
    details: { ...PACK.details, ...(pk.details || {}) },
  };
}

const photo = (src, alt, w = 500, h = 500) => ({ src, width: w, height: h, alt: `${alt} (placeholder photo)` });

export const products = [
  // --------------------------------------------------------------- bulk
  {
    slug: "vanilla-bulk",
    card: { bg: "#FFD27A", ink: "#5E3410", glow: "#FFF4D2" },
    accent: "#E5531B",
    category: "bulk",
    name: "Vanilla",
    description: "The everyday classic, packed for sharing.",
    notes: ["Classic", "Smooth"],
    photo: photo("/images/flavours/flavour5.webp", "A bowl of vanilla ice cream"),
    pack: { image: null, sequence: null, colors: { body: "#FFF3D6", band: "#FFC928", ink: "#102D70" } },
    ingredients: ["vanilla", "star", "sprinkleYellow"],
    model: null,
  },
  {
    slug: "double-chocolate-bulk",
    card: { bg: "#C27A52", ink: "#3A1A0D", glow: "#F0C49A" },
    accent: "#6B3A26",
    category: "bulk",
    name: "Double Chocolate",
    description: "Deep cocoa colour for the chocolate lovers' table.",
    notes: ["Rich", "Cocoa"],
    photo: photo("/images/flavours/flavour4.webp", "A bowl of chocolate ice cream"),
    pack: { image: null, sequence: null, colors: { body: "#6B3A26", band: "#FFC928", ink: "#FFF8E9" } },
    ingredients: ["chocChip", "choco", "cookie"],
    model: null,
  },
  {
    slug: "butter-scotch-bulk",
    card: { bg: "#FF9A3D", ink: "#5A2709", glow: "#FFD58A" },
    accent: "#C9601A",
    category: "bulk",
    name: "Butter Scotch",
    description: "Golden and buttery, a favourite in every freezer.",
    notes: ["Buttery", "Golden"],
    photo: photo("/images/flavours/flavour2.webp", "A bowl of butterscotch ice cream"),
    pack: { image: null, sequence: null, colors: { body: "#FF9A4D", band: "#102D70", ink: "#102D70" } },
    ingredients: ["caramel", "drop", "waffle"],
    model: null,
  },
  {
    slug: "tutti-frutti-bulk",
    card: { bg: "#FF94BD", ink: "#6B1636", glow: "#FFE0EC" },
    accent: "#DB3C7C",
    category: "bulk",
    name: "Tutti Frutti",
    description: "Colourful bits in every scoop, made for celebrations.",
    notes: ["Colourful", "Fun"],
    photo: photo("/images/flavours/flavour8.webp", "A bowl of tutti frutti ice cream"),
    pack: { image: null, sequence: null, colors: { body: "#F65A9A", band: "#FFC928", ink: "#FFF8E9" } },
    ingredients: ["redJelly", "greenJelly", "sprinklePink"],
    model: null,
  },
  // --------------------------------------------------------- milk-based
  {
    slug: "alphonso-mango-milk",
    card: { bg: "#FFBE3B", ink: "#683707", glow: "#FFE79A" },
    accent: "#E06A0E",
    category: "milk",
    name: "Alphonso Mango",
    description: "Sunny mango colour in a creamy milk-based scoop.",
    notes: ["Fruity", "Sunny"],
    photo: photo("/images/flavours/flavour1.webp", "A bowl of mango ice cream"),
    pack: { image: null, sequence: null, colors: { body: "#FFC928", band: "#FF7138", ink: "#102D70" } },
    ingredients: ["mango", "star", "sprinkleOrange"],
    model: null,
  },
  {
    slug: "kesar-pista-milk",
    card: { bg: "#A3D9B5", ink: "#12493A", glow: "#E3F6DF" },
    accent: "#12806F",
    category: "milk",
    name: "Kesar Pista",
    description: "A much-loved classic with a pistachio-green touch.",
    notes: ["Nutty", "Fragrant"],
    photo: photo("/images/flavours/flavour3.webp", "A bowl of pistachio ice cream", 429, 429),
    pack: { image: null, sequence: null, colors: { body: "#9FDCC9", band: "#16A995", ink: "#102D70" } },
    ingredients: ["pistachio", "greenJelly", "sprinkleTeal"],
    model: null,
  },
  {
    slug: "rajbhog-milk",
    card: { bg: "#F5B45E", ink: "#64290C", glow: "#FFE2A8" },
    accent: "#C2410C",
    category: "milk",
    name: "Rajbhog",
    description: "Rich, festive and golden, a celebration in a box.",
    notes: ["Festive", "Rich"],
    photo: photo("/images/flavours/flavour6.webp", "A bowl of saffron-coloured ice cream"),
    pack: { image: null, sequence: null, colors: { body: "#FFE08A", band: "#F65A9A", ink: "#102D70" } },
    ingredients: ["pistachio", "star", "sprinkleYellow"],
    model: null,
  },
  {
    slug: "strawberry-vanilla-milk",
    card: { bg: "#FFB0C6", ink: "#741C3B", glow: "#FFE6EE" },
    accent: "#D93A78",
    category: "milk",
    name: "Strawberry & Vanilla",
    description: "Pink and cream swirled together, sweet and simple.",
    notes: ["Sweet", "Swirly"],
    photo: photo("/images/flavours/flavour7.webp", "A bowl of strawberry and vanilla ice cream"),
    pack: { image: null, sequence: null, colors: { body: "#FFB8D2", band: "#F65A9A", ink: "#102D70" } },
    ingredients: ["strawberry", "heart", "sprinklePink"],
    model: null,
  },
];

export const categoryById = (id) => categories.find((c) => c.id === id);
export const productBySlug = (slug) => products.find((p) => p.slug === slug);
export const productsIn = (id) => products.filter((p) => p.category === id);
