import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { reportsApi } from '../utils/api';
import { StatCard, Spinner, ErrorMsg, fmt, today } from '../components/ui';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export default function Dashboard() {
  const [pl, setPl]       = useState(null);
  const [bs, setBs]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const currentYear = new Date().getFullYear();
  const from = `${currentYear}-04-01`; // Indian FY
  const to   = today();

  useEffect(() => {
    Promise.all([
      reportsApi.profitLoss({ from, to }),
      reportsApi.balanceSheet({ as_of: to }),
    ]).then(([plRes, bsRes]) => {
      setPl(plRes.data);
      setBs(bsRes.data);
    }).catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8"><Spinner /></div>;

  const quickLinks = [
    { to: '/journal/new', label: '+ New Journal Entry', color: 'bg-indigo-600 text-white' },
    { to: '/reports/trial-balance', label: 'Trial Balance', color: 'bg-white border border-gray-300 text-gray-700' },
    { to: '/reports/profit-loss', label: 'Profit & Loss', color: 'bg-white border border-gray-300 text-gray-700' },
    { to: '/reports/balance-sheet', label: 'Balance Sheet', color: 'bg-white border border-gray-300 text-gray-700' },
  ];

  const chartData = pl ? [
    { name: 'Income',   value: pl.income?.total  || 0, fill: '#6366f1' },
    { name: 'Expenses', value: pl.expense?.total || 0, fill: '#f43f5e' },
    { name: 'Net Profit', value: Math.abs(pl.net_profit || 0), fill: pl?.is_profit ? '#10b981' : '#f43f5e' },
  ] : [];

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-900">Accounting Overview</h1>
        <p className="text-sm text-gray-500 mt-0.5">FY {currentYear}–{currentYear+1} · as of {to}</p>
      </div>

      {error && <ErrorMsg message={error} />}

      {/* Quick links */}
      <div className="flex flex-wrap gap-2 mb-8">
        {quickLinks.map(l => (
          <Link key={l.to} to={l.to} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors hover:opacity-90 ${l.color}`}>
            {l.label}
          </Link>
        ))}
      </div>

      {/* Stats */}
      {pl && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <StatCard label="Total Income"   value={fmt(pl.income?.total)}  color="blue" />
          <StatCard label="Total Expenses" value={fmt(pl.expense?.total)} color="red"  />
          <StatCard
            label={pl.is_profit ? 'Net Profit' : 'Net Loss'}
            value={fmt(pl.net_profit)}
            color={pl.is_profit ? 'green' : 'red'}
            sub={`FY ${currentYear}–${currentYear+1}`}
          />
          {bs && <StatCard label="Total Assets" value={fmt(bs.assets?.total)} color="gray" />}
        </div>
      )}

      {/* Chart */}
      {pl && (
        <div className="bg-white rounded-xl border border-gray-200 p-5 mb-8">
          <p className="text-sm font-medium text-gray-700 mb-4">Income vs Expenses</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData} barSize={48}>
              <XAxis dataKey="name" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false}
                tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
              <Tooltip formatter={v => fmt(v)} />
              <Bar dataKey="value" radius={[4,4,0,0]}>
                {chartData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Balance check */}
      {bs && (
        <div className={`rounded-xl border p-4 text-sm ${bs.is_balanced ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
          <strong>Balance Sheet:</strong>{' '}
          {bs.is_balanced
            ? `✓ Balanced — Assets ${fmt(bs.assets.total)} = Liabilities ${fmt(bs.liabilities.total)} + Equity ${fmt(bs.equity.total)}`
            : `⚠ Out of balance — check journal entries`}
        </div>
      )}
    </div>
  );
}
