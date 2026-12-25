import { site } from './site.mjs';

/** Set SITE_LOOK when building to preview the other design without editing files. */
export const look = process.env.SITE_LOOK || site.look;
if (!Object.hasOwn(site.looks, look)) throw new Error(`Unknown look "${look}" in site.mjs or SITE_LOOK`);
export const colors = site.looks[look];
export const luxury = look === 'luxury';
