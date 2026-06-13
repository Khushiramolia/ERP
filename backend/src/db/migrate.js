const pool = require('./pool');

const migrations = [
  // ─── Account Types ────────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS account_types (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    category VARCHAR(20) NOT NULL CHECK (category IN ('asset','liability','equity','income','expense')),
    normal_balance VARCHAR(6) NOT NULL CHECK (normal_balance IN ('debit','credit')),
    created_at TIMESTAMPTZ DEFAULT NOW()
  )`,

  // ─── Chart of Accounts ────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS accounts (
    id SERIAL PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    account_type_id INTEGER NOT NULL REFERENCES account_types(id),
    parent_id INTEGER REFERENCES accounts(id),
    is_locked BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  )`,

  // ─── Fiscal Periods ───────────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS fiscal_periods (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_closed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
  )`,

  // ─── Journal Entries (header) ─────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS journal_entries (
    id SERIAL PRIMARY KEY,
    entry_number VARCHAR(20) NOT NULL UNIQUE,
    entry_date DATE NOT NULL,
    reference VARCHAR(100),
    narration TEXT,
    is_posted BOOLEAN DEFAULT FALSE,
    is_reversed BOOLEAN DEFAULT FALSE,
    reversed_by INTEGER REFERENCES journal_entries(id),
    source VARCHAR(50) DEFAULT 'manual',
    created_by VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  )`,

  // ─── Journal Entry Lines ──────────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS journal_lines (
    id SERIAL PRIMARY KEY,
    journal_entry_id INTEGER NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
    account_id INTEGER NOT NULL REFERENCES accounts(id),
    debit NUMERIC(15,2) DEFAULT 0,
    credit NUMERIC(15,2) DEFAULT 0,
    description TEXT,
    party_id INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT debit_credit_check CHECK (
      (debit > 0 AND credit = 0) OR (credit > 0 AND debit = 0)
    )
  )`,

  // ─── Indexes ──────────────────────────────────────────────────────
  `CREATE INDEX IF NOT EXISTS idx_journal_lines_account ON journal_lines(account_id)`,
  `CREATE INDEX IF NOT EXISTS idx_journal_lines_entry ON journal_lines(journal_entry_id)`,
  `CREATE INDEX IF NOT EXISTS idx_journal_entries_date ON journal_entries(entry_date)`,
  `CREATE INDEX IF NOT EXISTS idx_accounts_code ON accounts(code)`,

  // ─── Seed account types ───────────────────────────────────────────
  `INSERT INTO account_types (name, category, normal_balance) VALUES
    ('Fixed Assets',        'asset',     'debit'),
    ('Current Assets',      'asset',     'debit'),
    ('Bank & Cash',         'asset',     'debit'),
    ('Current Liabilities', 'liability', 'credit'),
    ('Long Term Liabilities','liability','credit'),
    ('Equity',              'equity',    'credit'),
    ('Direct Income',       'income',    'credit'),
    ('Indirect Income',     'income',    'credit'),
    ('Direct Expense',      'expense',   'debit'),
    ('Indirect Expense',    'expense',   'debit')
  ON CONFLICT (name) DO NOTHING`,

  // ─── Seed Chart of Accounts (India/GST standard) ─────────────────
  `INSERT INTO accounts (code, name, account_type_id, is_locked) VALUES
    ('1000', 'Fixed Assets',          1, true),
    ('1100', 'Current Assets',        2, true),
    ('1110', 'Sundry Debtors',        2, true),
    ('1120', 'Input Duties & Taxes',  2, true),
    ('1121', 'Input GST',             2, true),
    ('1122', 'Input CGST',            2, true),
    ('1123', 'Input SGST',            2, true),
    ('1124', 'Input IGST',            2, true),
    ('1125', 'Input Cess',            2, true),
    ('1130', 'Bank Accounts',         3, true),
    ('1140', 'Cash Accounts',         3, true),
    ('1141', 'Cash',                  3, true),
    ('1150', 'Other Current Assets',  2, false),
    ('1200', 'Other Assets',          2, false),
    ('2000', 'Current Liabilities',   4, true),
    ('2100', 'Sundry Creditors',      4, true),
    ('2200', 'Output Duties & Taxes', 4, true),
    ('2210', 'Output GST',            4, true),
    ('2211', 'Output CGST',           4, true),
    ('2212', 'Output SGST',           4, true),
    ('2213', 'Output IGST',           4, true),
    ('2214', 'Output Cess',           4, true),
    ('2300', 'TDS Payable',           4, false),
    ('2400', 'TCS Payable',           4, false),
    ('2500', 'Long Term Liabilities', 5, false),
    ('3000', 'Capital & Equity',      6, true),
    ('3100', 'Owner Capital',         6, false),
    ('3200', 'Retained Earnings',     6, true),
    ('4000', 'Sales / Revenue',       7, true),
    ('4100', 'Sales',                 7, false),
    ('4200', 'Other Income',          8, false),
    ('5000', 'Cost of Goods Sold',    9, false),
    ('5100', 'Purchases',             9, false),
    ('5200', 'Direct Expenses',       9, false),
    ('6000', 'Operating Expenses',    10, false),
    ('6100', 'Salary & Wages',        10, false),
    ('6200', 'Rent',                  10, false),
    ('6300', 'Utilities',             10, false),
    ('6400', 'Bank Charges',          10, false),
    ('6500', 'Depreciation',          10, false),
    ('6600', 'Miscellaneous Expense', 10, false)
  ON CONFLICT (code) DO NOTHING`
];

async function migrate() {
  const client = await pool.connect();
  try {
    console.log('🔄 Running migrations...');
    for (const sql of migrations) {
      await client.query(sql);
    }
    console.log('✅ Migrations complete.');
  } catch (err) {
    console.error('❌ Migration failed:', err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
