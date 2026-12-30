# Bank Ledger Backend

> A secure, double-entry financial ledger API built with Node.js, Express, and MongoDB.

A backend service for managing user accounts and ledger-based money transfers. Every transfer is recorded as balanced `DEBIT` and `CREDIT` ledger entries inside a MongoDB transaction, with cookie-based JWT authentication and immutable ledger records.

## Overview

The Bank Ledger Backend provides user registration, login, logout, account management, and account-to-account transfers. Balances are calculated on demand by aggregating `CREDIT` and `DEBIT` ledger entries for an account rather than storing a mutable balance field.

Data integrity and security are enforced through:

- MongoDB sessions and transactions for transfer + ledger writes, with guarded transaction start/abort/end-session handling.
- Append-only ledger entries with immutable Mongoose fields, pre-hooks blocking update/delete operations, and a unique `{ transaction, type }` index.
- Double-entry ledger pairs: one `DEBIT` entry for the sender and one `CREDIT` entry for the recipient per transaction.
- Idempotency keys on transactions, plus account ownership, account status, self-transfer, positive-amount, and sufficient-balance checks.
- Zod request validation on authentication and transaction routes, and centralized validation of environment variables in `src/config/env.js`.
- Password hashing with `bcryptjs`, HTTP-only JWT cookies, a token blacklist for logout, Helmet security headers, and rate limiting on authentication routes.
- Centralized error handling with custom `AppError`, `ApiResponse`, and `asyncHandler` utilities.

## Features

- **User Authentication** — Register, log in, and log out using JWT stored in an HTTP-only cookie.
- **Token Blacklisting** — Logged-out tokens are stored in a blacklist collection with a TTL index.
- **Rate-Limited Auth Routes** — `express-rate-limit` limits registration, login, and logout requests.
- **Account Management** — Authenticated users can create accounts, list their own accounts, and check ledger-based balances.
- **Ledger-Based Balances** — Account balance is computed by aggregating `CREDIT` and `DEBIT` ledger entries.
- **Double-Entry Transfers** — Transfers create a `PENDING` transaction plus paired `DEBIT`/`CREDIT` ledger entries, then mark the transaction `COMPLETED` in the same MongoDB transaction.
- **Idempotency Support** — Transfers require an `idempotencyKey`; retries are looked up by `fromAccount` + `idempotencyKey`, and the same key with a different recipient or amount returns `409`.
- **Zod Request Validation** — Auth routes validate name, email, and password (minimum 8 characters); transaction routes validate required fields, positive amounts, and amounts with at most two decimal places.
- **Immutable Ledger** — Ledger fields are marked immutable, pre-hooks block update/delete operations, and each transaction/type pair is unique.
- **System User Initial Funds** — Protected endpoint allows a system user to create initial-funds transactions.
- **Security Headers** — Helmet middleware is enabled globally.
- **Optional Email Notifications** — Nodemailer with Gmail OAuth2 sends registration and transaction confirmation emails with HTML escaping. Email configuration is optional; if omitted, emails are skipped and logged instead of failing requests.
- **Centralized Configuration & Error Handling** — `src/config/env.js` validates server, database, JWT, and optional email environment variables, and custom error/response utilities provide consistent API responses.


## Tech Stack

| Category | Technologies |
| --- | --- |
| Runtime | Node.js (ES Modules) |
| Web Framework | Express 5 |
| Database | MongoDB with Mongoose 9 |
| Authentication | `jsonwebtoken`, `bcryptjs`, `cookie-parser` |
| Security Middleware | `helmet`, `cors`, `express-rate-limit` |
| Validation | `zod` |
| Email | Nodemailer (Gmail OAuth2) |
| Configuration | `dotenv` |
| Development | `nodemon` |
| Package Manager | npm |

## Getting Started

### Prerequisites

- Node.js with ES module support
- npm
- MongoDB (a replica set is required for MongoDB transactions — for example MongoDB Atlas or a local replica set)
- *(Optional)* A Gmail account with Google OAuth2 credentials, skipped cleanly if omitted.


### 1. Clone the repository

```bash
git clone https://github.com/samvesh-cs/double-entry-ledger.git
cd "double-entry-ledger"
```

### 2. Backend Setup

Install dependencies:

```bash
npm install
```

Copy `.env.example` to `.env` and fill in the values:

```env
NODE_ENV=development
PORT=5000

MONGODB_URI=mongodb://127.0.0.1:27017/bank_ledger

JWT_SECRET=replace_with_a_long_random_secret

CLIENT_ID=your_google_oauth_client_id
CLIENT_SECRET=your_google_oauth_client_secret
REFRESH_TOKEN=your_google_oauth_refresh_token
EMAIL_USER=your_email@gmail.com
```

Start the development server:

```bash
npm run dev
```

Or start in production mode:

```bash
npm start
```

The server starts on the port configured by `PORT` (defaults to `5000`).

## Project Structure

```text
double-entry-ledger/
├── .env                      # local environment variables (gitignored)
├── .env.example              # environment variable template
├── .gitignore
├── package.json
├── package-lock.json
├── README.md
└── src/
    ├── app.js
    ├── server.js
    ├── config/
    │   ├── db.js
    │   └── env.js
    ├── controllers/
    │   ├── account.controller.js
    │   ├── auth.controller.js
    │   └── transaction.controller.js
    ├── middlewares/
    │   ├── auth.middleware.js
    │   ├── error.middleware.js
    │   ├── rateLimiter.middleware.js
    │   └── validate.middleware.js
    ├── models/
    │   ├── account.model.js
    │   ├── blacklist.model.js
    │   ├── ledger.model.js
    │   ├── transaction.model.js
    │   └── user.model.js
    ├── routes/
    │   ├── account.routes.js
    │   ├── auth.routes.js
    │   └── transaction.routes.js
    ├── services/
    │   └── email.service.js
    ├── utils/
    │   ├── ApiResponse.js
    │   ├── AppError.js
    │   └── asyncHandler.js
    └── validators/
        ├── auth.validator.js
        └── transaction.validator.js
```

## API Overview

All successful responses follow `{ success, statusCode, data, message }`. Error responses follow `{ success: false, message }`. Authentication uses the `bank_ledger_token` HTTP-only cookie. Auth routes are rate limited to 10 requests per 15 minutes per IP.

### Health

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/` | Public | Returns `{ success: true, message: "API is running" }`. |

### Authentication

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Register a user with `email`, `password` (minimum 8 characters), and `name`; validates with Zod, sets session cookie, and sends a welcome email if configured. |
| POST | `/api/auth/login` | Public | Log in with `email` and `password`; validates with Zod and sets session cookie. |
| POST | `/api/auth/logout` | Public (reads cookie if present) | Clears the cookie and blacklists the current token if present. |

### Accounts

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/api/accounts` | Authenticated user | Create a new account owned by the logged-in user. |
| GET | `/api/accounts` | Authenticated user | List all accounts owned by the logged-in user. |
| GET | `/api/accounts/balance/:accountId` | Authenticated owner | Get the ledger-calculated balance for an owned account. |

### Transactions

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/api/transactions` | Authenticated user | Transfer funds from the user's account to another active account; validates `fromAccount`, `toAccount`, `amount`, and `idempotencyKey` with Zod. |
| POST | `/api/transactions/system/initial-funds` | System user only | Create an initial-funds transaction from the system user's account; validates `toAccount`, `amount`, and `idempotencyKey` with Zod. |

## Environment Variables

| Variable | Description |
| --- | --- |
| `NODE_ENV` | Environment mode (`development`, `production`, or `test`); controls `secure` and `sameSite` cookie options (`production` enables `secure` + `sameSite: "none"`). Validated in `src/config/env.js`. |
| `PORT` | Server port; defaults to `5000` if not set. Validated in `src/config/env.js`. |
| `MONGODB_URI` | MongoDB connection URI used by Mongoose. Required by `src/config/env.js`. |
| `JWT_SECRET` | Secret used to sign and verify JWT session tokens. Required by `src/config/env.js`. |
| `CLIENT_ID` | Google OAuth2 client ID used by the email service. Optional. |
| `CLIENT_SECRET` | Google OAuth2 client secret used by the email service. Optional. |
| `REFRESH_TOKEN` | Google OAuth2 refresh token used by the email service. Optional. |
| `EMAIL_USER` | Gmail address used as the OAuth2 user and sender address by the email service. Optional. |


## Author

- **Samvesh Patil**
- GitHub: [@samvesh-cs](https://github.com/samvesh-cs)
- LinkedIn: [Samvesh Patil](https://www.linkedin.com/in/samvesh-patil-b0488234a)


