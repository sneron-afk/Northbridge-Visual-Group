# Valet District website

A static [Astro](https://astro.build) site with one Netlify function that receives the forms. It is independent of the other site in this repository.

This repository is public. Keep internal pricing, financial projections, prospect lists and applicant details out of it.

## Run it

Requires Node 22.23.4 or newer.

```bash
npm install
```

```bash
npm run dev
```

`npm run dev` serves the pages only. To run the form function too, copy `.env.example` to `.env` and use the Netlify CLI (`npx netlify-cli dev`). `npm test` checks form validation and delivery, and `npm run build` writes the site to `dist/`.

## Where things live

| To change | Edit |
| --- | --- |
| Name, tagline, contact details, towns, design, colors, pay text | `src/config/site.mjs` |
| Shared copy: steps, benefits, FAQ | `src/config/content.mjs` |
| Page copy | `src/pages/` |
| Form fields and validation (browser and server) | `shared/forms.mjs` |
| Where submissions go | `shared/delivery.mjs` and environment variables |

There are two designs with the same copy. Choose one with `look` in `site.mjs` (`classic` or `luxury`), or build the other without editing files: `SITE_LOOK=luxury npm run build`. Luxury styles are in `src/styles/luxury.css`.

A `null` in `site.mjs` appears on the site as a bracketed placeholder.

## Deploy on Netlify

1. Create a **new** Netlify site from this repository and set its base directory to `valet-district`. The build settings and security headers come from `valet-district/netlify.toml`.
2. Add the environment variables below with both the **Builds** and **Functions** scopes. The build uses them to decide whether to show the "not connected" notice.
3. Redeploy, then send one real test through each form and confirm that it arrives.

The other site publishes the repository root, so once this folder is on its production branch, these source files are also reachable there under `/valet-district/`. Moving Valet District to its own repository avoids that.

## Connect the forms

Each form is configured separately and has no fallback. Until then it says it is not connected and refuses submissions.

| Form | Email | or webhook |
| --- | --- | --- |
| Quote | `QUOTE_TO_EMAIL` | `QUOTE_WEBHOOK_URL` |
| General message | `CONTACT_TO_EMAIL` | `CONTACT_WEBHOOK_URL` |
| Careers | `CAREERS_TO_EMAIL` | `CAREERS_WEBHOOK_URL` |

Email also needs a [Resend](https://resend.com) account with a verified sending domain: `RESEND_API_KEY` and `FORMS_FROM_EMAIL`. Webhooks must use https and receive JSON. Send careers to a different inbox from quotes.

The site shows success only after the destination accepts a submission. Protection includes server validation, a hidden trap field, a minimum fill time, an origin check, a size limit, and Netlify rate limiting (5 posts a minute per visitor). Rate limiting works only on Netlify, so check it after deploying.

## Before launch

- [ ] Verify name, trademark and domain; set `url`, `legalEntity`, `phone` and `email`
- [ ] Legal review of the privacy notice and terms; set the effective date and retention periods
- [ ] Confirm coverage towns, container policy, limits and disposal rules
- [ ] Confirm that the careers page matches the actual role; set `careersPay` only if approved
- [ ] Connect and test all three forms
- [ ] Set `businessDetailsVerified: true` to publish business structured data
- [ ] Set `launched: true` to remove the preview bar and allow search indexing
