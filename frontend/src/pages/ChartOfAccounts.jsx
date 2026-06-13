import { useState } from 'react';
import { accountsApi } from '../utils/api';
import { useApi } from '../hooks/useApi';
import { PageHeader, Card, Badge, Btn, Table, Spinner, ErrorMsg, Modal, Input, Select, fmt } from '../components/ui';

const CATEGORIES = ['asset','liability','equity','income','expense'];
const CATEGORY_COLOR = { asset:'blue', liability:'yellow', equity:'indigo', income:'green', expense:'red' };

export default function ChartOfAccounts() {
  const [filter, setFilter]   = useState({ category: '', search: '' });
  const [showNew, setShowNew] = useState(false);
  const [form, setForm]       = useState({ code:'', name:'', account_type_id:'', description:'' });
  const [saving, setSaving]   = useState(false);
  const [formErr, setFormErr] = useState('');

  const { data: accounts, loading, error, refetch } = useApi(
    () => accountsApi.list(filter.category ? { type: filter.category } : {}),
    [filter.category]
  );
  const { data: types } = useApi(() => accountsApi.getTypes());

  const filtered = accounts?.filter(a =>
    !filter.search || a.name.toLowerCase().includes(filter.search.toLowerCase()) || a.code.includes(filter.search)
  );

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true); setFormErr('');
    try {
      await accountsApi.create(form);
      setShowNew(false);
      setForm({ code:'', name:'', account_type_id:'', description:'' });
      refetch();
    } catch(err) { setFormErr(err.message); }
    finally { setSaving(false); }
  }

  return (
    <div className="p-8">
      <PageHeader
        title="Chart of Accounts"
        subtitle="Manage your account hierarchy"
        action={<Btn onClick={() => setShowNew(true)}>+ New Account</Btn>}
      />

      {/* Filters */}
      <div className="flex gap-3 mb-5">
        <input
          type="text" placeholder="Search accounts..."
          value={filter.search} onChange={e => setFilter(f => ({...f, search: e.target.value}))}
          className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <select
          value={filter.category} onChange={e => setFilter(f => ({...f, category: e.target.value}))}
          className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
        >
          <option value="">All categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase()+c.slice(1)}</option>)}
        </select>
      </div>

      {loading && <Spinner />}
      {error   && <ErrorMsg message={error} />}

      {filtered && (
        <Card>
          <Table headers={[
            { label:'Code', align:'left' }, { label:'Account Name', align:'left' },
            { label:'Type', align:'left' }, { label:'Category', align:'left' },
            { label:'Balance', align:'right' }, { label:'', align:'left' }
          ]}>
            {filtered.map(a => (
              <tr key={a.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-xs text-gray-600">{a.code}</td>
                <td className="px-4 py-3 font-medium text-gray-900">
                  {a.name}
                  {a.is_locked && <span className="ml-2 text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">locked</span>}
                </td>
                <td className="px-4 py-3 text-gray-600 text-xs">{a.account_type}</td>
                <td className="px-4 py-3"><Badge color={CATEGORY_COLOR[a.category]}>{a.category}</Badge></td>
                <td className="px-4 py-3 text-right font-mono text-sm">
                  <span className={Number(a.balance) < 0 ? 'text-red-600' : 'text-gray-900'}>
                    {fmt(a.balance)}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {!a.is_locked && (
                    <Btn variant="ghost" size="sm">Edit</Btn>
                  )}
                </td>
              </tr>
            ))}
          </Table>
          {filtered.length === 0 && (
            <p className="text-sm text-gray-500 text-center py-10">No accounts found</p>
          )}
        </Card>
      )}

      {/* New Account Modal */}
      <Modal open={showNew} onClose={() => setShowNew(false)} title="New Account">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Account Code" value={form.code} onChange={e => setForm(f=>({...f,code:e.target.value}))} placeholder="e.g. 6700" required />
            <Select label="Account Type" value={form.account_type_id} onChange={e => setForm(f=>({...f,account_type_id:e.target.value}))} required>
              <option value="">Select type...</option>
              {types?.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
          </div>
          <Input label="Account Name" value={form.name} onChange={e => setForm(f=>({...f,name:e.target.value}))} placeholder="e.g. Advertisement Expense" required />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea value={form.description} onChange={e => setForm(f=>({...f,description:e.target.value}))}
              rows={2} className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
          {formErr && <ErrorMsg message={formErr} />}
          <div className="flex justify-end gap-2 pt-2">
            <Btn variant="secondary" onClick={() => setShowNew(false)}>Cancel</Btn>
            <Btn type="submit" disabled={saving}>{saving ? 'Creating...' : 'Create Account'}</Btn>
          </div>
        </form>
      </Modal>
    </div>
  );
}
