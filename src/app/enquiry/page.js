// /enquiry — the enquiry form.
// For now just the page's name, in the middle of the screen.
import PageName from "@/components/layout/PageName";
import { enquiry } from "@/data/content";

export const metadata = { title: "Enquiry", description: enquiry.text };

export default function EnquiryPage() {
  return <PageName name="Enquiry" />;
}
