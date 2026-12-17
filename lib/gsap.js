"use client";

// One place where GSAP and its plugins are registered. Import gsap and the
// plugins from here (never from "gsap" directly) so registration always
// happens exactly once, on the client.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { CustomEase } from "gsap/CustomEase";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin, CustomEase);
  // a soft, creamy settle used by drips and product drops
  CustomEase.create("cream", "M0,0 C0.18,0.7 0.28,1.04 0.5,1.02 0.72,1 0.84,1 1,1");
  ScrollTrigger.config({ ignoreMobileResize: true });
}

export { gsap, ScrollTrigger, SplitText, DrawSVGPlugin, CustomEase };
