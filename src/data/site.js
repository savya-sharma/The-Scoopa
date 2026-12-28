// ============================================================================
// SCOOPA — site-wide data: brand, metadata, navigation, contact, footer.
// ⚠️ = temporary demonstration content; replace with client-approved material.
// ============================================================================

export const brand = {
  name: "Scoopa",
  tagline: "Scoop. Smile. Repeat.",
  parent: "NAV",
  wordmark: { src: "/images/logo/scoopa-logo-2.webp", width: 1339, height: 444 },
};

export const meta = {
  title: "Scoopa — Ice cream by NAV",
  // ⚠️ demonstration description
  description: "Scoopa is an ice cream brand by NAV: bulk and milk-based ice cream in signature Scoopa boxes, with our first manufacturing plant planned in Jamshedpur, India.",
  themeColor: "#FFF8E9",
};

// The site's real pages. The homepage chapters are NOT navigation items.
export const pages = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Products" },
  { href: "/about", label: "About" },
  { href: "/enquiry", label: "Enquiry" },
];

export const navigation = {
  homeLabel: "Scoopa home",
  menuOpen: "Menu",
  menuClose: "Close",
  menuTitle: "Menu",
  cta: { label: "Enquire", href: "/enquiry" },
  skipLink: "Skip to content",
};

// ⚠️ PLACEHOLDER — no contact details supplied. Empty fields are hidden.
export const contact = {
  email: "",
  phone: "",
  // from the project brief; confirm wording with the client
  locations: ["Based in the United States", "First plant planned in Jamshedpur, India"],
};

// ⚠️ PLACEHOLDER — no social accounts supplied. Empty `href` = shown as "soon".
export const social = [
  { label: "Instagram", href: "" },
  { label: "LinkedIn", href: "" },
];

export const footer = {
  parentLine: "Scoopa is a brand by NAV.",
  copyright: "© {year} Scoopa",
  backToTop: "Back to the top",
  soon: "soon",
};
