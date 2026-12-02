import { validContactEmail } from '../lib/email';

const form = document.querySelector<HTMLFormElement>('#unsubscribe-form')!;
const endpoint = form.getAttribute('action')!;
const email = form.querySelector<HTMLInputElement>('#unsubscribe-email')!;
const button = form.querySelector<HTMLButtonElement>('button')!;
const fieldError = document.querySelector<HTMLElement>('#unsubscribe-field-error')!;
const error = document.querySelector<HTMLElement>('#unsubscribe-error')!;
const success = document.querySelector<HTMLElement>('#unsubscribe-success')!;
const linkNote = document.querySelector<HTMLElement>('#unsubscribe-link-note')!;
const progress = document.querySelector<HTMLElement>('#unsubscribe-progress')!;

let edited = false;
let submitting = false;
const url = new URL(location.href);
const token = url.searchParams.get('token') ?? new URLSearchParams(url.hash.slice(1)).get('token');
// Strip query strings and fragments before requests, future navigation or user interaction.
if (url.search || url.hash) history.replaceState(null, '', url.pathname);

function post(fields: Record<string, string>) {
  return fetch(endpoint, {
    method: 'POST',
    credentials: 'omit',
    cache: 'no-store',
    referrerPolicy: 'no-referrer',
    body: new URLSearchParams(fields),
    signal: AbortSignal.timeout(25_000),
  });
}

email.addEventListener('input', () => {
  edited = true;
  fieldError.hidden = true;
  email.removeAttribute('aria-invalid');
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submitting || form.hidden) return;
  edited = true;
  error.hidden = true;
  fieldError.hidden = true;
  email.removeAttribute('aria-invalid');
  if (!validContactEmail(email.value)) {
    fieldError.textContent = 'Enter a valid email address, such as name@example.com.';
    fieldError.hidden = false;
    email.setAttribute('aria-invalid', 'true');
    email.focus();
    return;
  }

  submitting = true;
  button.disabled = true;
  email.readOnly = true;
  button.textContent = 'Unsubscribing…';
  progress.textContent = 'Processing your request.';
  try {
    const website = String(new FormData(form).get('website') ?? '');
    const response = await post({ action: 'website-submit', email: email.value, website });
    if (!response.ok || (await response.json())?.ok !== true) throw new Error();
    email.value = '';
    form.hidden = true;
    success.hidden = false;
    success.focus();
  } catch {
    error.hidden = false;
    error.focus();
  } finally {
    submitting = false;
    button.disabled = false;
    email.readOnly = false;
    button.textContent = 'Unsubscribe';
    progress.textContent = '';
  }
});

form.noValidate = true;

if (token !== null) {
  void (async () => {
    try {
      if (!/^[a-zA-Z0-9_-]{43}$/.test(token)) throw new Error();
      const response = await post({ action: 'website-prefill', token });
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (typeof data?.email !== 'string' || !validContactEmail(data.email)) throw new Error();
      if (!edited && !email.value) email.value = data.email;
    } catch {
      if (!edited) linkNote.hidden = false;
    }
  })();
}
