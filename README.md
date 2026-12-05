# My Bank

A full-stack React 19 and Express banking application with MongoDB.

## Setup

1. Install dependencies:
   ```bash
   npm install
   npm install --prefix frontend
   npm install --prefix backend
   ```
2. Copy `backend/.env.example` to `backend/.env`.
3. Set a long random `JWT_SECRET` and the seed password.
4. Start local MongoDB or set `MONGODB_URI` to MongoDB Atlas.
5. Before starting this version, run the migration once against the configured database. Back up existing databases first; existing GBP-denominated numeric values are relabeled as INR without FX conversion:
   ```powershell
   $env:INR_RELABEL_CONFIRM = "YES"; npm run migrate:inr
   ```
   The migration renames stored monetary fields from pence to paise without converting or rescaling numeric values. If duplicate account types exist, it preserves them and skips the database unique index; the API still blocks opening another account of an existing type. Resolve duplicates and rerun the migration to add the database constraint. The migration is safe to rerun.
6. Seed development users:
   ```bash
   npm run seed
   ```
7. Start the application:
   ```bash
   npm run dev
   ```

## Development login

- Customer ID: `C1001`
- Password: value of `SEED_CUSTOMER_PASSWORD`
- A second fictional customer is available as `C1002`.

New customers can register at `/register` with their name, email, and a password of at least 4 characters. Registration assigns a Customer ID for login. After signing in, a customer can open at most one Current and one Savings account, each with a simulated initial deposit. All balances are displayed in Indian rupees (INR); amounts are stored as integer paise. Existing numeric balances are relabeled, not converted.

## Admin roles

Set `SEED_ADMIN_PASSWORD` in `backend/.env` and run the development seed to create admin ID `A9001` if it does not already exist. Sign in as that account and use `/admin` to change roles on other customers. Public registration always creates `CUSTOMER` accounts; admin role changes require an authenticated admin. Admins cannot change their own role or demote the last active admin.

The API endpoint for role changes is `PATCH /api/admin/customers/:customerId/role` with `{ "role": "CUSTOMER" }` or `{ "role": "ADMIN" }`.

## Commands

- `npm run dev` — frontend and backend
- `npm run frontend` — frontend only
- `npm run backend` — backend only
- `npm run build` — production frontend build
- `npm run test` — frontend and backend tests
- `npm run migrate:inr` — relabel existing monetary data as INR (requires `INR_RELABEL_CONFIRM=YES`)
- `npm run seed` — development customer seed

Frontend runs on `http://localhost:5173`; the API runs on `http://localhost:5000`.

## Architecture

Frontend: React components → Redux async thunks → Axios service → Express API → Redux slice → component.

Backend: routes → middleware → controller → service → repository → Mongoose model → MongoDB. Dependencies are assembled in `src/container.js`.

## Security

JWTs are stored only in HttpOnly, Strict, SameSite cookies. The API validates JWT signature, algorithm, issuer, audience, and expiration. Logout clears the cookie, but does not revoke a stolen stateless JWT; use short-lived tokens in the MVP.

## Fund transfers

Deposits and withdrawals update the logged-in customer's active account and create matching ledger transactions. Deposits are simulated cash deposits for demonstration only; no real funds or external payment method are involved. Withdrawals require an authenticated customer session and sufficient funds. Internal My Bank transfers require an OTP sent to the email already stored on the customer's account; the API never accepts a destination email or returns the OTP. External transfers are demo simulations only: after OTP verification, the source demo balance is debited and a ledger/audit record is created, but no real payment is sent and the recipient receives nothing.

Email delivery defaults to `EMAIL_DELIVERY_MODE=mock` outside production. In mock mode, the OTP is returned for the development verification screen and is refreshed there after each resend; it is not printed to backend logs. Production defaults to SMTP and refuses mock mode; OTPs are not returned by the API in SMTP mode. To use SMTP, set `EMAIL_DELIVERY_MODE=smtp` and configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM` in `backend/.env`. `TRANSFER_OTP_SECRET` is optional; when set, use a long random secret dedicated to OTP hashing. If it is unset, the backend derives the OTP hash using `JWT_SECRET`. OTPs expire after five minutes, allow five verification attempts, have a 60-second resend cooldown, and allow up to three resends.

Deposits and withdrawals update an account balance with its ledger transaction atomically. Transfers atomically update both account balances, write paired transaction records, and add an audit log. These MongoDB transactions require Atlas or a replica set; a standalone MongoDB server cannot complete these balance changes.

Authenticated API routes:

- `POST /api/accounts` with `{ "accountType": "CURRENT", "openingAmountPaise": 125000 }` or the `SAVINGS` type opens an active INR account with a simulated ₹1,250.00 opening deposit. A customer may have at most one account of each type.
- `GET /api/accounts` lists only the signed-in customer's accounts.
- `POST /api/accounts/:accountId/deposits` and `POST /api/accounts/:accountId/withdrawals` accept `{ "amountPaise": 1250 }` and an `Idempotency-Key` header.
- `GET /api/beneficiaries/available-accounts` lists active accounts belonging to other active customers for the authenticated customer to select, returning only the account holder name, account type, and masked account number. `GET /api/beneficiaries`, `POST /api/beneficiaries`, `PATCH /api/beneficiaries/:beneficiaryId`, and `DELETE /api/beneficiaries/:beneficiaryId` manage saved INR beneficiaries. My Bank beneficiaries are selected by account ID; external demo beneficiaries remain manual entries and do not send money.
- `POST /api/transfers` starts an OTP-protected transfer with `{ "sourceAccountId": "...", "beneficiaryId": "...", "transferType": "INTERNAL", "amountPaise": 1250, "reference": "..." }` and an `Idempotency-Key` header. Set `transferType` to `EXTERNAL_DEMO` only for the clearly labeled simulation; it debits the demo source account but does not send money to the beneficiary. `INTERNAL` is the default.
- `POST /api/transfers/:transferRequestId/verify` accepts `{ "otp": "123456" }`; `POST /api/transfers/:transferRequestId/otp` requests a new code.
- `GET /api/transfers` lists the customer's transfer history.

## Team work layout

Team assignments and ownership boundaries are maintained in [TEAM_TASK_LAYOUT.md](TEAM_TASK_LAYOUT.md).
