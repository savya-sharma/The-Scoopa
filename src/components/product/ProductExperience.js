"use client";

// ============================================================================
// ProductExperience — one flavour's own page (/products/[slug]), the same
// layout and motion for all eight flavours.
//
// The opening composition: the flavour's name, huge, across the upper
// middle; the box large and centred over its lower half; two small texts
// either side. Scrolling then moves the box (one scrubbed timeline, so it
// reverses exactly when scrolling back up):
//   A  a slight tilt and turn, as if settling under its own weight
//   B  it rises and shrinks onto the middle of its name, the two small
//      texts staying either side
// The stage stays (CSS sticky) for that, holds the finished composition a
// moment, then scrolls away like the rest of the page, with the details
// below it. The radial burst stays behind the stage and the details.
//
// Arriving from the slider: the box that flew here (ProductFlight.js) lands
// exactly on this page's box, which stays hidden until then; the name rises
// behind it as the page appears. Arriving any other way: the box and name
// make their own entrance.
//
// Data: data/products.js · copy: data/content.js → productPage
// ============================================================================
import Image from "next/image";
import { useLayoutEffect, useRef } from "react";
import { gsap, SplitText } from "@/lib/gsap";
import { useGsap } from "@/hooks/useGsap";
import { EASE, prefersReducedMotion } from "@/lib/motion";
import { isAppReady, onAppReady } from "@/lib/appState";
import { flight, justPopped, readBox } from "@/lib/productFlight";
import ProductModelViewer from "@/components/product/ProductModelViewer";
import { returnToSlider } from "@/components/product/ProductFlight";
import TransitionLink from "@/components/core/TransitionLink";
import { Reveal } from "@/components/ui/Reveal";
import RadialBurst from "@/components/ui/RadialBurst";
import IngredientArt from "@/components/ui/IngredientArt";
import { ArrowRight } from "@/components/ui/Icons";
import { ingredientArt } from "@/data/ingredients";
import { productPage as copy } from "@/data/content";
import { categoryById, nutritionRows, packFor, productBySlug } from "@/data/products";

function Arrow({ dir = "left" }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style={dir === "right" ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function ProductExperience({ slug }) {
  const product = productBySlug(slug);
  const cat = categoryById(product.category);
  const pack = packFor(product);
  const det = pack.details;
  const left = product.editorial?.left || [cat.name, cat.packSize];
  const right = product.editorial?.right || copy.asideRight;
  // the name's size follows its longest word, so long and short names fill
  // the width without breaking a word
  const longest = Math.max(5, ...product.name.split(/\s+/).map((w) => w.length));
  // the flavour's own ingredients, scattered round the photo and the invitation
  const bits = (product.ingredients || []).map((k) => ingredientArt[k]).filter(Boolean);
  const [nutriTitle, nutriPer] = copy.labels.nutrition.split(" · ");

  const root = useRef(null);
  const viewer = useRef(null);
  const angle = useRef({ a: 0 });
  const introRef = useRef(null);
  const floatRef = useRef(null);

  // the flight's handle on this page (lib/productFlight.js). Declared before
  // the animations: cleanups run in this order, so the box is read for
  // browser back while the scroll timeline still holds it in place
  useLayoutEffect(() => {
    const q = gsap.utils.selector(root);
    const slot = q(".pdp__box-slot")[0];
    const move = q(".pdp__box-move")[0];
    const fl = q(".pdp__box-float")[0];
    const read = () => readBox(move, { float: fl, angle: angle.current.a });
    // arriving by flight: the flying box stands in until it lands
    if (flight.incoming === slug) slot.style.visibility = "hidden";
    const api = {
      slug,
      read,
      show() {
        slot.style.visibility = "";
        if (!prefersReducedMotion() && !floatRef.current) floatRef.current = gsap.to(fl, { y: -9, rotation: 0.8, duration: 2.8, ease: "sine.inOut", yoyo: true, repeat: -1 });
      },
      hide: () => (slot.style.visibility = "hidden"),
      intro: () => introRef.current?.(),
    };
    flight.page = api;
    return () => {
      // kept for browser back, which flies the box from where it was
      try {
        flight.lastBox = { slug, state: read(), t: performance.now() };
      } catch {
        flight.lastBox = null;
      }
      if (flight.page === api) flight.page = null;
      // browser back to the page the flight came from: what was revealed
      // there shows at once (cleared when the flight back ends, or soon after
      // if there is no flight)
      const o = flight.origin;
      if (o && !flight.busy && justPopped()) {
        flight.returning = o;
        setTimeout(() => {
          if (!flight.busy && flight.returning === o) flight.returning = null;
        }, 3000);
      }
    };
  }, [slug]);

  // the entrance and the scroll choreography
  useGsap(
    () => {
      const q = gsap.utils.selector(root);
      const reduce = prefersReducedMotion();
      const incoming = flight.incoming === slug;
      const fl = q(".pdp__box-float")[0];
      let off;

      // idle float, once the box is in place
      const startFloat = () => {
        if (reduce || floatRef.current) return;
        floatRef.current = gsap.to(fl, { y: -9, rotation: 0.8, duration: 2.8, ease: "sine.inOut", yoyo: true, repeat: -1 });
      };

      // ---- entrance
      const intro = gsap.timeline({ paused: true });
      if (!reduce) {
        const split = SplitText.create(q(".pdp__title-text")[0], { type: "words,chars", mask: "words", wordsClass: "pdp__word", charsClass: "pdp__char", aria: "auto" });
        // arriving by flight the box is already gliding in, so the text
        // keeps pace with it: a quicker rise, the small texts right behind
        intro.from(split.chars, { yPercent: 118, duration: incoming ? 0.6 : 0.85, ease: "expo.out", stagger: incoming ? 0.016 : 0.025 }, 0);
        // (inner wrappers: the scroll timeline moves the outer elements)
        intro.from(q(".pdp__aside-in, .pdp__stage > .pdp__back, .pdp__cue-in"), { autoAlpha: 0, y: 18, duration: incoming ? 0.45 : 0.6, ease: EASE.text, stagger: 0.05 }, incoming ? 0.1 : 0.25);
        if (!incoming) intro.from(fl, { scale: 0.84, autoAlpha: 0, duration: 1, ease: "expo.out", onComplete: startFloat }, 0.05);
      }
      introRef.current = () => intro.play();
      if (!incoming) {
        // after the loader (first visit) or the curtain (another page)
        if (isAppReady()) gsap.delayedCall(0.3, () => intro.play());
        else off = onAppReady(() => intro.play());
      }

      // ---- scroll: one timeline for the box, name and asides
      const mm = gsap.matchMedia();
      if (!reduce) {
        mm.add({ wide: "(min-width: 1000px)", narrow: "(max-width: 999px)" }, (c) => {
          const { wide } = c.conditions;
          const stage = q(".pdp__stage")[0];
          const slot = q(".pdp__box-slot")[0];
          const move = q(".pdp__box-move")[0];
          const title = q(".pdp__title")[0];
          const asides = q(".pdp__aside");
          const vh = () => stage.offsetHeight;
          const slotC = () => slot.offsetTop + slot.offsetHeight / 2;
          const titleC = () => title.offsetTop + title.offsetHeight / 2;
          // the timeline is measured in "scroll units": 100 = one screen
          // (A 0–60, B 60–140, then held to 160 before the stage scrolls away)
          const tl = gsap.timeline({
            defaults: { ease: "none" },
            onUpdate: () => viewer.current?.setAngle(angle.current.a),
            scrollTrigger: {
              trigger: q(".pdp__scroll")[0],
              start: "top top",
              end: "bottom bottom", // when the stage stops sticking

              scrub: 0.9,
              invalidateOnRefresh: true,
            },
          });
          // A: a gentle tilt and turn, a little sag
          tl.to(move, { rotation: -4, y: () => vh() * 0.025, duration: 60, ease: "sine.inOut" }, 0)
            .to(angle.current, { a: 16, duration: 60, ease: "sine.inOut" }, 0)
            .to(q(".pdp__cue"), { autoAlpha: 0, duration: 14 }, 0);
          // B: the name comes down to the middle of the screen and the box,
          // smaller, rises onto it
          const mid = () => vh() * (wide ? 0.46 : 0.4);
          tl.to(move, { y: () => mid() - slotC(), scale: wide ? 0.58 : 0.62, rotation: 12, duration: 80, ease: "power2.inOut" }, 60)
            .to(title, { y: () => mid() - titleC(), duration: 80, ease: "power2.inOut" }, 60)
            .to(angle.current, { a: -14, duration: 80, ease: "power2.inOut" }, 60);
          if (wide) tl.to(asides, { y: () => vh() * 0.22, duration: 80, ease: "power2.inOut" }, 60);
          tl.set({}, {}, 160);
        });
      }

      // ---- the details: tiles slap on, doodles draw, ingredients bob
      if (!reduce) {
        gsap.from(q(".pdp__fact"), {
          y: 50,
          rotation: (k) => (k % 2 ? 6 : -6),
          autoAlpha: 0,
          duration: 0.8,
          ease: EASE.pop,
          stagger: 0.09,
          scrollTrigger: { trigger: q(".pdp__facts")[0], start: "top 86%", once: true },
        });
        gsap.from(q(".pdp__note"), {
          scale: 0,
          rotation: -20,
          duration: 0.6,
          ease: "back.out(2.2)",
          stagger: 0.1,
          delay: 0.4,
          scrollTrigger: { trigger: q(".pdp__notes")[0], start: "top 90%", once: true },
        });
        q(".pdp__doodle").forEach((svg) => {
          gsap.from(svg.querySelectorAll("path"), {
            drawSVG: 0,
            duration: 0.7,
            ease: "power2.inOut",
            stagger: 0.18,
            delay: 0.5,
            scrollTrigger: { trigger: svg, start: "top 88%", once: true },
          });
        });
        gsap.from(q(".pdp__photo-seal, .pdp__photo-note"), {
          scale: 0,
          rotation: -30,
          duration: 0.7,
          ease: "back.out(2)",
          stagger: 0.15,
          delay: 0.45,
          scrollTrigger: { trigger: q(".pdp__photo")[0], start: "top 80%", once: true },
        });
        gsap.to(q(".pdp__photo-bit, .pdp__cta-bit"), {
          y: -10,
          rotation: "+=10",
          duration: 2.4,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
          stagger: { each: 0.5, from: "random" },
        });
      }

      return () => {
        off?.();
        mm.revert();
        floatRef.current?.kill();
        floatRef.current = null;
      };
    },
    [slug],
    root,
  );


  return (
    <article ref={root} className="pdp" style={{ "--accent": product.accent || cat.theme.accent, "--chars": longest }}>
      <div className="pdp__top">
      {/* behind the stage and the details, sticky so it fills the screen throughout */}
      <div className="pdp__bg" aria-hidden="true">
        <RadialBurst className={`pdp__burst${flight.incoming === slug ? " is-handed-over" : ""}`} />
      </div>
      <div className="pdp__scroll">
        <div className="pdp__stage">
          <h1 className="pdp__title">
            <span className="pdp__title-text">{product.name}</span>
          </h1>

          <div className="pdp__box-slot">
            <div className="pdp__box-move">
              <div className="pdp__box-float">
                <ProductModelViewer ref={viewer} product={product} interactive={false} priority label={`${product.name}, ${cat.name}: packaging concept (placeholder artwork)`} />
              </div>
            </div>
          </div>

          <p className="pdp__aside pdp__aside--left">
            <span className="pdp__aside-in">
              {left.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </span>
          </p>
          <p className="pdp__aside pdp__aside--right">
            <span className="pdp__aside-in">
              {right.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </span>
          </p>

          <button type="button" className="pdp__back" onClick={() => returnToSlider()}>
            <Arrow /> {copy.back}
          </button>
          <span className="pdp__cue" aria-hidden="true">
            <span className="pdp__cue-in">{copy.scroll}</span>
          </span>
        </div>

        {/* scroll room for the box's movement (stages A and B) and a short hold */}
        <div className="pdp__spacer" aria-hidden="true" />
      </div>

        <div className="pdp__info" aria-label={copy.infoLabel} role="region">
          {/* 1 · the flavour: its line and notes beside the photo */}
          <section className="pdp__intro">
            <Reveal className="pdp__intro-copy">
              <p className="pdp__kicker">
                <span className="pdp__kicker-dot" aria-hidden="true" />
                {cat.name}
              </p>
              <h2 className="pdp__lead">{product.description}</h2>
              <ul className="pdp__notes" aria-label={copy.notesLabel}>
                {product.notes.map((n) => (
                  <li key={n} className="pdp__note">
                    {n}
                  </li>
                ))}
              </ul>
            </Reveal>

            <Reveal className="pdp__photo" delay={0.12}>
              <div className="pdp__photo-frame">
                <Image src={product.photo.src} width={product.photo.width} height={product.photo.height} alt={product.photo.alt} sizes="(max-width: 999px) 86vw, 34rem" />
                <span className="pdp__photo-caption">{copy.photoCaption}</span>
              </div>
              <span className="pdp__photo-seal" aria-hidden="true">
                <Image src="/images/stickers/scoopa-seal.webp" width={147} height={144} alt="" sizes="110px" />
              </span>
              {bits.slice(0, 2).map((art, k) => (
                <span key={k} className={`pdp__photo-bit pdp__photo-bit--${k}`} aria-hidden="true">
                  <IngredientArt art={art} />
                </span>
              ))}
              <p className="pdp__photo-note" aria-hidden="true">
                {copy.photoNote}
              </p>
              <svg className="pdp__doodle pdp__photo-arrow" viewBox="0 0 120 90" aria-hidden="true">
                <path d="M10 14 C30 8 58 14 70 34 C80 50 84 62 96 74" />
                <path d="M84 72 L97 75 L96 61" />
              </svg>
            </Reveal>
          </section>

          {/* 2 · the facts, as four chunky tiles */}
          <dl className="pdp__facts">
            {[
              [copy.facts.family, cat.name],
              [copy.facts.pack, cat.packSize],
              [copy.facts.notes, product.notes.join(" · ")],
              [copy.facts.brand, copy.brandValue],
            ].map(([k, v], n) => (
              <div key={k} className={`pdp__fact pdp__fact--${n}`}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>

          {/* 3 · on the pack: the list and a nutrition label */}
          <Reveal as="section" className="pdp__pack">
            <svg className="pdp__pack-swirls" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((k) => (
                <path key={k} d={`M${-40 + k * 26} ${420 - k * 8} C ${120 + k * 20} ${260 - k * 30}, ${260 + k * 10} ${480 - k * 40}, ${640} ${120 + k * 34}`} />
              ))}
            </svg>
            <div className="pdp__pack-copy">
              <h3 className="pdp__pack-title">{copy.packHeading}</h3>
              <p className="pdp__pack-text">{copy.packText}</p>
              <dl className="pdp__pack-list">
                <div>
                  <dt>{copy.labels.ingredients}</dt>
                  <dd>{det.ingredients || copy.tbs}</dd>
                </div>
                <div>
                  <dt>{copy.labels.allergens}</dt>
                  <dd>{det.allergens || copy.tbs}</dd>
                </div>
                <div>
                  <dt>{copy.labels.storage}</dt>
                  <dd>{det.storage || copy.tbs}</dd>
                </div>
              </dl>
            </div>
            <div className="pdp__label">
            <table className="pdp__nutrition">
              <caption>
                <span>{nutriTitle}</span>
                {nutriPer && <small>{nutriPer}</small>}
              </caption>
              <tbody>
                {(det.nutrition || nutritionRows.map((r) => [r, "—"])).map(([k, v]) => (
                  <tr key={k} className={/^of which/i.test(k) ? "is-sub" : undefined}>
                    <th scope="row">{k}</th>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </Reveal>

          {/* 4 · the invitation */}
          <Reveal as="section" className="pdp__cta">
            <div className="pdp__cta-bits" aria-hidden="true">
              {bits.map((art, k) => (
                <span key={k} className={`pdp__cta-bit pdp__cta-bit--${k}`}>
                  <IngredientArt art={art} />
                </span>
              ))}
            </div>
            <svg className="pdp__doodle pdp__cta-rays" viewBox="0 0 60 60" aria-hidden="true">
              <path d="M30 40 L24 10" />
              <path d="M38 42 L50 18" />
              <path d="M22 44 L4 28" />
            </svg>
            <h3 className="pdp__cta-title">{copy.ctaHeading.replace("{name}", product.name)}</h3>
            <p className="pdp__cta-text">{copy.ctaText}</p>
            <TransitionLink href={copy.enquire.href} className="pdp__button">
              {copy.enquire.label} <ArrowRight width="20" height="20" />
            </TransitionLink>
            <p className="pdp__disclaimer">{copy.disclaimer}</p>
          </Reveal>
        </div>
      </div>
    </article>
  );
}
