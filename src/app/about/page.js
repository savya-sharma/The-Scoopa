// /about — the Scoopa story and its place within NAV.
// For now just the page's name, in the middle of the screen.
import PageName from "@/components/layout/PageName";
import { pagesCopy } from "@/data/content";

export const metadata = { title: "About", description: pagesCopy.about.text };

export default function AboutPage() {
  return <PageName name="About" />;
}
