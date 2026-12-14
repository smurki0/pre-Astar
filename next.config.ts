import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // standalone is only for self-hosting (Docker/VPS). On Vercel the platform
  // provides its own adapter, so disable it there to avoid routing/size issues.
  output: process.env.VERCEL ? undefined : "standalone",
  /* config options here */
  typescript: {
    ignoreBuildErrors: false,
  },
  reactStrictMode: true,
  images: {
    // Admins can attach images from arbitrary hosts (their own CDN, image hosts,
    // etc.) as well as local uploads served from /public/uploads. Restricting
    // remotePatterns to a tiny whitelist meant any other host was blocked by the
    // Next.js image optimizer, so category/product/banner images saved with an
    // external URL showed in the dashboard (<img>) but not on the storefront
    // (<Image>). Allow every http(s) host; local /uploads paths are always allowed.
    // Trade-off: '**' lets anyone make our optimizer fetch/resize arbitrary
    // URLs (bandwidth + a mild SSRF surface into the optimizer). It stays
    // because "attach image by URL" is a real admin feature with no known
    // host list. Once the hosts actually used in production are audited,
    // narrow this to e.g. '*.public.blob.vercel-storage.com' plus those.
    remotePatterns: [
      { protocol: 'https', hostname: '**', port: '', pathname: '/**' },
      { protocol: 'http', hostname: '**', port: '', pathname: '/**' },
    ],
    // AVIF first (much smaller for photos), WebP fallback. The optimizer
    // picks per-browser from the Accept header.
    formats: ['image/avif', 'image/webp'],
    // Widths the srcset can request. Tuned to this storefront's layouts:
    // 2-col mobile grid cards (~50vw), 3-4 col desktop grids, full-width
    // hero, half-width product gallery. 2560 caps the hero/gallery on
    // large/retina screens so originals are never shipped as-is.
    deviceSizes: [360, 414, 640, 750, 828, 1080, 1200, 1600, 1920, 2048, 2560],
    // Fixed-size slots: 40px compare thumbs, 64-96px cart/checkout/gallery
    // thumbs, 144px compare image, ~160px logo (plus their 2x retina sizes).
    imageSizes: [16, 32, 40, 48, 64, 80, 96, 128, 160, 192, 256, 320, 384],
    // Qualities components may request: 60 thumbnails, 75 cards/categories
    // (default), 85 hero + product gallery.
    qualities: [60, 75, 85],
    // Uploaded files get unique names and never change in place, so cache
    // optimized variants for 30 days instead of re-optimizing. Note: an
    // external image replaced at the *same* URL can stay stale this long.
    minimumCacheTTL: 60 * 60 * 24 * 30,
    dangerouslyAllowSVG: false,
    unoptimized: false,
  },
};

export default nextConfig;
