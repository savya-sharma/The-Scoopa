"use client";

// ============================================================================
// CHAPTER 7 — LET'S CONNECT: "LET'S START SOMETHING GOOD."
// One heading, a short introduction and the form (EnquiryForm.js). Nothing
// decorative competes with the form: the label stickers (ScoopLabels.js)
// sit under the introduction. Also used by the /enquiry page.
// ============================================================================
import Eyebrow from "@/components/ui/Eyebrow";
import { RevealText } from "@/components/ui/Reveal";
import EnquiryForm from "@/components/sections/EnquiryForm";
import { LabelPile } from "@/components/ui/ScoopLabels";
import { enquiry, labelPiles } from "@/data/content";
import { contact } from "@/data/site";

export default function Enquiry({ id = "enquire", headingLevel = "h2" }) {
  return (
    <section id={id} className="enquiry" aria-labelledby={`${id}-title`}>
      <div className="enquiry__inner container">
        <div className="enquiry__intro heading-block">
          <Eyebrow dot="var(--pink)">{enquiry.label}</Eyebrow>
          <RevealText as={headingLevel} id={`${id}-title`} className="t-display enquiry__title">
            {enquiry.heading}
          </RevealText>
          <RevealText as="p" className="t-lead enquiry__text" delay={0.15}>
            {enquiry.text}
          </RevealText>
          {(contact.email || contact.phone) && (
            <ul className="enquiry__contact">
              {contact.email && (
                <li>
                  <a href={`mailto:${contact.email}`}>{contact.email}</a>
                </li>
              )}
              {contact.phone && (
                <li>
                  <a href={`tel:${contact.phone.replace(/\s/g, "")}`}>{contact.phone}</a>
                </li>
              )}
            </ul>
          )}
          <LabelPile className="enquiry__labels" items={labelPiles.enquiry} />
        </div>
        <div className="enquiry__form-wrap">
          <EnquiryForm />
        </div>
      </div>
    </section>
  );
}
