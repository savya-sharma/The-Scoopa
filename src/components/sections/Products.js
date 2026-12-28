"use client";

// ============================================================================
// CHAPTER 3 — PRODUCTS & FLAVOURS: a playful product advert.
//
//   • a big headline with two stickers on its ends (the Scoopa card over
//     its start, the seal over its end), two corners of flat stickers by
//     the caption, and one intro line
//   • all eight flavours in the slider (ProductCarousel.js): floating 3D
//     boxes, and nothing beneath them but open space. Clicking a box opens
//     that flavour's page (the box flies there: ProductFlight.js); the
//     header (marked data-flight-fade) fades away meanwhile
// Stickers: flavourStickers.js
// Data: data/products.js · copy: data/content.js → productsSection
// ============================================================================
import Image from "next/image";
import { useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useGsap } from "@/hooks/useGsap";
import { prefersReducedMotion } from "@/lib/motion";
import { seenBefore } from "@/lib/productFlight";
import ProductCarousel from "@/components/product/ProductCarousel";
import Eyebrow from "@/components/ui/Eyebrow";
import { RevealText } from "@/components/ui/Reveal";
import { FlavourSticker } from "@/components/sections/flavourStickers";
import { productsSection } from "@/data/content";
import { products } from "@/data/products";

// compact: no heading block (used under the /products page's own heading)
export default function Products({ id = "products", headingLevel = "h2", compact = false }) {
  const root = useRef(null);
  const Heading = headingLevel;

  useGsap(
    () => {
      const q = gsap.utils.selector(root);
      if (prefersReducedMotion()) return;
      // the stickers float gently
      gsap.to(q(".products__sticker"), { y: -8, rotate: "+=4", duration: 2.8, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: 0.9 });
      gsap.to(q(".flavour-sticker__in"), { y: -7, rotate: "+=3", duration: 2.8, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: { each: 0.5, from: "random" } });
      // the stickers slap on as the headline arrives (not again when a box
      // flies back here: they were already on)
      if (!seenBefore(root.current)) gsap.from(q(".flavour-sticker"), {
        scale: 0, rotate: "-=30", duration: 0.7, ease: "back.out(2)", stagger: 0.09,
        scrollTrigger: { trigger: root.current, start: "top 70%", once: true },
      });
    },
    [],
    root,
  );

  const words = productsSection.stickers;

  return (
    <section ref={root} id={id} className="products" data-prewarm="" aria-labelledby={`${id}-title`}>
      <div className="products__inner container">
        <header className={`products__head${compact ? " products__head--compact" : ""}`} data-flight-fade="">
          <div className={`products__heading${compact ? " sr-only" : ""}`}>
            <Eyebrow dot="var(--teal)">{productsSection.label}</Eyebrow>
            {/* the headline with its two stickers: the Scoopa card over its
                start, the seal over its end (placed in em) */}
            <div className="products__title-wrap">
              <span className="products__sticker products__sticker--left" aria-hidden="true">
                <Image src="/images/stickers/scoopa-card.webp" width={201} height={215} alt="" sizes="140px" />
              </span>
              <RevealText as={Heading} id={`${id}-title`} className="products__title">
                {productsSection.heading}
              </RevealText>
              <span className="products__sticker products__sticker--right" aria-hidden="true">
                <Image src="/images/stickers/scoopa-seal.webp" width={147} height={144} alt="" sizes="110px" />
              </span>
            </div>
          </div>
          <p className="products__intro">{productsSection.text}</p>
        </header>

        <div className="products__stage">
          <ProductCarousel products={products} flightKey={id} />
          {/* two corners of stickers by the caption */}
          {!compact && (
            <div className="products__corners" aria-hidden="true" data-flight-fade="">
              <span className="products__corner products__corner--left">
                <FlavourSticker name="love" words={words} />
                <FlavourSticker name="happy" words={words} />
              </span>
              <span className="products__corner products__corner--right">
                <FlavourSticker name="weekend" words={words} />
              </span>
            </div>
          )}
        </div>
      </div>

    </section>
  );
}
