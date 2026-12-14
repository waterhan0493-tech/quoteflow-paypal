# QuoteFlow + PayPal

Instant quotes, AI-assisted estimates, and PayPal deposits for local service businesses. Built for the PayPal AI Hackathon 2026.

**[Live demo](https://quoteflow-2vql.onrender.com)** · **[Video (2 minutes)](https://youtu.be/97cbP8cz9NQ)** · **[Test account](#testing-with-the-paypal-sandbox)**

The first page can take up to a minute to load, because the free server sleeps when idle.

## Testing with the PayPal sandbox

All payments use test money. Pay with this **PayPal test buyer account**:

Email

```text
sb-5ppaf53646428@personal.example.com
```

Password

```text
JLJJXx%3
```

**As the customer**

1. Open the [booking page](https://quoteflow-2vql.onrender.com/b/sparkle-co).
2. Choose one way to book:
   - **Form:** describe the job and select **Build my quote**, or set the options by hand.
   - **AI agent:** select **Or book the whole visit by chat**.
3. Give a date, an arrival time, a name, and an email address. The form also needs a signature. Use a made-up name and email address, because the demo dashboard is shared.
4. Tick the agreement box to show the payment buttons. Select **Pay with PayPal**, sign in with the test buyer account, and approve the payment.

**As the business owner (optional)**

1. Open the [dashboard](https://quoteflow-2vql.onrender.com/dashboard) and select **Use the demo account**. It needs no password.
2. Select **Request balance**, then **Copy pay link**. Open the link in a new tab and pay with the same test buyer account. The booking changes to paid in full.
3. On a different booking, select **Cancel and refund**. The server refunds the deposit through PayPal.

In the EEA, Switzerland, and the UK the AI is off, because the Gemini free tier does not cover them. Set the form options by hand there.

## What it does

A small service business quotes by hand, and a customer can cancel or not show up at no cost. QuoteFlow gives the business one booking link that ends in a paid deposit.

![QuoteFlow landing page](docs/screenshots/landing.png)

**For the customer**

- **AI quote:** Gemini reads a sentence such as "3 bedroom house, need it tomorrow" and fills in the quote. The customer can change every option.
- **Booking agent:** the customer books the whole visit by chat, checks a summary, and approves the payment in PayPal.
- **Deposit:** 25% of the total (minimum $10) through PayPal, with a receipt.

**For the owner**

- **Dashboard:** visits, deposits, and balances. New bookings appear without a page reload.
- **Balance and refund:** request the balance after the job, or cancel and refund the deposit through PayPal.
- **Prices:** edit the price list with a live preview of the customer page.

| Customer booking page | Owner dashboard |
|---|---|
| ![Booking page with AI box and quote](docs/screenshots/booking.png) | ![Owner dashboard](docs/screenshots/dashboard.png) |

## How the PayPal integration works

The browser never decides the amount. The server calculates the price again from the business's saved settings, and it checks each PayPal order before it saves a booking.

```mermaid
sequenceDiagram
    participant C as Customer browser
    participant S as QuoteFlow server
    participant P as PayPal Orders API
    C->>S: Selected options
    S->>S: Calculate price again
    S->>P: POST /v2/checkout/orders (custom_id = fingerprint of the options)
    P-->>C: Order ID, buyer approves in the PayPal window
    C->>S: Approved order ID and booking details
    S->>P: GET the order, compare custom_id
    S->>P: POST /capture
    S->>S: Save the booking
    S-->>C: Receipt
```

| Step | PayPal API |
|---|---|
| Deposit and balance orders | `POST /v2/checkout/orders` |
| Order check | `GET /v2/checkout/orders/{id}` |
| Payment capture | `POST /v2/checkout/orders/{id}/capture` |
| Refund on cancellation | `POST /v2/payments/captures/{id}/refund` |

The server rejects a changed price, an order for different options, and an order the buyer did not approve. When PayPal keys are set, it also rejects demo payments. Client secrets stay on the server.

### The booking agent

Gemini runs a tool loop on the server (`server/agent.mjs`) with two tools. The agent has a limited role in the payment:

| The agent can | The agent cannot |
|---|---|
| Get a price from the server (`quote_job`) | Set or change a price |
| Open a PayPal deposit order (`prepare_booking`) | Approve or capture a payment |

The customer sees a card with the amount, the date, and their details, and approves the order in PayPal. Then the standard booking route checks and captures the order. A message such as "make it $1" cannot change the amount, because the server calculates the price from the owner's settings.

![The booking agent with the approval card](docs/screenshots/agent.png)

## Tech stack

| Part | Technology |
|---|---|
| Browser | React, TypeScript, Vite, Tailwind |
| Server | Express on Node.js 24, hosted on Render |
| Data and owner sign-in | Supabase |
| Payments | PayPal Orders API and Payments API |
| AI | Gemini 3.5 Flash-Lite (free tier), with per-IP and daily limits |

## Run locally

Requires Node.js 24 or newer.

```sh
npm install
cp .env.example .env    # optional: fill in keys (see below)
npm run server          # API on http://localhost:8787
npm run dev             # app on http://localhost:5173
npm test                # server tests
```

Every key is optional. Without one, that part uses a local fallback:

| Variable | Without it |
|---|---|
| `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET` | Demo payment buttons instead of PayPal |
| `GEMINI_API_KEY` | The AI quote box and the booking chat say they are offline |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Bookings live in server memory and reset on restart |
| `SUPABASE_PUBLISHABLE_KEY` | The dashboard opens without sign-in |
| `DEMO_OWNER_PASSWORD` | No "Use the demo account" button |

- **PayPal keys:** create a sandbox app in the [PayPal Developer Dashboard](https://developer.paypal.com/) under Apps & Credentials.
- **Supabase:** create a project and run [`supabase/schema.sql`](supabase/schema.sql) once in its SQL Editor.

## What changed since October 1, 2026

The first version of QuoteFlow was built on October 13-18, 2026, with no payments and no server. The commit history starts from that export. This repository added:

- All PayPal payments: deposit, balance, and refund, through the server.
- The AI quote assistant and the booking agent.
- A server, a database, and owner accounts, so each business has its own booking page.
- New customer booking, owner dashboard, balance, and landing pages.

On December 14, 2026, after the submission, the AI moved from Claude Haiku 5.5 to the free tier of Gemini 3.5 Flash-Lite. The AI features stayed the same.

## License

[MIT](LICENSE)
