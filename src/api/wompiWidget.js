const WIDGET_SRC = 'https://checkout.wompi.co/widget.js';
const WOMPI_PUBLIC_KEY = import.meta.env.VITE_WOMPI_PUBLIC_KEY;

function loadScript() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') return reject(new Error('No window'));
    if (window.__wompi_widget_loaded__) return resolve();
    const s = document.createElement('script');
    s.src = WIDGET_SRC;
    s.async = true;
    s.onload = () => {
      window.__wompi_widget_loaded__ = true;
      resolve();
    };
    s.onerror = (e) => reject(new Error('Failed to load Wompi widget script'));
    document.body.appendChild(s);
  });
}

export async function openWompiWidget({ amount_in_cents, currency = 'COP', reference, customer_email, redirect_url, signature_integrity, publicKey: overridePublicKey } = {}) {
  const PUBLIC_KEY = overridePublicKey || WOMPI_PUBLIC_KEY;
  if (!PUBLIC_KEY) throw new Error('Wompi public key not configured');
  await loadScript();
  // wait a short time for the widget to initialize and expose its API
  const waitForApi = async (timeoutMs = 5000) => {
    const interval = 200;
    const max = Math.ceil(timeoutMs / interval);
    for (let i = 0; i < max; i += 1) {
      if (typeof window.WidgetCheckout === 'function' || (window.WompiCheckout && typeof window.WompiCheckout.open === 'function')) {
        return;
      }
      // small delay
      // eslint-disable-next-line no-await-in-loop
      await new Promise((r) => setTimeout(r, interval));
    }
  };
  await waitForApi();

  // Prepare common config
  const config = {
    publicKey: PUBLIC_KEY,
    currency,
    amountInCents: amount_in_cents,
    reference,
    redirectUrl: redirect_url,
    customerData: customer_email ? { email: customer_email } : undefined,
  };

  // If server provided a signature/integrity, include it where applicable
  if (signature_integrity) {
    // Some widget integrations expect signature: { integrity }
    config.signature = { integrity: signature_integrity };
  }

  // Try known widget entry points from Wompi docs
  // 1) new WidgetCheckout({...}) then open(callback) or promise
  if (typeof window.WidgetCheckout === 'function') {
    // eslint-disable-next-line no-undef
    const widget = new window.WidgetCheckout(config);
    if (typeof widget.open === 'function') {
      try {
        // support both callback and promise styles
        return await new Promise((resolve, reject) => {
          let handled = false;
          try {
            const res = widget.open((result) => {
              handled = true;
              resolve(result);
            });
            // if returns a promise
            if (res && typeof res.then === 'function') {
              res.then((r) => {
                if (!handled) resolve(r);
              }).catch(reject);
            }
          } catch (err) {
            reject(err);
          }
        });
      } catch (err) {
        console.error('WidgetCheckout.open failed', err);
        throw err;
      }
    }
  }

  // 2) window.WompiCheckout.open({...})
  if (window.WompiCheckout && typeof window.WompiCheckout.open === 'function') {
    try {
      const result = window.WompiCheckout.open(config);
      if (result && typeof result.then === 'function') {
        return await result;
      }
      return result;
    } catch (err) {
      console.error('WompiCheckout.open failed', err);
      throw err;
    }
  }

  // If we reach here the widget script loaded but did not expose a known API
  const debugKeys = Object.keys(window).filter((k) => /Wompi|widget/i.test(k));
  console.warn('Wompi widget loaded but API not found. Window keys matching /Wompi|widget/:', debugKeys);
  throw new Error('Wompi widget API not available after loading script');
}
