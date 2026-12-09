import {useSyncExternalStore} from 'react';

const changeEvent = 'portfolio:desk-preference';
const visitValues = new Map<string, string>();

function subscribe(update: () => void) {
  window.addEventListener('storage', update);
  window.addEventListener(changeEvent, update);
  return () => {
    window.removeEventListener('storage', update);
    window.removeEventListener(changeEvent, update);
  };
}

export function useDeskPreference(key: string, fallback: string) {
  return useSyncExternalStore(subscribe, () => {
    const visitValue = visitValues.get(key);
    if (visitValue !== undefined) return visitValue;
    try { return localStorage.getItem(key) ?? fallback; }
    catch { return fallback; }
  }, () => fallback);
}

export function saveDeskPreference(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
    visitValues.delete(key);
  } catch {
    visitValues.set(key, value);
  }
  window.dispatchEvent(new Event(changeEvent));
}
