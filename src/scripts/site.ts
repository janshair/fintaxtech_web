import { readPreference, writePreference } from '../lib/storage';
import { currentConsent, setConsent, track } from '../lib/analytics';
import { noConsent, readConsent, type ConsentChoice } from '../lib/consent';

const headerBrand = document.querySelector<HTMLElement>('[data-header-brand]');
headerBrand?.toggleAttribute('data-wordmark-ready', readPreference('wordmark-motion') !== 'paused');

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
    // Safari does not focus a clicked button, so focus it here or Escape never reaches the header.
    if (open) (event.detail === 0 ? nav.querySelector('a') : menu)?.focus();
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
const analyticsChoice = document.querySelector<HTMLInputElement>('#analytics-choice');
const advertisingChoice = document.querySelector<HTMLInputElement>('#advertising-choice');
const wordmarkChoice = document.querySelector<HTMLInputElement>('#wordmark-choice');
const consentSkip = document.querySelector<HTMLButtonElement>('[data-consent-skip]');
function showBanner(show: boolean) {
  if (banner) banner.hidden = !show;
  if (consentSkip) consentSkip.hidden = !show;
}
if (!readConsent()) showBanner(true);
// The banner stays in view while the page scrolls, so moving focus must not move the page.
consentSkip?.addEventListener('click', () =>
  banner?.querySelector('button')?.focus({ preventScroll: true }),
);
function save(choice: ConsentChoice) {
  const asked = banner?.hidden === false;
  setConsent(choice);
  showBanner(false);
  dialog?.close();
  // The button that was used has gone with the banner, so send keyboard focus back to the page.
  if (asked) document.querySelector<HTMLElement>('#main')?.focus({ preventScroll: true });
}
document
  .querySelectorAll<HTMLButtonElement>('[data-consent]')
  .forEach((b) =>
    b.addEventListener('click', () =>
      save(b.dataset.consent === 'accepted' ? { analytics: true, advertising: true } : noConsent),
    ),
  );
document.querySelectorAll('[data-consent-manage]').forEach((b) =>
  b.addEventListener('click', () => {
    const { analytics, advertising } = currentConsent();
    if (analyticsChoice) analyticsChoice.checked = analytics;
    if (advertisingChoice) advertisingChoice.checked = advertising;
    if (wordmarkChoice && headerBrand) {
      wordmarkChoice.checked = headerBrand.hasAttribute('data-wordmark-ready');
    }
    dialog?.showModal();
  }),
);
document.querySelector('#consent-save')?.addEventListener('click', () => {
  if (wordmarkChoice && headerBrand) {
    headerBrand.toggleAttribute('data-wordmark-ready', wordmarkChoice.checked);
    writePreference('wordmark-motion', wordmarkChoice.checked ? 'playing' : 'paused');
  }
  save({
    analytics: !!analyticsChoice?.checked,
    advertising: !!advertisingChoice?.checked,
  });
});
document.querySelector('#consent-close')?.addEventListener('click', () => dialog?.close());
