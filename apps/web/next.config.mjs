export default {
  devIndicators: false,
  experimental: { proxyClientMaxBodySize: "12mb" },
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination:
          (process.env.API_URL || "http://127.0.0.1:18317") + "/api/v1/:path*",
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
};

