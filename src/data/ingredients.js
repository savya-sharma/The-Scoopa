// ============================================================================
// Ingredient art: the little things that float around the products, burst
// out of the carousel and bounce along the footer.
// ============================================================================
// Two kinds:
//   { kind: "image", src, width, height }   a cut-out photo (public/images/ingredients)
//   { kind: "shape", shape, color }         an SVG illustration drawn by
//                                           components/ui/IngredientArt.js
//                                           (shapes: mango, berry, strawberry,
//                                           sprinkle, vanilla, choco, drop, star, heart)
// `scale` evens out sizes: the photos with empty space around them draw larger.
// ⚠️ Temporary decorative art; swap in client-supplied ingredient renders by
// changing `src` (keep transparent backgrounds).
// ============================================================================

export const ingredientArt = {
  chocChip: { kind: "image", src: "/images/ingredients/chocolate-chip.webp", width: 89, height: 89, scale: 0.75, label: "Chocolate chip" },
  greenJelly: { kind: "image", src: "/images/ingredients/green-jelly-cube.webp", width: 104, height: 108, scale: 0.8, label: "Green jelly cube" },
  redJelly: { kind: "image", src: "/images/ingredients/red-jelly-cube.webp", width: 96, height: 89, scale: 0.8, label: "Red jelly cube" },
  cookie: { kind: "image", src: "/images/ingredients/chocolate-cookie-crumb.webp", width: 240, height: 164, scale: 1.3, label: "Cookie crumb" },
  waffle: { kind: "image", src: "/images/ingredients/waffle-cone-piece.webp", width: 240, height: 199, scale: 1.3, label: "Waffle cone piece" },
  pistachio: { kind: "image", src: "/images/ingredients/pistachio-kernel.webp", width: 240, height: 185, scale: 1.15, label: "Pistachio" },
  caramel: { kind: "image", src: "/images/ingredients/caramel-cube.webp", width: 240, height: 182, scale: 1.2, label: "Caramel cube" },

  mango: { kind: "shape", shape: "mango", color: "#FFB21E", scale: 0.9, label: "Mango cube" },
  berry: { kind: "shape", shape: "berry", color: "#B0246E", scale: 0.85, label: "Berry" },
  strawberry: { kind: "shape", shape: "strawberry", color: "#F2465F", scale: 1, label: "Strawberry" },
  vanilla: { kind: "shape", shape: "vanilla", color: "#FFF8E9", scale: 1, label: "Vanilla flower" },
  choco: { kind: "shape", shape: "choco", color: "#5B2A1A", scale: 0.9, label: "Chocolate piece" },
  drop: { kind: "shape", shape: "drop", color: "#E8902A", scale: 0.8, label: "Caramel drop" },
  sprinklePink: { kind: "shape", shape: "sprinkle", color: "#F65A9A", scale: 0.55, label: "Sprinkle" },
  sprinkleTeal: { kind: "shape", shape: "sprinkle", color: "#16A995", scale: 0.55, label: "Sprinkle" },
  sprinkleYellow: { kind: "shape", shape: "sprinkle", color: "#FFC928", scale: 0.55, label: "Sprinkle" },
  sprinkleOrange: { kind: "shape", shape: "sprinkle", color: "#FF7138", scale: 0.55, label: "Sprinkle" },
  star: { kind: "shape", shape: "star", color: "#FFC928", scale: 0.8, label: "Star" },
  heart: { kind: "shape", shape: "heart", color: "#F65A9A", scale: 0.75, label: "Heart" },
};

// The hero's floating ingredients: art key, position (% of the hero stage),
// size (vmin-ish units, see hero.css), pointer-parallax depth (0–1), tilt
// The footer's bouncing ingredients (components/layout/FooterBounce.js)
export const footerBounce = ["chocChip", "sprinklePink", "pistachio", "sprinkleTeal", "redJelly", "sprinkleYellow", "waffle", "sprinkleOrange"];
