/** @type {import('next').NextConfig} */
const nextConfig = {
  // older addresses from earlier versions of the site
  async redirects() {
    return [
      { source: "/flavours", destination: "/products", permanent: false },
      { source: "/flavours/:slug", destination: "/products", permanent: false },
      { source: "/contact", destination: "/enquiry", permanent: false },
      { source: "/brand-personality", destination: "/about", permanent: false },
    ];
  },
};

export default nextConfig;
