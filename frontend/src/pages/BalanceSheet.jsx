import { useState } from 'react';
import { reportsApi } from '../utils/api';
import { PageHeader, Spinner, ErrorMsg, fmt, today } from '../components/ui';

function Section({ title, accounts, total, extra, colorClass, bgClass }) {
  return (
    <div className="mb-6">
      <h3 className={`text-sm font-semibold uppercase tracking-wider mb-3 ${colorClass}`}>{title}</h3>
      {accounts.map(a => (
        <div key={a.id} className="flex justify-between items-center px-4 py-1.5 hover:bg-gray-50 rounded">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-gray-400">{a.code}</span>
            <span className="text-sm text-gray-700">{a.name}</span>
          </div>
          <span className="font-mono text-sm text-gray-900">{fmt(Math.abs(a.net_balance))}</span>
        </div>
      ))}
      {extra}
      <div className={`flex justify-between items-center px-4 py-2.5 rounded-lg font-semibold mt-1 ${bgClass}`}>
        <span className="text-sm">Total {title}</span>
        <span className="font-mono text-sm">{fmt(total)}</span>
      </div>
    </div>
  );
}

export default function BalanceSheet() {
  const [asOf, setAsOf] = useState(today());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  async function load() {
    setLoading(true); setError('');
    try { const res = await reportsApi.balanceSheet({ as_of: asOf }); setData(res.data); }
    catch(err) { setError(err.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="p-8 max-w-3xl">
      <PageHeader title="Balance Sheet" subtitle="Assets = Liabilities + Equity" />

      <div className="flex gap-3 mb-6 bg-white rounded-xl border border-gray-200 p-4">
        <div>
          <label className="block text-xs text-gray-500 mb-1">As of date</label>
          <input type="date" value={asOf} onChange={e => setAsOf(e.target.value)}
            className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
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
          <div className={`rounded-xl border px-4 py-2.5 mb-4 text-sm font-medium ${
            data.is_balanced ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'
          }`}>
            {data.is_balanced ? '✓ Balanced' : '⚠ Balance sheet is out of balance — check journal entries'}
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="text-center mb-6 border-b border-gray-100 pb-4">
              <p className="text-base font-semibold text-gray-900">Balance Sheet</p>
              <p className="text-xs text-gray-500 mt-1">As of {asOf}</p>
            </div>

            <div className="grid grid-cols-2 gap-8">
              {/* Assets */}
              <div>
                <Section title="Assets" accounts={data.assets.accounts} total={data.assets.total}
                  colorClass="text-blue-700" bgClass="bg-blue-50" />
              </div>

              {/* Liabilities + Equity */}
              <div>
                <Section title="Liabilities" accounts={data.liabilities.accounts} total={data.liabilities.total}
                  colorClass="text-yellow-700" bgClass="bg-yellow-50" />

                <Section
                  title="Equity"
                  accounts={data.equity.accounts}
                  total={data.equity.total}
                  colorClass="text-indigo-700"
                  bgClass="bg-indigo-50"
                  extra={
                    <div className="flex justify-between items-center px-4 py-1.5 hover:bg-gray-50 rounded">
                      <span className="text-sm text-gray-700 italic">Retained Earnings (current period)</span>
                      <span className={`font-mono text-sm ${data.equity.retained_earnings >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                        {fmt(data.equity.retained_earnings)}
                      </span>
                    </div>
                  }
                />

                <div className="flex justify-between items-center px-5 py-3 rounded-xl border-2 border-gray-300 bg-gray-50 font-bold">
                  <span className="text-sm">Total L + E</span>
                  <span className="font-mono text-sm">{fmt(data.liabilities.total + data.equity.total)}</span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
