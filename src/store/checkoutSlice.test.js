import reducer, {
  setStep,
  addOrUpdateCartItem,
  removeCartItem,
  setCartFromBackend,
  resetFlow,
} from './checkoutSlice.js';

describe('checkoutSlice reducer', () => {
  it('should return the initial state when called with undefined', () => {
    const state = reducer(undefined, { type: '@@INIT' });
    expect(state.step).toBe(1);
    expect(state.cart).toEqual({ customerId: null, items: [], totalAmount: 0 });
    expect(state.customer.id).toBeNull();
  });

  it('should handle setStep', () => {
    const state = reducer(undefined, setStep(2));
    expect(state.step).toBe(2);
  });

  it('should add and update cart items and recalculate total', () => {
    const baseState = reducer(undefined, { type: '@@INIT' });
    const withItem = reducer(
      baseState,
      addOrUpdateCartItem({ productId: 'p1', name: 'Test', unitPrice: 1000, quantity: 2 }),
    );
    expect(withItem.cart.items).toHaveLength(1);
    expect(withItem.cart.totalAmount).toBe(2000);

    const updated = reducer(
      withItem,
      addOrUpdateCartItem({ productId: 'p1', name: 'Test', unitPrice: 1000, quantity: 3 }),
    );
    expect(updated.cart.items[0].quantity).toBe(3);
    expect(updated.cart.totalAmount).toBe(3000);
  });

  it('should remove cart items and update total', () => {
    const withItem = reducer(
      undefined,
      addOrUpdateCartItem({ productId: 'p1', name: 'Test', unitPrice: 1500, quantity: 1 }),
    );
    const afterRemove = reducer(withItem, removeCartItem('p1'));
    expect(afterRemove.cart.items).toHaveLength(0);
    expect(afterRemove.cart.totalAmount).toBe(0);
  });

  it('should set cart from backend', () => {
    const items = [{ productId: 'p1', name: 'From backend', unitPrice: 500, quantity: 4 }];
    const state = reducer(
      undefined,
      setCartFromBackend({ customerId: 'c1', items, totalAmount: 2000 }),
    );
    expect(state.cart.customerId).toBe('c1');
    expect(state.cart.items).toEqual(items);
    expect(state.cart.totalAmount).toBe(2000);
  });

  it('should reset flow to initial state', () => {
    const mutated = reducer(
      undefined,
      addOrUpdateCartItem({ productId: 'p1', name: 'Test', unitPrice: 1000, quantity: 1 }),
    );
    expect(mutated.cart.items).toHaveLength(1);

    const reset = reducer(mutated, resetFlow());
    const initial = reducer(undefined, { type: '@@INIT' });
    expect(reset).toEqual(initial);
  });
});
