import { forms, readFormData, validate } from '../../shared/forms.mjs';

const started = performance.now();

for (const form of document.querySelectorAll('form[data-form]')) {
  const formId = form.dataset.form;
  const button = form.querySelector('button[type=submit]');
  const status = form.querySelector('.form-status');
  form.noValidate = true;

  const showError = (name, message = '') => {
    form.querySelector(`[data-error="${name}"]`).textContent = message;
    for (const input of form.querySelectorAll(`[name="${name}"]`)) {
      if (message) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    }
  };
  const showErrors = (errors) => {
    for (const field of forms[formId].fields) showError(field.name, errors[field.name]);
    form.querySelector('[aria-invalid]')?.focus();
  };
  const showStatus = (kind, message) => {
    status.className = `form-status ${kind}`;
    status.textContent = message;
  };

  // Clear a message as soon as the answer becomes valid.
  form.addEventListener('input', ({ target }) => {
    if (!target.hasAttribute('aria-invalid')) return;
    const { errors } = validate(formId, readFormData(formId, new FormData(form)));
    if (!errors[target.name]) showError(target.name);
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    const data = new FormData(form);
    const { errors } = validate(formId, readFormData(formId, data));
    showErrors(errors);
    const count = Object.keys(errors).length;
    if (count) {
      showStatus('bad', `Not sent yet. ${count === 1 ? 'One answer needs' : `${count} answers need`} attention.`);
      return;
    }

    data.set('elapsed', String(Math.round(performance.now() - started)));
    button.disabled = true;
    showStatus('', 'Sending…');
    try {
      const response = await fetch(form.action, { method: 'POST', headers: { accept: 'application/json' }, body: new URLSearchParams(data) });
      const result = response.headers.get('content-type')?.includes('json') ? await response.json() : null;
      if (response.ok && result?.ok) {
        form.reset();
        showStatus('good', result.message);
      } else if (response.status === 429) {
        showStatus('bad', 'Too many tries in a short time, so this was not sent. Wait a minute and try again.');
      } else {
        if (result?.errors) showErrors(result.errors);
        showStatus('bad', result?.message ?? 'The form service did not respond, so nothing was sent. Please try again later.');
      }
    } catch {
      showStatus('bad', 'We could not confirm this was delivered. Check your connection and try again.');
    } finally {
      button.disabled = false;
    }
  });
}
