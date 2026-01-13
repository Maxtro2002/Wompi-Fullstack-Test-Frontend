const WOMPI_BASE_URL =
  import.meta.env.VITE_WOMPI_BASE_URL || 'https://api-sandbox.co.uat.wompi.dev/v1';
const WOMPI_PUBLIC_KEY = import.meta.env.VITE_WOMPI_PUBLIC_KEY;

if (!WOMPI_PUBLIC_KEY) {
  // eslint-disable-next-line no-console
  console.warn('VITE_WOMPI_PUBLIC_KEY is not defined. Wompi payments will not work until it is set.');
}

const buildUrl = (path) => `${WOMPI_BASE_URL}${path}`;

export async function createCardToken({ number, cvc, expMonth, expYear, cardHolder }) {
  if (!WOMPI_PUBLIC_KEY) {
    throw new Error('Wompi public key is not configured');
  }

  const payload = {
    number,
    cvc,
    exp_month: expMonth,
    exp_year: expYear,
    card_holder: cardHolder,
  };

  // VITE_WOMPI_BASE_URL already includes /v1, so we just call /tokens/cards
  const res = await fetch(buildUrl('/tokens/cards'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${WOMPI_PUBLIC_KEY}`,
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => undefined);

  if (!res.ok) {
    const message = data?.error?.reason || data?.error?.messages?.[0] || 'Failed to create Wompi card token';
    throw new Error(message);
  }

  if (!data || !data.data || !data.data.id) {
    throw new Error('Invalid response from Wompi when creating card token');
  }

  return data.data; // contains id (token), last four, brand, etc.
}
