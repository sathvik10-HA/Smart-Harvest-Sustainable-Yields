/**
 * Tailwind v4 through Next's built-in CSS pipeline.
 *
 * The `@import "tailwindcss"` at the top of `globals.css` is expanded by this
 * plugin. Next's Turbopack picks up `postcss.config.mjs` automatically, so no
 * custom `turbopack.rules` entry is needed — the alternative
 * `@tailwindcss/turbopack` loader resolved its source-map dependencies against
 * the wrong `node_modules` tree and broke `next build`.
 */
export default {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};
