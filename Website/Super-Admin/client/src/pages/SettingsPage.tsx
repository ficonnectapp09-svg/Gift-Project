import React, { useCallback, useEffect, useState } from 'react';
import { Save, History } from 'lucide-react';
import { adminOpsApi } from '../api/modules';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/common/PageControls';
import { LoadingSpinner } from '../components/common/FeedbackStates';
import { Modal } from '../components/common/Modal';
import { FormField, inputCls } from '../components/common/FormField';

const SECTIONS = [
  'company',
  'branding',
  'moi_card_colors',
  'commission',
  'platform_fees',
  'payment',
  'invitation',
  'notification',
  'gift_categories',
  'travel_categories',
  'tax',
  'security',
];

export function SettingsPage() {
  const { notify } = useToast();
  const [settings, setSettings] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [newForm, setNewForm] = useState({ settingKey: 'company_profile', section: 'company', jsonValue: '{\n  "companyName": "Gift Project"\n}', reason: '' });
  const [historyModal, setHistoryModal] = useState<Record<string, unknown> | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      setSettings((await adminOpsApi.settings()) || []);
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const parsed = JSON.parse(newForm.jsonValue) as Record<string, unknown>;
      await adminOpsApi.updateSetting(newForm.settingKey, {
        section: newForm.section,
        value: parsed,
        reason: newForm.reason || 'Updated via Super Admin console',
      });
      notify('Platform setting saved with version history', 'success');
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div>
      <PageHeader title="Platform Settings" subtitle="Manage company profile, branding, Moi card colors, tax, invitation reminders, payment & security settings with revision history" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {loading ? (
            <LoadingSpinner />
          ) : (
            settings.map((s) => (
              <div key={String(s._id)} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div>
                    <span className="font-bold text-sm text-slate-900">{String(s.settingKey)}</span>
                    <span className="ml-2 text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600">{String(s.section)} • v{Number(s.version)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setNewForm({ settingKey: String(s.settingKey), section: String(s.section), jsonValue: JSON.stringify(s.value, null, 2), reason: '' })}
                      className="text-xs font-medium text-brand-700 hover:underline"
                    >
                      Edit
                    </button>
                    <button type="button" onClick={() => setHistoryModal(s)} className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900">
                      <History className="h-3.5 w-3.5" /> History ({((s.history as unknown[]) || []).length})
                    </button>
                  </div>
                </div>
                <pre className="text-xs bg-slate-50 p-3 rounded border border-slate-200 overflow-x-auto">{JSON.stringify(s.value, null, 2)}</pre>
              </div>
            ))
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm h-fit">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Update / Create Setting</h3>
          <form onSubmit={handleSave} className="space-y-3">
            <FormField label="Setting Key" required><input required className={inputCls} value={newForm.settingKey} onChange={(e) => setNewForm({ ...newForm, settingKey: e.target.value })} /></FormField>
            <FormField label="Section" required>
              <select className={inputCls} value={newForm.section} onChange={(e) => setNewForm({ ...newForm, section: e.target.value })}>
                {SECTIONS.map((sec) => <option key={sec} value={sec}>{sec}</option>)}
              </select>
            </FormField>
            <FormField label="Configuration JSON" required>
              <textarea rows={7} required className={`${inputCls} font-mono text-xs`} value={newForm.jsonValue} onChange={(e) => setNewForm({ ...newForm, jsonValue: e.target.value })} />
            </FormField>
            <FormField label="Change Reason"><input className={inputCls} value={newForm.reason} onChange={(e) => setNewForm({ ...newForm, reason: e.target.value })} placeholder="Why is this configuration changing?" /></FormField>
            <button type="submit" className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700">
              <Save className="h-4 w-4" /> Save Configuration
            </button>
          </form>
        </div>
      </div>

      <Modal open={Boolean(historyModal)} onClose={() => setHistoryModal(null)} title={`Configuration History: ${String(historyModal?.settingKey || '')}`} maxWidthClass="max-w-3xl">
        <pre className="text-xs bg-slate-50 p-4 rounded-lg border overflow-x-auto max-h-96">
          {JSON.stringify(historyModal?.history || [], null, 2)}
        </pre>
      </Modal>
    </div>
  );
}
