/**
 * Central configuration for the Valet District website.
 *
 * Anything set to `null` is unresolved business information. The site shows a
 * clearly marked placeholder for it until you replace null with a real value.
 *
 * This repository is public. Do not put internal pricing, margins, prospect
 * names or recruiting details in this file.
 */
export const site = {
  /**
   * Set to true only when the site is approved for the public. While false,
   * every page tells search engines not to index it and shows a preview notice.
   */
  launched: false,

  brand: 'Valet District',
  wordmark: 'valet district',
  descriptor: 'Trash Collection',
  fullName: 'Valet District',
  tagline: 'Better living starts at your door.',
  secondaryMessage: 'Cleaner communities. Easier living.',

  /** Final address, for example 'https://www.example.com'. No trailing slash. */
  url: null,
  /** Registered legal entity name, used in the footer and legal pages. */
  legalEntity: null,
  /** Display format, for example '(555) 555-0100'. */
  phone: null,
  email: null,
  /** Effective date for the privacy notice and terms, once legally reviewed. */
  legalEffectiveDate: null,
  /** How long submissions are kept, for example '24 months'. */
  leadRetention: null,
  applicantRetention: null,

  /**
   * Turn on after the name, entity, phone and email above are verified. It adds
   * LocalBusiness structured data for search engines.
   */
  businessDetailsVerified: false,

  /** Approved public pay text, for example '$X to $Y per hour'. */
  careersPay: null,

  region: 'North and Central New Jersey',
  /** Towns we want to serve. These are not claims of current coverage. */
  serviceAreas: [
    { county: 'Middlesex County', towns: ['Dunellen', 'Edison', 'Metuchen', 'New Brunswick', 'Piscataway', 'South Plainfield', 'Woodbridge'] },
    { county: 'Union County', towns: ['Cranford', 'Plainfield', 'Rahway', 'Springfield', 'Union'] },
    { county: 'Somerset County', towns: ['Bound Brook', 'Somerville'] },
  ],

  /** Which design to build: 'classic' or 'luxury'. Both share the same copy. */
  look: 'classic',

  /** Emitted as CSS custom properties, so a change here recolors every page. */
  looks: {
    classic: {
      forest: '#17392c',
      'forest-deep': '#0e271d',
      'forest-lift': '#23503f',
      paper: '#fbf9f3',
      sage: '#b4c4ae',
      'sage-pale': '#e4eadd',
      ink: '#16241d',
      'ink-soft': '#4b5b52',
      lamp: '#f3cf86',
      error: '#a32a1c',
    },
    luxury: {
      forest: '#10261e',
      'forest-deep': '#091812',
      'forest-lift': '#1d3d31',
      paper: '#ffffff',
      sage: '#c9cbc6',
      'sage-pale': '#eeefec',
      ink: '#121a16',
      'ink-soft': '#515a55',
      lamp: '#d3b27c',
      error: '#a32a1c',
    },
  },
};

export const nav = [
  { label: 'Home', href: '/' },
  { label: 'Property Managers', href: '/property-managers/' },
  { label: 'How It Works', href: '/how-it-works/' },
  { label: 'Service Areas', href: '/service-areas/' },
  { label: 'Careers', href: '/careers/' },
  { label: 'Contact', href: '/contact/' },
];

export const quoteHref = '/contact/#quote';
