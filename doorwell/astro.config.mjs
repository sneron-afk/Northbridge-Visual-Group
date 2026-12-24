import { defineConfig } from 'astro/config';
import { site } from './src/config/site.mjs';

export default defineConfig({
  site: site.url ?? undefined,
  trailingSlash: 'always',
  // Keep scripts and styles in separate files so the Content-Security-Policy
  // in netlify.toml can forbid inline scripts.
  build: { inlineStylesheets: 'never' },
  vite: { build: { assetsInlineLimit: 0 } },
});
