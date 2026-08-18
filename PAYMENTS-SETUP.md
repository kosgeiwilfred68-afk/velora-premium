# VE LORA Payments Setup

VE LORA supports two one-time payment routes:

- **M-Pesa Express (Daraja STK Push)** for Kenyan learners.
- **Stripe Checkout** for international debit and credit cards.

Paid Academy access is activated only after a provider-confirmed backend event. A success-page redirect never grants access by itself.

## 1. Choose the final Kenyan prices

Set whole-number KES prices for both tiers in `.env`:

```env
PREMIUM_NORMAL_PRICE_KES=2499
PREMIUM_LAUNCH_PRICE_KES=1499
PRO_NORMAL_PRICE_KES=4999
PRO_LAUNCH_PRICE_KES=2999
LAUNCH_PRICE_START=2026-08-18T00:00:00Z
LAUNCH_PRICE_END=2026-09-18T23:59:59Z
```

These are the approved one-time normal prices: **KES 2,499 for VIP Premium** and **KES 4,999 for VIP Pro**. The launch prices are **KES 1,499** and **KES 2,999**, active only inside the configured UTC launch window. Stripe Price objects must match the prices they represent; VE LORA does not derive checkout prices from a live exchange rate.

## 2. Configure Safaricom Daraja sandbox

1. Create or sign into a Safaricom Daraja developer account.
2. Create a sandbox application with M-Pesa Express access.
3. Copy the consumer key, consumer secret, shortcode and passkey into `.env`.
4. Expose the local callback through a temporary HTTPS development tunnel, or deploy the backend to a public HTTPS test domain.
5. Set the callback URL to the exact public endpoint:

```text
https://your-test-domain.example/api/webhooks/mpesa
```

6. Keep `MPESA_ENV=sandbox` and the sandbox base URL until the complete flow has passed.

```env
MPESA_ENV=sandbox
MPESA_BASE_URL=https://sandbox.safaricom.co.ke
MPESA_CONSUMER_KEY=
MPESA_CONSUMER_SECRET=
MPESA_SHORTCODE=174379
MPESA_PASSKEY=
MPESA_TRANSACTION_TYPE=CustomerPayBillOnline
MPESA_CALLBACK_URL=https://your-test-domain.example/api/webhooks/mpesa
MPESA_CALLBACK_TOKEN=use-a-long-random-server-secret
```

VE LORA automatically appends the private callback token to the URL sent to Daraja and rejects callbacks that do not return it. Keep this token server-side and never place it in HTML, screenshots, support messages or public documentation.

Never place these values in HTML, frontend JavaScript, screenshots or messages.

## 3. Configure Stripe test mode

1. Create VIP Premium and VIP Pro as Stripe products.
2. Create **one-time** USD Price objects—not recurring prices.
3. Copy the two `price_...` identifiers into `.env`.
4. Add a test webhook endpoint:

```text
https://your-test-domain.example/api/webhooks/stripe
```

5. Subscribe it to:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `checkout.session.async_payment_failed`
6. Copy the endpoint signing secret into `STRIPE_WEBHOOK_SECRET`.

```env
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PREMIUM_PRICE_ID=
STRIPE_PRO_PRICE_ID=
```

## 4. Required test matrix

Do not enable live payments until all of these have been observed in the Admin Center:

- Successful M-Pesa Premium payment activates Premium.
- Successful M-Pesa Pro payment activates Pro.
- Cancelled STK Push remains failed and grants no access.
- Wrong or replayed M-Pesa receipt grants no access and enters review.
- Successful Stripe Premium card payment activates Premium.
- Successful Stripe Pro card payment activates Pro.
- Cancelled or failed card checkout grants no access.
- Repeated provider callbacks do not create duplicate access or receipts.
- Premium-to-Pro upgrade works; duplicate purchase of current access is blocked.
- Payment amount, currency, provider reference, status and receipt appear in Admin → Payments.
- A learner who closes the success page still receives access after the webhook.

## 5. Moving to production

Before changing from sandbox/test mode:

- Deploy behind HTTPS with a stable public domain.
- Replace the development session secret with a strong private secret.
- Obtain the production Daraja credentials and approved shortcode/till/paybill.
- Replace Stripe test keys and Price IDs with live one-time Price IDs.
- Register new production webhook endpoints and signing secrets.
- Publish refund, privacy, terms, contact and payment-dispute policies.
- Perform one controlled low-value live M-Pesa purchase and one live card purchase.
- Confirm settlement into the correct business accounts before opening checkout publicly.

## Current status

The application flow is implemented, but checkout remains safely unavailable until valid provider credentials and final KES prices are supplied in `.env`.
