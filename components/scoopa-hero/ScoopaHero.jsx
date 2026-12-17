import ScoopaMascot from './ScoopaMascot.jsx';
import './ScoopaHero.css';

/**
 * <ScoopaHero /> — brand hero: big SCOOPA wordmark, tagline, one CTA and the
 * 3D mascot (with its blink / wave / "Hello!" idle life).
 *
 * Server-component friendly: this file has no hooks or browser APIs, so the
 * heading, tagline and CTA are server-rendered. Only <ScoopaMascot /> is a
 * client component ('use client'). Function props (onCtaClick, mascotProps.onReady)
 * can only be passed from a client component, as usual in the App Router.
 */

export const SCOOPA_COLORS = {
  background: '#FFF8E9',
  navy: '#102D70',
  orange: '#FF7138',
  yellow: '#FFC928',
  teal: '#16A995',
};

// Tagline words take the accent colours in turn: Scoop. / Smile. / Repeat.
const ACCENTS = ['orange', 'teal', 'navy'];

export default function ScoopaHero({
  title = 'SCOOPA',
  tagline = 'Scoop. Smile. Repeat.',
  ctaLabel = 'Explore Flavours',
  ctaHref = '#flavours',
  onCtaClick,
  ctaComponent: Cta = 'a', // e.g. next/link's Link
  colors, // partial override of SCOOPA_COLORS
  mascotPosition = 'right', // 'right' | 'left' (desktop); the mascot always follows the copy on mobile
  fullHeight = true, // min-height: 100svh (override with the --scoopa-hero-min-height CSS variable)
  headingLevel = 1,
  showMascot = true,
  mascotProps, // forwarded to <ScoopaMascot /> (quality, interactions, helloText, animationConfig, ...)
  id,
  className = '',
  style,
}) {
  const c = { ...SCOOPA_COLORS, ...colors };
  const Heading = `h${Math.min(6, Math.max(1, headingLevel))}`;
  const words = tagline ? tagline.split(/(?<=\.)\s+/) : [];
  const vars = {
    '--scoopa-bg': c.background,
    '--scoopa-navy': c.navy,
    '--scoopa-orange': c.orange,
    '--scoopa-yellow': c.yellow,
    '--scoopa-teal': c.teal,
    ...style,
  };
  const classes = [
    'scoopa-hero',
    mascotPosition === 'left' && 'scoopa-hero--mascot-left',
    fullHeight && 'scoopa-hero--full',
    !showMascot && 'scoopa-hero--no-mascot',
    className,
  ].filter(Boolean).join(' ');

  return (
    <section id={id} className={classes} style={vars} aria-label={`${title} — ${tagline}`}>
      <div className="scoopa-hero__inner">
        <div className="scoopa-hero__copy">
          <Heading className="scoopa-hero__title">{title}</Heading>
          {words.length > 0 && (
            <p className="scoopa-hero__tagline">
              {words.map((w, i) => (
                <span key={i} className={`scoopa-hero__word scoopa-hero__word--${ACCENTS[i % ACCENTS.length]}`}>
                  {w}
                </span>
              ))}
            </p>
          )}
          {ctaLabel && (
            <Cta className="scoopa-hero__cta" href={ctaHref} onClick={onCtaClick}>
              <span>{ctaLabel}</span>
              <svg className="scoopa-hero__cta-icon" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                <path d="M4 10h11m-4.5-4.5L15 10l-4.5 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Cta>
          )}
        </div>
        {showMascot && (
          <div className="scoopa-hero__stage">
            <div className="scoopa-hero__disc" aria-hidden="true" />
            <ScoopaMascot className="scoopa-hero__mascot" {...mascotProps} />
          </div>
        )}
      </div>
    </section>
  );
}
