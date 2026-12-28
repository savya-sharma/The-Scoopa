// The Scoopa story: the opening screen, then the chapters.
// Copy: data/content.js · products: data/products.js · site: data/site.js
import SplashHero from "@/components/sections/SplashHero";
import AboutUs from "@/components/sections/AboutUs";
import Products from "@/components/sections/Products";
import Manufacturing from "@/components/sections/Manufacturing";
import Location from "@/components/sections/Location";
import ParentBrand from "@/components/sections/ParentBrand";
import Enquiry from "@/components/sections/Enquiry";

export default function Home() {
  return (
    <>
      <SplashHero />
      <AboutUs />
      <Products />
      <Manufacturing />
      <Location />
      <ParentBrand />
      <Enquiry />
    </>
  );
}
  