import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { api } from '../api/client.js';
import { setProducts, addOrUpdateCartItem, removeCartItem } from '../store/checkoutSlice.js';

function ProductPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const products = useSelector((state) => state.checkout.products);
  const cartItems = useSelector((state) => state.checkout.cart.items);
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

  const updateQuantity = async (product, desiredQuantityRaw) => {
    const numeric = Number.isNaN(Number(desiredQuantityRaw)) ? 0 : Number(desiredQuantityRaw);
    const desiredInt = Math.round(numeric);
    const clamped = Math.min(Math.max(desiredInt, 0), product.unitsAvailable);
    const currentItem = cartItems.find((it) => it.productId === product.id);

    if (currentItem && clamped === currentItem.quantity) return;

    try {
      setAddingId(product.id);
      setAddError(null);

      if (clamped === 0) {
        if (currentItem) {
          dispatch(removeCartItem(product.id));
        }
      } else {
        const reservation = await api.reserveStock({
          productId: product.id,
          quantity: clamped,
        });

        if (typeof reservation.reservedQuantity === 'number' && reservation.reservedQuantity < clamped) {
          setAddError('Not enough stock for the requested quantity.');
          return;
        }

        dispatch(
          addOrUpdateCartItem({
            productId: product.id,
            name: product.name,
            unitPrice: product.price,
            quantity: clamped,
          }),
        );
      }
    } catch (e) {
      console.error('Failed to add item to cart', e);
      const message =
        typeof e?.message === 'string' && e.message.length > 0
          ? e.message
          : 'Could not update product quantity.';
      setAddError(message);
    } finally {
      setAddingId(null);
    }
  };

  const handleIncrement = (product) => {
    const currentItem = cartItems.find((it) => it.productId === product.id);
    const currentQty = currentItem?.quantity || 0;
    updateQuantity(product, currentQty + 1);
  };

  const handleDecrement = (product) => {
    const currentItem = cartItems.find((it) => it.productId === product.id);
    const currentQty = currentItem?.quantity || 0;
    updateQuantity(product, currentQty - 1);
  };

  const handleInputChange = (product, event) => {
    const value = event.target.value.replace(/[^0-9]/g, '');
    const numeric = value === '' ? 0 : Number(value);
    updateQuantity(product, numeric);
  };

  const handleStartCheckout = () => {
    navigate('/checkout');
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
                      disabled={addingId === p.id}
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
                    />
                    <button
                      type="button"
                      className="button-primary"
                      style={{ flex: '0 0 auto', minWidth: '2.25rem', paddingInline: 0 }}
                      onClick={() => handleIncrement(p)}
                      disabled={addingId === p.id}
                    >
                      +
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
      <footer className="app-footer">
        <button type="button" className="button-primary" onClick={handleStartCheckout}>
          Go to payment
        </button>
      </footer>
    </div>
  );
}

export default ProductPage;
