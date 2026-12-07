const TOKEN_KEY = 'parcelpoint.access_token';
const CODE_PREFIX = 'parcelpoint.delivery_code.';

function safeGet(store: Storage, key: string): string | null {
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
}

export const tokenStorage = {
  get: (): string | null => safeGet(window.localStorage, TOKEN_KEY),
  set: (token: string) => {
    try {
      window.localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* storage unavailable */
    }
  },
  clear: () => {
    try {
      window.localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* storage unavailable */
    }
  },
};

// The delivery code is returned by the backend only once, at booking time.
// It is kept in sessionStorage (cleared when the tab closes) so the customer can still
// see it after the Paystack redirect.
export const deliveryCodeStorage = {
  get: (deliveryId: number): string | null => safeGet(window.sessionStorage, CODE_PREFIX + deliveryId),
  set: (deliveryId: number, code: string) => {
    try {
      window.sessionStorage.setItem(CODE_PREFIX + deliveryId, code);
    } catch {
      /* storage unavailable */
    }
  },
};
