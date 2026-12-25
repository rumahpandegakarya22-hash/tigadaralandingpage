import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      // /admin/sso memasang Referrer-Policy sendiri (no-referrer), jangan ditimpa.
      { source: "/((?!admin/sso).*)", headers: [{ key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }] },
    ];
  },
  images: {
    loader: "custom",
    loaderFile: "./lib/image-loader.ts",
    qualities: [75, 90],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "picsum.photos",
      },
      {
        protocol: "https",
        hostname: "fastly.picsum.photos",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
};

export default nextConfig;
