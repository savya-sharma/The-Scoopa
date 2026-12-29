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

// the opening screen (components/sections/SplashHero.js)
export const splashHero = {
  label: "Scoopa — welcome",
  // the giant headline along the bottom (the page's h1 reads `heading`)
  title: "Scoop Smile Repeat",
  heading: "Scoopa — Scoop. Smile. Repeat.",
  intro: "From our freezer to your table, scooping up sweet little moments.",
  side: "Creamy, colourful and made for sharing: every Scoopa box is a little party.",
  // the round thumbnails on the right switch the box in the middle
  // (data/products.js slugs; the first is shown to start with)
  flavours: ["vanilla-bulk", "double-chocolate-bulk", "alphonso-mango-milk"],
  flavourPick: "Show the {name} box",
  product: "vanilla-bulk",
  boxLabel: "A Scoopa {name} ice cream box",
  // ⬇ not shown in the current layout (kept for reference):
  // the peach slices, leaves and little pieces placed round the box, each
  // floating gently and turning a little towards the cursor
  // (components/sections/SplashHero.js). Placements, per layout:
  //   x, y    the piece's centre, % of the hero's width / height
  //   size    width, in hero units (1 = 1% of the width on wide screens,
  //           capped by the height; on phones 1% of the width)
  //   rotate  degrees · phone: null = not shown on phones
  //   depth   how far it moves with the pointer and the scroll (0–1)
  //   flip    mirrored
  piecesDir: "/images/PNG%27s/hero-elements",
  pieces: [
    { file: "01_peach_slice_top_right", w: 312, h: 285, kind: "slice", depth: 0.7, wide: { x: 21, y: 67, size: 16, rotate: -8 }, phone: { x: 17, y: 79, size: 30, rotate: -8 } },
    { file: "11_peach_slice_bottom_left", w: 242, h: 180, kind: "slice", depth: 0.85, wide: { x: 34, y: 81, size: 12, rotate: 10 }, phone: { x: 50, y: 88, size: 24, rotate: 6 } },
    { file: "04_peach_slice_left", w: 114, h: 213, kind: "slice", depth: 0.5, wide: { x: 7, y: 58, size: 7, rotate: -18 }, phone: { x: 7, y: 57, size: 13, rotate: -16 } },
    { file: "02_leaf_top_left", w: 95, h: 85, kind: "leaf", depth: 0.45, wide: { x: 14, y: 50, size: 7, rotate: -24 }, phone: { x: 11, y: 67, size: 13, rotate: -20 } },
    { file: "08_leaf_left_bottom", w: 112, h: 77, kind: "leaf", depth: 0.55, wide: { x: 31, y: 53, size: 6.5, rotate: 18 }, phone: null },
    { file: "10_small_peach_piece_center_bottom", w: 48, h: 42, kind: "piece", depth: 0.6, wide: { x: 38.5, y: 63, size: 3.2, rotate: 0 }, phone: { x: 93, y: 63, size: 6, rotate: 0 } },
    { file: "07_tiny_peach_fragment_center", w: 16, h: 19, kind: "piece", depth: 0.3, wide: { x: 25, y: 44, size: 1.6, rotate: 0 }, phone: null },
    { file: "13_leaf_bottom_right", w: 123, h: 41, kind: "leaf", depth: 0.9, wide: { x: 6, y: 83, size: 8, rotate: 14 }, phone: { x: 86, y: 90, size: 15, rotate: -10 } },
    { file: "12_small_peach_piece_right_bottom", w: 38, h: 54, kind: "piece", depth: 0.25, wide: { x: 4, y: 19, size: 2.5, rotate: -20 }, phone: { x: 5, y: 41, size: 5, rotate: -20 } },
    { file: "06_peach_slice_center_right", w: 227, h: 237, kind: "slice", depth: 0.7, wide: { x: 77, y: 64, size: 13, rotate: 6 }, phone: { x: 82, y: 77, size: 26, rotate: 8 } },
    { file: "11_peach_slice_bottom_left", w: 242, h: 180, kind: "slice", depth: 0.85, flip: true, wide: { x: 66, y: 81, size: 11.5, rotate: -12 }, phone: null },
    { file: "01_peach_slice_top_right", w: 312, h: 285, kind: "slice", depth: 0.8, flip: true, wide: { x: 92, y: 77, size: 13, rotate: 12 }, phone: null },
    { file: "03_leaf_right", w: 51, h: 129, kind: "leaf", depth: 0.5, wide: { x: 63.5, y: 52, size: 4.2, rotate: 24 }, phone: { x: 91, y: 49, size: 7, rotate: 24 } },
    { file: "02_leaf_top_left", w: 95, h: 85, kind: "leaf", depth: 0.45, flip: true, wide: { x: 88, y: 49, size: 6.5, rotate: 28 }, phone: null },
    { file: "12_small_peach_piece_right_bottom", w: 38, h: 54, kind: "piece", depth: 0.6, flip: true, wide: { x: 60.5, y: 67, size: 2.8, rotate: 10 }, phone: null },
    { file: "05_small_peach_piece_right_top", w: 23, h: 41, kind: "piece", depth: 0.3, wide: { x: 84, y: 40, size: 2.2, rotate: 0 }, phone: null },
    { file: "09_tiny_peach_fragment_middle", w: 12, h: 12, kind: "piece", depth: 0.3, wide: { x: 71, y: 45, size: 1.2, rotate: 0 }, phone: null },
    { file: "05_small_peach_piece_right_top", w: 23, h: 41, kind: "piece", depth: 0.25, flip: true, wide: { x: 96, y: 19, size: 2, rotate: 25 }, phone: null },
  ],
};

// right after the opening screen (components/sections/AboutUs.js): the brand
// story, chapter by chapter, joined by hand-drawn arrows that draw on scroll.
// PLACEHOLDER COPY: the years, titles and texts below are stand-ins until the
// real Scoopa story is written. scene: the chapter's illustrated, animated scene
// in its ring (Lottie, built by scripts/build-lottie.mjs: story-*), with a
// description for screen readers.
export const aboutUs = {
  label: "About Us",
  // the big headline, three lines: the second line carries the "power of
  // scoop" sticker and the intro; the third sits on the right. Read together:
  headline: ["More than an ice cream", "More than", "A treat"],
  headlineText: "More than an ice cream, more than a treat.",
  // the words on the head's stickers (components/sections/aboutStickers.js)
  stickers: {
    power: { top: "the power of", word: "scoop" },
    embrace: { top: "embrace", mid: "your", word: "sweetness" },
  },
  intro: "We believe the little things deserve to be celebrated: a sunny afternoon, a spontaneous outing, a simple moment with your favourite people.",
  chapters: [
    {
      year: "2016",
      title: "It began with one spoon",
      text: "Two friends, one tiny kitchen and a hand-cranked churn. The first batch was vanilla, and it vanished before it had time to set.",
      scene: { src: "/lottie/story-churn.json", alt: "Two friends in a tiny kitchen, one turning a hand-cranked churn, the other tasting from a spoon" },
    },
    {
      year: "2018",
      title: "Two families, one recipe",
      text: "Grandma's chocolate met a cousin's love of fruit. Every Sunday became a tasting day, and every tasting day ended in an argument about seconds.",
      scene: { src: "/lottie/story-recipe.json", alt: "A grandma with a chocolate bar and a cousin with a strawberry, a recipe card and a heart between them" },
    },
    {
      year: "2020",
      title: "The first Scoopa box",
      text: "We packed our favourite flavours into a bright, shareable box, made for birthdays, game nights and the freezer at home.",
      scene: { src: "/lottie/story-box.json", alt: "A Scoopa box with its lid flown off and three scoops popping out, confetti all round" },
    },
    {
      year: "2023",
      title: "A scoop for every party",
      text: "New flavours, bigger boxes and a little factory of our own, so every celebration in town could have a scoop on the table.",
      scene: { src: "/lottie/story-party.json", alt: "A little ice cream factory puffing away under bunting, with balloons either side" },
    },
    {
      year: "Today",
      title: "Still scooping smiles",
      text: "Same spoon, bigger smiles. We're still churning, still tasting, and still dreaming up the next favourite flavour.",
      scene: { src: "/lottie/story-smiles.json", alt: "A chef and a child with ice cream cones, the child dreaming up a new flavour" },
    },
  ],
  outro: "And the story's just getting started",
};

// the ribbon marquee (components/sections/RibbonMarquee.js, not in use):
// the lines running along it, in order (they loop)
export const ribbonMarquee = ["Scoop. Smile. Repeat.", "Good vibes included", "Made for little happy moments", "Let's make life a little sweeter", "Share a little happiness"];

export const story = {
  label: "The Scoopa story",
  heading: "More than ice cream.",
  accent: "A little world of joy.",
  text: "Every scoop brings a little colour, a little happiness and something worth sharing. That's the spirit behind Scoopa.",
  cta: { label: "About Scoopa", href: "/about" },
  photos: {
    // ⚠️ placeholder lifestyle photography (existing project images)
    primary: { src: "/images/photos/pd-img1.webp", width: 417, height: 539, alt: "Friends holding up cups of ice cream (placeholder photo)" },
    secondary: { src: "/images/backgrounds/bgimg.webp", width: 1407, height: 792, alt: "A close-up of creamy ice cream (placeholder photo)" },
  },
  stickers: ["GOOD MOOD ONLY", "SCOOP. SMILE. REPEAT."],
  character: { src: "/images/illustrations/scoopa-runner.webp", width: 816, height: 900 },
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
  thumbPick: "Show {name}", // the colour swatches under the slider
  announce: "{name}, {category}, {index} of {total}",
  // the stickers round the headline and in the corners (flavourStickers.js)
  stickers: {
    time: { top: "it's", word: "scoop", bottom: "time" },
    sun: { top: "SCOOP", bottom: "in the sun" },
    fun: { top: "SCOOP", word: "FUN" },
    mood: { top: "GOOD SCOOPS", bottom: "GOOD MOOD" },
    love: { top: "WE", word: "SCOOP" },
    happy: { top: "SCOOP OUT", bottom: "be happy" },
    weekend: { top: "WEEKEND", bottom: "scoops" },
  },
};

// the making (components/sections/Manufacturing.js): a headline on the left
// and four pairs of overlapping photos across the strip, joined by
// hand-drawn orange arrows; each pair has a short note.
// Each pair: two photos, the second on top unless `front: 0`.
// Geometry (x, y, w, h, rotate) in px of the 1060 × 295 design frame; a
// note's x, y is its top left.
// ⚠️ placeholder photos: the flavour bowls stand in until photos of the
// making are supplied (same fields: src, width, height, alt)
export const manufacturing = {
  heading: ["A little magic.", "A lot of care."],
  text: "Thoughtfully made for sweeter moments.",
  pairs: [
    {
      box: { x: 270, y: 64, w: 158, h: 136 },
      front: 1,
      photos: [
        { src: "/images/flavours/flavour4.webp", width: 500, height: 500, alt: "Double chocolate ice cream", x: 272, y: 68, w: 78, h: 100, rotate: -1 },
        { src: "/images/flavours/flavour2.webp", width: 500, height: 500, alt: "Butterscotch ice cream with caramel", x: 330, y: 87, w: 90, h: 106, rotate: 6 },
      ],
      note: { text: "Slow-churned in small batches", x: 292, y: 214 },
    },
    {
      box: { x: 446, y: 64, w: 166, h: 122 },
      front: 0,
      photos: [
        { src: "/images/photos/pd-img1.webp", width: 417, height: 539, alt: "Friends sharing cups of ice cream", zoom: 1, x: 451, y: 72, w: 78, h: 96, rotate: -6 },
        { src: "/images/flavours/flavour7.webp", width: 500, height: 500, alt: "Strawberry and vanilla ice cream", x: 527, y: 79, w: 80, h: 100, rotate: 2 },
      ],
      note: { text: "Made for sharing", x: 470, y: 200 },
    },
    {
      box: { x: 640, y: 60, w: 160, h: 150 },
      front: 0,
      photos: [
        { src: "/images/flavours/flavour1.webp", width: 500, height: 500, alt: "Alphonso mango ice cream", x: 645, y: 94, w: 95, h: 110, rotate: -9 },
        { src: "/images/flavours/flavour6.webp", width: 500, height: 500, alt: "Kesar pista ice cream", x: 708, y: 66, w: 86, h: 102, rotate: 4 },
      ],
      note: { text: "Real fruit, real nuts", x: 712, y: 226 },
    },
    {
      box: { x: 836, y: 66, w: 164, h: 140 },
      front: 1,
      photos: [
        { src: "/images/flavours/flavour3.webp", width: 429, height: 429, alt: "Pistachio ice cream", x: 840, y: 70, w: 84, h: 104, rotate: -5 },
        { src: "/images/flavours/flavour8.webp", width: 500, height: 500, alt: "Tutti frutti ice cream", x: 906, y: 96, w: 88, h: 104, rotate: 6 },
      ],
      note: { text: "Frozen fresh, packed with love", x: 868, y: 222 },
    },
  ],
};

export const location = {
  label: "Our roots",
  heading: "Rooted in Jamshedpur.",
  text: "Scoopa's first manufacturing plant is planned for Jamshedpur, in the eastern Indian state of Jharkhand, where the Subarnarekha and Kharkai rivers meet.",
  status: "Planned · first manufacturing plant",
  statusNote: "Not yet operational",
  // the marker marks the city, not a site: keep this visible
  markerNote: "The marker shows the city of Jamshedpur, not the plant's site.",
  // the label on the map, beside the city marker
  mapTag: { city: "Jamshedpur", note: "Scoopa's first plant", sub: "Planned" },
  // REQUIRED attributions for the map data (scripts/build-topo.mjs)
  mapCredit: "Contours traced from AWS Terrain Tiles elevation (open data), 10 m interval. Rivers, water and boundaries © OpenStreetMap contributors (ODbL).",
  mapLabel: "Topographic contour map of the region around Jamshedpur, Jharkhand, with the Dalma hills, the Subarnarekha and Kharkai rivers and Chandil reservoir; a marker shows the city of Jamshedpur",
};

export const parentBrand = {
  label: "Part of NAV",
  heading: "Part of something bigger.",
  text: "Scoopa is part of NAV, a wider vision bringing distinctive brands and ideas to life.",
  // ⚠️ the NAV mark is a TYPOGRAPHIC PLACEHOLDER (its name runs round the
  // ring). Supply { src, width, height } to add the logo as a badge on it.
  navLogo: null,
  navWordmark: "NAV",
  parentRole: "Parent organisation",
  childRole: "An ice cream brand by NAV",
  // the little note by the hand-drawn arrow pointing at Scoopa
  note: "That's us!",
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
  // the closing invitation; {name} = the flavour's name
  ctaHeading: "Fancy a scoop of {name}?",
  ctaText: "Tell us a little about what you have in mind and we'll get back to you.",
  photoNote: "Looks good, right?",
  disclaimer: "Concept packaging and placeholder details · final product information to follow",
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

// the Scoopa label stickers (components/ui/ScoopLabels.js): a pile under the
// copy of three home sections. Each item: kind pill | word | burst; x, y (%
// of the pile's box); tilt (deg); look (ScoopLabels.js LOOKS) and words for
// labels; color and size (em) for bursts.
export const labelPiles = {
  roots: [
    { kind: "burst", color: "var(--navy)", size: 2.6, x: 66, y: -14 },
    { kind: "word", look: "ink", words: ["scoop", "smile"], x: 0, y: 0, tilt: -3 },
    { kind: "pill", look: "teal", words: ["scoop", "smile"], x: 12, y: 21, tilt: 6 },
    { kind: "pill", look: "yellow", words: ["scoop", "repeat"], x: 4, y: 47, tilt: -5 },
    { kind: "burst", color: "var(--pink)", size: 2.3, x: 74, y: 50 },
    { kind: "pill", look: "pink", words: ["good", "scoops"], x: 26, y: 72, tilt: 4 },
  ],
  brand: [
    { kind: "word", look: "light", words: ["scoop", "smile"], x: 2, y: 0, tilt: -4 },
    { kind: "burst", color: "var(--yellow)", size: 2.5, x: 70, y: -10 },
    { kind: "pill", look: "yellow", words: ["scoop", "smile"], x: 14, y: 22, tilt: 5 },
    { kind: "pill", look: "pink", words: ["little", "treats"], x: 3, y: 48, tilt: -6 },
    { kind: "burst", color: "var(--pink)", size: 2.2, x: 76, y: 56 },
    { kind: "pill", look: "orange", words: ["big", "smiles"], x: 28, y: 73, tilt: 3 },
  ],
  enquiry: [
    { kind: "burst", color: "var(--teal)", size: 2.5, x: 70, y: -12 },
    { kind: "pill", look: "orange", words: ["say", "hello"], x: 2, y: 2, tilt: -5 },
    { kind: "word", look: "ink", words: ["scoop", "smile"], x: 22, y: 30, tilt: 3 },
    { kind: "pill", look: "blue", words: ["scoop", "repeat"], x: 8, y: 50, tilt: 6 },
    { kind: "burst", color: "var(--orange)", size: 2.2, x: 78, y: 62 },
    { kind: "pill", look: "teal", words: ["good", "scoops"], x: 30, y: 74, tilt: -3 },
  ],
};
