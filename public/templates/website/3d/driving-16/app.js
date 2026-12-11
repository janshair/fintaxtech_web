(() => {
  'use strict';
  // Business name dialog. It opens only when "Change business name" is
  // clicked: never on a timer, never on scroll.
  const identity = window.drivingIdentity;
  identity.stop();
  identity.hydrate();
  const dialog = document.querySelector('#name-dialog');
  const edit = document.querySelector('[data-edit]');
  const input = document.querySelector('#business-name');
  function open() {
    input.value = identity.read().name;
    dialog.showModal();
    input.focus();
  }
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => edit.focus({ preventScroll: true }));
  edit.addEventListener('click', open);
  function setName(value) {
    const url = new URL(location.href);
    if (value) url.searchParams.set('name', value);
    else url.searchParams.delete('name');
    history.replaceState(history.state, '', url);
    identity.hydrate();
    dialog.close();
    document.querySelector('#announcement').textContent =
      'Preview updated for ' + (identity.read().name || identity.sample);
    // The roof sign on the 3D car and the lesson card listen for this.
    dispatchEvent(new Event('driving-identity-change'));
  }
  document.querySelector('#name-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const value = identity.clean(input.value, 100);
    document.querySelector('#name-error').textContent = value
      ? ''
      : 'Enter your business name, or go back to the sample.';
    input.setAttribute('aria-invalid', String(!value));
    if (value) setName(value);
    else input.focus();
  });
  document.querySelector('#restore-name').addEventListener('click', () => {
    document.querySelector('#name-error').textContent = '';
    setName('');
  });
})();
