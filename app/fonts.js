// The four Scoopa typefaces (public/fonts), loaded through next/font so they
// are self-hosted, preloaded where it matters and given size-matched
// fallbacks (no layout shift when they swap in).
//
//   Lilita One     display: headlines, campaign type       --font-lilita
//   Fredoka (Cond) body copy, navigation, UI               --font-fredoka
//   Pacifico       short handwritten accents only          --font-pacifico
//   Bluescreens    technical labels, numbers, map/editorial details --font-bluescreens
import localFont from "next/font/local";

export const lilita = localFont({
  src: "../public/fonts/LilitaOne-Regular.ttf",
  weight: "400",
  variable: "--font-lilita",
  display: "swap",
  fallback: ["Arial Rounded MT Bold", "Arial Black", "sans-serif"],
});

export const fredoka = localFont({
  src: [
    { path: "../public/fonts/Fredoka_Condensed-Regular.ttf", weight: "400" },
    { path: "../public/fonts/Fredoka_Condensed-Medium.ttf", weight: "500" },
  ],
  variable: "--font-fredoka",
  display: "swap",
  fallback: ["Arial Narrow", "system-ui", "sans-serif"],
});

export const pacifico = localFont({
  src: "../public/fonts/Pacifico-Regular.ttf",
  weight: "400",
  variable: "--font-pacifico",
  display: "swap",
  preload: false,
  fallback: ["Brush Script MT", "cursive"],
});

export const bluescreens = localFont({
  src: "../public/fonts/Bluescreens.ttf",
  weight: "400",
  variable: "--font-bluescreens",
  display: "swap",
  preload: false,
  fallback: ["Arial Narrow", "sans-serif"],
});

export const fontVariables = [lilita.variable, fredoka.variable, pacifico.variable, bluescreens.variable].join(" ");
