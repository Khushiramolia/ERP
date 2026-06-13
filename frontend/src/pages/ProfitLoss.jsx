import { useState } from 'react';
import { reportsApi } from '../utils/api';
import { PageHeader, Spinner, ErrorMsg, fmt, today } from '../components/ui';

function AccountGroup({ title, groups, total, colorClass }) {
  return (
    <div className="mb-6">
      <h3 className={`text-sm font-semibold uppercase tracking-wider mb-3 ${colorClass}`}>{title}</h3>
      {Object.entries(groups || {}).map(([type, accounts]) => (
        <div key={type} className="mb-4">
          <p className="text-xs font-medium text-gray-500 mb-1 pl-4">{type}</p>
          {accounts.map(a => (
            <div key={a.id} className="flex justify-between items-center px-4 py-1.5 hover:bg-gray-50 rounded">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-gray-400">{a.code}</span>
                <span className="text-sm text-gray-700">{a.name}</span>
              </div>
              <span className="font-mono text-sm text-gray-900">{fmt(Math.abs(a.net_balance))}</span>
            </div>
          ))}
        </div>
      ))}
      <div className={`flex justify-between items-center px-4 py-2.5 rounded-lg font-semibold ${colorClass.includes('green') ? 'bg-green-50' : 'bg-red-50'}`}>
        <span className="text-sm">Total {title}</span>
        <span className="font-mono text-sm">{fmt(total)}</span>
      </div>
    </div>
  );
}

export default function ProfitLoss() {
  const currentYear = new Date().getFullYear();
  const [params, setParams] = useState({ from: `${currentYear}-04-01`, to: today() });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true); setError('');
    try { const res = await reportsApi.profitLoss(params); setData(res.data); }
    catch(err) { setError(err.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="p-8 max-w-3xl">
      <PageHeader title="Profit & Loss" subtitle="Income statement for the period" />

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
        <div className="flex items-end">
          <button onClick={load} className="px-4 py-1.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700">
            Generate
          </button>
        </div>
      </div>

      {loading && <Spinner />}
      {error   && <ErrorMsg message={error} />}

      {data && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="text-center mb-6 border-b border-gray-100 pb-4">
            <p className="text-base font-semibold text-gray-900">Profit & Loss Statement</p>
            <p className="text-xs text-gray-500 mt-1">{params.from} to {params.to}</p>
          </div>

          <AccountGroup title="Income"   groups={data.income.groups}  total={data.income.total}  colorClass="text-green-700" />
          <AccountGroup title="Expenses" groups={data.expense.groups} total={data.expense.total} colorClass="text-red-700" />

          {/* Net */}
          <div className={`flex justify-between items-center px-5 py-4 rounded-xl border-2 mt-4 ${
            data.is_profit ? 'bg-green-50 border-green-300' : 'bg-red-50 border-red-300'
          }`}>
            <span className={`text-base font-bold ${data.is_profit ? 'text-green-800' : 'text-red-800'}`}>
              {data.is_profit ? 'Net Profit' : 'Net Loss'}
            </span>
            <span className={`text-xl font-bold font-mono ${data.is_profit ? 'text-green-800' : 'text-red-800'}`}>
              {fmt(data.net_profit)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
