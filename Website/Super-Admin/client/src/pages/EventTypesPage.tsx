import React, { useEffect, useState } from 'react';
import { eventTypesApi } from '../api/modules';
import { useToast } from '../context/ToastContext';

interface EventTypeItem {
  _id: string;
  code: string;
  name: string;
  category: string;
  structure: 'single' | 'dual';
  familyRoleLabels: { primaryLabel: string; secondaryLabel?: string };
  greetingTemplate?: string;
  isActive: boolean;
}

export function EventTypesPage() {
  const { notify } = useToast();
  const [items, setItems] = useState<EventTypeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    code: '',
    name: '',
    category: 'Family Celebration',
    structure: 'single' as 'single' | 'dual',
    primaryLabel: 'Host Family',
    secondaryLabel: '',
    greetingTemplate: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const data = await eventTypesApi.list(true);
      setItems(Array.isArray(data) ? data : []);
    } catch {
      notify('Failed to load event types', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await eventTypesApi.create({
        code: form.code.trim().toLowerCase().replace(/\s+/g, '_'),
        name: form.name.trim(),
        category: form.category.trim(),
        structure: form.structure,
        familyRoleLabels: {
          primaryLabel: form.primaryLabel.trim() || 'Host Family',
          ...(form.structure === 'dual' && form.secondaryLabel.trim()
            ? { secondaryLabel: form.secondaryLabel.trim() }
            : {}),
        },
        greetingTemplate: form.greetingTemplate.trim() || undefined,
      });
      notify('Event type created', 'success');
      setForm({
        code: '',
        name: '',
        category: 'Family Celebration',
        structure: 'single',
        primaryLabel: 'Host Family',
        secondaryLabel: '',
        greetingTemplate: '',
      });
      await load();
    } catch {
      notify('Failed to create event type', 'error');
    }
  };

  const toggleActive = async (item: EventTypeItem) => {
    try {
      await eventTypesApi.update(item._id, { isActive: !item.isActive });
      notify(`${item.name} ${item.isActive ? 'deactivated' : 'activated'}`, 'success');
      await load();
    } catch {
      notify('Failed to update event type', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dynamic Event Types</h1>
        <p className="text-sm text-slate-600">
          Configure single-family and dual-family celebration types, role labels, and greeting templates.
        </p>
      </div>

      <form onSubmit={handleCreate} className="bg-white rounded-xl border border-slate-200 p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
        <input
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
          placeholder="Code (e.g. housewarming)"
          value={form.code}
          onChange={(e) => setForm({ ...form, code: e.target.value })}
          required
        />
        <input
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
          placeholder="Display Name (e.g. Housewarming)"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
        <input
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
          placeholder="Category"
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
          required
        />
        <select
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
          value={form.structure}
          onChange={(e) => setForm({ ...form, structure: e.target.value as 'single' | 'dual' })}
        >
          <option value="single">Single Family (Host Family)</option>
          <option value="dual">Dual Family (Bride &amp; Groom)</option>
        </select>
        <input
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
          placeholder="Primary Role Label"
          value={form.primaryLabel}
          onChange={(e) => setForm({ ...form, primaryLabel: e.target.value })}
          required
        />
        {form.structure === 'dual' ? (
          <input
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
            placeholder="Secondary Role Label"
            value={form.secondaryLabel}
            onChange={(e) => setForm({ ...form, secondaryLabel: e.target.value })}
          />
        ) : (
          <input
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
            placeholder="Default Greeting Template"
            value={form.greetingTemplate}
            onChange={(e) => setForm({ ...form, greetingTemplate: e.target.value })}
          />
        )}
        <div className="md:col-span-3 flex justify-end">
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
          >
            Add Event Type
          </button>
        </div>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading event types...</div>
        ) : (
          <table className="w-full min-w-[680px] text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Structure</th>
                <th className="px-4 py-3">Roles</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item._id}>
                  <td className="px-4 py-3 font-medium text-slate-900">{item.name}</td>
                  <td className="px-4 py-3 text-slate-500">{item.code}</td>
                  <td className="px-4 py-3 text-slate-600">{item.category}</td>
                  <td className="px-4 py-3 capitalize">{item.structure}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {item.familyRoleLabels?.primaryLabel}
                    {item.familyRoleLabels?.secondaryLabel ? ` / ${item.familyRoleLabels.secondaryLabel}` : ''}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        item.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {item.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleActive(item)}
                      className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                    >
                      {item.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
