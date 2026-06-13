const pool = require('../db/pool');

// Helper: get account balances for a date range
async function getAccountBalances(fromDate, toDate, postedOnly = true) {
  const { rows } = await pool.query(`
    SELECT 
      a.id, a.code, a.name, a.parent_id,
      at.category, at.normal_balance, at.name AS account_type,
      COALESCE(SUM(jl.debit),  0) AS total_debit,
      COALESCE(SUM(jl.credit), 0) AS total_credit,
      COALESCE(SUM(jl.debit) - SUM(jl.credit), 0) AS net_balance
    FROM accounts a
    JOIN account_types at ON at.id = a.account_type_id
    LEFT JOIN journal_lines jl ON jl.account_id = a.id
    LEFT JOIN journal_entries je ON je.id = jl.journal_entry_id
      AND ($1::date IS NULL OR je.entry_date >= $1)
      AND ($2::date IS NULL OR je.entry_date <= $2)
      AND ($3 = false OR je.is_posted = true)
    WHERE a.is_active = true
    GROUP BY a.id, a.code, a.name, a.parent_id, at.category, at.normal_balance, at.name
    ORDER BY a.code
  `, [fromDate || null, toDate || null, postedOnly]);
  return rows;
}

// GET /api/reports/trial-balance
async function getTrialBalance(req, res, next) {
  try {
    const { from, to, posted = 'true' } = req.query;
    const rows = await getAccountBalances(from, to, posted === 'true');

    const accounts = rows.filter(r => r.total_debit > 0 || r.total_credit > 0).map(r => ({
      ...r,
      // For display: show debit balance on debit-normal accounts, credit on credit-normal
      display_debit:  r.normal_balance === 'debit'  ? Math.max(0, r.net_balance)  : Math.max(0, -r.net_balance),
      display_credit: r.normal_balance === 'credit' ? Math.max(0, -r.net_balance) : Math.max(0, r.net_balance),
    }));

    const totalDebit  = accounts.reduce((s, a) => s + Number(a.total_debit), 0);
    const totalCredit = accounts.reduce((s, a) => s + Number(a.total_credit), 0);

    res.json({
      success: true,
      data: {
        accounts,
        totals: { debit: totalDebit, credit: totalCredit, balanced: Math.abs(totalDebit - totalCredit) < 0.01 },
        period: { from, to },
        generated_at: new Date().toISOString(),
      }
    });
  } catch (err) { next(err); }
}

// GET /api/reports/profit-loss
async function getProfitLoss(req, res, next) {
  try {
    const { from, to, posted = 'true' } = req.query;
    const rows = await getAccountBalances(from, to, posted === 'true');

    const incomeAccounts  = rows.filter(r => r.category === 'income');
    const expenseAccounts = rows.filter(r => r.category === 'expense');

    const totalIncome  = incomeAccounts.reduce((s, a)  => s + Math.abs(Number(a.net_balance)), 0);
    const totalExpense = expenseAccounts.reduce((s, a) => s + Number(a.net_balance), 0);
    const netProfit = totalIncome - totalExpense;

    // Group by account_type
    const groupBy = (arr) => arr.reduce((g, a) => {
      (g[a.account_type] = g[a.account_type] || []).push(a);
      return g;
    }, {});

    res.json({
      success: true,
      data: {
        income:  { accounts: incomeAccounts,  groups: groupBy(incomeAccounts),  total: totalIncome },
        expense: { accounts: expenseAccounts, groups: groupBy(expenseAccounts), total: totalExpense },
        net_profit: netProfit,
        is_profit: netProfit >= 0,
        period: { from, to },
        generated_at: new Date().toISOString(),
      }
    });
  } catch (err) { next(err); }
}

// GET /api/reports/balance-sheet
async function getBalanceSheet(req, res, next) {
  try {
    const { as_of, posted = 'true' } = req.query;
    // Balance sheet is cumulative — no from date
    const rows = await getAccountBalances(null, as_of || new Date().toISOString().slice(0,10), posted === 'true');

    const assets      = rows.filter(r => r.category === 'asset');
    const liabilities = rows.filter(r => r.category === 'liability');
    const equity      = rows.filter(r => r.category === 'equity');

    // Net profit flows into retained earnings
    const incomeTotal  = rows.filter(r => r.category === 'income').reduce((s,r) => s + Math.abs(Number(r.net_balance)), 0);
    const expenseTotal = rows.filter(r => r.category === 'expense').reduce((s,r) => s + Number(r.net_balance), 0);
    const retainedEarnings = incomeTotal - expenseTotal;

    const totalAssets = assets.reduce((s,a) => s + Number(a.net_balance), 0);
    const totalLiabilities = liabilities.reduce((s,a) => s + Math.abs(Number(a.net_balance)), 0);
    const totalEquity = equity.reduce((s,a) => s + Math.abs(Number(a.net_balance)), 0) + retainedEarnings;

    const groupBy = (arr) => arr.reduce((g, a) => {
      (g[a.account_type] = g[a.account_type] || []).push(a);
      return g;
    }, {});

    res.json({
      success: true,
      data: {
        assets:      { accounts: assets,      groups: groupBy(assets),      total: totalAssets },
        liabilities: { accounts: liabilities, groups: groupBy(liabilities), total: totalLiabilities },
        equity:      { accounts: equity,      groups: groupBy(equity),      total: totalEquity, retained_earnings: retainedEarnings },
        is_balanced: Math.abs(totalAssets - (totalLiabilities + totalEquity)) < 0.01,
        as_of: as_of || new Date().toISOString().slice(0,10),
        generated_at: new Date().toISOString(),
      }
    });
  } catch (err) { next(err); }
}

// GET /api/reports/ledger/:accountId
async function getLedger(req, res, next) {
  try {
    const { from, to, posted = 'true' } = req.query;
    const account = await pool.query('SELECT a.*, at.normal_balance FROM accounts a JOIN account_types at ON at.id=a.account_type_id WHERE a.id=$1', [req.params.accountId]);
    if (!account.rows.length) return res.status(404).json({ success: false, message: 'Account not found' });

    let query = `
      SELECT 
        je.entry_date, je.entry_number, je.narration, je.reference,
        jl.debit, jl.credit, jl.description, jl.id AS line_id
      FROM journal_lines jl
      JOIN journal_entries je ON je.id = jl.journal_entry_id
      WHERE jl.account_id = $1
    `;
    const params = [req.params.accountId];
    if (from)          { params.push(from);           query += ` AND je.entry_date >= $${params.length}`; }
    if (to)            { params.push(to);             query += ` AND je.entry_date <= $${params.length}`; }
    if (posted==='true'){ params.push(true);           query += ` AND je.is_posted = $${params.length}`; }
    query += ' ORDER BY je.entry_date, je.id, jl.id';

    const { rows } = await pool.query(query, params);

    // Calculate running balance
    let balance = 0;
    const lines = rows.map(row => {
      balance += Number(row.debit) - Number(row.credit);
      return { ...row, running_balance: balance };
    });

    res.json({ success: true, data: { account: account.rows[0], lines, closing_balance: balance, period: { from, to } } });
  } catch (err) { next(err); }
}

// GET /api/reports/day-book
async function getDayBook(req, res, next) {
  try {
    const { date, posted = 'true' } = req.query;
    const targetDate = date || new Date().toISOString().slice(0,10);
    const { rows } = await pool.query(`
      SELECT je.*, 
        json_agg(json_build_object(
          'account_code', a.code, 'account_name', a.name,
          'debit', jl.debit, 'credit', jl.credit, 'description', jl.description
        ) ORDER BY jl.id) AS lines,
        SUM(jl.debit) AS total_debit
      FROM journal_entries je
      JOIN journal_lines jl ON jl.journal_entry_id = je.id
      JOIN accounts a ON a.id = jl.account_id
      WHERE je.entry_date = $1 AND ($2 = false OR je.is_posted = true)
      GROUP BY je.id
      ORDER BY je.id
    `, [targetDate, posted === 'true']);
    res.json({ success: true, data: { date: targetDate, entries: rows } });
  } catch (err) { next(err); }
}

module.exports = { getTrialBalance, getProfitLoss, getBalanceSheet, getLedger, getDayBook };
