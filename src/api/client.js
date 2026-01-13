// Default backend URL; can be overridden via VITE_API_BASE_URL
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

const buildUrl = (path) => `${API_BASE_URL}${path}`;

const jsonHeaders = {
  'Content-Type': 'application/json',
};

export const api = {
  async health() {
    const res = await fetch(buildUrl('/health'));
    const data = await res.json().catch(() => undefined);
    if (!res.ok) {
      const serverMsg = data?.message || (await res.text()).slice(0, 200);
      throw new Error(serverMsg || 'Health check failed');
    }
    return data;
  },

  async createOrGetCustomer({ email, name, phone, password } = {}) {
    const res = await fetch(buildUrl('/customers'), {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ email, name, phone, password }),
    });
    const data = await res.json().catch(() => undefined);
    if (!res.ok) {
      const serverMsg = data?.message || (await res.text()).slice(0, 200);
      throw new Error(serverMsg || 'Could not create or get customer');
    }
    return data;
  },
  async getProducts() {
    const res = await fetch(buildUrl('/products'));
    const data = await res.json().catch(() => undefined);
    if (!res.ok) {
      const serverMsg = data?.message || (await res.text()).slice(0, 200);
      throw new Error(serverMsg || 'Failed to load products');
    }
    return data;
  },

  async reserveStock({ productId, quantity, customerId } = {}) {
    const body = { productId, quantity };
    if (customerId) body.customerId = customerId;

    // Debug: log request body so developer can inspect what is sent
    try {
      console.debug('[api.reserveStock] POST', buildUrl('/stock/reserve'), body);
    } catch (e) {
      // ignore
    }

    const res = await fetch(buildUrl('/stock/reserve'), {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify(body),
    });
    const text = await res.text().catch(() => '');
    let data;
    try {
      data = text ? JSON.parse(text) : undefined;
    } catch (e) {
      data = undefined;
    }

    // Debug: log server response for easier troubleshooting
    try {
      console.debug('[api.reserveStock] RESPONSE', res.status, data || text);
    } catch (e) {
      // ignore
    }

    if (!res.ok) {
      const serverMsg = data?.message || text.slice(0, 200);
      throw new Error(serverMsg || 'Could not reserve stock');
    }
    return data;
  },

  async login({ email, password }) {
    const res = await fetch(buildUrl('/auth/login'), {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json().catch(() => undefined);
    if (!res.ok) {
      const serverMsg = data?.message || (await res.text()).slice(0, 200);
      throw new Error(serverMsg || 'Login failed');
    }
    return data;
  },

  async createTransaction({ customerId, productId, quantity, amount, authToken }) {
    const headers = { ...jsonHeaders };
    if (authToken) headers.Authorization = `Bearer ${authToken}`;
    const body = { productId, quantity };
    if (customerId) body.customerId = customerId;
    // amount is optional; include only if explicitly provided
    if (typeof amount !== 'undefined' && amount !== null) body.amount = amount;

    const res = await fetch(buildUrl('/transactions'), {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => undefined);
    if (!res.ok) {
      const serverMsg = data?.message || (await res.text()).slice(0, 200);
      throw new Error(serverMsg || 'Could not create transaction');
    }
    return data;
  },

  async createPayment({ transactionId, amount, currency, cardToken, authToken }) {
    const headers = { ...jsonHeaders };
    if (authToken) headers.Authorization = `Bearer ${authToken}`;
    const res = await fetch(buildUrl('/payments'), {
      method: 'POST',
      headers,
      body: JSON.stringify({ transactionId, amount, currency, cardToken }),
    });
    const data = await res.json().catch(() => undefined);
    if (!res.ok) {
      const serverMsg = data?.message || (await res.text()).slice(0, 200);
      throw new Error(serverMsg || 'Could not create payment');
    }
    return data;
  },

  async createWidgetPayment({ amount, amountInCents, currency = 'COP', customerEmail, redirectUrl, customerId, authToken } = {}) {
    const headers = { ...jsonHeaders };
    if (authToken) headers.Authorization = `Bearer ${authToken}`;

    const body = { currency };

    // Preferred: decimal amount (e.g. 19.99) as per spec
    if (typeof amount !== 'undefined' && amount !== null) {
      const parsed = Number(amount);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        throw new Error('amount must be a positive number');
      }
      body.amount = Number(parsed.toFixed(2));
    } else if (typeof amountInCents !== 'undefined' && amountInCents !== null) {
      // Backward compatibility: allow sending cents if provided explicitly
      const parsedCents = Number(amountInCents);
      if (!Number.isFinite(parsedCents) || Math.round(parsedCents) <= 0) {
        throw new Error('amountInCents must be a positive integer');
      }
      body.amountInCents = Math.round(parsedCents);
    } else {
      throw new Error('amount or amountInCents is required');
    }
    if (customerEmail) body.customerEmail = customerEmail;
    if (redirectUrl) body.redirectUrl = redirectUrl;
    if (customerId) body.customerId = customerId;

    try {
      console.debug('[api.createWidgetPayment] POST', buildUrl('/payments/widget'), body);
    } catch (e) {}

    const res = await fetch(buildUrl('/payments/widget'), {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    const text = await res.text().catch(() => '');
    let data;
    try {
      data = text ? JSON.parse(text) : undefined;
    } catch (e) {
      data = undefined;
    }

    if (!res.ok) {
      const serverMsg = data?.message || text.slice(0, 200);
      throw new Error(serverMsg || 'Failed to create widget payment');
    }

    // Normalize response to predictable fields for the widget helper
    const normalized = {
      publicKey: data?.publicKey || data?.public_key || data?.publickey,
      reference: data?.reference || data?.ref || data?.transactionReference || data?.transaction_reference,
      amountInCents: data?.amountInCents || data?.amount_in_cents || data?.amount,
      currency: data?.currency || currency,
      signature_integrity:
        (data?.signature && (data.signature.integrity || data.signatureIntegrity)) || data?.signature_integrity || data?.signatureIntegrity || data?.signature,
      customerEmail: data?.customerEmail || data?.customer_email || data?.email || customerEmail,
      redirectUrl: data?.redirectUrl || data?.redirect_url || redirectUrl,
      checkoutUrl: data?.checkoutUrl || data?.checkout_url || data?.checkoutURL || data?.url,
      raw: data,
    };

    return normalized;
  },

  async createDelivery({ transactionId, address, authToken }) {
    const headers = { ...jsonHeaders };
    if (authToken) headers.Authorization = `Bearer ${authToken}`;
    const body = {
      transactionId,
      addressLine1: address?.addressLine1 || address?.line1 || address?.address_line_1 || '',
      addressLine2: address?.addressLine2 || address?.line2 || address?.address_line_2 || '',
      city: address?.city || '',
      state: address?.state || address?.region || '',
      postalCode: address?.postalCode || address?.postal_code || '',
      country: address?.country || '',
    };

    const res = await fetch(buildUrl('/deliveries'), {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => undefined);
    if (!res.ok) {
      const serverMsg = data?.message || (await res.text()).slice(0, 200);
      throw new Error(serverMsg || 'Could not create delivery');
    }
    return data;
  },

  async getCartByCustomer(customerId) {
    const res = await fetch(buildUrl(`/transactions/cart/${customerId}`));
    const data = await res.json().catch(() => undefined);
    if (!res.ok) {
      const serverMsg = data?.message || (await res.text()).slice(0, 200);
      throw new Error(serverMsg || 'Failed to load cart');
    }
    return data;
  },
  async updateCartItem({ productId, customerId, quantity, authToken } = {}) {
    const headers = { ...jsonHeaders };
    if (authToken) headers.Authorization = `Bearer ${authToken}`;
    const body = { productId, quantity };
    if (customerId) body.customerId = customerId;

    try {
      console.debug('[api.updateCartItem] PUT', buildUrl('/cart/items'), body);
    } catch (e) {}

    const res = await fetch(buildUrl('/cart/items'), {
      method: 'PUT',
      headers,
      body: JSON.stringify(body),
    });

    const text = await res.text().catch(() => '');
    let data;
    try {
      data = text ? JSON.parse(text) : undefined;
    } catch (e) {
      data = undefined;
    }

    try {
      console.debug('[api.updateCartItem] RESPONSE', res.status, data || text);
    } catch (e) {}

    if (!res.ok) {
      const serverMsg = data?.message || text.slice(0, 200);
      throw new Error(serverMsg || 'Failed to update cart item');
    }
    return data;
  },

  async deleteCartItem({ productId, customerId, authToken } = {}) {
    const headers = { ...jsonHeaders };
    if (authToken) headers.Authorization = `Bearer ${authToken}`;
    const url = `${buildUrl('/cart/items')}?productId=${encodeURIComponent(productId)}&customerId=${encodeURIComponent(
      customerId,
    )}`;
    try {
      console.debug('[api.deleteCartItem] DELETE', url);
    } catch (e) {}

    const res = await fetch(url, { method: 'DELETE', headers });
    const data = await res.json().catch(() => undefined);
    if (!res.ok) {
      const serverMsg = data?.message || (await res.text()).slice(0, 200);
      throw new Error(serverMsg || 'Failed to delete cart item');
    }
    return data;
  },
};
