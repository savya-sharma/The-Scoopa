import "./globals.css";
import { fontVariables } from "./fonts";
import { meta } from "@/data/site";
import TransitionProvider from "@/components/core/TransitionProvider";
import SmoothScroll from "@/components/core/SmoothScroll";
import Loader from "@/components/core/Loader";
import SiteNav from "@/components/core/SiteNav";
import Footer from "@/components/layout/Footer";
import StickerTrail from "@/components/core/StickerTrail";
import ProductFlight from "@/components/product/ProductFlight";

const INIT_SCRIPT = `(function(){var d=document.documentElement;d.classList.add('js');try{history.scrollRestoration='manual';if(location.hash){window.__scoopaHash=location.hash;history.replaceState(history.state,'',location.pathname+location.search)}}catch(e){}})();`;

export const metadata = {
  title: { default: meta.title, template: "%s · Scoopa" },
  description: meta.description,
  icons: { icon: { url: "/logo.svg", type: "image/svg+xml" } },
  openGraph: { title: meta.title, description: meta.description, type: "website" },
};

export const viewport = {
  themeColor: meta.themeColor,
  width: "device-width",
  initialScale: 1,
};

// The shell every page shares. Everything here stays mounted across route
// changes: the smooth scroll, the navigation, the footer, the melt curtain
// (TransitionProvider), the box that flies between the product slider and
// a product's page (ProductFlight), the cursor's ingredient sticker trail
// (StickerTrail) and the one-time loader.
export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${fontVariables} is-loading`} suppressHydrationWarning>
      <head>
        {/* Before first paint:
            • mark JS as available (enables the loader and the
              hidden-until-revealed text; without JS everything is simply
              visible and the loader never shows)
            • always start at the top: a /#section link is held back here
              (so the browser doesn't jump before the animations are set up)
              and SmoothScroll goes there once the loader has finished */}
        <script dangerouslySetInnerHTML={{ __html: INIT_SCRIPT }} />
      </head>
      <body>
        <TransitionProvider>
          <SmoothScroll />
          <SiteNav />
          <main id="main" tabIndex={-1}>
            {children}
          </main>
          <Footer />
          <ProductFlight />
          <StickerTrail />
          <Loader />
        </TransitionProvider>
      </body>
    </html>
  );
}
