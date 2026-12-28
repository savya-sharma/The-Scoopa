// /enquiry — the enquiry form on its own page.
import Enquiry from "@/components/sections/Enquiry";
import { enquiry } from "@/data/content";

export const metadata = { title: "Enquiry", description: enquiry.text };

export default function EnquiryPage() {
  return (
    <div className="page-top">
      <Enquiry id="enquiry" headingLevel="h1" />
    </div>
  );
}
