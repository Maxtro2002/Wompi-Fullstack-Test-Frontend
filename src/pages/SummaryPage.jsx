import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { api } from '../api/client.js';
import CheckoutModal from '../components/CheckoutModal.jsx';
import { openWompiWidget } from '../api/wompiWidget.js';
import { setTransaction, setCartFromBackend } from '../store/checkoutSlice.js';

function SummaryPage() {
  const navigate = useNavigate();
  const cart = useSelector((state) => state.checkout.cart);
  const customer = useSelector((state) => state.checkout.customer);
  const deliveryAddress = useSelector((state) => state.checkout.deliveryAddress);
  const dispatch = useDispatch();

  React.useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!customer?.id) return;
      try {
        const serverCart = await api.getCartByCustomer(customer.id);
        if (!cancelled) {
          dispatch(
            setCartFromBackend({
              customerId: serverCart.customerId || customer.id,
              items: serverCart.items || [],
              totalAmount: serverCart.totalAmount || 0,
            }),
          );
        }
      } catch (e) {
        // ignore
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [customer, dispatch]);

  const handleBack = () => {
    navigate('/products');
  };

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [checkoutUrl, setCheckoutUrl] = useState(null);

  const handleConfirm = async () => {
    setError(null);
    if (!cart.items.length) {
      setError('Cart is empty');
      return;
    }
    try {
      setProcessing(true);
      // create transaction on backend first
      const primaryItem = cart.items[0];
      const transaction = await api.createTransaction({
        customerId: cart.customerId || (customer && customer.id) || null,
        productId: primaryItem.productId,
        quantity: primaryItem.quantity,
        amount: cart.totalAmount,
      });
      dispatch(setTransaction(transaction));

      const amountCents = transaction?.amount_in_cents || transaction?.amountInCents || transaction?.amount || cart.totalAmount;
      const amount = amountCents / 100;

      const widgetPayload = await api.createWidgetPayment({
        amount,
        currency: transaction?.currency || 'COP',
        customerEmail: customer?.email,
        redirectUrl: `${window.location.origin}/status?tx=${transaction.id}`,
        customerId: customer?.id,
      });

      // If backend returned a direct checkoutUrl, open it in modal
      if (widgetPayload?.checkoutUrl) {
        try {
          console.debug('Opening checkoutUrl in modal', widgetPayload.checkoutUrl);
        } catch (e) {}
        setCheckoutUrl(widgetPayload.checkoutUrl);
        return;
      }

      // Otherwise, initialize Wompi widget using backend payload
      try {
        console.debug('Opening Wompi widget with payload', widgetPayload);
      } catch (e) {}

      await openWompiWidget({
        amount_in_cents: widgetPayload.amountInCents,
        currency: widgetPayload.currency || 'COP',
        reference: widgetPayload.reference,
        customer_email: widgetPayload.customerEmail || customer?.email || '',
        redirect_url: widgetPayload.redirectUrl || `${window.location.origin}/status?tx=${transaction.id}`,
        signature_integrity: widgetPayload.signature_integrity,
        publicKey: widgetPayload.publicKey,
      });
    } catch (e) {
      console.error('Failed to start payment', e);
      setError(e?.message || 'Could not start payment');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-title">Summary</h1>
        <div className="step-indicator">
          <span className="step-indicator-dot step-indicator-dot--active" />
          <span className="step-indicator-dot step-indicator-dot--active" />
          <span className="step-indicator-dot step-indicator-dot--active" />
          <span className="step-indicator-dot" />
          <span className="step-indicator-dot" />
        </div>
      </header>
      <main className="app-content">
        <section className="section-card">
          <h2 className="section-title">Order summary</h2>
          {!cart.items.length && (
            <p style={{ fontSize: '0.85rem', color: '#fca5a5' }}>
              Your cart is empty. Please add products before continuing.
            </p>
          )}

          {!!cart.items.length && (
            <>
              <div style={{ marginTop: '0.5rem' }}>
                <p style={{ fontSize: '0.8rem', color: '#9ca3af' }}>Customer</p>
                <p style={{ fontSize: '0.9rem' }}>
                  {customer.name || 'Guest customer'}
                </p>
                {customer.email && (
                  <p style={{ fontSize: '0.8rem', color: '#9ca3af' }}>{customer.email}</p>
                )}
              </div>

              <div style={{ marginTop: '0.75rem' }}>
                <p style={{ fontSize: '0.8rem', color: '#9ca3af' }}>Delivery address</p>
                <p style={{ fontSize: '0.85rem' }}>
                  {deliveryAddress.line1 || 'To be defined in the next step'}
                </p>
                {deliveryAddress.city && (
                  <p style={{ fontSize: '0.8rem', color: '#9ca3af' }}>
                    {deliveryAddress.city}, {deliveryAddress.country}
                  </p>
                )}
              </div>

              <div style={{ marginTop: '0.75rem' }}>
                <p style={{ fontSize: '0.8rem', color: '#9ca3af', marginBottom: '0.35rem' }}>
                  Products
                </p>
                {/* Group items by product name to show subtotal per product type */}
                {(() => {
                  const groups = cart.items.reduce((acc, it) => {
                    const key = it.name || it.productId;
                    if (!acc[key]) acc[key] = { name: key, quantity: 0, subtotal: 0, unitPrice: it.unitPrice };
                    acc[key].quantity += it.quantity;
                    acc[key].subtotal += (it.lineAmount || it.unitPrice * it.quantity);
                    return acc;
                  }, {});

                  const grouped = Object.values(groups);

                  return (
                    <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                      {grouped.map((g) => (
                        <li key={g.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem' }}>
                          <div style={{ maxWidth: '65%' }}>
                            <p style={{ fontWeight: 500 }}>{g.name}</p>
                            <p style={{ fontSize: '0.8rem', color: '#9ca3af' }}>
                              Qty {g.quantity} × ${' '}{(g.unitPrice / 100).toFixed(2)} =
                            </p>
                          </div>
                          <p style={{ fontWeight: 600 }}>${' '}{(g.subtotal / 100).toFixed(2)}</p>
                        </li>
                      ))}
                    </ul>
                  );
                })()}
              </div>

              <div
                style={{
                  marginTop: '0.75rem',
                  paddingTop: '0.5rem',
                  borderTop: '1px dashed #1f2937',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span style={{ fontSize: '0.85rem', color: '#9ca3af' }}>Total to pay</span>
                <span style={{ fontSize: '1rem', fontWeight: 600 }}>
                  ${' '}
                  {(cart.totalAmount / 100).toFixed(2)}
                </span>
              </div>
            </>
          )}
        </section>
      </main>
      <footer className="app-footer">
        <button type="button" className="button-secondary" onClick={handleBack}>
          Back
        </button>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="button" className="button-primary" onClick={handleConfirm} disabled={processing}>
            {processing ? 'Opening payment…' : 'Pay with Wompi'}
          </button>
        </div>
        {error && <p style={{ color: '#fca5a5', marginTop: '0.5rem' }}>{error}</p>}
      </footer>
    </div>
  );
}

export default SummaryPage;
