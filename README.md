# Accounting Module — Setup Guide

## What's included
- **Backend**: Node.js + Express REST API (port 4000)
- **Frontend**: React + Tailwind CSS (port 3000)
- **Database**: PostgreSQL with full schema + seeded Chart of Accounts

## Pages
| Page | URL |
|------|-----|
| Dashboard | / |
| Chart of Accounts | /chart-of-accounts |
| Journal Entries | /journal |
| New Journal Entry | /journal/new |
| Trial Balance | /reports/trial-balance |
| Profit & Loss | /reports/profit-loss |
| Balance Sheet | /reports/balance-sheet |
| Account Ledger | /reports/ledger |
| Day Book | /reports/day-book |

---

## Step 1 — PostgreSQL setup

```bash
# Create database
psql -U postgres
CREATE DATABASE accounting_db;
\q
```

---

## Step 2 — Backend setup

```bash
cd backend
npm install

# Copy and fill in your DB credentials
cp .env.example .env
# Edit .env → set DB_PASSWORD, DB_USER etc.

# Run migrations (creates all tables + seeds 40 accounts)
npm run migrate

# Start the API server
npm run dev   # development (auto-reload)
# or
npm start     # production
```

API will run at **http://localhost:4000**

---

## Step 3 — Frontend setup

```bash
cd frontend
npm install
npm start
```

Frontend will run at **http://localhost:3000**
The `"proxy": "http://localhost:4000"` in package.json handles API routing automatically.

---

## Step 4 — Production build

```bash
# Build React for production
cd frontend
npm run build
# Serve the build/ folder from your web server (nginx, etc.)

# Or serve it from Express:
# In backend/src/index.js add:
# app.use(express.static(path.join(__dirname, '../../frontend/build')));
```

---

## API Reference

### Accounts
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/accounts | List all accounts (filter: ?type=asset&search=cash) |
| GET | /api/accounts/types | All account types |
| GET | /api/accounts/:id | Single account |
| POST | /api/accounts | Create account |
| PATCH | /api/accounts/:id | Update account (locked accounts → 403) |

### Journal Entries
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/journal | List entries (filter: ?from=&to=&posted=true) |
| GET | /api/journal/:id | Entry with all lines |
| POST | /api/journal | Create entry (set post:true to post immediately) |
| POST | /api/journal/:id/post | Post a draft entry |
| POST | /api/journal/:id/reverse | Create reversal entry |

### Reports
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/reports/trial-balance | Trial balance (?from=&to=) |
| GET | /api/reports/profit-loss | P&L (?from=&to=) |
| GET | /api/reports/balance-sheet | Balance sheet (?as_of=) |
| GET | /api/reports/ledger/:accountId | Account ledger with running balance |
| GET | /api/reports/day-book | All entries for a date (?date=) |

---

## Integrating with your existing app

The accounting module is a self-contained Express router. To plug it into
your existing Express app instead of running it standalone:

```js
// In your main app.js
const accountingRoutes = require('./accounting/backend/src/routes');
// Then mount:
app.use('/api/accounting/accounts', require('./accounting/backend/src/routes/accounts.routes'));
app.use('/api/accounting/journal',  require('./accounting/backend/src/routes/journal.routes'));
app.use('/api/accounting/reports',  require('./accounting/backend/src/routes/reports.routes'));
```

Update `REACT_APP_API_URL=/api/accounting` in your frontend .env accordingly.

---

## Database schema (simplified)

```
account_types  →  accounts  ←  journal_lines  →  journal_entries
                  (CoA)         (Dr/Cr lines)      (header)
```

- `accounts` — 40 pre-seeded, Indian GST-ready Chart of Accounts
- `journal_entries` — header (date, narration, reference, posted/draft)
- `journal_lines` — debit/credit lines, enforces Dr=Cr constraint
- `account_types` — 10 types across 5 categories (asset/liability/equity/income/expense)

## Key business rules enforced
- Debits must equal credits on every posted entry
- Locked system accounts cannot be edited or deleted
- Entries must be reversed (not deleted) once posted
- Trial Balance, P&L, Balance Sheet all auto-generate from ledger data
