const pool = require('../db/pool');

// GET /api/accounts
async function getAccounts(req, res, next) {
  try {
    const { type, search, active } = req.query;
    let query = `
      SELECT 
        a.id, a.code, a.name, a.is_locked, a.is_active, a.description,
        a.parent_id, p.name AS parent_name,
        at.name AS account_type, at.category, at.normal_balance,
        COALESCE(
          (SELECT SUM(jl.debit) - SUM(jl.credit)
           FROM journal_lines jl
           JOIN journal_entries je ON je.id = jl.journal_entry_id
           WHERE jl.account_id = a.id AND je.is_posted = true), 0
        ) AS balance
      FROM accounts a
      JOIN account_types at ON at.id = a.account_type_id
      LEFT JOIN accounts p ON p.id = a.parent_id
      WHERE 1=1
    `;
    const params = [];
    if (type) { params.push(type); query += ` AND at.category = $${params.length}`; }
    if (search) { params.push(`%${search}%`); query += ` AND (a.name ILIKE $${params.length} OR a.code ILIKE $${params.length})`; }
    if (active !== undefined) { params.push(active === 'true'); query += ` AND a.is_active = $${params.length}`; }
    query += ' ORDER BY a.code';

    const { rows } = await pool.query(query, params);
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
}

// GET /api/accounts/:id
async function getAccount(req, res, next) {
  try {
    const { rows } = await pool.query(`
      SELECT a.*, at.name AS account_type, at.category, at.normal_balance
      FROM accounts a
      JOIN account_types at ON at.id = a.account_type_id
      WHERE a.id = $1
    `, [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Account not found' });
    res.json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
}

// POST /api/accounts
async function createAccount(req, res, next) {
  try {
    const { code, name, account_type_id, parent_id, description } = req.body;
    const { rows } = await pool.query(`
      INSERT INTO accounts (code, name, account_type_id, parent_id, description)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `, [code, name, account_type_id, parent_id || null, description]);
    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ success: false, message: 'Account code already exists' });
    next(err);
  }
}

// PATCH /api/accounts/:id
async function updateAccount(req, res, next) {
  try {
    const { name, description, is_active } = req.body;
    const check = await pool.query('SELECT is_locked FROM accounts WHERE id = $1', [req.params.id]);
    if (!check.rows.length) return res.status(404).json({ success: false, message: 'Account not found' });
    if (check.rows[0].is_locked) return res.status(403).json({ success: false, message: 'This account is locked and cannot be edited' });

    const { rows } = await pool.query(`
      UPDATE accounts SET name=$1, description=$2, is_active=$3, updated_at=NOW()
      WHERE id=$4 RETURNING *
    `, [name, description, is_active, req.params.id]);
    res.json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
}

// GET /api/accounts/types
async function getAccountTypes(req, res, next) {
  try {
    const { rows } = await pool.query('SELECT * FROM account_types ORDER BY category, name');
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
}

module.exports = { getAccounts, getAccount, createAccount, updateAccount, getAccountTypes };
