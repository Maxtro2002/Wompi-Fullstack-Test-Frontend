// Default backend URL; can be overridden via VITE_API_BASE_URL
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

const buildUrl = (path) => `${API_BASE_URL}${path}`;

const jsonHeaders = {
  'Content-Type': 'application/json',
};

export const api = {
  async getProducts() {
    const res = await fetch(buildUrl('/products'));
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Failed to load products: ${res.status} ${text}`);
    }
    return res.json();
  },

  async reserveStock({ productId, quantity }) {
    const res = await fetch(buildUrl('/stock/reserve'), {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ productId, quantity }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Failed to reserve stock: ${res.status} ${text}`);
    }
    return res.json();
  },

  async createTransaction({ customerId, productId, quantity, amount }) {
    const res = await fetch(buildUrl('/transactions'), {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ customerId, productId, quantity, amount }),
    });
    if (!res.ok) throw new Error('Failed to create transaction');
    return res.json();
  },

  async createPayment({ transactionId, amount, currency, cardToken }) {
    const res = await fetch(buildUrl('/payments'), {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ transactionId, amount, currency, cardToken }),
    });
    if (!res.ok) throw new Error('Failed to create payment');
    return res.json();
  },

  async createDelivery({ transactionId, address }) {
    const res = await fetch(buildUrl('/deliveries'), {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ transactionId, address }),
    });
    if (!res.ok) throw new Error('Failed to create delivery');
    return res.json();
  },

  async getCartByCustomer(customerId) {
    const res = await fetch(buildUrl(`/transactions/cart/${customerId}`));
    if (!res.ok) throw new Error('Failed to load cart');
    return res.json();
  },
};
