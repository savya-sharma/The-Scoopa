// /about — the Scoopa story and its place within NAV.
import PageHeader from "@/components/layout/PageHeader";
import Story from "@/components/sections/Story";
import ParentBrand from "@/components/sections/ParentBrand";
import TransitionLink from "@/components/core/TransitionLink";
import { pagesCopy } from "@/data/content";

export const metadata = { title: "About", description: pagesCopy.about.text };

export default function AboutPage() {
  const c = pagesCopy.about;
  return (
    <>
      <PageHeader label={c.label} heading={c.heading} text={c.text} dot="var(--pink)" />
      <Story id="about-story" showCta={false} priority />
      <ParentBrand id="about-nav" />
      <section className="page-cta container">
        <TransitionLink href="/enquiry" className="btn">
          <span className="btn__label">Make an enquiry</span>
        </TransitionLink>
      </section>
    </>
  );
}
