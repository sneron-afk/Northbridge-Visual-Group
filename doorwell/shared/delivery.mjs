import { forms } from './forms.mjs';

/**
 * Where a form's submissions go, or null when nothing is configured.
 * Each form has its own settings and there is deliberately no fallback between
 * them, so applicant details cannot land in the sales inbox by accident.
 */
export function destinationFor(formId, env) {
  const key = formId.toUpperCase();
  const webhook = env[`${key}_WEBHOOK_URL`];
  if (webhook) {
    return URL.canParse(webhook) && new URL(webhook).protocol === 'https:' ? { kind: 'webhook', url: webhook } : null;
  }
  const to = env[`${key}_TO_EMAIL`];
  if (to && env.RESEND_API_KEY && env.FORMS_FROM_EMAIL) {
    return { kind: 'email', to, from: env.FORMS_FROM_EMAIL, apiKey: env.RESEND_API_KEY };
  }
  return null;
}

function asText(formId, values) {
  return forms[formId].fields
    .map((f) => {
      const v = values[f.name];
      const shown = Array.isArray(v) ? v.join(', ') : v === true ? 'Yes' : v === '' ? '(blank)' : v;
      return `${f.label}: ${shown}`;
    })
    .join('\n');
}

/** Resolves only when the destination accepted the submission. */
export async function deliver(destination, formId, values, fetchImpl = fetch) {
  const { subject } = forms[formId];
  const receivedAt = new Date().toISOString();
  let url = destination.url;
  const headers = { 'content-type': 'application/json' };
  let body = { form: formId, receivedAt, ...values };

  if (destination.kind === 'email') {
    url = 'https://api.resend.com/emails';
    headers.authorization = `Bearer ${destination.apiKey}`;
    const about = values.property || values.topic || values.location;
    body = {
      from: destination.from,
      to: [destination.to],
      reply_to: values.email,
      subject: `${subject}: ${about}`,
      text: `${asText(formId, values)}\n\nReceived ${receivedAt}`,
    };
  }

  const response = await fetchImpl(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Destination answered ${response.status}`);
}
