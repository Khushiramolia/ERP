import { useState } from 'react';
import { reportsApi, accountsApi } from '../utils/api';
import { useApi } from '../hooks/useApi';
import { PageHeader, Spinner, ErrorMsg, fmt, today } from '../components/ui';

export default function Ledger() {
  const currentYear = new Date().getFullYear();
  const [accountId, setAccountId] = useState('');
  const [params, setParams]       = useState({ from: `${currentYear}-04-01`, to: today() });
  const [data, setData]           = useState(null);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');

  const { data: accounts } = useApi(() => accountsApi.list());

  async function load() {
    if (!accountId) return setError('Please select an account');
    setLoading(true); setError('');
    try { const res = await reportsApi.ledger(accountId, params); setData(res.data); }
    catch(err) { setError(err.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="p-8">
      <PageHeader title="Account Ledger" subtitle="Transaction history with running balance" />

      <div className="flex flex-wrap gap-3 mb-6 bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex-1 min-w-48">
          <label className="block text-xs text-gray-500 mb-1">Account</label>
          <select value={accountId} onChange={e => setAccountId(e.target.value)}
            className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white">
            <option value="">Select account...</option>
            {accounts?.map(a => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
          </select>
        </div>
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
        <div className="flex items-end">
          <button onClick={load} className="px-4 py-1.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700">
            Load Ledger
          </button>
        </div>
      </div>

      {loading && <Spinner />}
      {error   && <ErrorMsg message={error} />}

      {data && (
        <>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-xs text-gray-500">Account</p>
              <p className="text-sm font-semibold text-gray-900 mt-1">{data.account.code} — {data.account.name}</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-xs text-gray-500">Transactions</p>
              <p className="text-sm font-semibold text-gray-900 mt-1">{data.lines.length}</p>
            </div>
            <div className={`rounded-xl p-4 ${Number(data.closing_balance) >= 0 ? 'bg-green-50' : 'bg-red-50'}`}>
              <p className="text-xs text-gray-500">Closing Balance</p>
              <p className={`text-sm font-semibold mt-1 font-mono ${Number(data.closing_balance) >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                {fmt(data.closing_balance)} {Number(data.closing_balance) >= 0 ? 'Dr' : 'Cr'}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Entry #</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Narration</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Debit</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Credit</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.lines.map((l, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-4 py-2.5 text-gray-600 text-xs">{l.entry_date?.slice(0,10)}</td>
                    <td className="px-4 py-2.5 font-mono text-xs text-indigo-600">{l.entry_number}</td>
                    <td className="px-4 py-2.5 text-gray-700 max-w-xs truncate">{l.narration || l.description || '—'}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-sm">{Number(l.debit) > 0 ? fmt(l.debit) : ''}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-sm">{Number(l.credit) > 0 ? fmt(l.credit) : ''}</td>
                    <td className={`px-4 py-2.5 text-right font-mono text-sm font-medium ${Number(l.running_balance) >= 0 ? 'text-gray-900' : 'text-red-600'}`}>
                      {fmt(l.running_balance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.lines.length === 0 && (
              <p className="text-sm text-gray-500 text-center py-10">No transactions in this period</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
