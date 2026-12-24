import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handle } from '../netlify/functions/submit.mjs';
import { destinationFor } from '../shared/delivery.mjs';

const quote = {
  name: 'Test Person', company: 'Test Co', email: 'test@example.com', phone: '(555) 555-0100', property: 'Sample Court',
  location: '00000', units: '200', infrastructure: 'Dumpster', current: 'Not sure', frequency: 'Not sure yet', comments: '', consent: 'yes', elapsed: '9000',
};
const careers = [
  ['name', 'Test Person'], ['email', 'test@example.com'], ['phone', '555-555-0100'], ['location', '00000'],
  ['availability', 'Sunday'], ['availability', 'Monday'], ['adult', 'yes'], ['consent', 'yes'],
];
const emailEnv = { RESEND_API_KEY: 'k', FORMS_FROM_EMAIL: 'site@example.com', QUOTE_TO_EMAIL: 'sales@example.com' };

function post(form, fields, headers = {}) {
  return new Request(`https://site.test/api/${form}`, {
    method: 'POST', body: new URLSearchParams(fields), headers: { accept: 'application/json', origin: 'https://site.test', ...headers },
  });
}
function recorder(status = 200) {
  const calls = [];
  return { calls, fetchImpl: async (url, init) => { calls.push({ url, ...init, body: JSON.parse(init.body) }); return new Response('{}', { status }); } };
}

test('reports success only after the destination accepts', async () => {
  const r = recorder();
  const res = await handle(post('quote', quote), { env: emailEnv, ...r });
  assert.equal(res.status, 200);
  assert.deepEqual(r.calls[0].body.to, ['sales@example.com']);
  assert.match(r.calls[0].body.text, /Approximate unit count: 200/);
});

test('reports failure when the destination rejects or is unreachable', async () => {
  assert.equal((await handle(post('quote', quote), { env: emailEnv, ...recorder(500) })).status, 502);
  const down = async () => { throw new Error('down'); };
  assert.equal((await handle(post('quote', quote), { env: emailEnv, fetchImpl: down })).status, 502);
});

test('says so when no destination is configured', async () => {
  const res = await handle(post('quote', quote), { env: {} });
  assert.equal(res.status, 503);
  assert.equal((await res.json()).code, 'not_configured');
});

test('applicants never fall back to the sales inbox', async () => {
  assert.equal(destinationFor('careers', emailEnv), null);
  const r = recorder();
  const res = await handle(post('careers', careers), { env: { ...emailEnv, CAREERS_WEBHOOK_URL: 'https://hr.test/in' }, ...r });
  assert.equal(res.status, 200);
  assert.equal(r.calls[0].url, 'https://hr.test/in');
  assert.deepEqual(r.calls[0].body.availability, ['Sunday', 'Monday']);
});

test('requires applicants to confirm they are 18 or older', async () => {
  const res = await handle(post('careers', careers.filter(([k]) => k !== 'adult')), { env: {} });
  assert.equal(res.status, 422);
  assert.ok((await res.json()).errors.adult);
});

test('rejects invalid answers and drops unknown fields', async () => {
  const bad = { ...quote, email: 'nope', phone: '12', units: '1.5', frequency: 'hourly', name: 'a\nBcc: x', consent: '' };
  const res = await handle(post('quote', bad), { env: emailEnv, ...recorder() });
  assert.equal(res.status, 422);
  assert.deepEqual(Object.keys((await res.json()).errors).sort(), ['consent', 'email', 'frequency', 'name', 'phone', 'units']);
  const r = recorder();
  await handle(post('quote', { ...quote, ssn: '1' }), { env: { QUOTE_WEBHOOK_URL: 'https://crm.test/' }, ...r });
  assert.equal('ssn' in r.calls[0].body, false);
});

test('blocks spam, other origins, oversized bodies and unknown forms', async () => {
  const opts = { env: emailEnv, ...recorder() };
  assert.equal((await handle(post('quote', { ...quote, website: 'x' }), opts)).status, 400);
  assert.equal((await handle(post('quote', { ...quote, elapsed: '100' }), opts)).status, 400);
  assert.equal((await handle(post('quote', quote, { origin: 'https://evil.test' }), opts)).status, 403);
  assert.equal((await handle(post('quote', { ...quote, comments: 'x'.repeat(30000) }), opts)).status, 413);
  assert.equal((await handle(post('constructor', quote), opts)).status, 404);
  assert.equal(opts.calls.length, 0);
});

test('refuses webhooks that are not https', () => {
  assert.equal(destinationFor('quote', { QUOTE_WEBHOOK_URL: 'http://crm.test' }), null);
});

test('answers with a readable page when scripts are off', async () => {
  const res = await handle(post('quote', quote, { accept: 'text/html' }), { env: {} });
  assert.match(await res.text(), /nothing was sent or saved/);
});
