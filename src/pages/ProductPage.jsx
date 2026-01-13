import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
// Login handled on the dedicated LoginPage at /
import { useDispatch, useSelector } from 'react-redux';
import { api } from '../api/client.js';
import { setProducts, addOrUpdateCartItem, removeCartItem, setCartFromBackend } from '../store/checkoutSlice.js';

function ProductPage() {
  const dispatch = useDispatch();
  const products = useSelector((state) => state.checkout.products);
  const cartItems = useSelector((state) => state.checkout.cart.items);
  const customer = useSelector((state) => state.checkout.customer);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [addingId, setAddingId] = useState(null);
  const [addError, setAddError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await api.getProducts();
        if (!cancelled) {
          dispatch(setProducts(data));
        }
      } catch (e) {
        console.error('Failed to load products from backend', e);
        if (!cancelled) {
          setError('Error loading products from backend');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    if (!products || products.length === 0) {
      load();
    }

    return () => {
      cancelled = true;
    };
  }, [dispatch, products]);

  // When customer logs in on this page (inline LoginWidget), load their cart
  useEffect(() => {
    let cancelled = false;
    const loadCart = async () => {
      if (!customer?.id) return;
      try {
        const cart = await api.getCartByCustomer(customer.id);
        if (!cancelled) {
          dispatch(
            setCartFromBackend({
              customerId: cart.customerId || customer.id,
              items: cart.items || [],
              totalAmount: cart.totalAmount || 0,
            }),
          );
        }
      } catch (e) {
        if (!cancelled) {
          dispatch(setCartFromBackend({ customerId: customer.id, items: [], totalAmount: 0 }));
        }
      }
    };
    loadCart();
    return () => {
      cancelled = true;
    };
  }, [customer, dispatch]);

  // Redirect to login if user is not authenticated
  useEffect(() => {
    if (!customer?.id) {
      navigate('/', { replace: true });
    }
  }, [customer, navigate]);

  const updateQuantity = async (product, desiredQuantityRaw) => {
    console.debug('[updateQuantity] called', { productId: product?.id, desiredQuantityRaw });
    const numeric = Number.isNaN(Number(desiredQuantityRaw)) ? 0 : Number(desiredQuantityRaw);
    const desiredInt = Math.round(numeric);
    const clamped = Math.min(Math.max(desiredInt, 0), product.unitsAvailable);
    const currentItem = cartItems.find((it) => it.productId === product.id);
    console.debug('[updateQuantity] computed', { numeric, desiredInt, clamped, currentItem });

    if (currentItem && clamped === currentItem.quantity) return;

    try {
      setAddingId(product.id);
      setAddError(null);

      console.debug('[updateQuantity] attempting update', { productId: product.id, clamped, currentQty: currentItem?.quantity });

      // Optimistic update: apply new quantity immediately in UI
      const prevQuantity = currentItem?.quantity || 0;
      if (clamped === 0) {
        // optimistic remove
        dispatch(removeCartItem(product.id));
      } else {
        dispatch(
          addOrUpdateCartItem({
            productId: product.id,
            name: product.name,
            unitPrice: product.price,
            quantity: clamped,
            reservationId: null,
          }),
        );
      }

      if (clamped === 0) {
        if (currentItem) {
          // release reservation for this user
          try {
            // Prefer delete endpoint when removing completely
            await api.deleteCartItem({ productId: product.id, customerId: customer?.id });
          } catch (e) {
            console.warn('Failed to release reservation', e);
            throw e;
          }
          // Try to sync server cart; fallback to local removal
          try {
            const serverCart = await api.getCartByCustomer(customer?.id);
            console.debug('[updateQuantity] serverCart after release', serverCart);
            dispatch(
              setCartFromBackend({
                customerId: serverCart.customerId || customer?.id,
                items: serverCart.items || [],
                totalAmount: serverCart.totalAmount || 0,
              }),
            );
          } catch (e) {
            // nothing to do: optimistic remove already applied
          }
        }
      } else {
        // Prefer new cart API which atomically adjusts reservations for the customer
        const reservation = await api.updateCartItem({ productId: product.id, quantity: clamped, customerId: customer?.id });

        console.debug('[updateQuantity] updateCartItem response', reservation);

        // server returns an object with `reservations: [ ... ]` and the effective quantity
        const firstRes = reservation?.reservations?.[0] || null;
        const serverQuantity = typeof reservation?.quantity === 'number' ? reservation.quantity : firstRes?.quantity;
        const reservationId = firstRes?.id || reservation?.reservationId || reservation?.id || null;

        // If server indicates less quantity than requested, show message and rollback
        if (typeof serverQuantity === 'number' && serverQuantity < clamped) {
          setAddError('Not enough stock for the requested quantity.');
          // rollback to previous quantity
          if (prevQuantity === 0) dispatch(removeCartItem(product.id));
          else
            dispatch(
              addOrUpdateCartItem({
                productId: product.id,
                name: product.name,
                unitPrice: product.price,
                quantity: prevQuantity,
              }),
            );
          return;
        }

        // Update cart item with server-acknowledged quantity and reservationId
        const finalQty = typeof serverQuantity === 'number' ? serverQuantity : clamped;
        dispatch(
          addOrUpdateCartItem({
            productId: product.id,
            name: product.name,
            unitPrice: product.price,
            quantity: finalQty,
            reservationId,
          }),
        );

        // Sync server cart if possible
        try {
          const serverCart = await api.getCartByCustomer(customer?.id);
          console.debug('[updateQuantity] serverCart after reserve', serverCart);
          dispatch(
            setCartFromBackend({
              customerId: serverCart.customerId || customer?.id,
              items: serverCart.items || [],
              totalAmount: serverCart.totalAmount || 0,
            }),
          );
        } catch (e) {
          // Fallback: keep optimistic change (already applied) and log
          console.warn('[updateQuantity] failed to fetch server cart, keeping optimistic change', e);
        }
      }
    } catch (e) {
      console.error('Failed to add item to cart', e);
      const message =
        typeof e?.message === 'string' && e.message.length > 0
          ? e.message
          : 'Could not update product quantity.';
      setAddError(message);
      // Rollback optimistic update
      const prevQuantity = currentItem?.quantity || 0;
      if (prevQuantity === 0) {
        dispatch(removeCartItem(product.id));
      } else {
        dispatch(
          addOrUpdateCartItem({
            productId: product.id,
            name: product.name,
            unitPrice: product.price,
            quantity: prevQuantity,
          }),
        );
      }
    } finally {
      setAddingId(null);
    }
  };

  const handleIncrement = (product) => {
    const currentItem = cartItems.find((it) => it.productId === product.id);
    const currentQty = currentItem?.quantity || 0;
    // debounce rapid clicks per product
    scheduleUpdate(product, currentQty + 1);
  };

  const handleDecrement = (product) => {
    const currentItem = cartItems.find((it) => it.productId === product.id);
    const currentQty = currentItem?.quantity || 0;
    scheduleUpdate(product, currentQty - 1);
  };

  const handleInputChange = (product, event) => {
    const value = event.target.value.replace(/[^0-9]/g, '');
    const numeric = value === '' ? 0 : Number(value);
    scheduleUpdate(product, numeric);
  };

  // Debounce scheduler per product to group rapid clicks/inputs
  const timersRef = React.useRef({});
  const scheduleUpdate = (product, qty) => {
    const key = product.id;
    const delay = 250; // ms
    if (timersRef.current[key]) {
      clearTimeout(timersRef.current[key]);
    }
    timersRef.current[key] = setTimeout(() => {
      updateQuantity(product, qty);
      delete timersRef.current[key];
    }, delay);
  };

  const handleStartCheckout = () => {
    navigate('/summary');
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-title">Wompi Demo Store</h1>
        <div className="step-indicator">
          <span className="step-indicator-dot step-indicator-dot--active" />
          <span className="step-indicator-dot" />
          <span className="step-indicator-dot" />
          <span className="step-indicator-dot" />
          <span className="step-indicator-dot" />
        </div>
      </header>
      <main className="app-content">
        <section className="section-card">
          <h2 className="section-title">Products and stock</h2>
          {loading && (
            <p style={{ fontSize: '0.85rem', color: '#9ca3af' }}>Loading products...</p>
          )}
          {error && (
            <p style={{ fontSize: '0.85rem', color: '#fca5a5' }}>{error}</p>
          )}
          {addError && (
            <p style={{ fontSize: '0.8rem', color: '#fca5a5', marginTop: '0.25rem' }}>{addError}</p>
          )}

          {!customer?.id && (
            <p style={{ fontSize: '0.85rem', color: '#9ca3af', marginTop: '0.5rem' }}>
              Please sign in to add products to your cart and continue to checkout.
            </p>
          )}
          {!loading && !error && products && products.length === 0 && (
            <p style={{ fontSize: '0.85rem', color: '#9ca3af' }}>
              No products available yet.
            </p>
          )}
          {!loading && !error && products && products.length > 0 && (
            <ul style={{ listStyle: 'none', marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {products.map((p) => (
                <li
                  key={p.id}
                  style={{
                    padding: '0.6rem 0.75rem',
                    borderRadius: '0.75rem',
                    background: '#020617',
                    border: '1px solid #1f2937',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.15rem',
                  }}
                >
                  <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>{p.name}</span>
                  <span style={{ fontSize: '0.8rem', color: '#9ca3af' }}>{p.description}</span>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.25rem' }}>
                    <span style={{ fontSize: '0.85rem', color: '#bbf7d0' }}>
                      {'$'}
                      {(p.price / 100).toFixed(2)}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>
                      Stock: {p.unitsAvailable}
                    </span>
                  </div>
                  <div
                    style={{
                      marginTop: '0.5rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                    }}
                  >
                    <button
                      type="button"
                      className="button-secondary"
                      style={{ flex: '0 0 auto', minWidth: '2.25rem', paddingInline: 0 }}
                      onClick={() => handleDecrement(p)}
                      disabled={addingId === p.id || !customer?.id}
                    >
                      -
                    </button>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={cartItems.find((it) => it.productId === p.id)?.quantity || 0}
                      onChange={(e) => handleInputChange(p, e)}
                      className="field-input"
                      style={{ textAlign: 'center', maxWidth: '4rem' }}
                      disabled={!customer?.id}
                    />
                    <button
                      type="button"
                      className="button-primary"
                      style={{ flex: '0 0 auto', minWidth: '2.25rem', paddingInline: 0 }}
                      onClick={() => handleIncrement(p)}
                      disabled={addingId === p.id || !customer?.id}
                    >
                      +
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {customer?.id && cartItems && cartItems.length > 0 && (
            <div style={{ marginTop: '1rem', padding: '0.6rem', borderRadius: '0.6rem', background: '#071133', border: '1px solid #1f2937' }}>
              <strong style={{ display: 'block', marginBottom: '0.4rem' }}>Your cart</strong>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {cartItems.map((it) => (
                  <li key={it.productId} style={{ fontSize: '0.9rem', color: '#d1d5db', display: 'flex', justifyContent: 'space-between' }}>
                    <span>{it.name}</span>
                    <span style={{ color: '#9ca3af' }}>x{it.quantity}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </main>
      <footer className="app-footer">
        <button
          type="button"
          className="button-primary"
          onClick={handleStartCheckout}
          disabled={!customer?.id || !(cartItems && cartItems.length > 0)}
          title={!customer?.id ? 'Sign in first' : !(cartItems && cartItems.length > 0) ? 'Cart is empty' : ''}
        >
          Go to payment
        </button>
      </footer>
    </div>
  );
}

export default ProductPage;
