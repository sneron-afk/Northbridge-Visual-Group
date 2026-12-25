import { site } from '../src/config/site.mjs';

/**
 * One definition per form. The page markup, the browser validation and the
 * server validation all read from here, so they cannot drift apart.
 */
const FREQUENCIES = ['2 nights a week', '3 nights a week', '5 nights a week', '7 nights a week', 'Not sure yet'];

const name = { name: 'name', label: 'Your name', type: 'text', required: true, max: 100, autocomplete: 'name' };
const phone = { name: 'phone', label: 'Phone', type: 'tel', required: true, max: 30, autocomplete: 'tel' };
const consent = (label) => ({ name: 'consent', label, type: 'checkbox', required: true, wide: true, privacyLink: true, missing: 'Check this box so we have your permission to reply.' });

export const forms = {
  quote: {
    subject: 'Property quote request',
    submitLabel: 'Request a quote',
    success: 'Your request was delivered. We will reply using the contact details you gave us.',
    fields: [
      name,
      { name: 'company', label: 'Company', type: 'text', required: true, max: 120, autocomplete: 'organization' },
      { name: 'email', label: 'Business email', type: 'email', required: true, max: 200, autocomplete: 'email' },
      phone,
      { name: 'property', label: 'Property name', type: 'text', required: true, max: 150 },
      { name: 'location', label: 'Town or ZIP', type: 'text', required: true, max: 100 },
      { name: 'units', label: 'Approximate unit count', type: 'number', required: true, min: 1, maxValue: 20000 },
      { name: 'infrastructure', label: 'Trash setup on site', type: 'select', required: true, options: ['Dumpster', 'Compactor', 'Other', 'Not sure'] },
      { name: 'current', label: 'Valet trash today', type: 'select', required: true, options: ['No valet trash service', 'Have a provider now', 'Had it in the past', 'Not sure'] },
      { name: 'frequency', label: 'Preferred frequency', type: 'select', required: true, options: FREQUENCIES },
      { name: 'comments', label: 'Anything else we should know?', type: 'textarea', max: 2000, wide: true },
      consent(`${site.brand} may contact me about this request.`),
    ],
  },
  contact: {
    subject: 'General inquiry',
    submitLabel: 'Send message',
    success: 'Your message was delivered. We will reply to the email address you gave us.',
    fields: [
      name,
      { name: 'email', label: 'Email', type: 'email', required: true, max: 200, autocomplete: 'email' },
      { name: 'topic', label: 'I am a', type: 'select', required: true, wide: true, options: ['Property manager or owner', 'Resident', 'Job seeker', 'Other'] },
      { name: 'message', label: 'Message', type: 'textarea', required: true, max: 2000, wide: true },
      consent(`${site.brand} may contact me about this message.`),
    ],
  },
  careers: {
    subject: 'Careers interest',
    submitLabel: 'Send my interest',
    success: 'Your information was delivered. We will contact you if there is a possible route near you.',
    fields: [
      name,
      { name: 'email', label: 'Email', type: 'email', required: true, max: 200, autocomplete: 'email' },
      phone,
      { name: 'location', label: 'ZIP or preferred community', type: 'text', required: true, max: 120 },
      { name: 'availability', label: 'Evenings you are available', type: 'checkboxes', required: true, wide: true, options: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], missing: 'Choose at least one evening.' },
      { name: 'experience', label: 'Relevant experience', type: 'textarea', max: 2000, wide: true, hint: 'Please leave out your date of birth, Social Security number and ID numbers.' },
      { name: 'adult', label: 'I am 18 or older.', type: 'checkbox', required: true, wide: true, missing: 'You must be 18 or older to be considered.' },
      consent(`${site.brand} may contact me about work opportunities.`),
    ],
  },
};

const EMAIL = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]{2,}$/;

function check(field, raw) {
  if (field.type === 'checkboxes') {
    const picked = (Array.isArray(raw) ? raw : raw ? [raw] : []).map(String);
    if (picked.some((v) => !field.options.includes(v))) return { error: 'Choose from the listed options.' };
    if (field.required && !picked.length) return { error: field.missing };
    return { value: [...new Set(picked)] };
  }
  if (field.type === 'checkbox') {
    const on = raw === 'yes';
    if (field.required && !on) return { error: field.missing };
    return { value: on };
  }

  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value) {
    if (!field.required) return { value: '' };
    return { error: field.type === 'select' ? 'Choose an option.' : `Enter ${describe(field)}.` };
  }
  if (field.type === 'select') return field.options.includes(value) ? { value } : { error: 'Choose from the listed options.' };
  if (field.type === 'number') {
    const n = Number(value);
    if (!/^\d+$/.test(value) || n < field.min || n > field.maxValue) {
      return { error: `Enter a whole number from ${field.min} to ${field.maxValue.toLocaleString('en-US')}.` };
    }
    return { value: n };
  }
  if (value.length > field.max) return { error: `Keep this under ${field.max.toLocaleString('en-US')} characters.` };
  if (field.type === 'email' && !EMAIL.test(value)) return { error: 'Enter an email address like name@company.com.' };
  if (field.type === 'tel') {
    const digits = value.replace(/\D/g, '').length;
    if (!/^[\d\s().+\-x]+$/i.test(value) || digits < 10 || digits > 18) return { error: 'Enter a phone number with area code.' };
  }
  // Single-line answers can end up in an email subject, so no line breaks.
  if (field.type !== 'textarea' && /[\r\n]/.test(value)) return { error: 'Keep this on one line.' };
  return { value };
}

function describe(field) {
  const known = {
    name: 'your name', company: 'your company', email: 'your email address', phone: 'your phone number',
    property: 'the property name', location: field.label === 'Town or ZIP' ? 'a town or ZIP code' : 'a ZIP code or community',
    units: 'the approximate unit count', message: 'a message',
  };
  return known[field.name] ?? field.label.toLowerCase();
}

/** Returns { values, errors }. Unknown keys in the input are dropped. */
export function validate(formId, input) {
  const values = {};
  const errors = {};
  for (const field of forms[formId].fields) {
    const result = check(field, input[field.name]);
    if (result.error) errors[field.name] = result.error;
    else values[field.name] = result.value;
  }
  return { values, errors };
}

/** Turns FormData into a plain object, keeping multi-select answers as arrays. */
export function readFormData(formId, data) {
  const input = {};
  for (const field of forms[formId].fields) {
    input[field.name] = field.type === 'checkboxes' ? data.getAll(field.name) : data.get(field.name);
  }
  return input;
}
