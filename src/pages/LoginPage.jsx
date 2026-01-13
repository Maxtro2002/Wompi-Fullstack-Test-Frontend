import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import LoginWidget from '../components/LoginWidget.jsx';
import { api } from '../api/client.js';
import { setProducts, setCartFromBackend, setCustomer } from '../store/checkoutSlice.js';

export default function LoginPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const customer = useSelector((s) => s.checkout.customer);

  React.useEffect(() => {
    let cancelled = false;
    const loadProducts = async () => {
      try {
        const prods = await api.getProducts();
        if (!cancelled) dispatch(setProducts(prods));
      } catch (e) {
        // ignore for login screen
      }
    };
    loadProducts();
    return () => {
      cancelled = true;
    };
  }, [dispatch]);

  React.useEffect(() => {
    // When customer logs in, fetch their cart and then go to products
    let cancelled = false;
    const loadCart = async () => {
      if (!customer?.id) return;
      try {
        const cart = await api.getCartByCustomer(customer.id);
        if (!cancelled) {
          // Expect shape { customerId, items, totalAmount }
          dispatch(setCartFromBackend({
            customerId: cart.customerId || customer.id,
            items: cart.items || [],
            totalAmount: cart.totalAmount || 0,
          }));
          navigate('/products', { replace: true });
        }
      } catch (e) {
        // If no cart or error, just navigate to products with empty cart
        if (!cancelled) {
          dispatch(setCartFromBackend({ customerId: customer.id, items: [], totalAmount: 0 }));
          navigate('/products', { replace: true });
        }
      }
    };
    loadCart();
    return () => {
      cancelled = true;
    };
  }, [customer, dispatch, navigate]);

  const handleSignOut = async () => {
    // Clear customer and cart, and refresh products to reflect stock changes
    dispatch(setCustomer({ id: null, name: '', email: '', document: '', phone: '' }));
    dispatch(setCartFromBackend({ customerId: null, items: [], totalAmount: 0 }));
    try {
      const prods = await api.getProducts();
      dispatch(setProducts(prods));
    } catch (e) {
      // ignore
    }
  };

  return (
    <div className="app-shell" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="app-header" style={{ borderBottom: 'none', boxShadow: 'none' }}>
        <h1 className="app-title">Wompi Store</h1>
      </header>
      <main
        className="app-content"
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem 1rem',
          background:
            'radial-gradient(circle at top left, rgba(56,189,248,0.18), transparent 55%), radial-gradient(circle at bottom right, rgba(59,130,246,0.18), transparent 55%)',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 420,
            background: 'rgba(15,23,42,0.96)',
            borderRadius: 16,
            padding: '1.75rem 1.5rem 1.5rem',
            boxShadow: '0 18px 45px rgba(15,23,42,0.45)',
            border: '1px solid rgba(148,163,184,0.25)',
            color: '#e5e7eb',
          }}
        >
          <div style={{ marginBottom: '1.2rem' }}>
            <p style={{ fontSize: '0.8rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#38bdf8', fontWeight: 600 }}>
              Checkout demo
            </p>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 600, margin: '0.35rem 0 0.25rem' }}>Sign in to continue</h2>
            <p style={{ fontSize: '0.85rem', color: '#9ca3af', lineHeight: 1.5 }}>
              Use your test credentials to explore the full reserve &amp; Wompi payment flow.
            </p>
          </div>

          <LoginWidget mode="card" />

          {customer?.id && (
            <div
              style={{
                marginTop: '1rem',
                paddingTop: '0.75rem',
                borderTop: '1px dashed rgba(148,163,184,0.4)',
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.5rem',
              }}
            >
              <button className="button-primary" type="button" onClick={() => navigate('/products')}>
                Continue to products
              </button>
              <button className="button-secondary" type="button" onClick={handleSignOut}>
                Sign out
              </button>
            </div>
          )}

          {!customer?.id && (
            <p style={{ marginTop: '0.9rem', fontSize: '0.75rem', color: '#6b7280' }}>
              This is a sandbox checkout. No real charges will be made.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
