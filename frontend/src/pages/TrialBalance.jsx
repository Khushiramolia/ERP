import { useState } from 'react';
import { reportsApi } from '../utils/api';
import { PageHeader, Spinner, ErrorMsg, fmt, today } from '../components/ui';

const CATEGORY_COLOR = {
  asset:'text-blue-700', liability:'text-yellow-700',
  equity:'text-indigo-700', income:'text-green-700', expense:'text-red-700'
};

export default function TrialBalance() {
  const currentYear = new Date().getFullYear();
  const [params, setParams] = useState({ from: `${currentYear}-04-01`, to: today(), posted: 'true' });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  async function load() {
    setLoading(true); setError('');
    try { const res = await reportsApi.trialBalance(params); setData(res.data); }
    catch(err) { setError(err.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="p-8">
      <PageHeader title="Trial Balance" subtitle="Debit and credit balances for all accounts" />

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6 bg-white rounded-xl border border-gray-200 p-4">
        <div>
          <label className="block text-xs text-gray-500 mb-1">From</label>
          <input type="date" value={params.from} onChange={e => setParams(p=>({...p,from:e.target.value}))}
            className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">To</label>
          <input type="date" value={params.to} onChange={e => setParams(p=>({...p,to:e.target.value}))}
            className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Entries</label>
          <select value={params.posted} onChange={e => setParams(p=>({...p,posted:e.target.value}))}
            className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white">
            <option value="true">Posted only</option>
            <option value="false">All (incl. drafts)</option>
          </select>
        </div>
        <div className="flex items-end">
          <button onClick={load} className="px-4 py-1.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700">
            Generate
          </button>
        </div>
      </div>

      {loading && <Spinner />}
      {error   && <ErrorMsg message={error} />}

      {data && (
        <>
          {/* Balance check */}
          <div className={`rounded-xl border px-4 py-3 mb-4 text-sm font-medium ${
            data.totals.balanced ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'
          }`}>
            {data.totals.balanced
              ? `✓ Balanced — Total Dr: ${fmt(data.totals.debit)} = Total Cr: ${fmt(data.totals.credit)}`
              : `⚠ Out of balance — Dr: ${fmt(data.totals.debit)} vs Cr: ${fmt(data.totals.credit)}`}
          </div>

          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-24">Code</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Account Name</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Debit (Dr)</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Credit (Cr)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.accounts.map(a => (
                  <tr key={a.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2.5 font-mono text-xs text-gray-500">{a.code}</td>
                    <td className="px-4 py-2.5 font-medium text-gray-900">{a.name}</td>
                    <td className={`px-4 py-2.5 text-xs font-medium capitalize ${CATEGORY_COLOR[a.category]}`}>{a.category}</td>
                    <td className="px-4 py-2.5 text-right font-mono">
                      {Number(a.total_debit) > 0 ? fmt(a.total_debit) : ''}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono">
                      {Number(a.total_credit) > 0 ? fmt(a.total_credit) : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-gray-100 border-t-2 border-gray-300 font-semibold">
                  <td colSpan={3} className="px-4 py-3 text-sm uppercase tracking-wide">Total</td>
                  <td className="px-4 py-3 text-right font-mono text-sm">{fmt(data.totals.debit)}</td>
                  <td className="px-4 py-3 text-right font-mono text-sm">{fmt(data.totals.credit)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
