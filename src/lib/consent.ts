import { readPreference, writePreference } from './storage';

export interface ConsentChoice {
  analytics: boolean;
  advertising: boolean;
}
export const noConsent: ConsentChoice = { analytics: false, advertising: false };

const saved = {
  rejected: noConsent,
  'analytics-v3': { analytics: true, advertising: false },
  'advertising-v3': { analytics: false, advertising: true },
  'accepted-v3': { analytics: true, advertising: true },
} as const satisfies Record<string, ConsentChoice>;

/**
 * The saved choice, or null when the visitor still has to be asked. Earlier acceptances covered both
 * purposes in one choice, so they are not reused. An earlier rejection still stands.
 */
export function readConsent(): ConsentChoice | null {
  const value = readPreference('consent') ?? '';
  return Object.hasOwn(saved, value) ? { ...saved[value as keyof typeof saved] } : null;
}

export function writeConsent({ analytics, advertising }: ConsentChoice) {
  const name = Object.entries(saved).find(
    ([, choice]) => choice.analytics === analytics && choice.advertising === advertising,
  )![0];
  writePreference('consent', name);
}
