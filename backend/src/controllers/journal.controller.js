const pool = require('../db/pool');

// Auto-generate entry number: JV-YYYYMM-XXXX
async function generateEntryNumber(client) {
  const prefix = `JV-${new Date().toISOString().slice(0,7).replace('-','')}-`;
  const { rows } = await client.query(
    `SELECT entry_number FROM journal_entries WHERE entry_number LIKE $1 ORDER BY entry_number DESC LIMIT 1`,
    [prefix + '%']
  );
  const next = rows.length ? parseInt(rows[0].entry_number.split('-')[2]) + 1 : 1;
  return prefix + String(next).padStart(4, '0');
}

// GET /api/journal
async function getEntries(req, res, next) {
  try {
    const { from, to, posted, search, page = 1, limit = 50 } = req.query;
    let query = `
      SELECT je.*, 
        COUNT(jl.id) AS line_count,
        SUM(jl.debit) AS total_debit
      FROM journal_entries je
      LEFT JOIN journal_lines jl ON jl.journal_entry_id = je.id
      WHERE 1=1
    `;
    const params = [];
    if (from)   { params.push(from);  query += ` AND je.entry_date >= $${params.length}`; }
    if (to)     { params.push(to);    query += ` AND je.entry_date <= $${params.length}`; }
    if (posted !== undefined) { params.push(posted === 'true'); query += ` AND je.is_posted = $${params.length}`; }
    if (search) { params.push(`%${search}%`); query += ` AND (je.entry_number ILIKE $${params.length} OR je.narration ILIKE $${params.length} OR je.reference ILIKE $${params.length})`; }

    query += ' GROUP BY je.id ORDER BY je.entry_date DESC, je.id DESC';

    const offset = (page - 1) * limit;
    params.push(limit); query += ` LIMIT $${params.length}`;
    params.push(offset); query += ` OFFSET $${params.length}`;

    const { rows } = await pool.query(query, params);
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
}

// GET /api/journal/:id
async function getEntry(req, res, next) {
  try {
    const entry = await pool.query('SELECT * FROM journal_entries WHERE id=$1', [req.params.id]);
    if (!entry.rows.length) return res.status(404).json({ success: false, message: 'Entry not found' });

    const lines = await pool.query(`
      SELECT jl.*, a.code AS account_code, a.name AS account_name
      FROM journal_lines jl
      JOIN accounts a ON a.id = jl.account_id
      WHERE jl.journal_entry_id = $1
      ORDER BY jl.id
    `, [req.params.id]);

    res.json({ success: true, data: { ...entry.rows[0], lines: lines.rows } });
  } catch (err) { next(err); }
}

// POST /api/journal
async function createEntry(req, res, next) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { entry_date, reference, narration, lines, post = false, created_by } = req.body;

    // Validate: debits must equal credits
    const totalDebit  = lines.reduce((s, l) => s + Number(l.debit  || 0), 0);
    const totalCredit = lines.reduce((s, l) => s + Number(l.credit || 0), 0);
    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      return res.status(400).json({ success: false, message: `Debits (${totalDebit}) must equal credits (${totalCredit})` });
    }
    if (lines.length < 2) {
      return res.status(400).json({ success: false, message: 'A journal entry must have at least 2 lines' });
    }

    const entryNumber = await generateEntryNumber(client);
    const { rows: [entry] } = await client.query(`
      INSERT INTO journal_entries (entry_number, entry_date, reference, narration, is_posted, created_by)
      VALUES ($1, $2, $3, $4, $5, $6) RETURNING *
    `, [entryNumber, entry_date, reference, narration, post, created_by]);

    for (const line of lines) {
      await client.query(`
        INSERT INTO journal_lines (journal_entry_id, account_id, debit, credit, description, party_id)
        VALUES ($1, $2, $3, $4, $5, $6)
      `, [entry.id, line.account_id, line.debit || 0, line.credit || 0, line.description, line.party_id || null]);
    }

    await client.query('COMMIT');
    res.status(201).json({ success: true, data: entry });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally { client.release(); }
}

// POST /api/journal/:id/post
async function postEntry(req, res, next) {
  try {
    const { rows } = await pool.query(
      'UPDATE journal_entries SET is_posted=true, updated_at=NOW() WHERE id=$1 AND is_posted=false RETURNING *',
      [req.params.id]
    );
    if (!rows.length) return res.status(400).json({ success: false, message: 'Entry not found or already posted' });
    res.json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
}

// POST /api/journal/:id/reverse
async function reverseEntry(req, res, next) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const src = await client.query(
      'SELECT * FROM journal_entries WHERE id=$1 AND is_posted=true AND is_reversed=false',
      [req.params.id]
    );
    if (!src.rows.length) return res.status(400).json({ success: false, message: 'Entry not found, not posted, or already reversed' });

    const srcLines = await client.query('SELECT * FROM journal_lines WHERE journal_entry_id=$1', [req.params.id]);
    const entryNumber = await generateEntryNumber(client);
    const { reversal_date, narration } = req.body;

    const { rows: [rev] } = await client.query(`
      INSERT INTO journal_entries (entry_number, entry_date, reference, narration, is_posted, source, created_by)
      VALUES ($1,$2,$3,$4,true,'reversal',$5) RETURNING *
    `, [entryNumber, reversal_date || new Date().toISOString().slice(0,10),
        `REV-${src.rows[0].entry_number}`,
        narration || `Reversal of ${src.rows[0].entry_number}`,
        req.body.created_by]);

    for (const line of srcLines.rows) {
      await client.query(`
        INSERT INTO journal_lines (journal_entry_id, account_id, debit, credit, description)
        VALUES ($1,$2,$3,$4,$5)
      `, [rev.id, line.account_id, line.credit, line.debit, line.description]);
    }

    await client.query('UPDATE journal_entries SET is_reversed=true, reversed_by=$1 WHERE id=$2', [rev.id, req.params.id]);
    await client.query('COMMIT');
    res.json({ success: true, data: rev });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally { client.release(); }
}

module.exports = { getEntries, getEntry, createEntry, postEntry, reverseEntry };
