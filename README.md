# Wompi Store Frontend

Mobile‑first React SPA that implements a 5‑step checkout flow fully integrated with a Wompi sandbox backend.

## Features

- React + Vite + React Router single‑page app
- Global state with Redux Toolkit and React‑Redux
- Per‑customer cart and stock reservations persisted across sessions
- 5‑step checkout flow:
  1. Products page (stock and cart management)
  2. Delivery address
  3. Order summary
  4. Payment with Wompi Checkout widget
  5. Final transaction status and return to products
- Wompi sandbox integration via backend `/payments/widget` endpoint
- Mobile‑first layout and improved login experience

## Prerequisites

- Node.js 18+ and npm
- Running backend exposing the expected endpoints (e.g. `http://localhost:3000`)
  - `/products`, `/customers`, `/auth/login`
  - `/cart/items`, `/transactions/cart/:customerId`
  - `/transactions`, `/payments/widget`, `/deliveries`

## Environment Variables

Create a `.env` file in the frontend root with at least:

```bash
VITE_API_BASE_URL=http://localhost:3000
VITE_WOMPI_PUBLIC_KEY=pub_stagtest_...
```

`VITE_WOMPI_PUBLIC_KEY` must match the public key configured in your Wompi sandbox project.

## Install & Run

From the `Frontend` folder:

```bash
npm install
npm run dev
```

The app will start on `http://localhost:5173` by default.

## Checkout Flow

1. **Login**
	- Sign in with test credentials.
	- The app loads your products and, if available, your existing cart.

2. **Products**
	- Add/remove quantities; the frontend updates the cart optimistically.
	- Each change calls the backend to reserve stock per customer.

3. **Delivery & Summary**
	- Enter delivery address.
	- Review grouped items and the final amount to pay.

4. **Payment with Wompi**
	- The frontend creates a transaction and then calls `POST /payments/widget` with `{ amount, currency, customerEmail, redirectUrl }`.
	- The backend talks to Wompi sandbox and returns `{ publicKey, reference, amountInCents, currency, signature, customerEmail, redirectUrl }`.
	- The frontend opens the Wompi Checkout widget using that payload.

5. **Status**
	- After payment, Wompi redirects back to the status route where the final result is displayed.

## Testing

The project uses Vitest and Testing Library for frontend tests.

Run the tests:

```bash
npm test
```

This currently includes unit tests for the Redux `checkoutSlice` (cart totals, steps, and reset flow). You can add more tests under `src` as needed.
