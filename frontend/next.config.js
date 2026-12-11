const backend = process.env.FOUNDERPILOT_API_PROXY?.replace(/\/$/, "");

module.exports = {
  reactStrictMode: true,
  ...(backend && {
    experimental: { proxyTimeout: 30 * 60 * 1000 },
    async rewrites() {
      return [{ source: "/api/:path*", destination: `${backend}/api/:path*` }];
    },
  }),
};
