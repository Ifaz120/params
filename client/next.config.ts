import type { NextConfig } from "next";

// API_ORIGIN is the address of the Express server WITHOUT "/api" at the end,
// for example "https://params-server.onrender.com". It is set on Vercel only.
// Leave it unset in development: the client then calls the server directly
// (NEXT_PUBLIC_API_URL) and no proxy is needed.
//
// It is read when the site is built, so changing it on Vercel needs a redeploy.
const apiOrigin = (process.env.API_ORIGIN ?? "").trim().replace(/\/+$/, "");

if (apiOrigin && !/^https?:\/\/[^/\s]+$/.test(apiOrigin)) {
  throw new Error(
    `API_ORIGIN must look like https://your-server.onrender.com (no path, no trailing slash). Got: ${apiOrigin}`
  );
}

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  // The /api proxy. The browser asks the website (same site as the page),
  // and Vercel passes the request on to the server. The login cookie the
  // server sets therefore belongs to the website, so Safari and iPhone
  // accept it. See docs/adr/0007-api-proxy-first-party-cookie.md.
  async rewrites() {
    if (!apiOrigin) return [];
    return [
      {
        source: "/api/:path*",
        destination: `${apiOrigin}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
