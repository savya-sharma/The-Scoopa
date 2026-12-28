// The two Scoopa typefaces (public/fonts), loaded through next/font so they
// are self-hosted, preloaded and given size-matched fallbacks (no layout
// shift when they swap in).
//
//   Bagel Fat One         display: headlines, campaign type, short accents
//                         --font-bagel
//   Bricolage Grotesque   body copy, navigation, UI; condensed (its width
//                         axis) for technical labels and numbers
//                         --font-bricolage
//
// Which role uses which: the --font-* tokens in app/styles/tokens.css.
import localFont from "next/font/local";

export const bagel = localFont({
  src: "../../public/fonts/BagelFatOne-Regular.ttf",
  weight: "400",
  variable: "--font-bagel",
  display: "swap",
  fallback: ["Arial Black", "Arial Rounded MT Bold", "sans-serif"],
});

// a variable font: weight 200–800, width 75–100 %, optical size 12–96
export const bricolage = localFont({
  src: "../../public/fonts/BricolageGrotesque-Variable.ttf",
  weight: "200 800",
  variable: "--font-bricolage",
  display: "swap",
  fallback: ["system-ui", "Segoe UI", "sans-serif"],
});

export const fontVariables = [bagel.variable, bricolage.variable].join(" ");
