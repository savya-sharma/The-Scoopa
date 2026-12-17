// The opening of a separate page: a small label, one big heading, one line.
import Eyebrow from "@/components/ui/Eyebrow";
import { RevealText } from "@/components/ui/Reveal";

export default function PageHeader({ label, heading, text, dot }) {
  return (
    <header className="page-header container">
      <Eyebrow dot={dot}>{label}</Eyebrow>
      <RevealText as="h1" type="lines" afterLoad className="t-display page-header__title">
        {heading}
      </RevealText>
      {text && <p className="t-lead page-header__text">{text}</p>}
    </header>
  );
}
