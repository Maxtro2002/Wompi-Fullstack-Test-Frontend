import { configureStore } from '@reduxjs/toolkit';
import checkoutReducer from './checkoutSlice.js';
import { loadPersistedState, persistState } from './persistence.js';

const PERSIST_KEY = 'wompi_checkout_state_v1';

const preloadedState = loadPersistedState(PERSIST_KEY);

export const store = configureStore({
  reducer: {
    checkout: checkoutReducer,
  },
  preloadedState,
});

persistState(store, PERSIST_KEY);
