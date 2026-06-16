import { useState } from 'react';
import { reportsApi } from '../utils/api';
import { PageHeader, Spinner, ErrorMsg, fmt, today } from '../components/ui';

// ── helpers ──────────────────────────────────────────────────────────────────

function getPrevPeriod(from, to) {
  const f = new Date(from);
  const t = new Date(to);
  const days = Math.round((t - f) / 86400000);
  const pTo = new Date(f); pTo.setDate(pTo.getDate() - 1);
  const pFrom = new Date(pTo); pFrom.setDate(pFrom.getDate() - days);
  return {
    from: pFrom.toISOString().split('T')[0],
    to:   pTo.toISOString().split('T')[0],
  };
}

function pctChange(curr, prev) {
  if (!prev || prev === 0) return null;
  return ((curr - prev) / Math.abs(prev)) * 100;
}

function PctBadge({ curr, prev, invert = false }) {
  const pct = pctChange(curr, prev);
  if (pct === null) return null;
  const good = invert ? pct < 0 : pct > 0;
  const color = good ? 'text-green-600 bg-green-50' : 'text-red-600 bg-red-50';
  const arrow = pct > 0 ? '▲' : '▼';
  return (
    <span className={`ml-2 text-xs font-medium px-1.5 py-0.5 rounded ${color}`}>
      {arrow} {Math.abs(pct).toFixed(1)}%
    </span>
  );
}

function AccountGroup({ title, groups, total, prevTotal, colorClass, compare }) {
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
        <span className="font-mono text-sm flex items-center">
          {fmt(total)}
          {compare && <PctBadge curr={total} prev={prevTotal} invert={title === 'Expenses'} />}
        </span>
      </div>
    </div>
  );
}

// ── export CSV ────────────────────────────────────────────────────────────────

function exportCSV(data, params) {
  const rows = [
    ['Profit & Loss Statement'],
    [`Period: ${params.from} to ${params.to}`],
    [],
    ['Section', 'Type', 'Code', 'Account', 'Amount'],
  ];
  Object.entries(data.income.groups || {}).forEach(([type, accounts]) =>
    accounts.forEach(a => rows.push(['Income', type, a.code, a.name, Math.abs(a.net_balance)]))
  );
  rows.push(['', '', '', 'Total Income', data.income.total]);
  rows.push([]);
  Object.entries(data.expense.groups || {}).forEach(([type, accounts]) =>
    accounts.forEach(a => rows.push(['Expense', type, a.code, a.name, Math.abs(a.net_balance)]))
  );
  rows.push(['', '', '', 'Total Expenses', data.expense.total]);
  rows.push([]);
  rows.push(['', '', '', data.is_profit ? 'Net Profit' : 'Net Loss', data.net_profit]);

  const csv = rows.map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `profit-loss-${params.from}-to-${params.to}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ── main component ────────────────────────────────────────────────────────────

export default function ProfitLoss() {
  const currentYear = new Date().getFullYear();
  const [params, setParams]       = useState({ from: `${currentYear}-04-01`, to: today() });
  const [data, setData]           = useState(null);
  const [prevData, setPrevData]   = useState(null);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');
  const [compare, setCompare]     = useState(false);

  async function load() {
    setLoading(true); setError('');
    try {
      const res = await reportsApi.profitLoss(params);
      setData(res.data);

      // fetch previous period for comparison
      const prev = getPrevPeriod(params.from, params.to);
      try {
        const prevRes = await reportsApi.profitLoss(prev);
        setPrevData(prevRes.data);
      } catch { setPrevData(null); }

    } catch(err) { setError(err.message); }
    finally { setLoading(false); }
  }

  // Gross margin % = (income - expenses) / income * 100
  const grossMarginPct = data && data.income.total > 0
    ? ((data.income.total - data.expense.total) / data.income.total * 100).toFixed(1)
    : null;

  return (
    <div className="p-8 max-w-3xl">
      <PageHeader title="Profit & Loss" subtitle="Income statement for the period" />

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6 bg-white rounded-xl border border-gray-200 p-4">
        <div>
          <label className="block text-xs text-gray-500 mb-1">From</label>
          <input type="date" value={params.from}
            onChange={e => setParams(p => ({...p, from: e.target.value}))}
            className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">To</label>
          <input type="date" value={params.to}
            onChange={e => setParams(p => ({...p, to: e.target.value}))}
            className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
        <div className="flex items-end gap-2">
          <button onClick={load}
            className="px-4 py-1.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700">
            Generate
          </button>
          {data && (
            <button onClick={() => exportCSV(data, params)}
              className="px-4 py-1.5 bg-white border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50">
              ↓ Export CSV
            </button>
          )}
        </div>
      </div>

      {loading && <Spinner />}
      {error   && <ErrorMsg message={error} />}

      {data && (
        <>
          {/* ── Summary cards ── */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <p className="text-xs text-gray-500 mb-1">Total Income</p>
              <p className="text-lg font-bold text-green-700 font-mono">{fmt(data.income.total)}</p>
              {compare && prevData && (
                <PctBadge curr={data.income.total} prev={prevData.income.total} />
              )}
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <p className="text-xs text-gray-500 mb-1">Total Expenses</p>
              <p className="text-lg font-bold text-red-600 font-mono">{fmt(data.expense.total)}</p>
              {compare && prevData && (
                <PctBadge curr={data.expense.total} prev={prevData.expense.total} invert />
              )}
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <p className="text-xs text-gray-500 mb-1">Net {data.is_profit ? 'Profit' : 'Loss'}</p>
              <p className={`text-lg font-bold font-mono ${data.is_profit ? 'text-green-700' : 'text-red-600'}`}>
                {fmt(data.net_profit)}
              </p>
              {compare && prevData && (
                <PctBadge curr={data.net_profit} prev={prevData.net_profit} />
              )}
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <p className="text-xs text-gray-500 mb-1">Gross Margin</p>
              <p className={`text-lg font-bold ${grossMarginPct >= 0 ? 'text-indigo-700' : 'text-red-600'}`}>
                {grossMarginPct !== null ? `${grossMarginPct}%` : '—'}
              </p>
            </div>
          </div>

          {/* ── Compare toggle ── */}
          <div className="flex items-center gap-2 mb-4">
            <button
              onClick={() => setCompare(v => !v)}
              className={`flex items-center gap-2 text-sm px-3 py-1.5 rounded-lg border transition-colors ${
                compare
                  ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                  : 'bg-white border-gray-300 text-gray-600 hover:bg-gray-50'
              }`}
            >
              <span>{compare ? '✓' : '○'}</span>
              Compare vs previous period
            </button>
            {compare && prevData && (
              <span className="text-xs text-gray-400">
                vs {getPrevPeriod(params.from, params.to).from} → {getPrevPeriod(params.from, params.to).to}
              </span>
            )}
          </div>

          {/* ── Detail ── */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="text-center mb-6 border-b border-gray-100 pb-4">
              <p className="text-base font-semibold text-gray-900">Profit & Loss Statement</p>
              <p className="text-xs text-gray-500 mt-1">{params.from} to {params.to}</p>
            </div>

            <AccountGroup
              title="Income"
              groups={data.income.groups}
              total={data.income.total}
              prevTotal={prevData?.income.total}
              colorClass="text-green-700"
              compare={compare}
            />
            <AccountGroup
              title="Expenses"
              groups={data.expense.groups}
              total={data.expense.total}
              prevTotal={prevData?.expense.total}
              colorClass="text-red-700"
              compare={compare}
            />

            {/* Net profit/loss */}
            <div className={`flex justify-between items-center px-5 py-4 rounded-xl border-2 mt-4 ${
              data.is_profit ? 'bg-green-50 border-green-300' : 'bg-red-50 border-red-300'
            }`}>
              <span className={`text-base font-bold ${data.is_profit ? 'text-green-800' : 'text-red-800'}`}>
                {data.is_profit ? 'Net Profit' : 'Net Loss'}
                {grossMarginPct !== null && (
                  <span className="ml-2 text-sm font-normal opacity-70">({grossMarginPct}% margin)</span>
                )}
              </span>
              <div className="text-right">
                <span className={`text-xl font-bold font-mono ${data.is_profit ? 'text-green-800' : 'text-red-800'}`}>
                  {fmt(data.net_profit)}
                </span>
                {compare && prevData && (
                  <div>
                    <PctBadge curr={data.net_profit} prev={prevData.net_profit} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
