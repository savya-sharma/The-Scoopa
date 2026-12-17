// The small editorial label above a heading. Use sparingly.
export default function Eyebrow({ children, className = "", dot }) {
  return (
    <p className={`eyebrow ${className}`} style={dot ? { "--eyebrow-dot": dot } : undefined}>
      {children}
    </p>
  );
}
