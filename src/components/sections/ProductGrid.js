"use client";

// Every product, by family (the /products page). Each product is a card: a
// framed colour panel with the flavour's name set big across the top, the
// pack standing over the name (drag it to turn it), the flavour's colour
// blooming out behind it, and a "+" button that opens the flavour's own page.
// Colours: each product's `card` in data/products.js
// Styles: app/styles/layout/pages.css (.flavour-card)
import { useEffect, useRef } from "react";
import { Reveal } from "@/components/ui/Reveal";
import ProductModelViewer from "@/components/product/ProductModelViewer";
import { categories, productsIn } from "@/data/products";
import { pagesCopy } from "@/data/content";
import TransitionLink from "@/components/core/TransitionLink";
import { productHref } from "@/lib/productFlight";

// the name is sized to fill the card's width: by its longest word, since
// longer names wrap onto a second line
const longestWord = (name) => Math.max(...name.split(/\s+/).map((w) => w.length));

export default function ProductGrid() {
  // each card's flavour colour blooms out from its centre as it comes into view
  const root = useRef(null);
  useEffect(() => {
    const cards = root.current.querySelectorAll(".flavour-card");
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }),
      { threshold: 0.35 },
    );
    cards.forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, []);

  return (
    <section ref={root} className="grid-range container" aria-label="All products">
      {categories.map((c) => (
        <div key={c.id} className="grid-range__family" style={{ "--cat-bg": c.theme.bg, "--cat-accent": c.theme.accent }}>
          <header className="grid-range__head">
            <h2 className="t-h2">{c.name}</h2>
            <p className="t-body">{c.description}</p>
          </header>
          <ul className="grid-range__list">
            {productsIn(c.id).map((p, i) => (
              <Reveal
                as="li"
                key={p.slug}
                delay={i * 0.06}
                className="flavour-card"
                style={{
                  "--card-bg": p.card?.bg ?? c.theme.bg,
                  "--card-ink": p.card?.ink ?? "var(--navy)",
                  "--card-glow": p.card?.glow ?? p.pack?.colors?.body ?? "#FFFFFF",
                  "--name-len": Math.max(5, longestWord(p.name)),
                }}
              >
                <div className="flavour-card__panel">
                  <h3 className="flavour-card__name">{p.name}</h3>
                  <div className="flavour-card__pack">
                    <ProductModelViewer product={p} interactive label={`${p.name}, ${c.name}: packaging concept (placeholder artwork). Drag to turn.`} />
                  </div>
                  <p className="flavour-card__desc">{p.description}</p>
                  <TransitionLink href={productHref(p.slug)} className="flavour-card__open" aria-label={`Open ${p.name}`}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                  </TransitionLink>
                </div>
              </Reveal>
            ))}
          </ul>
        </div>
      ))}
      <p className="grid-range__note eyebrow">{pagesCopy.products.disclaimer}</p>
    </section>
  );
}
