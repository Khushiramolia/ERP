import { useParams, Link, useNavigate } from 'react-router-dom';
import { journalApi } from '../utils/api';
import { useApi } from '../hooks/useApi';
import { PageHeader, Card, Badge, Btn, Spinner, ErrorMsg, fmt } from '../components/ui';

export default function JournalDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: entry, loading, error, refetch } = useApi(() => journalApi.get(id), [id]);

  async function handlePost() {
    if (!window.confirm('Post this entry? This cannot be undone.')) return;
    try { await journalApi.post(id); refetch(); }
    catch(err) { alert(err.message); }
  }

  async function handleReverse() {
    const narration = window.prompt('Reversal narration (optional):');
    if (narration === null) return;
    try {
      const res = await journalApi.reverse(id, { narration });
      navigate(`/journal/${res.data.id}`);
    } catch(err) { alert(err.message); }
  }

  if (loading) return <div className="p-8"><Spinner /></div>;
  if (error)   return <div className="p-8"><ErrorMsg message={error} /></div>;
  if (!entry)  return null;

  const totalDebit  = entry.lines?.reduce((s,l) => s + Number(l.debit), 0) || 0;
  const totalCredit = entry.lines?.reduce((s,l) => s + Number(l.credit), 0) || 0;

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-6">
        <Link to="/journal" className="text-sm text-gray-500 hover:text-gray-700">← Journal Entries</Link>
      </div>

      <PageHeader
        title={entry.entry_number}
        subtitle={`${entry.entry_date?.slice(0,10)} · ${entry.source || 'manual'}`}
        action={
          <div className="flex gap-2">
            {!entry.is_posted && !entry.is_reversed && (
              <Btn onClick={handlePost}>Post Entry</Btn>
            )}
            {entry.is_posted && !entry.is_reversed && (
              <Btn variant="secondary" onClick={handleReverse}>Reverse</Btn>
            )}
          </div>
        }
      />

      {/* Meta */}
      <div className="grid grid-cols-3 gap-4 mb-5">
        <div className="bg-gray-50 rounded-xl p-4">
          <p className="text-xs text-gray-500">Status</p>
          <div className="mt-1">
            {entry.is_reversed ? <Badge color="red">Reversed</Badge>
              : entry.is_posted ? <Badge color="green">Posted</Badge>
              : <Badge color="yellow">Draft</Badge>}
          </div>
        </div>
        <div className="bg-gray-50 rounded-xl p-4">
          <p className="text-xs text-gray-500">Reference</p>
          <p className="text-sm font-medium text-gray-900 mt-1">{entry.reference || '—'}</p>
        </div>
        <div className="bg-gray-50 rounded-xl p-4">
          <p className="text-xs text-gray-500">Amount</p>
          <p className="text-sm font-medium text-gray-900 mt-1 font-mono">{fmt(totalDebit)}</p>
        </div>
      </div>

      {entry.narration && (
        <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 mb-5 text-sm text-blue-800">
          {entry.narration}
        </div>
      )}

      {/* Lines */}
      <Card>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50">
              <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Account</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500">Description</th>
              <th className="px-4 py-2.5 text-right text-xs font-medium text-gray-500">Debit (Dr)</th>
              <th className="px-4 py-2.5 text-right text-xs font-medium text-gray-500">Credit (Cr)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {entry.lines?.map(l => (
              <tr key={l.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <span className="font-mono text-xs text-gray-500 mr-2">{l.account_code}</span>
                  <span className="font-medium text-gray-900">{l.account_name}</span>
                </td>
                <td className="px-4 py-3 text-gray-500">{l.description || '—'}</td>
                <td className="px-4 py-3 text-right font-mono">{Number(l.debit) > 0 ? fmt(l.debit) : ''}</td>
                <td className="px-4 py-3 text-right font-mono">{Number(l.credit) > 0 ? fmt(l.credit) : ''}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-gray-200 bg-gray-50 font-medium">
              <td colSpan={2} className="px-4 py-3 text-xs text-gray-500 uppercase">Total</td>
              <td className="px-4 py-3 text-right font-mono">{fmt(totalDebit)}</td>
              <td className="px-4 py-3 text-right font-mono">{fmt(totalCredit)}</td>
            </tr>
          </tfoot>
        </table>
      </Card>
    </div>
  );
}
