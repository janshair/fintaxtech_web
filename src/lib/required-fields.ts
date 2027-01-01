import { validContactEmail } from './email';
import { validWhatsAppNumber } from './phone';

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** Returns a check that focuses and describes the first empty or invalid required field. */
export function requiredFields(form: HTMLFormElement, messages: Record<string, string>) {
  const fields = form.querySelectorAll<Field>('[required]');
  const fieldError = document.createElement('p');
  fieldError.id = form.id + '-field-error';
  fieldError.className = 'contact-field-error';
  let invalidField: Field | undefined;

  function problem(field: Field) {
    if (!field.value.trim()) return messages[field.name];
    if (field.name === 'email' && !validContactEmail(field.value))
      return 'Enter an email address in the format name@example.com.';
    if (field.name === 'phone' && !validWhatsAppNumber(field.value))
      return 'Enter a full phone number, such as 07700 900123.';
  }

  function clear() {
    invalidField?.removeAttribute('aria-invalid');
    invalidField?.removeAttribute('aria-describedby');
    invalidField = undefined;
    fieldError.remove();
  }

  form.addEventListener('input', (event) => {
    if (invalidField && event.target === invalidField && !problem(invalidField)) clear();
  });

  return function valid() {
    clear();
    for (const field of fields) {
      const message = problem(field);
      if (!message) continue;
      invalidField = field;
      fieldError.textContent = message;
      field.after(fieldError);
      field.setAttribute('aria-describedby', fieldError.id);
      field.setAttribute('aria-invalid', 'true');
      field.focus();
      return false;
    }
    return true;
  };
}
