import { site } from '../../src/config/site.mjs';
import { forms, readFormData, validate } from '../../shared/forms.mjs';
import { deliver, destinationFor } from '../../shared/delivery.mjs';

const MAX_BYTES = 20_000;
const MIN_FILL_MS = 2_500;

const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** JSON for the page script, a small HTML page for browsers without scripts. */
function reply(request, status, code, message, errors) {
  if (request.headers.get('accept')?.includes('application/json')) {
    return Response.json({ ok: status === 200, code, message, errors }, { status });
  }
  const list = errors ? `<ul>${Object.values(errors).map((e) => `<li>${escapeHtml(e)}</li>`).join('')}</ul>` : '';
  const title = status === 200 ? 'Delivered' : 'Not sent';
  const next = status === 200 ? '<a href="/">Return to the home page</a>' : 'Use your browser’s back button to return to the form.';
  return new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>${title} | ${site.brand}</title><body style="font:1.125rem/1.6 sans-serif;max-width:36rem;margin:4rem auto;padding:0 1.5rem"><h1>${title}</h1><p>${escapeHtml(message)}</p>${list}<p>${next}</p></body></html>`,
    { status, headers: { 'content-type': 'text/html; charset=utf-8' } },
  );
}

function sameSite(request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  return URL.canParse(origin) && new URL(origin).host === new URL(request.url).host;
}

export async function handle(request, { env = process.env, fetchImpl = fetch } = {}) {
  const formId = new URL(request.url).pathname.replace(/\/$/, '').split('/').pop();
  if (!Object.hasOwn(forms, formId)) return reply(request, 404, 'unknown_form', 'This form does not exist.');
  if (request.method !== 'POST') return reply(request, 405, 'method', 'Send this form from the website.');
  if (!sameSite(request)) return reply(request, 403, 'origin', 'Send this form from the website.');

  let data;
  try {
    const bytes = await request.arrayBuffer();
    if (bytes.byteLength > MAX_BYTES) return reply(request, 413, 'too_large', 'That is too much text to send. Shorten it and try again.');
    data = await new Response(bytes, { headers: { 'content-type': request.headers.get('content-type') ?? '' } }).formData();
  } catch {
    return reply(request, 400, 'unreadable', 'We could not read this form. Reload the page and try again.');
  }

  // Spam checks answer honestly instead of faking success, in case a real
  // person trips one (some autofill tools complete hidden fields).
  const elapsed = data.get('elapsed');
  if (data.get('website') || (elapsed && Number(elapsed) < MIN_FILL_MS)) {
    return reply(request, 400, 'spam', 'This looked automated, so it was not sent. Wait a few seconds and try again.');
  }

  const { values, errors } = validate(formId, readFormData(formId, data));
  if (Object.keys(errors).length) return reply(request, 422, 'invalid', 'Not sent yet. Some answers need attention.', errors);

  const destination = destinationFor(formId, env);
  if (!destination) return reply(request, 503, 'not_configured', 'This form is not connected yet, so nothing was sent or saved.');

  try {
    await deliver(destination, formId, values, fetchImpl);
  } catch (error) {
    // Log the reason only. Never log what the visitor typed.
    console.error(`Delivery failed for ${formId}: ${error.message}`);
    return reply(request, 502, 'delivery_failed', 'We could not deliver this, so please try again in a few minutes.');
  }
  return reply(request, 200, 'delivered', forms[formId].success);
}

export default (request) => handle(request);

export const config = {
  path: ['/api/quote', '/api/contact', '/api/careers'],
  // Enforced by Netlify before the function runs. Extra requests get HTTP 429.
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
