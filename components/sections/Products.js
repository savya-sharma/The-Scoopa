"use client";

// ============================================================================
// CHAPTER 3 — PRODUCTS & FLAVOURS: a playful product advert.
//
//   • a big condensed headline, flanked by two stickers, and one intro line
//   • all eight flavours in the slider (ProductCarousel.js): floating 3D
//     boxes, and nothing beneath them but open space. Clicking a box opens
//     that flavour's page (the box flies there: ProductFlight.js); the
//     header (marked data-flight-fade) fades away meanwhile
// Data: data/products.js · copy: data/content.js → productsSection
// ============================================================================
import Image from "next/image";
import { useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useGsap } from "@/lib/useGsap";
import { prefersReducedMotion } from "@/lib/motion";
import ProductCarousel from "@/components/product/ProductCarousel";
import Eyebrow from "@/components/ui/Eyebrow";
import { RevealText } from "@/components/ui/Reveal";
import { productsSection } from "@/data/content";
import { products } from "@/data/products";

// compact: no heading block (used under the /products page's own heading)
export default function Products({ id = "products", headingLevel = "h2", compact = false }) {
  const root = useRef(null);
  const Heading = headingLevel;

  // the stickers float gently
  useGsap(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      gsap.to(q(".products__sticker"), { y: -8, rotate: "+=4", duration: 2.8, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: 0.9 });
    },
    [],
    root,
  );

  return (
    <section ref={root} id={id} className="products" data-prewarm="" aria-labelledby={`${id}-title`}>
      <div className="products__inner container">
        <header className={`products__head${compact ? " products__head--compact" : ""}`} data-flight-fade="">
          <div className={`products__heading${compact ? " sr-only" : ""}`}>
            <Eyebrow dot="var(--teal)">{productsSection.label}</Eyebrow>
            {/* the headline with its two stickers, as in the reference: the
                Scoopa card over its start, the seal over its end */}
            <div className="products__title-wrap">
              <span className="products__sticker products__sticker--left" aria-hidden="true">
                <Image src="/stickers/web/scoopa-card.webp" width={201} height={215} alt="" sizes="140px" />
              </span>
              <RevealText as={Heading} id={`${id}-title`} className="products__title">
                {productsSection.heading}
              </RevealText>
              <span className="products__sticker products__sticker--right" aria-hidden="true">
                <Image src="/stickers/web/scoopa-seal.webp" width={147} height={144} alt="" sizes="110px" />
              </span>
            </div>
          </div>
          <p className="products__intro">{productsSection.text}</p>
        </header>

        <div className="products__stage">
          <ProductCarousel products={products} flightKey={id} />
        </div>
      </div>

    </section>
  );
}
