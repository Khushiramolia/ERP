import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { journalApi, accountsApi } from '../utils/api';
import { useApi } from '../hooks/useApi';
import { PageHeader, Btn, Input, ErrorMsg, fmt, today } from '../components/ui';

const emptyLine = () => ({ account_id: '', debit: '', credit: '', description: '' });

export default function NewJournalEntry() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ entry_date: today(), reference: '', narration: '' });
  const [lines, setLines] = useState([emptyLine(), emptyLine()]);
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState('');
  const { data: accounts } = useApi(() => accountsApi.list());

  const totalDebit  = lines.reduce((s,l) => s + (parseFloat(l.debit)  || 0), 0);
  const totalCredit = lines.reduce((s,l) => s + (parseFloat(l.credit) || 0), 0);
  const balanced    = Math.abs(totalDebit - totalCredit) < 0.01 && totalDebit > 0;

  function setLine(i, key, val) {
    setLines(ls => ls.map((l, idx) => idx === i ? {...l, [key]: val} : l));
  }

  function addLine()    { setLines(ls => [...ls, emptyLine()]); }
  function removeLine(i){ setLines(ls => ls.filter((_,idx) => idx !== i)); }

  async function submit(post) {
    setError('');
    const validLines = lines.filter(l => l.account_id && (parseFloat(l.debit) > 0 || parseFloat(l.credit) > 0));
    if (validLines.length < 2) return setError('At least 2 lines with amounts required');
    if (!balanced && post)     return setError('Entry is not balanced (debits ≠ credits)');

    setSaving(true);
    try {
      const res = await journalApi.create({
        ...form,
        post,
        lines: validLines.map(l => ({
          account_id:  parseInt(l.account_id),
          debit:  parseFloat(l.debit)  || 0,
          credit: parseFloat(l.credit) || 0,
          description: l.description,
        }))
      });
      navigate(`/journal/${res.data.id}`);
    } catch(err) { setError(err.message); }
    finally { setSaving(false); }
  }

  return (
    <div className="p-8 max-w-4xl">
      <PageHeader title="New Journal Entry" subtitle="Double-entry bookkeeping" />

      {/* Header fields */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 mb-4">
        <div className="grid grid-cols-3 gap-4">
          <Input label="Date" type="date" value={form.entry_date}
            onChange={e => setForm(f=>({...f,entry_date:e.target.value}))} required />
          <Input label="Reference" value={form.reference}
            onChange={e => setForm(f=>({...f,reference:e.target.value}))} placeholder="Invoice #, Bill # etc." />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Narration</label>
            <input value={form.narration} onChange={e => setForm(f=>({...f,narration:e.target.value}))}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Description of this entry" />
          </div>
        </div>
      </div>

      {/* Lines */}
      <div className="bg-white rounded-xl border border-gray-200 mb-4">
        <div className="px-5 py-3 border-b border-gray-100">
          <p className="text-sm font-medium text-gray-700">Entry Lines</p>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50">
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 w-8">#</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Account</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Description</th>
              <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 w-32">Debit (Dr)</th>
              <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 w-32">Credit (Cr)</th>
              <th className="w-8"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {lines.map((line, i) => (
              <tr key={i} className="hover:bg-gray-50">
                <td className="px-4 py-2 text-gray-400 text-xs">{i+1}</td>
                <td className="px-4 py-2">
                  <select value={line.account_id} onChange={e => setLine(i,'account_id',e.target.value)}
                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white">
                    <option value="">— select account —</option>
                    {accounts?.map(a => (
                      <option key={a.id} value={a.id}>{a.code} — {a.name}</option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-2">
                  <input value={line.description} onChange={e => setLine(i,'description',e.target.value)}
                    placeholder="Optional note"
                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                </td>
                <td className="px-4 py-2">
                  <input type="number" min="0" step="0.01" value={line.debit}
                    onChange={e => { setLine(i,'debit',e.target.value); if(e.target.value) setLine(i,'credit',''); }}
                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-right"
                    placeholder="0.00" />
                </td>
                <td className="px-4 py-2">
                  <input type="number" min="0" step="0.01" value={line.credit}
                    onChange={e => { setLine(i,'credit',e.target.value); if(e.target.value) setLine(i,'debit',''); }}
                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-right"
                    placeholder="0.00" />
                </td>
                <td className="px-4 py-2">
                  {lines.length > 2 && (
                    <button onClick={() => removeLine(i)} className="text-gray-400 hover:text-red-500 text-lg leading-none">×</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-gray-200 bg-gray-50">
              <td colSpan={3} className="px-4 py-2">
                <button onClick={addLine} className="text-sm text-indigo-600 hover:text-indigo-700 font-medium">+ Add line</button>
              </td>
              <td className="px-4 py-2 text-right font-mono font-medium text-sm">
                <span className={totalDebit > 0 && !balanced ? 'text-red-600' : 'text-gray-900'}>{fmt(totalDebit)}</span>
              </td>
              <td className="px-4 py-2 text-right font-mono font-medium text-sm">
                <span className={totalCredit > 0 && !balanced ? 'text-red-600' : 'text-gray-900'}>{fmt(totalCredit)}</span>
              </td>
              <td></td>
            </tr>
          </tfoot>
        </table>

        {/* Balance indicator */}
        <div className="px-5 py-3 border-t border-gray-100">
          {totalDebit > 0 && (
            <span className={`text-xs font-medium px-2 py-1 rounded ${balanced ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
              {balanced ? '✓ Balanced' : `⚠ Difference: ${fmt(Math.abs(totalDebit - totalCredit))}`}
            </span>
          )}
        </div>
      </div>

      {error && <ErrorMsg message={error} />}

      <div className="flex gap-3 justify-end mt-4">
        <Btn variant="secondary" onClick={() => navigate('/journal')}>Cancel</Btn>
        <Btn variant="secondary" onClick={() => submit(false)} disabled={saving}>Save as Draft</Btn>
        <Btn onClick={() => submit(true)} disabled={saving || !balanced}>{saving ? 'Saving...' : 'Save & Post'}</Btn>
      </div>
    </div>
  );
}
