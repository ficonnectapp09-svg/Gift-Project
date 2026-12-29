import React, { useCallback, useEffect, useState } from 'react';
import { adminOpsApi } from '../api/modules';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { PageHeader, SearchFilterBar } from '../components/common/PageControls';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { formatDateTime } from '../utils/formatters';
import { PaginationMeta } from '../types';

export function AuditLogsPage() {
  const { notify } = useToast();
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | undefined>();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [page, setPage] = useState(1);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminOpsApi.auditLogs({
        page,
        limit: 20,
        search: search || undefined,
        module: moduleFilter !== 'all' ? moduleFilter : undefined,
      });
      setItems(res.items || []);
      setPagination(res.pagination);
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, moduleFilter, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const columns: TableColumn<Record<string, unknown>>[] = [
    { key: 'timestamp', header: 'Timestamp', render: (r) => <span className="text-xs whitespace-nowrap">{formatDateTime(String(r.timestamp))}</span> },
    { key: 'actor', header: 'Actor & Role', render: (r) => <div className="text-xs"><div className="font-semibold">{String(r.userEmail || 'system')}</div><div className="text-slate-500">{String(r.role)}</div></div> },
    { key: 'module', header: 'Module', render: (r) => <code className="px-2 py-0.5 rounded bg-slate-100 text-xs">{String(r.module)}</code> },
    { key: 'action', header: 'Action', render: (r) => <span className="font-semibold text-xs text-slate-900">{String(r.action)}</span> },
    { key: 'recordId', header: 'Record ID', render: (r) => <span className="text-xs font-mono">{String(r.recordId || '-')}</span> },
    {
      key: 'diff',
      header: 'Values / Remarks',
      render: (r) => (
        <div className="text-[11px] max-w-md truncate text-slate-600" title={JSON.stringify({ prev: r.previousValues, next: r.newValues, reason: r.reason })}>
          {r.reason ? `Reason: ${String(r.reason)} | ` : ''}
          {r.newValues ? JSON.stringify(r.newValues) : '-'}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader title="Audit Logs" subtitle="Immutable administrative & financial audit trail protected against modification or deletion" />

      <SearchFilterBar search={search} onSearchChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search user email, action, record ID, reason...">
        <select value={moduleFilter} onChange={(e) => { setModuleFilter(e.target.value); setPage(1); }} className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white">
          <option value="all">All Modules</option>
          <option value="auth">Auth</option>
          <option value="weddings">Weddings</option>
          <option value="organizers">Organizers</option>
          <option value="bride_families">Bride Families</option>
          <option value="groom_families">Groom Families</option>
          <option value="guests">Guests</option>
          <option value="moi_cards">Moi Cards</option>
          <option value="moi_transactions">Moi Transactions</option>
          <option value="gifts">Gifts</option>
          <option value="travel">Travel</option>
          <option value="invitations">Invitations</option>
          <option value="collection_executives">Collection Executives</option>
          <option value="finance">Finance</option>
          <option value="users">Users & Roles</option>
          <option value="settings">Settings</option>
        </select>
      </SearchFilterBar>

      <DataTable columns={columns} data={items} loading={loading} pagination={pagination} onPageChange={setPage} />
    </div>
  );
}
