// ============================================================================
// Small pill labels floating around the scene. Positions are in scene units
// (the SVG's 1200 × 620 viewBox), so they stay next to the drawing at any
// size; phones use their own positions (--mx / --my) and may hide a pill.
// ============================================================================

export default function FloatingLabels({ labels }) {
  return (
    <ul className="hero-labels" aria-hidden="true">
      {labels.map((l) => (
        <li
          key={l.text}
          className={`hero-label hero-label--${l.tone}${l.phone === false ? " hero-label--wide" : ""}`}
          data-depth={l.depth}
          style={{ "--x": l.x, "--y": l.y, "--mx": l.mx ?? l.x, "--my": l.my ?? l.y, "--r": `${l.r}deg` }}
        >
          <span className="hero-label__in">{l.text}</span>
        </li>
      ))}
    </ul>
  );
}
