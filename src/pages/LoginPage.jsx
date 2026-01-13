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
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-title">Sign in</h1>
      </header>
      <main className="app-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: '100%', maxWidth: 640 }}>
          <LoginWidget />
          {customer?.id && (
            <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem' }}>
              <button className="button-primary" type="button" onClick={() => navigate('/products')}>
                Continue to store
              </button>
              <button className="button-secondary" type="button" onClick={handleSignOut}>
                Sign out
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
