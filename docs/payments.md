# Payments (Razorpay)

What's built, and the one-time setup to start taking money.

## How it works

```
Learner clicks "Buy"  ──►  create-order (edge function)  ──►  Razorpay: create order at the server's price
        │                         records a 'created' purchase
        ▼
Razorpay Checkout (UPI, cards, netbanking) in a Razorpay window
        │
        ▼
verify-payment (edge function): checks Razorpay's signature, marks the purchase 'paid'  ──►  tickets unlock
        ▲
razorpay-webhook (edge function): same, server to server, in case the learner closed the tab; also records refunds
```

- **Prices live on the server** (`supabase/functions/_shared/razorpay.ts`). The browser never sends an amount. A test checks the price shown on the pricing page matches.
- **Only the server can mark something paid.** `purchases` has read-only row-level security for learners; writes happen with the service role inside the edge functions, after signature checks (HMAC-SHA256, constant-time compare, tested).
- **Nothing is gated until you switch it on.** Until `VITE_PAYMENTS=on`, every ticket stays free ("early access") and the buy button says so.

| Product | Price | Unlocks |
|---|---|---|
| `data-analyst-pass` | ₹2,999 one-time | Every ticket in every Data Analyst simulation, including future ones |

Free forever: all SQL lessons, the first 2 tickets of each company, the proof page.

## Going live: checklist

You do the steps marked **(you)**: they involve your identity, KYC or secret keys.

1. **(you)** Create a Razorpay account and complete KYC. Razorpay checks your site has terms, refund, privacy and contact pages: they're at `/terms`, `/refunds`, `/privacy` and `/contact`.
2. **(you)** Set the business details shown on those pages in Vercel → Settings → Environment Variables:
   `VITE_BUSINESS_NAME`, `VITE_CONTACT_EMAIL`, `VITE_BUSINESS_ADDRESS`.
3. **(you)** In Razorpay → Settings → API keys, generate **test mode** keys first.
4. **(you)** In Supabase → Edge Functions → Secrets, add `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (any long random string; use the same one in step 6).
5. Deploy the three functions in `supabase/functions/` (`create-order`, `verify-payment` with JWT verification **on**; `razorpay-webhook` with JWT verification **off**). With the CLI:
   ```bash
   supabase functions deploy create-order
   supabase functions deploy verify-payment
   supabase functions deploy razorpay-webhook --no-verify-jwt
   ```
6. **(you)** In Razorpay → Settings → Webhooks, add `https://<project>.supabase.co/functions/v1/razorpay-webhook` with the secret from step 4, events `payment.captured`, `order.paid`, `refund.processed`.
7. Set `VITE_PAYMENTS=on` in Vercel and redeploy. Buy the pass with a Razorpay **test** card or UPI id; check the tickets unlock and a `paid` row appears in `purchases`.
8. **(you)** Swap the test keys for **live** keys in Supabase secrets. Done.

## Refunds

Policy: full refund within 7 days (`/refunds`). Issue refunds from the Razorpay dashboard; the webhook marks the purchase `refunded`, which re-locks the paid tickets.

## Changing the price

Edit `PRODUCTS` in `supabase/functions/_shared/razorpay.ts` and `PASS` in `src/payments.ts` (the test fails if they disagree), redeploy the functions and the site.
