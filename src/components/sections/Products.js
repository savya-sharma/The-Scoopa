"use client";

// ============================================================================
// CHAPTER 3 — PRODUCTS & FLAVOURS: a playful product advert, in the opening
// screen's poster language (SplashHero.js):
//
//   • hero blue, with the same faint contour lines in the background
//   • a tall, stretched white headline (like SCOOP SMILE REPEAT) with two
//     stickers on its ends (the Scoopa card over its start, the seal over
//     its end), yellow hand-drawn rays on it and a zigzag by the intro line
//   • all eight flavours in the slider (ProductCarousel.js): floating 3D
//     boxes. Clicking a box opens that flavour's page (the box flies there:
//     ProductFlight.js); the header (marked data-flight-fade) fades away
//     meanwhile
//   • under the slider, a flavour picker in the hero's round outline style:
//     a flat scoop of colour per flavour (the one in front ringed and
//     raised; a click glides the slider to it) between previous / next
//   • two corners of flat stickers by the caption
// Stickers: flavourStickers.js
// Data: data/products.js · copy: data/content.js → productsSection
// ============================================================================
import Image from "next/image";
import { useCallback, useRef, useState } from "react";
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

function PickerArrow() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// compact: no heading block (used under the /products page's own heading)
export default function Products({ id = "products", headingLevel = "h2", compact = false }) {
  const root = useRef(null);
  const carousel = useRef(null);
  const [active, setActive] = useState(0);
  const onChange = useCallback((_, i) => setActive(i), []);
  const Heading = headingLevel;

  useGsap(
    () => {
      const q = gsap.utils.selector(root);
      const el = root.current;

      // the headline's stretch: the title is scaled tall from its top (CSS
      // --k); the wrap is padded by the extra height, so the layout (and the
      // seal on its end) follows the stretched letters
      const wrap = el.querySelector(".products__title-wrap");
      const title = el.querySelector(".products__title");
      let ro;
      if (wrap && title) {
        const measure = () => wrap.style.setProperty("--title-h", `${title.offsetHeight}px`);
        measure();
        ro = new ResizeObserver(measure);
        ro.observe(title);
      }

      if (prefersReducedMotion()) return () => ro?.disconnect();
      const again = seenBefore(el); // a box flew back in: everything is already on

      // the stickers float gently
      gsap.to(q(".products__sticker"), { y: -8, rotate: "+=4", duration: 2.8, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: 0.9 });
      gsap.to(q(".flavour-sticker__in"), { y: -7, rotate: "+=3", duration: 2.8, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: { each: 0.5, from: "random" } });

      if (!again) {
        // the stickers slap on as the headline arrives
        gsap.from(q(".flavour-sticker"), {
          scale: 0, rotate: "-=30", duration: 0.7, ease: "back.out(2)", stagger: 0.09,
          scrollTrigger: { trigger: el, start: "top 70%", once: true },
        });
        // the yellow doodles draw themselves, as the hero's do
        gsap.from(q(".products__doodle path"), {
          drawSVG: 0, duration: 0.6, ease: "power2.out", stagger: 0.12, delay: 0.5,
          scrollTrigger: { trigger: el, start: "top 60%", once: true },
        });
        // the picker pops in, one after another, like the hero's thumbnails
        gsap.from(q(".products__arrow, .products__thumb"), {
          scale: 0, autoAlpha: 0, duration: 0.8, ease: "back.out(2)", stagger: 0.05,
          scrollTrigger: { trigger: q(".products__picker")[0], start: "top 92%", once: true },
        });
      }
      return () => ro?.disconnect();
    },
    [],
    root,
  );

  const words = productsSection.stickers;

  return (
    <section ref={root} id={id} className="products" data-theme="dark" data-prewarm="" aria-labelledby={`${id}-title`}>
      {/* faint contour lines, as on the opening screen */}
      <svg className="products__swirls" viewBox="0 0 1600 1400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d="M-80 260c200-140 420-170 570-50s100 290-100 330-460-30-470-160z" />
        <path d="M-40 300c150-90 330-110 440-20s60 210-80 240-350-20-360-120z" />
        <path d="M1060 140c170-100 430-80 540 60s30 320-170 350-460-60-470-210z" />
        <path d="M1110 190c130-70 320-55 400 50s20 240-130 260-345-50-350-160z" />
        <path d="M420 1040c140-100 400-120 580-20s160 250-70 270-570 20-560-120z" />
        <path d="M1180 960c110-70 290-60 360 40s10 210-130 220-300-40-300-140z" />
      </svg>

      <div className="products__inner container">
        <header className={`products__head${compact ? " products__head--compact" : ""}`} data-flight-fade="">
          <div className={`products__heading${compact ? " sr-only" : ""}`}>
            <Eyebrow dot="var(--yellow)">{productsSection.label}</Eyebrow>
            {/* the headline with its two stickers: the Scoopa card over its
                start, the seal over its end (placed in em), and the rays */}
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
              <svg className="products__doodle products__doodle--rays" viewBox="0 0 60 50" aria-hidden="true">
                <path d="M10 44 4 18" />
                <path d="M26 40 27 6" />
                <path d="M42 44 54 20" />
              </svg>
            </div>
          </div>
          <div className="products__intro-wrap">
            <p className="products__intro">{productsSection.text}</p>
            <svg className="products__doodle products__doodle--zig" viewBox="0 0 40 80" aria-hidden="true">
              <path d="M8 4c10 4 22 6 26 10-8 6-22 8-26 14 8 6 22 8 26 14-8 6-22 8-26 14 6 5 14 8 20 12" />
            </svg>
          </div>
        </header>

        <div className="products__stage">
          <ProductCarousel ref={carousel} products={products} flightKey={id} onChange={onChange} />

          {/* the flavour picker, in the hero's round outline style: a flat
              scoop of each flavour's colour (the one in front ringed and
              raised), between round previous / next buttons */}
          <div className="products__picker" data-flight-fade="">
            <button type="button" className="products__arrow" aria-label={productsSection.previous} onClick={() => carousel.current?.show((active - 1 + products.length) % products.length)}>
              <PickerArrow />
            </button>
            <ul className="products__thumbs">
              {products.map((p, i) => (
                <li key={p.slug}>
                  <button
                    type="button"
                    className={`products__thumb${i === active ? " is-on" : ""}`}
                    style={{ "--swatch": p.card.bg, "--swatch-glow": p.card.glow }}
                    aria-pressed={i === active}
                    aria-label={productsSection.thumbPick.replace("{name}", p.name)}
                    onClick={() => carousel.current?.show(i)}
                  />
                </li>
              ))}
            </ul>
            <button type="button" className="products__arrow products__arrow--next" aria-label={productsSection.next} onClick={() => carousel.current?.show((active + 1) % products.length)}>
              <PickerArrow />
            </button>
          </div>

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
