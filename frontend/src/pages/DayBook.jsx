import { useState } from 'react';
import { reportsApi } from '../utils/api';
import { PageHeader, Spinner, ErrorMsg, fmt, today } from '../components/ui';

export default function DayBook() {
  const [date, setDate]   = useState(today());
  const [data, setData]   = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true); setError('');
    try { const res = await reportsApi.dayBook({ date }); setData(res.data); }
    catch(err) { setError(err.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="p-8">
      <PageHeader title="Day Book" subtitle="All journal entries for a specific date" />

      <div className="flex gap-3 mb-6 bg-white rounded-xl border border-gray-200 p-4">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Date</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)}
            className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
        <div className="flex items-end">
          <button onClick={load} className="px-4 py-1.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700">
            Load
          </button>
        </div>
      </div>

      {loading && <Spinner />}
      {error   && <ErrorMsg message={error} />}

      {data && (
        <>
          <p className="text-sm text-gray-500 mb-4">{data.entries.length} entries on {data.date}</p>
          {data.entries.length === 0
            ? <p className="text-center text-gray-400 py-16">No entries on this date</p>
            : data.entries.map(e => (
              <div key={e.id} className="bg-white rounded-xl border border-gray-200 mb-4 overflow-hidden">
                <div className="flex items-center justify-between px-5 py-3 bg-gray-50 border-b border-gray-100">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-indigo-600 font-medium">{e.entry_number}</span>
                    <span className="text-sm text-gray-700">{e.narration || '—'}</span>
                  </div>
                  <span className="font-mono text-sm font-medium text-gray-900">{fmt(e.total_debit)}</span>
                </div>
                <table className="w-full text-sm">
                  <tbody>
                    {e.lines?.map((l, i) => (
                      <tr key={i} className="border-b border-gray-50 last:border-0">
                        <td className="px-5 py-2 font-mono text-xs text-gray-400 w-20">{l.account_code}</td>
                        <td className="px-2 py-2 text-gray-700">{l.account_name}</td>
                        <td className="px-4 py-2 text-right font-mono text-sm">{Number(l.debit) > 0 ? fmt(l.debit) : ''}</td>
                        <td className="px-4 py-2 text-right font-mono text-sm text-gray-500">{Number(l.credit) > 0 ? fmt(l.credit) : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))
          }
        </>
      )}
    </div>
  );
}
