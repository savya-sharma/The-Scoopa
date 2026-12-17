// ============================================================================
// PackBox — the Scoopa box, built from six CSS 3D faces so it has real
// perspective and turns in 3D (no WebGL needed). One component for every box
// on the site (sliders, product grid), via ModelFallback.js.
//
//   front & back  the wrapper artwork (pack.art), mapped to the full face,
//                 with an editable band along the bottom (product, family,
//                 pack size, parent brand)
//   left side     the product: name, family, description, flavour notes,
//                 net quantity
//   right side    ingredients, allergens, nutrition table, storage, best
//                 before, manufacturer — "to be supplied" until real data
//   top / bottom  lid and base
//
// Proportions: PACK.box (taller than wide, like the reference pack).
// Data: data/products.js (PACK defaults ← product.pack overrides).
// ⚠️ TEMPORARY ARTWORK and placeholder details; see data/products.js.
//
//   <PackBox product={p} category={c} bodyRef={ref} />
// bodyRef receives the rotating element (ModelFallback.js turns it).
// ============================================================================
import { brand } from "@/data/site";
import { nutritionRows, packFor } from "@/data/products";

export const PACK_TILT = -12; // degrees: we look at the box slightly from above
export const PACK_TURN = -30; // degrees: its resting turn, showing front + right side

const TBS = "to be supplied";

function Band({ product, category }) {
  return (
    <div className="pack__band">
      <span className="pack__band-name">{product.name}</span>
      <span className="pack__band-size">
        {category.short} · {category.packSize}
      </span>
      <span className="pack__band-brand">A brand by {brand.parent}</span>
    </div>
  );
}

function Wrapper({ src, product, category, band }) {
  return (
    <>
      {/* the artwork fills the face exactly (it is made at the face's proportions) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="pack__art" src={src} alt="" draggable="false" loading="lazy" decoding="async" />
      {band && <Band product={product} category={category} />}
    </>
  );
}

function SideHeader() {
  return (
    <div className="pack__side-head">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={brand.wordmark.src} alt="" draggable="false" />
      <span>{brand.tagline}</span>
    </div>
  );
}

export default function PackBox({ product, category, bodyRef, className = "" }) {
  const pack = packFor(product);
  const { w, h, d } = pack.box;
  const det = pack.details;
  const c = product.pack?.colors || {};
  const style = { "--bw": w, "--bh": h, "--bd": d, "--accent": c.body || category.theme.accent, "--accent-2": c.band || category.theme.accent };

  return (
    <div className={`pack ${className}`} style={style}>
      <div ref={bodyRef} className="pack__body" style={{ transform: `rotateX(${PACK_TILT}deg) rotateY(${PACK_TURN}deg)` }}>
        <div className="pack__face pack__face--front">
          <Wrapper src={pack.art.front} product={product} category={category} band={pack.band} />
        </div>
        <div className="pack__face pack__face--back">
          <Wrapper src={pack.art.back} product={product} category={category} band={pack.band} />
        </div>

        {/* left side: the product */}
        <div className="pack__face pack__face--left pack__side">
          <SideHeader />
          <div className="pack__side-body">
            <p className="pack__side-kicker">{category.name}</p>
            <p className="pack__side-title">{product.name}</p>
            <p className="pack__side-text">{product.description}</p>
            <ul className="pack__side-notes">
              {product.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
            {/* the flavour itself, from the product's photo (⚠️ placeholder photo) */}
            <span className="pack__side-scoop">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={product.photo.src} alt="" draggable="false" loading="lazy" decoding="async" />
            </span>
            <dl className="pack__side-facts">
              <div>
                <dt>Net quantity</dt>
                <dd>{category.packSize}</dd>
              </div>
              <div>
                <dt>Family</dt>
                <dd>{category.short}</dd>
              </div>
            </dl>
          </div>
          <span className="pack__side-foot">Concept pack · artwork & details {TBS}</span>
        </div>

        {/* right side: ingredients, nutrition, storage */}
        <div className="pack__face pack__face--right pack__side">
          <SideHeader />
          <div className="pack__side-body">
            <p className="pack__side-label">Ingredients</p>
            <p className="pack__side-text pack__side-text--small">{det.ingredients || `${product.name}: ingredient list ${TBS}.`}</p>
            <p className="pack__side-label">Allergens</p>
            <p className="pack__side-text pack__side-text--small">{det.allergens || `Allergen information ${TBS}.`}</p>
            <table className="pack__nutrition">
              <caption>Nutrition · per 100 g</caption>
              <tbody>
                {(det.nutrition || nutritionRows.map((r) => [r, "—"])).map(([k, v]) => (
                  <tr key={k}>
                    <th scope="row">{k}</th>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="pack__side-label">Storage</p>
            <p className="pack__side-text pack__side-text--small">{det.storage || `Storage instructions ${TBS}.`}</p>
            <p className="pack__side-text pack__side-text--small">
              Best before: {det.bestBefore || TBS} · Made by: {det.manufacturer || TBS}
            </p>
          </div>
          <span className="pack__side-foot">Values {TBS}</span>
        </div>

        <div className="pack__face pack__face--top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="pack__lid-logo" src={brand.wordmark.src} alt="" draggable="false" />
        </div>
        <div className="pack__face pack__face--bottom" />
      </div>
      <span className="pack__shadow" aria-hidden="true" />
    </div>
  );
}
