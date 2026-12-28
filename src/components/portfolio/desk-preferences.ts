import {useSyncExternalStore} from 'react';

export const preferenceChange = 'portfolio:desk-preference';
const visitValues = new Map<string, string>();

function subscribe(update: () => void) {
  window.addEventListener('storage', update);
  window.addEventListener(preferenceChange, update);
  return () => {
    window.removeEventListener('storage', update);
    window.removeEventListener(preferenceChange, update);
  };
}

export function readDeskPreference(key: string, fallback: string) {
  const visitValue = visitValues.get(key);
  if (visitValue !== undefined) return visitValue;
  try { return localStorage.getItem(key) ?? fallback; }
  catch { return fallback; }
}

export function useDeskPreference(key: string, fallback: string, serverFallback = fallback) {
  return useSyncExternalStore(subscribe, () => readDeskPreference(key, fallback), () => serverFallback);
}

export function saveDeskPreference(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
    visitValues.delete(key);
  } catch {
    visitValues.set(key, value);
  }
  window.dispatchEvent(new Event(preferenceChange));
}
