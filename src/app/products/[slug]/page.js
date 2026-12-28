// /products/[slug] — one flavour's own page (all eight share
// components/product/ProductExperience.js). Built ahead for every product in
// data/products.js; any other slug is a 404.
import { notFound } from "next/navigation";
import ProductExperience from "@/components/product/ProductExperience";
import { categoryById, productBySlug, products } from "@/data/products";

export const dynamicParams = false;

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = productBySlug(slug);
  if (!p) return {};
  return { title: p.name, description: `${p.name}, ${categoryById(p.category).name} by Scoopa. ${p.description}` };
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  if (!productBySlug(slug)) notFound();
  // keyed: moving between flavours starts each page fresh
  return <ProductExperience key={slug} slug={slug} />;
}
