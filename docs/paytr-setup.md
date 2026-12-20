# PayTR setup

Payments for the whole site go through one backend module, `backend/src/payments/`:

| File | What it does |
|------|--------------|
| `paytr.client.ts` | The only file that talks to PayTR (iFrame token, callback signature, refunds, marketplace transfers). |
| `payments.service.ts` | Transactions, PayTR callback, seller payouts (splits), refunds, seller bank details. |
| `payments.controller.ts` | `/payments/*` routes used by the frontend and by PayTR. |
| `order-scopes.ts` | Connects wholesale orders, retail orders and ad campaigns. |

Social orders (`social/orders.service.ts`) and Learn credits (`social/learn.service.ts`) register their own handlers.

**No PayTR keys → demo mode** (test card, nothing is charged). **Keys in `.env` → real PayTR iframe.** No code changes are needed to switch.

## 1. Get these from PayTR

From the PayTR merchant panel (Mağaza Paneli → Bilgi), after the store is approved:

| Value | `.env` key |
|-------|-----------|
| Mağaza No (Merchant ID) | `PAYTR_MERCHANT_ID` |
| Mağaza Parola (Merchant Key) | `PAYTR_MERCHANT_KEY` |
| Mağaza Gizli Anahtar (Merchant Salt) | `PAYTR_MERCHANT_SALT` |

Ask PayTR to confirm:

- **iFrame API** is enabled on the account.
- **Marketplace / Pazaryeri (platform transfer)** is enabled, if seller payouts should go out automatically through PayTR. Ask for the marketplace integration document and check the field list against `transferToSeller()` in `paytr.client.ts`. Until then, payouts are approved in admin and paid manually by bank transfer.
- Your **commission rate** (put it in `PAYTR_FEE_RATE`, e.g. `0.0249`) and whether **installments** are allowed (`PAYTR_MAX_INSTALLMENT`).
- **Refunds (iade)** are allowed through the API.

## 2. Set the notification (callback) URL in the PayTR panel

Destek & Kurulum → Ayarlar → **Bildirim URL**:

```
https://<your-api-domain>/payments/paytr/callback
```

It must be public **HTTPS**. PayTR cannot reach `localhost`. To test locally, use a tunnel (ngrok, Cloudflare Tunnel) and put the tunnel URL there.

An order counts as paid **only** when this callback arrives with a valid signature. The return pages are not enough.

## 3. Backend `.env`

```env
PAYTR_MERCHANT_ID=
PAYTR_MERCHANT_KEY=
PAYTR_MERCHANT_SALT=
PAYTR_TEST_MODE=1                 # 1 = PayTR test mode, 0 = live money
FRONTEND_URL=https://gedikpasa.com # ok/fail return page: <FRONTEND_URL>/payment/result

# Optional
PAYTR_FEE_RATE=0                  # PayTR's fee, deducted from seller payouts (e.g. 0.0249)
PLATFORM_COMMISSION_RATE=0.10     # site commission (legal page says 10%)
PAYOUT_HOLD_DAYS=14               # seller money is held this long (14-day withdrawal right)
PAYOUT_AUTO_APPROVE=0             # 1 = release payouts automatically after the hold
PAYTR_MAX_INSTALLMENT=0           # 0 = single payment only
PAYTR_MARKETPLACE_ENABLED=0       # 1 only after PayTR enables marketplace transfers
PAYTR_DEV_USER_IP=                # local dev only: a public IP to send instead of 127.0.0.1
```

Restart the API. The log line shows `PayTR live (test mode)` or `PayTR not configured — demo payments`.

## 4. Test, then go live

1. With `PAYTR_TEST_MODE=1`, pay with PayTR's test card (from the PayTR panel/docs) on wholesale, retail, social, ads and Learn credits.
2. Check that each order turns **paid**, the seller sees it, and **Admin → Payouts** shows the seller's share.
3. Refund one order from Admin → Payouts → refund requests.
4. Set `PAYTR_TEST_MODE=0` and make one small real payment.

## How a payment flows

1. The frontend creates the order, then calls `POST /payments/checkout`. Social, ads and Learn start the payment inside their own endpoints.
2. The API reads the amount **from the database** (never from the browser), asks PayTR for a token and returns `paymentPageUrl`.
3. The page shows PayTR's iframe (`components/payments/CheckoutFormFrame.tsx`) and polls `GET /payments/status/:id`.
4. PayTR posts the result to `/payments/paytr/callback`. The API checks the signature, marks the transaction paid, runs the feature's `onPaid` and creates seller splits.
5. The page sees `paid` and moves to the success screen.

## Adding a new paid feature

```ts
// in your service
constructor(private payments: PaymentsService) {}
onModuleInit() {
  this.payments.register('my_scope', {
    describe: async (id, actorId) => ({ amount, email, name, basket: [...], ownerId }),
    onPaid: async (tx) => { /* mark your record paid */ },
    onFailed: async (tx) => { /* optional */ },
  });
}

// when the user pays
const payment = await this.payments.start('my_scope', id, userId, clientIp(req));
if (payment.demo) await this.payments.confirmDemo(payment.transactionId);
else return { payment }; // frontend shows <CheckoutFormFrame paymentPageUrl=… transactionId=… />
```

Then add the scope name to the `PaymentScope` type in `payments.service.ts`.
