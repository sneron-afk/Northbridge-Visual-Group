import { nav, site } from '../config/site.mjs';
export const GET = () => {
  const paths = site.launched && site.url ? [...nav.map((n) => n.href), '/privacy/', '/terms/'] : [];
  const urls = paths.map((p) => `<url><loc>${site.url}${p}</loc></url>`).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, { headers: { 'content-type': 'application/xml' } });
};
