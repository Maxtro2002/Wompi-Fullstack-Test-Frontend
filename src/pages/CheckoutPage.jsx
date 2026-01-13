import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { createCardToken } from '../api/wompiClient.js';
import {
  setCustomer,
  setDeliveryAddress,
  setTransaction,
  setPayment,
  setDelivery,
} from '../store/checkoutSlice.js';
import { api } from '../api/client.js';

function CheckoutPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const cart = useSelector((state) => state.checkout.cart);
  const customerState = useSelector((state) => state.checkout.customer);
  const deliveryState = useSelector((state) => state.checkout.deliveryAddress);

  React.useEffect(() => {
    // Prevent access to checkout if user is not logged in
    if (!customerState?.id) {
      navigate('/', { replace: true });
    }
  }, [customerState, navigate]);

  // card fields removed: using official Wompi Checkout widget instead
  const [email, setEmail] = useState(customerState.email || '');
  const [fullName, setFullName] = useState(customerState.name || '');
  const [document, setDocument] = useState(customerState.document || '');
  const [phone, setPhone] = useState(customerState.phone || '');
  const [addressLine1, setAddressLine1] = useState(deliveryState.line1 || '');
  const [city, setCity] = useState(deliveryState.city || '');
  const [country, setCountry] = useState(deliveryState.country || '');
  const [notes, setNotes] = useState(deliveryState.notes || '');
  // card fields for tokenization
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expMonth, setExpMonth] = useState('');
  const [expYear, setExpYear] = useState('');
  const [cvc, setCvc] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleBack = () => {
    navigate('/products');
  };

  const processPaymentWithToken = async (token) => {
    if (!cart.items.length) {
      setError('Your cart is empty. Please add products first.');
      return;
    }

    if (!email || !fullName) {
      setError('Please provide at least your name and email.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      const customerId = customerState.id || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : null);
      dispatch(
        setCustomer({
          id: customerId,
          name: fullName,
          email,
          document,
          phone,
        }),
      );

      dispatch(
        setDeliveryAddress({
          line1: addressLine1,
          city,
          country,
          notes,
        }),
      );

      const primaryItem = cart.items[0];
      const transaction = await api.createTransaction({
        customerId: customerId || customerState.id,
        productId: primaryItem.productId,
        quantity: primaryItem.quantity,
        amount: cart.totalAmount,
      });
      dispatch(setTransaction(transaction));

      const amountToSend = transaction?.amount_in_cents || transaction?.amount || cart.totalAmount;
      const payment = await api.createPayment({
        transactionId: transaction.id,
        amount: amountToSend,
        currency: 'COP',
        cardToken: token.id,
      });
      dispatch(setPayment(payment));

      const status = payment?.status || payment?.data?.status || null;
      if (status !== 'APPROVED') {
        const msg = status ? `Payment not approved: ${status}` : 'Payment not approved';
        setError(msg);
        navigate('/status');
        return;
      }

      const delivery = await api.createDelivery({ transactionId: transaction.id, address: addressLine1 });
      dispatch(setDelivery(delivery));

      navigate('/status');
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('Payment flow failed', e);
      const message = typeof e?.message === 'string' && e.message.length > 0 ? e.message : 'Payment could not be processed.';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = async () => {
    if (!cart.items.length) {
      setError('Your cart is empty. Please add products first.');
      return;
    }

    if (!email || !fullName) {
      setError('Please provide at least your name and email.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      // Ensure we have a UUID customerId (useful for guest flows)
      const customerId = customerState.id || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : null);
      dispatch(
        setCustomer({
          id: customerId,
          name: fullName,
          email,
          document,
          phone,
        }),
      );

      dispatch(
        setDeliveryAddress({
          line1: addressLine1,
          city,
          country,
          notes,
        }),
      );

      // Create transaction on backend first
      const primaryItem = cart.items[0];
      const transaction = await api.createTransaction({
        customerId: customerId || customerState.id,
        productId: primaryItem.productId,
        quantity: primaryItem.quantity,
        amount: cart.totalAmount,
      });
      dispatch(setTransaction(transaction));
      // Tokenize card with Wompi sandbox, then send card token to backend payments
      try {
        const token = await createCardToken({ number: cardNumber.replace(/\s+/g, ''), cvc, expMonth, expYear, cardHolder });
        await processPaymentWithToken(token);
      } catch (tokenErr) {
        console.error('Card tokenization or payment failed', tokenErr);
        setError(tokenErr?.message || 'Payment could not be processed.');
      }
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('Payment flow failed', e);
      const message =
        typeof e?.message === 'string' && e.message.length > 0
          ? e.message
          : 'Payment could not be processed.';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-title">Payment and delivery</h1>
        <div className="step-indicator">
          <span className="step-indicator-dot step-indicator-dot--active" />
          <span className="step-indicator-dot step-indicator-dot--active" />
          <span className="step-indicator-dot" />
          <span className="step-indicator-dot" />
          <span className="step-indicator-dot" />
        </div>
      </header>
      <main className="app-content">
        <section className="section-card">
          <h2 className="section-title">Card and delivery details</h2>
          <p style={{ fontSize: '0.85rem', color: '#d1d5db', marginBottom: '0.5rem' }}>
            Card data is sent securely to Wompi to create a payment token; sensitive fields are not stored in this app.
          </p>

          {error && (
            <p style={{ fontSize: '0.8rem', color: '#fca5a5', marginBottom: '0.5rem' }}>{error}</p>
          )}

          <div className="field-group">
            <span className="field-label">Card holder name</span>
            <input
              className="field-input"
              placeholder="John Doe"
              value={cardHolder}
              onChange={(e) => setCardHolder(e.target.value)}
            />
          </div>

          <div className="field-group">
            <span className="field-label">Card number</span>
            <input
              className="field-input"
              placeholder="4111 1111 1111 1111"
              inputMode="numeric"
              value={cardNumber}
              onChange={(e) => setCardNumber(e.target.value)}
            />
          </div>

          <div className="field-group" style={{ display: 'flex', gap: '0.5rem' }}>
            <div style={{ flex: 1 }}>
              <span className="field-label">Exp. month</span>
              <input
                className="field-input"
                placeholder="MM"
                inputMode="numeric"
                value={expMonth}
                onChange={(e) => setExpMonth(e.target.value)}
              />
            </div>
            <div style={{ flex: 1 }}>
              <span className="field-label">Exp. year</span>
              <input
                className="field-input"
                placeholder="YY"
                inputMode="numeric"
                value={expYear}
                onChange={(e) => setExpYear(e.target.value)}
              />
            </div>
            <div style={{ flex: 1 }}>
              <span className="field-label">CVC</span>
              <input
                className="field-input"
                placeholder="123"
                inputMode="numeric"
                value={cvc}
                onChange={(e) => setCvc(e.target.value)}
              />
            </div>
          </div>

          <div className="field-group">
            <span className="field-label">Email</span>
            <input
              className="field-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field-group">
            <span className="field-label">Full name</span>
            <input
              className="field-input"
              placeholder="John Doe"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>

          <div className="field-group">
            <span className="field-label">Document</span>
            <input
              className="field-input"
              placeholder="ID or document number"
              value={document}
              onChange={(e) => setDocument(e.target.value)}
            />
          </div>

          <div className="field-group">
            <span className="field-label">Phone</span>
            <input
              className="field-input"
              placeholder="Phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div className="field-group">
            <span className="field-label">Address</span>
            <input
              className="field-input"
              placeholder="Street and number"
              value={addressLine1}
              onChange={(e) => setAddressLine1(e.target.value)}
            />
          </div>

          <div className="field-group" style={{ display: 'flex', gap: '0.5rem' }}>
            <div style={{ flex: 1 }}>
              <span className="field-label">City</span>
              <input
                className="field-input"
                placeholder="City"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </div>
            <div style={{ flex: 1 }}>
              <span className="field-label">Country</span>
              <input
                className="field-input"
                placeholder="Country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              />
            </div>
          </div>

          <div className="field-group">
            <span className="field-label">Notes</span>
            <input
              className="field-input"
              placeholder="Additional delivery notes (optional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </section>
      </main>
      <footer className="app-footer">
        <button type="button" className="button-secondary" onClick={handleBack}>
          Back
        </button>
        <button type="button" className="button-primary" onClick={handleNext}>
          {submitting ? 'Processing…' : 'Pay with Wompi'}
        </button>
      </footer>
    </div>
  );
}

export default CheckoutPage;
