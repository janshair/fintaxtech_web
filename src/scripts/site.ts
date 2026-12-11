import { readPreference, writePreference } from '../lib/storage';
import { hasAnalyticsConsent, setAnalyticsConsent, track } from '../lib/analytics';

const headerBrand = document.querySelector<HTMLElement>('[data-header-brand]');
const wordmarkToggle = headerBrand?.querySelector<HTMLButtonElement>('[data-wordmark-toggle]');
if (headerBrand && wordmarkToggle) {
  const setPaused = (paused: boolean) => {
    headerBrand.toggleAttribute('data-wordmark-paused', paused);
    wordmarkToggle.setAttribute(
      'aria-label',
      paused ? 'Resume brand animation' : 'Pause brand animation',
    );
  };
  setPaused(readPreference('wordmark-motion') === 'paused');
  wordmarkToggle.addEventListener('click', () => {
    const paused = !headerBrand.hasAttribute('data-wordmark-paused');
    setPaused(paused);
    writePreference('wordmark-motion', paused ? 'paused' : 'playing');
  });
  headerBrand.setAttribute('data-wordmark-ready', '');
}

function syncThemeMetadata() {
  const color = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
    meta.content = color;
    meta.removeAttribute('media');
  });
}
syncThemeMetadata();
document.querySelector('#theme-toggle')?.addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  syncThemeMetadata();
  writePreference('theme', theme);
  track('theme_changed');
});
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', (event) => {
  if (!readPreference('theme')) {
    document.documentElement.dataset.theme = event.matches ? 'dark' : 'light';
    syncThemeMetadata();
  }
});
const menu = document.querySelector<HTMLButtonElement>('#menu-toggle');
const nav = document.querySelector<HTMLElement>('#main-navigation');
if (menu && nav) {
  const setMenuOpen = (open: boolean) => {
    menu.setAttribute('aria-expanded', String(open));
    nav.toggleAttribute('data-open', open);
  };
  menu.addEventListener('click', (event) => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    setMenuOpen(open);
    if (open && event.detail === 0) nav.querySelector('a')?.focus();
  });
  menu.closest('header')?.addEventListener('keydown', (event) => {
    if (
      event.key !== 'Escape' ||
      menu.getAttribute('aria-expanded') !== 'true' ||
      menu.getClientRects().length === 0
    )
      return;
    setMenuOpen(false);
    menu.focus();
  });
}
const banner = document.querySelector<HTMLElement>('#consent-banner');
const dialog = document.querySelector<HTMLDialogElement>('#consent-dialog');
const choice = document.querySelector<HTMLInputElement>('#analytics-choice');
if (banner && !hasAnalyticsConsent() && readPreference('consent') !== 'rejected')
  banner.hidden = false;
function save(value: string) {
  writePreference('consent', value === 'accepted' ? 'accepted-v2' : 'rejected');
  setAnalyticsConsent(value === 'accepted');
  if (banner) banner.hidden = true;
  dialog?.close();
}
document
  .querySelectorAll<HTMLButtonElement>('[data-consent]')
  .forEach((b) => b.addEventListener('click', () => save(b.dataset.consent!)));
document.querySelectorAll('[data-consent-manage]').forEach((b) =>
  b.addEventListener('click', () => {
    if (choice) choice.checked = hasAnalyticsConsent();
    dialog?.showModal();
  }),
);
document
  .querySelector('#consent-save')
  ?.addEventListener('click', () => save(choice?.checked ? 'accepted' : 'rejected'));
document.querySelector('#consent-close')?.addEventListener('click', () => dialog?.close());
document
  .querySelectorAll('[data-external-project]')
  .forEach((a) => a.addEventListener('click', () => track('external_project_viewed')));
