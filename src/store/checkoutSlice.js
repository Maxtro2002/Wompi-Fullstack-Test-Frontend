import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  step: 1,
  customer: {
    id: null,
    name: '',
    email: '',
    document: '',
    phone: '',
  },
  deliveryAddress: {
    line1: '',
    city: '',
    country: '',
    notes: '',
  },
  products: [],
  cart: {
    customerId: null,
    items: [],
    totalAmount: 0,
  },
  stockReservations: {},
  currentTransaction: null,
  payment: null,
  delivery: null,
};

const recalculateTotal = (items) =>
  items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

const checkoutSlice = createSlice({
  name: 'checkout',
  initialState,
  reducers: {
    setStep(state, action) {
      state.step = action.payload;
    },
    setProducts(state, action) {
      state.products = action.payload;
    },
    addOrUpdateCartItem(state, action) {
      const { productId, name, unitPrice, quantity, reservationId } = action.payload;
      const existing = state.cart.items.find((it) => it.productId === productId);
      if (existing) {
        existing.quantity = quantity;
        existing.lineAmount = existing.unitPrice * existing.quantity;
        if (typeof reservationId !== 'undefined') existing.reservationId = reservationId;
      } else {
        state.cart.items.push({
          productId,
          name,
          unitPrice,
          quantity,
          lineAmount: unitPrice * quantity,
          reservationId: reservationId || null,
        });
      }
      state.cart.totalAmount = recalculateTotal(state.cart.items);
    },
    removeCartItem(state, action) {
      const productId = action.payload;
      state.cart.items = state.cart.items.filter((it) => it.productId !== productId);
      state.cart.totalAmount = recalculateTotal(state.cart.items);
    },
    setCartFromBackend(state, action) {
      const { customerId, items, totalAmount } = action.payload;
      state.cart.customerId = customerId;
      state.cart.items = items;
      state.cart.totalAmount = totalAmount;
    },
    setStockReservation(state, action) {
      const { productId, requestedQuantity, reservedQuantity, availableQuantity } = action.payload;
      state.stockReservations[productId] = {
        productId,
        requestedQuantity,
        reservedQuantity,
        availableQuantity,
      };
    },
    setCustomer(state, action) {
      state.customer = { ...state.customer, ...action.payload };
    },
    setDeliveryAddress(state, action) {
      state.deliveryAddress = { ...state.deliveryAddress, ...action.payload };
    },
    setTransaction(state, action) {
      state.currentTransaction = action.payload;
    },
    setPayment(state, action) {
      state.payment = action.payload;
    },
    setDelivery(state, action) {
      state.delivery = action.payload;
    },
    resetFlow() {
      return initialState;
    },
  },
});

export const {
  setStep,
  setProducts,
  addOrUpdateCartItem,
  removeCartItem,
  setCartFromBackend,
  setStockReservation,
  setCustomer,
  setDeliveryAddress,
  setTransaction,
  setPayment,
  setDelivery,
  resetFlow,
} = checkoutSlice.actions;

export default checkoutSlice.reducer;
