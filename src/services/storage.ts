import * as SecureStore from 'expo-secure-store';

const hasWebStorage = typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

const withSecureStore = async <T>(fn: () => Promise<T>, fallback: () => Promise<T>): Promise<T> => {
  try {
    const available = await SecureStore.isAvailableAsync();
    if (available) {
      return fn();
    }
  } catch (error) {
    console.warn('[storage] secure store unavailable', error);
  }
  return fallback();
};

export const storage = {
  async getItem(key: string) {
    return withSecureStore(
      () => SecureStore.getItemAsync(key),
      async () => (hasWebStorage ? window.localStorage.getItem(key) : null),
    );
  },
  async setItem(key: string, value: string) {
    return withSecureStore(
      () => SecureStore.setItemAsync(key, value),
      async () => {
        if (hasWebStorage) {
          window.localStorage.setItem(key, value);
        }
      },
    );
  },
  async deleteItem(key: string) {
    return withSecureStore(
      () => SecureStore.deleteItemAsync(key),
      async () => {
        if (hasWebStorage) {
          window.localStorage.removeItem(key);
        }
      },
    );
  },
};
