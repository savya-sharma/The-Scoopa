"use client";

// ============================================================================
// FOOTER — the brand signature, kept minimal: the big Scoopa logo (the
// hero's bookend), the tagline, the NAV line, the four pages, social and
// contact details (only once supplied), and the copyright.
// Ingredients bounce gently out of the bottom edge, below the links.
// Content: data/site.js
// ============================================================================
import Image from "next/image";
import { useEffect, useState } from "react";
import TransitionLink from "@/components/core/TransitionLink";
import FooterBounce from "@/components/layout/FooterBounce";
import { brand, contact, footer, pages, social } from "@/data/site";

export default function Footer() {
  // the visitor's year, so the line never goes stale
  const [year, setYear] = useState(null);
  useEffect(() => setYear(new Date().getFullYear()), []);

  return (
    <footer className="footer" data-theme="dark">
      <div className="footer__inner container">
        <div className="footer__brand">
          <p className="footer__tagline t-script">{brand.tagline}</p>
          <p className="footer__parent">{footer.parentLine}</p>
        </div>

        <nav className="footer__nav" aria-label="Footer">
          <ul>
            {pages.map((p) => (
              <li key={p.href}>
                <TransitionLink href={p.href} className="footer__link">
                  {p.label}
                </TransitionLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="footer__meta">
          <ul className="footer__social">
            {social.map((s) => (
              <li key={s.label}>
                {s.href ? (
                  <a className="footer__link" href={s.href} target="_blank" rel="noopener noreferrer">
                    {s.label}
                  </a>
                ) : (
                  <span className="footer__soon">
                    {s.label} <small>{footer.soon}</small>
                  </span>
                )}
              </li>
            ))}
          </ul>
          {(contact.email || contact.phone) && (
            <ul className="footer__contact">
              {contact.email && (
                <li>
                  <a className="footer__link" href={`mailto:${contact.email}`}>
                    {contact.email}
                  </a>
                </li>
              )}
              {contact.phone && (
                <li>
                  <a className="footer__link" href={`tel:${contact.phone.replace(/\s/g, "")}`}>
                    {contact.phone}
                  </a>
                </li>
              )}
            </ul>
          )}
          <p className="footer__copy">{footer.copyright.replace("{year}", year ?? "")}</p>
        </div>
      </div>

      <div className="footer__band">
        <Image className="footer__logo" src={brand.wordmark.src} width={brand.wordmark.width} height={brand.wordmark.height} alt={brand.name} sizes="90vw" />
        <FooterBounce />
      </div>
    </footer>
  );
}
