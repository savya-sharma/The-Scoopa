// /products — both product families: the slider, then every product by family.
import PageHeader from "@/components/layout/PageHeader";
import Products from "@/components/sections/Products";
import ProductGrid from "@/components/sections/ProductGrid";
import { pagesCopy } from "@/data/content";

export const metadata = { title: "Products", description: pagesCopy.products.text };

export default function ProductsPage() {
  const c = pagesCopy.products;
  return (
    <>
      <PageHeader label={c.label} heading={c.heading} text={c.text} dot="var(--teal)" />
      <Products id="range" compact />
      <ProductGrid />
    </>
  );
}
