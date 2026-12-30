// Only preferences, a one-use campaign flag and, when switched on, campaign attribution cross
// page boundaries. Never an answer or a contact detail.
export function readPreference(key: string): string | null {
  try {
    return localStorage.getItem(`ftt:${key}`);
  } catch {
    return null;
  }
}
export function writePreference(key: string, value: string): void {
  try {
    localStorage.setItem(`ftt:${key}`, value);
  } catch {
    /* In-memory UI still works. */
  }
}
export function removePreference(key: string): void {
  try {
    localStorage.removeItem(`ftt:${key}`);
  } catch {
    /* Nothing was saved. */
  }
}
export function setPromoIntent(): boolean {
  try {
    sessionStorage.setItem('ftt:promo-intent', 'yes');
    return true;
  } catch {
    return false;
  }
}
export function consumePromoIntent(): boolean {
  try {
    const value = sessionStorage.getItem('ftt:promo-intent') === 'yes';
    sessionStorage.removeItem('ftt:promo-intent');
    return value;
  } catch {
    return false;
  }
}
