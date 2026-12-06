/** @type {import('next').NextConfig} */

const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname:
          "firebasestorage.googleapis.com",
        pathname: "/v0/b/**",
      },
    ],
  },

  // Let browsers keep the site's static images instead of re-downloading
  // them on every visit. After replacing an image, run
  // scripts/optimize-images.mjs; changes reach returning visitors within the
  // max-age (stale copies are refreshed in the background).
  async headers() {
    return [
      {
        source: "/img/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000, stale-while-revalidate=86400",
          },
        ],
      },
    ];
  },

  eslint: {
    ignoreDuringBuilds: true,
  },

  typescript: {
    ignoreBuildErrors: true,
  },

  serverExternalPackages: [
    "iyzipay",
    "postman-request",
    "@postman/tough-cookie",
  ],

  outputFileTracingIncludes: {
    "/api/iyzico/initialize": [
      "./node_modules/iyzipay/**/*",
      "./node_modules/postman-request/**/*",
      "./node_modules/@postman/tough-cookie/**/*",
    ],

    "/api/iyzico/callback": [
      "./node_modules/iyzipay/**/*",
      "./node_modules/postman-request/**/*",
      "./node_modules/@postman/tough-cookie/**/*",
    ],
  },
};

module.exports = nextConfig;
