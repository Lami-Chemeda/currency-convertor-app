import { Platform } from 'react-native';

const memoryStore = new Map<string, string>();

export function readStoredJson<T>(key: string, fallback: T): T {
  try {
    let raw: string | null = null;
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      raw = window.localStorage.getItem(key);
    } else {
      raw = memoryStore.get(key) ?? null;
    }
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStoredJson<T>(key: string, value: T): void {
  try {
    const serialized = JSON.stringify(value);
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, serialized);
    } else {
      memoryStore.set(key, serialized);
    }
  } catch {
    // Ignore storage quota or private-browsing errors.
  }
}
