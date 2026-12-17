// The Scoopa story, in seven chapters.
// Copy: data/content.js · products: data/products.js · site: data/site.js
import MascotHero from "@/components/sections/MascotHero";
import RibbonMarquee from "@/components/sections/RibbonMarquee";
import Joy from "@/components/sections/Joy";
import Products from "@/components/sections/Products";
import Manufacturing from "@/components/sections/Manufacturing";
import Location from "@/components/sections/Location";
import ParentBrand from "@/components/sections/ParentBrand";
import Enquiry from "@/components/sections/Enquiry";

export default function Home() {
  return (
    <>
      <MascotHero />
      <RibbonMarquee />
      <Joy />
      <Products />
      <Manufacturing />
      <Location />
      <ParentBrand />
      <Enquiry />
    </>
  );
}
  