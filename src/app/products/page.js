// /products — both product families.
// For now just the page's name, in the middle of the screen.
import PageName from "@/components/layout/PageName";
import { pagesCopy } from "@/data/content";

export const metadata = { title: "Products", description: pagesCopy.products.text };

export default function ProductsPage() {
  return <PageName name="Products" />;
}
