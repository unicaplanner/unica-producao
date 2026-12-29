import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Fotos do produto Unica Box vindas do CDN do Shopify (landing page publica).
    remotePatterns: [{ protocol: "https", hostname: "cdn.shopify.com", pathname: "/s/files/**" }],
  },
};

export default nextConfig;
