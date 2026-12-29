import React, { useCallback, useEffect, useState } from 'react';
import { Plus, HeartHandshake } from 'lucide-react';
import { giftsApi, weddingsApi } from '../api/modules';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/common/PageControls';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { FormField, inputCls } from '../components/common/FormField';
import { formatINR } from '../utils/formatters';

export function GiftsPage() {
  const { notify } = useToast();
  const [tab, setTab] = useState<'registries' | 'products' | 'vendors' | 'categories'>('registries');
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [contribRegistry, setContribRegistry] = useState<Record<string, unknown> | null>(null);
  const [weddings, setWeddings] = useState<Record<string, unknown>[]>([]);
  const [categories, setCategories] = useState<Record<string, unknown>[]>([]);
  const [vendors, setVendors] = useState<Record<string, unknown>[]>([]);
  const [products, setProducts] = useState<Record<string, unknown>[]>([]);

  const [form, setForm] = useState<Record<string, unknown>>({});
  const [contribForm, setContribForm] = useState({ contributorName: '', amount: 1000, paymentMethod: 'digital_upi', message: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === 'registries') setItems((await giftsApi.registries({ limit: 50 })).items || []);
      else if (tab === 'products') setItems((await giftsApi.products({ limit: 50 })).items || []);
      else if (tab === 'vendors') setItems((await giftsApi.vendors({ limit: 50 })).items || []);
      else setItems((await giftsApi.categories()) || []);
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [tab, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreateModal = async () => {
    setForm({});
    setCreateOpen(true);
    Promise.all([
      weddingsApi.list({ limit: 100 }).catch(() => ({ items: [] })),
      giftsApi.categories().catch(() => []),
      giftsApi.vendors({ limit: 100 }).catch(() => ({ items: [] })),
      giftsApi.products({ limit: 100 }).catch(() => ({ items: [] })),
    ]).then(([w, c, v, p]) => {
      setWeddings(w.items || []);
      setCategories(c || []);
      setVendors(v.items || []);
      setProducts(p.items || []);
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (tab === 'categories') await giftsApi.createCategory(form);
      else if (tab === 'vendors') await giftsApi.createVendor(form);
      else if (tab === 'products') await giftsApi.createProduct(form);
      else await giftsApi.createRegistry(form);
      notify('Created successfully', 'success');
      setCreateOpen(false);
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleAddContrib = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contribRegistry) return;
    try {
      await giftsApi.addContribution(String(contribRegistry._id), contribForm);
      notify('Gift sponsorship contribution recorded', 'success');
      setContribRegistry(null);
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleFulfillment = async (id: string, fulfillmentStatus: string) => {
    try {
      await giftsApi.updateFulfillment(id, { fulfillmentStatus });
      notify(`Fulfillment updated to ${fulfillmentStatus}`, 'success');
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const columnsByTab: Record<string, TableColumn<Record<string, unknown>>[]> = {
    registries: [
      { key: 'registryCode', header: 'Code', render: (r) => <span className="font-semibold">{String(r.registryCode)}</span> },
      { key: 'product', header: 'Gift Item', render: (r) => (r.productId as { name?: string } | null)?.name || '-' },
      { key: 'familySide', header: 'Side', render: (r) => <StatusBadge status={String(r.familySide)} /> },
      {
        key: 'progress',
        header: 'Sponsorship Progress',
        render: (r) => (
          <div className="text-xs">
            <strong>{formatINR(Number(r.confirmedAmount))}</strong> / {formatINR(Number(r.targetAmount))}
          </div>
        ),
      },
      { key: 'fulfillmentStatus', header: 'Status', render: (r) => <StatusBadge status={String(r.fulfillmentStatus)} /> },
      {
        key: 'actions',
        header: 'Actions',
        render: (r) => (
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => setContribRegistry(r)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700 text-xs font-medium hover:bg-brand-100">
              <HeartHandshake className="h-3.5 w-3.5" /> Sponsor
            </button>
            {r.fulfillmentStatus === 'fully_funded' ? (
              <button type="button" onClick={() => handleFulfillment(String(r._id), 'delivered')} className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-medium">
                Mark Delivered
              </button>
            ) : null}
          </div>
        ),
      },
    ],
    products: [
      { key: 'sku', header: 'SKU', render: (r) => <span className="font-semibold">{String(r.sku)}</span> },
      { key: 'name', header: 'Product Name', render: (r) => String(r.name) },
      { key: 'category', header: 'Category', render: (r) => (r.categoryId as { name?: string } | null)?.name || '-' },
      { key: 'vendor', header: 'Vendor', render: (r) => (r.vendorId as { businessName?: string } | null)?.businessName || '-' },
      { key: 'price', header: 'Price', render: (r) => formatINR(Number(r.price)) },
    ],
    vendors: [
      { key: 'vendorCode', header: 'Code', render: (r) => <span className="font-semibold">{String(r.vendorCode)}</span> },
      { key: 'businessName', header: 'Vendor', render: (r) => String(r.businessName) },
      { key: 'vendorType', header: 'Type', render: (r) => String(r.vendorType).replace(/_/g, ' ') },
      { key: 'phone', header: 'Phone', render: (r) => String(r.phone) },
      { key: 'approvalStatus', header: 'Status', render: (r) => <StatusBadge status={String(r.approvalStatus)} /> },
    ],
    categories: [
      { key: 'name', header: 'Category Name', render: (r) => <span className="font-semibold">{String(r.name)}</span> },
      { key: 'slug', header: 'Slug', render: (r) => <code>{String(r.slug)}</code> },
      { key: 'description', header: 'Description', render: (r) => String(r.description || '-') },
    ],
  };

  return (
    <div>
      <PageHeader
        title="Gift Registry Management"
        subtitle="Manage gift categories, vendors, products, family registries, partial/full multi-contributor sponsorship, and fulfillment"
        actions={
          <button type="button" onClick={openCreateModal} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700">
            <Plus className="h-4 w-4" /> Add {tab.slice(0, -1)}
          </button>
        }
      />

      <div className="flex gap-2 mb-4">
        {(['registries', 'products', 'vendors', 'categories'] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`px-4 py-2 rounded-lg text-xs font-semibold capitalize ${tab === t ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
            {t}
          </button>
        ))}
      </div>

      <DataTable columns={columnsByTab[tab]} data={items} loading={loading} />

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title={`Create ${tab}`}>
        <form onSubmit={handleCreate} className="space-y-3">
          {tab === 'categories' ? (
            <>
              <FormField label="Category Name" required><input required className={inputCls} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Electronics / Furniture / Gold Gifts" /></FormField>
              <FormField label="Description"><input className={inputCls} onChange={(e) => setForm({ ...form, description: e.target.value })} /></FormField>
            </>
          ) : tab === 'vendors' ? (
            <>
              <FormField label="Business Name" required><input required className={inputCls} onChange={(e) => setForm({ ...form, businessName: e.target.value })} /></FormField>
              <FormField label="Contact Name" required><input required className={inputCls} onChange={(e) => setForm({ ...form, contactName: e.target.value })} /></FormField>
              <FormField label="Vendor Type">
                <select className={inputCls} onChange={(e) => setForm({ ...form, vendorType: e.target.value })}>
                  <option value="gift_supplier">Gift Supplier</option>
                  <option value="electronics_retailer">Electronics Retailer</option>
                  <option value="furniture_store">Furniture Store</option>
                  <option value="gold_jeweller">Gold Jeweller</option>
                </select>
              </FormField>
              <FormField label="Email" required><input type="email" required className={inputCls} onChange={(e) => setForm({ ...form, email: e.target.value })} /></FormField>
              <FormField label="Phone" required><input required className={inputCls} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></FormField>
            </>
          ) : tab === 'products' ? (
            <>
              <FormField label="Product Name" required><input required className={inputCls} onChange={(e) => setForm({ ...form, name: e.target.value })} /></FormField>
              <FormField label="Category" required>
                <select required className={inputCls} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                  <option value="">Select Category...</option>
                  {categories.map((c) => <option key={String(c._id)} value={String(c._id)}>{String(c.name)}</option>)}
                </select>
              </FormField>
              <FormField label="Vendor" required>
                <select required className={inputCls} onChange={(e) => setForm({ ...form, vendorId: e.target.value })}>
                  <option value="">Select Vendor...</option>
                  {vendors.map((v) => <option key={String(v._id)} value={String(v._id)}>{String(v.businessName)}</option>)}
                </select>
              </FormField>
              <FormField label="Price (INR)" required><input type="number" min={1} required className={inputCls} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} /></FormField>
            </>
          ) : (
            <>
              <FormField label="Wedding" required>
                <select required className={inputCls} onChange={(e) => setForm({ ...form, weddingId: e.target.value })}>
                  <option value="">Select Wedding...</option>
                  {weddings.map((w) => <option key={String(w._id)} value={String(w._id)}>{String(w.weddingCode)} — {String(w.brideName)} & {String(w.groomName)}</option>)}
                </select>
              </FormField>
              <FormField label="Family Side" required>
                <select required className={inputCls} defaultValue="bride" onChange={(e) => setForm({ ...form, familySide: e.target.value })}>
                  <option value="bride">Bride Family Side</option>
                  <option value="groom">Groom Family Side</option>
                </select>
              </FormField>
              <FormField label="Gift Product" required>
                <select required className={inputCls} onChange={(e) => setForm({ ...form, productId: e.target.value })}>
                  <option value="">Select Product...</option>
                  {products.map((p) => <option key={String(p._id)} value={String(p._id)}>{String(p.name)} ({formatINR(Number(p.price))})</option>)}
                </select>
              </FormField>
            </>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium">Save</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(contribRegistry)} onClose={() => setContribRegistry(null)} title="Record Gift Sponsorship Contribution" maxWidthClass="max-w-md">
        <form onSubmit={handleAddContrib} className="space-y-3">
          <FormField label="Contributor Name" required><input required className={inputCls} value={contribForm.contributorName} onChange={(e) => setContribForm({ ...contribForm, contributorName: e.target.value })} /></FormField>
          <FormField label="Amount (INR)" required><input type="number" min={1} required className={inputCls} value={contribForm.amount} onChange={(e) => setContribForm({ ...contribForm, amount: Number(e.target.value) })} /></FormField>
          <FormField label="Payment Method" required><input required className={inputCls} value={contribForm.paymentMethod} onChange={(e) => setContribForm({ ...contribForm, paymentMethod: e.target.value })} /></FormField>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setContribRegistry(null)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium">Confirm Sponsorship</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
