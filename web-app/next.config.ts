import type { NextConfig } from "next";

/**
 * Pin the bundler root to this directory.
 *
 * Next infers the project root from the nearest lockfile, and a stray
 * `package-lock.json` plus `node_modules` in the user's home folder wins that
 * search, which makes dependency resolution happen against the wrong tree.
 * Tailwind itself runs through `postcss.config.mjs`.
 */
const projectRoot = __dirname;

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: projectRoot,
  },
};

export default nextConfig;
