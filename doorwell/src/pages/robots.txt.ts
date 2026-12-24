import { site } from '../config/site.mjs';
// Crawling stays allowed before launch so search engines can read the noindex tag.
export const GET = () =>
  new Response(`User-agent: *\nAllow: /\n${site.launched && site.url ? `Sitemap: ${site.url}/sitemap.xml\n` : ''}`);
