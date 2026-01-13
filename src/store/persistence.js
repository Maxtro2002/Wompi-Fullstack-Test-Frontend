const safeParse = (raw) => {
  try {
    return JSON.parse(raw);
  } catch (e) {
    return undefined;
  }
};

export const loadPersistedState = (key) => {
  if (typeof window === 'undefined') return undefined;
  try {
    const stored = window.localStorage.getItem(key);
    if (!stored) return undefined;
    return safeParse(stored) || undefined;
  } catch (e) {
    return undefined;
  }
};

export const persistState = (store, key) => {
  if (typeof window === 'undefined') return;
  let timeoutId;

  store.subscribe(() => {
    const state = store.getState();
    // Persist checkout state but only store non-sensitive customer info (id)
    // so cart/reservations survive a refresh while avoiding storing credentials.
    const { customer, ...restCheckout } = state.checkout;
    const snapshot = {
      checkout: {
        ...restCheckout,
        customer: {
          id: customer?.id || null,
          name: '',
          email: '',
          document: '',
          phone: '',
        },
      },
    };

    window.clearTimeout(timeoutId);
    timeoutId = window.setTimeout(() => {
      try {
        window.localStorage.setItem(key, JSON.stringify(snapshot));
      } catch (e) {
        // ignore quota errors
      }
    }, 150);
  });
};
