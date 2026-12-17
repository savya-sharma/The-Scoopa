// ============================================================================
// SCOOPA — section copy for the seven homepage chapters and the pages.
// ============================================================================
// ⚠️ EVERYTHING HERE IS TEMPORARY DEMONSTRATION COPY. Replace with
// client-approved text. Nothing here is a verified fact about Scoopa, NAV or
// the planned plant.
//
//   label      the small editorial label above a heading (used sparingly)
//   heading    the main heading · accent: an optional handwritten line
//   Photos:    { src, width, height, alt } — `src: null` shows a designed
//              placeholder frame with `placeholder` as its caption
// ============================================================================

export const hero = {
  byline: "Scoopa · an ice cream brand by NAV",
  // the headline: "A little SCOOP of happiness." (the accent word is pink, underlined)
  title: { before: "A little", accent: "scoop", after: "of happiness." },
  tagline: "Scoop. Smile. Repeat.",
  scrollLabel: "Scroll to discover Scoopa",
  // the illustrated scene (components/hero/HeroScene.js)
  sceneLabel: "Two friends, Tomi and Bea, carry in a giant Scoopa tub. A scoop of strawberry ice cream pops out of it and floats above them.",
  scoopLabel: "The floating scoop: tap it to make it bounce",
  tomiLabel: "Tomi: tap to say hello",
  beaLabel: "Bea: tap to say hello",
  // floating pills: x, y in scene units (viewBox 1200 × 620); mx, my on phones;
  // phone: false hides one on phones; depth: how much it drifts with the pointer
  labels: [
    { text: "Made for sharing", tone: "pink", x: 228, y: 300, mx: 470, my: 112, r: -6, depth: 0.7 },
    { text: "Good mood only", tone: "teal", x: 982, y: 330, mx: 806, my: 176, r: 5, depth: 0.45 },
    { text: "Extra sprinkles, please", tone: "yellow", x: 850, y: 160, r: -3, depth: 0.9, phone: false },
  ],
};

// the ribbon between the hero and the story (components/sections/RibbonMarquee.js):
// the lines running along it, in order (they loop)
export const ribbonMarquee = ["Scoop. Smile. Repeat.", "Good vibes included", "Made for little happy moments", "Let's make life a little sweeter", "Share a little happiness"];

// chapter 2 on the home page (components/sections/Joy.js): the belief,
// read in on scroll. Parts run in order; a part with a tag gets a little
// orange label pinned to its word. "break" ends a line on wide screens.
export const joy = {
  label: "A bit about us",
  parts: [
    "We believe every scoop should bring a little joy.",
    { break: true },
    "That's why we create a world of delightful ",
    { text: "flavours,", tag: "Flavours to fall for" },
    " where every",
    { break: true },
    " bite brings a reason to smile. From timeless favourites to playful",
    { break: true },
    " ",
    { text: "combinations,", tag: "From classics to playful treats" },
    " Scoopa makes every little moment sweeter.",
    { break: true },
    "Because life is better with a ",
    { text: "scoop", tag: "Scoop. Smile. Repeat." },
    " in hand.",
  ],
  sticker: { src: "/illustrators/stickers/web/stick1.webp", width: 396, height: 400 },
  cta: { label: "More", href: "/about" },
};

export const story = {
  label: "The Scoopa story",
  heading: "More than ice cream.",
  accent: "A little world of joy.",
  text: "Every scoop brings a little colour, a little happiness and something worth sharing. That's the spirit behind Scoopa.",
  cta: { label: "About Scoopa", href: "/about" },
  photos: {
    // ⚠️ placeholder lifestyle photography (existing project images)
    primary: { src: "/images/pd-img1.webp", width: 417, height: 539, alt: "Friends holding up cups of ice cream (placeholder photo)" },
    secondary: { src: "/background-img/web/bgimg.webp", width: 1407, height: 792, alt: "A close-up of creamy ice cream (placeholder photo)" },
  },
  stickers: ["GOOD MOOD ONLY", "SCOOP. SMILE. REPEAT."],
  character: { src: "/illustrators/web/scoopa-runner.webp", width: 816, height: 900 },
};

export const productsSection = {
  label: "Made for every scoop",
  heading: "Two families. One happy box.",
  text: "Every Scoopa flavour, in our signature Scoopa boxes. Pick one to take a closer look.",
  disclaimer: "Demonstration range · final products, packs and photography to follow",
  carouselLabel: "Scoopa products",
  previous: "Previous product",
  next: "Next product",
  dragHint: "Drag",
  keyboardHint: "Scoopa boxes: drag, or use the left and right arrow keys. Enter opens the flavour in front.",
  viewAll: "View all products",
  openHint: "Open {name}",
  announce: "{name}, {category}, {index} of {total}",
};

export const manufacturing = {
  label: "Behind the process",
  heading: "Where every scoop takes shape.",
  text: "Every great scoop begins long before it reaches the spoon. Here's an outline of the journey from ingredients to a sealed Scoopa box.",
  // keep visible: this describes a typical process, not a running plant
  disclaimer: "Illustrative process · details to be confirmed",
  hero: { src: null, width: 2100, height: 900, alt: "", placeholder: "Production photography · to be supplied" },
  steps: [
    { title: "Ingredients", text: "Received, checked and measured for each recipe." },
    { title: "Mixing", text: "Blended and processed to the right texture." },
    { title: "Quality", text: "Every batch looked at closely before moving on." },
    { title: "Packing", text: "Filled and sealed in Scoopa boxes." },
  ],
  detail: { src: null, width: 1200, height: 900, alt: "", placeholder: "Packaging line · photo to be supplied" },
};

export const location = {
  label: "Our roots",
  heading: "Rooted in Jamshedpur.",
  text: "Scoopa's first manufacturing plant is planned for Jamshedpur, in the eastern Indian state of Jharkhand, where the Subarnarekha and Kharkai rivers meet.",
  status: "Planned · first manufacturing plant",
  statusNote: "Not yet operational",
  // the marker marks the city, not a site: keep this visible
  markerNote: "Illustrative marker: shows the city of Jamshedpur, not the plant's location.",
  steps: [
    { key: "india", label: "India", caption: "It starts in India…" },
    { key: "east", label: "Eastern India", caption: "…heading east…" },
    { key: "state", label: "Jharkhand", caption: "…to the hills and rivers of Jharkhand." },
    { key: "city", label: "Jamshedpur", caption: "Jamshedpur: home of our first planned plant." },
  ],
  placeLabels: { state: "Jharkhand", city: "Jamshedpur", capital: "Ranchi", river: "Subarnarekha" },
  photo: { src: null, width: 1200, height: 900, alt: "", placeholder: "Jamshedpur photography · to be supplied" },
  // REQUIRED attributions for the map data
  mapCredit: "Elevation: AWS Terrain Tiles (open data). Boundaries: DataMeet (CC BY 4.0), India as per Survey of India. Rivers: © OpenStreetMap contributors (ODbL). Vertical scale exaggerated.",
  mapLabel: "3D terrain map of Jharkhand in eastern India, focusing on the city of Jamshedpur",
};

export const parentBrand = {
  label: "Part of NAV",
  heading: "Part of something bigger.",
  text: "Scoopa is part of NAV, a wider vision bringing distinctive brands and ideas to life.",
  // ⚠️ the NAV mark is a TYPOGRAPHIC PLACEHOLDER. Supply { src, width, height }.
  navLogo: null,
  navWordmark: "NAV",
  parentRole: "Parent organisation",
  childRole: "An ice cream brand by NAV",
};

export const enquiry = {
  label: "Let's connect",
  heading: "Let's start something good.",
  text: "Have a question, an idea or an opportunity to explore? Tell us a little about it and we'll be in touch.",
  form: {
    legend: "Send us an enquiry",
    fields: {
      name: { label: "Your name", error: "Please tell us your name." },
      email: { label: "Email address", error: "Please enter a valid email address." },
      company: { label: "Company / Organisation", optional: "optional" },
      type: { label: "What's it about?", error: "Please choose what your enquiry is about." },
      message: { label: "Your message", error: "Please write a short message (at least 10 characters)." },
    },
    // ⚠️ placeholder options
    types: ["Bulk ice cream", "Milk-based ice cream", "Partnership", "Something else"],
    submit: "Send enquiry",
    sending: "Sending…",
    success: { title: "Thank you!", text: "Your enquiry is on its way. We'll be in touch soon." },
    error: { title: "That didn't send.", text: "Something went wrong on our side. Please try again in a moment.", retry: "Try again" },
    notConfigured: { title: "Not sent yet.", text: "Our enquiry inbox isn't connected yet, so this message couldn't be delivered. Please check back soon.", retry: "Back to the form" },
    privacy: "We'll only use your details to reply to your enquiry.",
  },
};

// A product's own page (/products/[slug], ProductExperience.js). The
// flavour name, description, notes and pack come from data/products.js.
export const productPage = {
  back: "All flavours",
  scroll: "Scroll",
  // the small text right of the box, unless the product sets editorial.right
  // (⚠️ no origin is stated until one is confirmed)
  asideRight: ["A Scoopa flavour", "by NAV"],
  infoLabel: "About this flavour",
  notesLabel: "Flavour notes",
  facts: { family: "Family", pack: "Pack size", notes: "Flavour notes", brand: "Brand" },
  brandValue: "Scoopa, a brand by NAV",
  photoCaption: "Placeholder photography",
  packHeading: "On the pack",
  packText: "Full pack details will appear here once they are confirmed.",
  labels: { ingredients: "Ingredients", allergens: "Allergens", nutrition: "Nutrition · per 100 g", storage: "Storage" },
  tbs: "To be supplied",
  enquire: { label: "Enquire about this flavour", href: "/enquiry" },
  disclaimer: "Concept packaging and placeholder details · final product information to follow",
  more: "More flavours",
  previous: "Previous flavour",
  next: "Next flavour",
};

// The separate pages
export const pagesCopy = {
  products: {
    label: "Products",
    heading: "Our products.",
    text: "Two families of Scoopa ice cream, both in our signature Scoopa boxes.",
    disclaimer: "Demonstration range · final products and packaging to follow",
  },
  about: {
    label: "About",
    heading: "About Scoopa.",
    text: "Scoopa is an ice cream brand by NAV, made for colourful moments and smiles worth sharing.",
  },
  enquiry: {
    label: "Enquiry",
  },
};
