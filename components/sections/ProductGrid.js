"use client";

// Every product, by family (the /products page). Each box can be
// dragged to turn it; each name opens the flavour's own page. Data: data/products.js
import { Reveal } from "@/components/ui/Reveal";
import ProductModelViewer from "@/components/product/ProductModelViewer";
import { categories, productsIn } from "@/data/products";
import { pagesCopy } from "@/data/content";
import TransitionLink from "@/components/core/TransitionLink";
import { productHref } from "@/lib/productFlight";

export default function ProductGrid() {
  return (
    <section className="grid-range container" aria-label="All products">
      {categories.map((c) => (
        <div key={c.id} className="grid-range__family" style={{ "--cat-bg": c.theme.bg, "--cat-accent": c.theme.accent }}>
          <header className="grid-range__head">
            <h2 className="t-h2">{c.name}</h2>
            <p className="t-body">{c.description}</p>
          </header>
          <ul className="grid-range__list">
            {productsIn(c.id).map((p, i) => (
              <Reveal as="li" key={p.slug} delay={i * 0.06} className="grid-range__item">
                <div className="grid-range__box">
                  <ProductModelViewer product={p} interactive label={`${p.name}, ${c.name}: packaging concept (placeholder artwork). Drag to turn.`} />
                </div>
                <h3 className="grid-range__name">
                  <TransitionLink href={productHref(p.slug)}>{p.name}</TransitionLink>
                </h3>
                <p className="grid-range__desc">{p.description}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      ))}
      <p className="grid-range__note eyebrow">{pagesCopy.products.disclaimer}</p>
    </section>
  );
}
