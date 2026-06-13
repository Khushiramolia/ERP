import { useState } from 'react';
import { Link } from 'react-router-dom';
import { journalApi } from '../utils/api';
import { useApi } from '../hooks/useApi';
import { PageHeader, Card, Badge, Btn, Table, Spinner, ErrorMsg, fmt, today } from '../components/ui';

export default function JournalEntries() {
  const [filters, setFilters] = useState({ from: '', to: '', posted: '' });
  const { data, loading, error, refetch } = useApi(
    () => journalApi.list(Object.fromEntries(Object.entries(filters).filter(([,v]) => v !== ''))),
    [filters]
  );

  async function handlePost(id) {
    if (!window.confirm('Post this entry? Posted entries cannot be edited.')) return;
    try { await journalApi.post(id); refetch(); }
    catch(err) { alert(err.message); }
  }

  return (
    <div className="p-8">
      <PageHeader
        title="Journal Entries"
        subtitle="All double-entry bookkeeping records"
        action={<Link to="/journal/new"><Btn>+ New Entry</Btn></Link>}
      />

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <input type="date" value={filters.from} onChange={e => setFilters(f=>({...f,from:e.target.value}))}
          className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
        <input type="date" value={filters.to} onChange={e => setFilters(f=>({...f,to:e.target.value}))}
          className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
        <select value={filters.posted} onChange={e => setFilters(f=>({...f,posted:e.target.value}))}
          className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white">
          <option value="">All</option>
          <option value="true">Posted</option>
          <option value="false">Draft</option>
        </select>
        <Btn variant="secondary" size="sm" onClick={() => setFilters({ from:'', to:'', posted:'' })}>Clear</Btn>
      </div>

      {loading && <Spinner />}
      {error   && <ErrorMsg message={error} />}

      {data && (
        <Card>
          <Table headers={[
            'Entry #', 'Date', 'Narration', 'Reference',
            { label:'Amount', align:'right' }, 'Status', 'Actions'
          ]}>
            {data.map(e => (
              <tr key={e.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-xs text-indigo-600 font-medium">
                  <Link to={`/journal/${e.id}`} className="hover:underline">{e.entry_number}</Link>
                </td>
                <td className="px-4 py-3 text-sm text-gray-600">{e.entry_date?.slice(0,10)}</td>
                <td className="px-4 py-3 text-sm text-gray-900 max-w-xs truncate">{e.narration || '—'}</td>
                <td className="px-4 py-3 text-sm text-gray-500">{e.reference || '—'}</td>
                <td className="px-4 py-3 text-right font-mono text-sm">{fmt(e.total_debit)}</td>
                <td className="px-4 py-3">
                  {e.is_reversed ? <Badge color="red">Reversed</Badge>
                    : e.is_posted ? <Badge color="green">Posted</Badge>
                    : <Badge color="yellow">Draft</Badge>}
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-1">
                    <Link to={`/journal/${e.id}`}><Btn variant="ghost" size="sm">View</Btn></Link>
                    {!e.is_posted && !e.is_reversed && (
                      <Btn variant="ghost" size="sm" onClick={() => handlePost(e.id)}>Post</Btn>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </Table>
          {data.length === 0 && (
            <p className="text-sm text-gray-500 text-center py-10">No journal entries found</p>
          )}
        </Card>
      )}
    </div>
  );
}
