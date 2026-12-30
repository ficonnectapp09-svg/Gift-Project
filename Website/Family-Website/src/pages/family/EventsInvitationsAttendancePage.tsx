import React, { useEffect, useState } from 'react';
import { CheckCircle2, Copy, Link2, Mail, Plus, Search, Share2, ShieldAlert, UserPlus, X } from 'lucide-react';
import { familyApi } from '../../services/familyApi';
import { extractErrorMessage } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '../../components/StateViews';
import { DatePickerField, TimePickerField } from '../../components/DateTimePickers';

export function EventsInvitationsAttendancePage({
  mode,
}: {
  mode: 'events' | 'invitations' | 'attendance';
}) {
  const { showToast } = useToast();
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [analytics, setAnalytics] = useState<Record<string, unknown> | null>(null);
  const [referral, setReferral] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [eventForm, setEventForm] = useState({ title: '', venue: '', eventDate: '', time: '' });
  const [invForm, setInvForm] = useState({
    title: 'Wedding Ceremony Invitation',
    eventMessage: 'We cordially invite you and your family to celebrate with us.',
    accessMode: 'general' as 'general' | 'personalized',
    targetName: '',
    targetUserId: '',
  });
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupMatch, setLookupMatch] = useState<{ _id: string; name: string; giftId: string } | null>(null);
  const [recipients, setRecipients] = useState<Array<Record<string, unknown>>>([]);
  const [recSearch, setRecSearch] = useState('');
  const [recStatusFilter, setRecStatusFilter] = useState('all');
  const [selectedRecIds, setSelectedRecIds] = useState<Set<string>>(new Set());
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkChannel, setBulkChannel] = useState<'whatsapp' | 'sms' | 'email'>('whatsapp');
  const [bulkMessage, setBulkMessage] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [queueItems, setQueueItems] = useState<Array<Record<string, any>>>([]);
  const [queueIndex, setQueueIndex] = useState(0);

  const title =
    mode === 'events'
      ? 'Events & Schedule'
      : mode === 'invitations'
        ? 'Smart Invitations & Referrals'
        : 'Guest Attendance';

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      if (mode === 'events') {
        const res = await familyApi.getEvents();
        setItems(Array.isArray(res) ? res : []);
      } else if (mode === 'invitations') {
        const [invRes, analyticsRes, recRes] = await Promise.all([
          familyApi.getInvitations(),
          familyApi.getInvitationAnalytics().catch(() => null),
          familyApi.getRecipients({ search: recSearch || undefined, status: recStatusFilter !== 'all' ? recStatusFilter : undefined }).catch(() => []),
        ]);
        setItems(Array.isArray(invRes) ? invRes : []);
        setRecipients(Array.isArray(recRes) ? recRes : []);
        if (analyticsRes && typeof analyticsRes === 'object') {
          setAnalytics((analyticsRes as { summary?: Record<string, unknown> }).summary || null);
        }
      } else {
        const res = await familyApi.getAttendance();
        setItems(Array.isArray(res) ? res : []);
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const handleCheckIn = async (guestId: string) => {
    try {
      await familyApi.checkInGuest(guestId);
      showToast('Guest checked in', 'success');
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await familyApi.createEvent(eventForm);
      showToast('Event added', 'success');
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleGenerateReferral = async () => {
    try {
      const ref = await familyApi.generateReferral();
      setReferral(ref as Record<string, unknown>);
      showToast('Your family referral link is ready!', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleLookupUser = async () => {
    const q = lookupQuery.trim();
    if (!q) return;
    try {
      const isGiftId = /^GP-/i.test(q);
      const match = await familyApi.lookupUser(isGiftId ? { giftId: q } : { phone: q });
      if (!match) {
        setLookupMatch(null);
        showToast('No verified user found for that mobile or Gift ID', 'error');
        return;
      }
      setLookupMatch(match);
      setInvForm((f) => ({
        ...f,
        accessMode: 'personalized',
        targetUserId: match._id,
        targetName: match.name,
      }));
      showToast(`Found Gift Project user: ${match.name}`, 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleCreateInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await familyApi.createInvitation(invForm);
      showToast('Smart invitation created', 'success');
      setInviteModalOpen(false);
      setLookupMatch(null);
      setLookupQuery('');
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleRevoke = async (id: string) => {
    try {
      await familyApi.revokeInvitation(id);
      showToast('Invitation revoked', 'success');
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const buildShareUrl = (it: Record<string, unknown>) => {
    const tokenOrSlug = String(it.opaqueToken || it.shareSlug || '');
    const refPart = referral?.referralCode ? `?ref=${String(referral.referralCode)}` : '';
    return tokenOrSlug ? `${window.location.origin}/greet/${tokenOrSlug}${refPart}` : '';
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast('Link copied to clipboard', 'success');
    } catch {
      showToast('Unable to copy link', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="text-sm text-slate-500">
            {mode === 'invitations'
              ? 'Create general or personalized invitations, invite Gift Project users, and track family referrals'
              : 'Family-side schedule, RSVP & check-ins'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {mode === 'events' && (
            <button
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-bride-600 text-white text-sm font-semibold"
            >
              <Plus className="w-4 h-4" /> Add Event
            </button>
          )}
          {mode === 'invitations' && (
            <>
              <button
                onClick={handleGenerateReferral}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-ivory-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold"
              >
                <Link2 className="w-4 h-4" /> My Referral Link
              </button>
              <button
                onClick={() => setInviteModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-bride-600 text-white text-sm font-semibold"
              >
                <UserPlus className="w-4 h-4" /> Create / Invite User
              </button>
            </>
          )}
        </div>
      </div>

      {mode === 'invitations' && analytics && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {[
            ['Imported Contacts', String(analytics.importedContacts || 0)],
            ['Sent / Prepared', String(analytics.preparedCount || analytics.dispatchesSent || 0)],
            ['Delivered', String(analytics.deliveredCount || 0)],
            ['Total Views', String(analytics.totalViews || 0)],
            ['Accepted / Maybe', `${analytics.acceptedInvitations || 0} / ${analytics.maybeInvitations || 0}`],
            ['Linked Gifts', formatCurrency(Number(analytics.confirmedContributionAmount || 0))],
          ].map(([label, val]) => (
            <div key={label} className="rounded-2xl border border-[#E8E7E4] dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-[#64748B]">{label}</p>
              <p className="text-xl font-bold mt-1">{val}</p>
            </div>
          ))}
        </div>
      )}

      {mode === 'invitations' && (
        <div className="rounded-2xl border border-[#E8E7E4] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold">Synced Invitation Recipients ({recipients.length})</h2>
              <p className="text-xs text-[#64748B]">
                Import from Family Mobile App, upload CSV (name,phone,email), or use supported browser contact picker.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E8E7E4] text-xs font-semibold hover:bg-[#FAF9F6]">
                Import CSV
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const txt = await file.text();
                    const lines = txt.split(/\r?\n/).filter(Boolean);
                    const parsed = lines
                      .slice(lines[0]?.toLowerCase().includes('name') ? 1 : 0)
                      .map((l) => {
                        const [displayName, phone, email] = l.split(',').map((s) => s?.trim());
                        return { displayName, phone: phone || undefined, email: email || undefined };
                      })
                      .filter((c) => c.displayName && (c.phone || c.email));
                    if (parsed.length === 0) {
                      showToast('No valid rows found in CSV (expected: name,phone,email)', 'error');
                      return;
                    }
                    const res = await familyApi.importRecipients(parsed);
                    showToast(`Imported ${res.imported} recipient(s), ${res.duplicatesSkipped} duplicate(s) skipped`, 'success');
                    load();
                  }}
                />
              </label>
              {'contacts' in navigator && 'ContactsManager' in window && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const picked = await (navigator as any).contacts.select(['name', 'tel', 'email'], { multiple: true });
                      const mapped = (picked || []).map((c: any) => ({
                        displayName: c.name?.[0] || 'Contact',
                        phone: c.tel?.[0],
                        email: c.email?.[0],
                      }));
                      if (mapped.length) {
                        const res = await familyApi.importRecipients(mapped);
                        showToast(`Imported ${res.imported} recipient(s)`, 'success');
                        load();
                      }
                    } catch {
                      showToast('Browser contact picker cancelled or unsupported', 'error');
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl border border-[#E8E7E4] text-xs font-semibold hover:bg-[#FAF9F6]"
                >
                  Pick Browser Contacts
                </button>
              )}
              {selectedRecIds.size > 0 && (
                <button
                  type="button"
                  onClick={() => setBulkOpen(true)}
                  className="px-4 py-1.5 rounded-xl bg-[#780B2C] text-white text-xs font-semibold"
                >
                  Review &amp; Send ({selectedRecIds.size})
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={recSearch}
              onChange={(e) => setRecSearch(e.target.value)}
              placeholder="Search recipients by name, phone, or email..."
              className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-[#E8E7E4] dark:border-slate-700 bg-transparent text-xs"
            />
            <select
              value={recStatusFilter}
              onChange={(e) => setRecStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#E8E7E4] dark:border-slate-700 bg-transparent text-xs"
            >
              <option value="all">All Statuses</option>
              <option value="not_sent">Not Sent</option>
              <option value="share_initiated">Share Initiated</option>
              <option value="provider_accepted">Sent / Provider Accepted</option>
              <option value="failed">Failed</option>
              <option value="accepted">RSVP: Accepted</option>
              <option value="maybe">RSVP: Maybe</option>
              <option value="declined">RSVP: Declined</option>
            </select>
            <button type="button" onClick={load} className="px-3 py-2 rounded-xl border border-[#E8E7E4] text-xs font-semibold">
              Filter
            </button>
          </div>

          {recipients.length === 0 ? (
            <p className="text-xs text-[#64748B] py-4 text-center">
              No imported recipients yet. Import selected contacts from the Family Mobile App or upload a CSV.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E8E7E4] text-[#64748B]">
                    <th className="py-2 pr-2">
                      <input
                        type="checkbox"
                        checked={recipients.length > 0 && selectedRecIds.size === recipients.length}
                        onChange={(e) =>
                          setSelectedRecIds(e.target.checked ? new Set(recipients.map((r) => String(r._id))) : new Set())
                        }
                      />
                    </th>
                    <th className="py-2">Recipient</th>
                    <th className="py-2">Contact</th>
                    <th className="py-2">Delivery</th>
                    <th className="py-2">RSVP</th>
                    <th className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E7E4]">
                  {recipients.map((r) => {
                    const id = String(r._id);
                    return (
                      <tr key={id}>
                        <td className="py-2 pr-2">
                          <input
                            type="checkbox"
                            checked={selectedRecIds.has(id)}
                            onChange={() =>
                              setSelectedRecIds((prev) => {
                                const next = new Set(prev);
                                if (next.has(id)) next.delete(id);
                                else next.add(id);
                                return next;
                              })
                            }
                          />
                        </td>
                        <td className="py-2 font-semibold">{String(r.displayName)}</td>
                        <td className="py-2 text-[#64748B]">{String(r.phone || r.email || '—')}</td>
                        <td className="py-2">
                          <StatusBadge status={String(r.deliveryStatus || 'not_sent')} />
                        </td>
                        <td className="py-2">
                          <StatusBadge status={String(r.rsvpStatus || 'pending')} />
                        </td>
                        <td className="py-2 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => copyText(String(r.invitationUrl || ''))}
                            className="text-[#780B2C] font-semibold hover:underline"
                          >
                            Copy Link
                          </button>
                          {r.deliveryStatus === 'failed' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await familyApi.resendRecipient(id, { channel: (r.lastChannel as string) || 'sms' });
                                showToast('Retry submitted', 'success');
                                load();
                              }}
                              className="text-[#075A46] font-semibold hover:underline"
                            >
                              Resend
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={async () => {
                              await familyApi.deleteRecipient(id);
                              showToast('Recipient removed', 'success');
                              load();
                            }}
                            className="text-rose-600 font-semibold hover:underline"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {bulkOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E8E7E4] w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">
                {queueItems.length > 0
                  ? `${bulkChannel.toUpperCase()} Sending Queue (${queueIndex + 1} of ${queueItems.length})`
                  : `Bulk Invitation Review (${selectedRecIds.size} recipients)`}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setBulkOpen(false);
                  setQueueItems([]);
                  setQueueIndex(0);
                  load();
                }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {queueItems.length > 0 ? (
              (() => {
                const current = queueItems[queueIndex];
                if (!current) return null;
                const digits = current.whatsappDigits || String(current.phone || '').replace(/\D/g, '');
                const waHref = `https://wa.me/${digits}?text=${encodeURIComponent(String(current.message || ''))}`;
                return (
                  <div className="space-y-3">
                    <div className="rounded-xl bg-[#FAF9F6] dark:bg-slate-800 border border-[#E8E7E4] dark:border-slate-700 p-3">
                      <p className="text-sm font-bold">{current.displayName}</p>
                      <p className="text-xs text-[#64748B]">{current.phone || current.email}</p>
                    </div>
                    <textarea
                      readOnly
                      rows={7}
                      value={String(current.message || '')}
                      className="w-full px-3 py-2 rounded-xl border border-[#E8E7E4] dark:border-slate-700 bg-transparent text-xs"
                    />
                    <div className="flex flex-wrap gap-2">
                      {bulkChannel === 'whatsapp' && digits ? (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => {
                            familyApi
                              .confirmRecipientShareStatus(String(current.recipientId), {
                                deliveryStatus: 'share_initiated',
                                channel: 'whatsapp',
                              })
                              .catch(() => {});
                          }}
                          className="flex-1 text-center py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          Open WhatsApp Chat
                        </a>
                      ) : bulkChannel === 'email' && current.email ? (
                        <a
                          href={`mailto:${encodeURIComponent(String(current.email))}?subject=${encodeURIComponent(String(current.subject || 'Event Invitation'))}&body=${encodeURIComponent(String(current.message || ''))}`}
                          className="flex-1 text-center py-2.5 px-3 rounded-xl bg-[#780B2C] text-white text-xs font-semibold"
                        >
                          Open Email Client
                        </a>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => copyText(String(current.message || ''))}
                        className="px-3 py-2.5 rounded-xl border border-[#E8E7E4] text-xs font-semibold"
                      >
                        Copy Invitation
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await familyApi
                            .confirmRecipientShareStatus(String(current.recipientId), {
                              deliveryStatus: 'owner_confirmed_sent',
                              channel: bulkChannel,
                            })
                            .catch(() => {});
                          if (queueIndex + 1 < queueItems.length) {
                            setQueueIndex((i) => i + 1);
                          } else {
                            setQueueItems([]);
                            setQueueIndex(0);
                            setBulkOpen(false);
                            setSelectedRecIds(new Set());
                            showToast('Completed invitation sending queue', 'success');
                            load();
                          }
                        }}
                        className="flex-1 py-2.5 rounded-xl bg-[#075A46] text-white text-xs font-semibold"
                      >
                        {queueIndex + 1 < queueItems.length ? 'Mark Sent & Next' : 'Mark Sent & Finish'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (queueIndex + 1 < queueItems.length) {
                            setQueueIndex((i) => i + 1);
                          } else {
                            setQueueItems([]);
                            setQueueIndex(0);
                            setBulkOpen(false);
                            load();
                          }
                        }}
                        className="px-4 py-2.5 rounded-xl border border-[#E8E7E4] text-xs font-semibold"
                      >
                        Skip
                      </button>
                    </div>
                  </div>
                );
              })()
            ) : (
              <>
                <div className="flex gap-2">
                  {(['whatsapp', 'sms', 'email'] as const).map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setBulkChannel(ch)}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold uppercase border ${
                        bulkChannel === ch ? 'bg-[#780B2C] text-white border-[#780B2C]' : 'border-[#E8E7E4]'
                      }`}
                    >
                      {ch}
                    </button>
                  ))}
                </div>
                {(() => {
                  const selList = recipients.filter((r) => selectedRecIds.has(String(r._id)));
                  const missing = selList.filter((r) => (bulkChannel === 'email' ? !r.email : !r.phone));
                  return missing.length > 0 ? (
                    <p className="text-xs text-amber-700 bg-amber-50 p-2.5 rounded-xl">
                      {missing.length} selected recipient(s) do not have a {bulkChannel === 'email' ? 'valid email' : 'phone number'} and will be skipped/marked failed.
                    </p>
                  ) : null;
                })()}
                <div>
                  <label className="text-xs font-semibold text-[#64748B]">Message Template Preview (optional override; supports {'{{name}}'} &amp; {'{{link}}'})</label>
                  <textarea
                    rows={4}
                    value={bulkMessage}
                    onChange={(e) => setBulkMessage(e.target.value)}
                    placeholder="Leave blank to use dynamic event greeting + personal invitation link."
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-[#E8E7E4] dark:border-slate-700 bg-transparent text-xs"
                  />
                </div>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={async () => {
                    setBulkBusy(true);
                    try {
                      const res = await familyApi.bulkSendRecipients({
                        recipientIds: Array.from(selectedRecIds),
                        channel: bulkChannel,
                        mode: bulkChannel === 'whatsapp' ? 'composer' : 'provider',
                        customMessage: bulkMessage.trim() || undefined,
                      });
                      const results = Array.isArray(res.results) ? res.results : [];
                      if (bulkChannel === 'whatsapp') {
                        const ready = results.filter((x: any) => x.message && x.status !== 'failed' && x.status !== 'skipped_already_sent');
                        const failed = results.filter((x: any) => x.status === 'failed');
                        if (failed.length > 0) {
                          showToast(`${failed.length} recipient(s) skipped due to missing mobile number`, 'error');
                        }
                        if (ready.length > 0) {
                          setQueueItems(ready);
                          setQueueIndex(0);
                          load();
                          return;
                        }
                        showToast('No eligible recipients with a valid WhatsApp number', 'error');
                        load();
                        return;
                      }
                      const emailComposerFallback =
                        bulkChannel === 'email'
                          ? results.filter((x: any) => x.status === 'failed' && x.email && x.message)
                          : [];
                      if (emailComposerFallback.length > 0 && res.acceptedCount === 0) {
                        showToast('SMTP is not configured on the server; opening Email client fallback queue.', 'error');
                        setQueueItems(emailComposerFallback);
                        setQueueIndex(0);
                        load();
                        return;
                      }
                      showToast(`Processed ${res.totalProcessed}: ${res.acceptedCount} accepted, ${res.failedCount} failed`, res.failedCount > 0 ? 'error' : 'success');
                      setBulkOpen(false);
                      setSelectedRecIds(new Set());
                      load();
                    } catch (err) {
                      showToast(extractErrorMessage(err), 'error');
                    } finally {
                      setBulkBusy(false);
                    }
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#780B2C] text-white text-sm font-semibold disabled:opacity-60"
                >
                  {bulkBusy ? 'Preparing...' : bulkChannel === 'whatsapp' ? 'Start WhatsApp Queue' : `Confirm & Send via ${bulkChannel.toUpperCase()}`}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {mode === 'invitations' && referral && (
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50/70 dark:bg-emerald-950/20 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
              Your Family Referral Code: {String(referral.referralCode)}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 truncate">{String(referral.targetUrl)}</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => copyText(String(referral.targetUrl))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
            >
              <Copy className="w-3.5 h-3.5" /> Copy
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`You are cordially invited! ${String(referral.targetUrl)}`)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
            >
              <Share2 className="w-3.5 h-3.5" /> WhatsApp
            </a>
          </div>
        </div>
      )}

      {error && <ErrorState message={error} onRetry={load} />}
      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : items.length === 0 ? (
        <EmptyState title={`No ${mode} records yet`} />
      ) : (
        <div className="rounded-2xl border border-ivory-300 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-ivory-100 dark:bg-slate-800/60 text-xs text-slate-500">
              <tr>
                <th className="text-left px-4 py-3">Name / Title</th>
                <th className="text-left px-4 py-3">Details</th>
                <th className="text-left px-4 py-3">Date</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-right px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200 dark:divide-slate-800">
              {items.map((it, idx) => {
                const id = String(it.id || it._id || idx);
                const shareUrl = buildShareUrl(it);
                return (
                  <tr key={id}>
                    <td className="px-4 py-3 font-semibold">
                      {String(it.guestName || it.title || 'Record')}
                      {it.targetName ? <span className="block text-xs text-slate-500">To: {String(it.targetName)}</span> : null}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {mode === 'events'
                        ? String(it.venue || 'Venue TBD')
                        : mode === 'invitations'
                          ? `${String(it.accessMode || 'general').toUpperCase()} • Views: ${String(it.viewCount || 0)}`
                          : `Attendees: ${String(it.attendeeCount || 1)}`}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDate(String(it.eventDate || it.createdAt || it.updatedAt || ''))}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={String(it.attendanceStatus || it.rsvpStatus || it.status || 'active')} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {mode === 'attendance' && it.attendanceStatus !== 'attended' && (
                        <button
                          onClick={() => handleCheckIn(String(it.guestId || id))}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Check In
                        </button>
                      )}
                      {mode === 'invitations' && it.status !== 'revoked' && (
                        <div className="inline-flex items-center gap-3">
                          {shareUrl && (
                            <>
                              <button
                                onClick={() => copyText(shareUrl)}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:underline"
                              >
                                <Copy className="w-3.5 h-3.5" /> Copy
                              </button>
                              <a
                                href={`https://wa.me/?text=${encodeURIComponent(`You are cordially invited! ${shareUrl}`)}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline"
                              >
                                <Share2 className="w-3.5 h-3.5" /> WhatsApp
                              </a>
                              <a
                                href={`mailto:?subject=${encodeURIComponent(String(it.title || 'Event Invitation'))}&body=${encodeURIComponent(shareUrl)}`}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                              >
                                <Mail className="w-3.5 h-3.5" /> Email
                              </a>
                            </>
                          )}
                          <button
                            onClick={() => handleRevoke(id)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" /> Revoke
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">Add Event</h2>
              <button onClick={() => setModalOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleAddEvent} className="space-y-3">
              <input
                required
                placeholder="Event Title *"
                value={eventForm.title}
                onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
              />
              <input
                placeholder="Venue"
                value={eventForm.venue}
                onChange={(e) => setEventForm({ ...eventForm, venue: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
              />
              <DatePickerField
                label="Event Date"
                value={eventForm.eventDate}
                onChange={(v) => setEventForm({ ...eventForm, eventDate: v })}
              />
              <TimePickerField
                label="Event Time"
                value={eventForm.time}
                onChange={(v) => setEventForm({ ...eventForm, time: v })}
              />
              <button className="w-full py-2.5 rounded-xl bg-bride-600 text-white text-sm font-semibold">
                Save Event
              </button>
            </form>
          </div>
        </div>
      )}

      {inviteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-5 sm:p-6 shadow-xl space-y-4 my-auto max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base sm:text-lg font-bold min-w-0 truncate">Create Smart Invitation</h2>
              <button onClick={() => setInviteModalOpen(false)} className="shrink-0 p-1"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-2 rounded-xl bg-ivory-50 dark:bg-slate-800 p-3 border border-ivory-200 dark:border-slate-700">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Invite Existing Gift Project User (Optional exact match)
              </p>
              <div className="flex gap-2">
                <input
                  placeholder="Verified mobile or GP-XXXX Gift ID"
                  value={lookupQuery}
                  onChange={(e) => setLookupQuery(e.target.value)}
                  className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-ivory-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs"
                />
                <button
                  type="button"
                  onClick={handleLookupUser}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-slate-800 text-white text-xs font-semibold shrink-0"
                >
                  <Search className="w-3.5 h-3.5" /> Find
                </button>
              </div>
              {lookupMatch && (
                <p className="text-xs font-semibold text-emerald-600">
                  Selected: {lookupMatch.name} ({lookupMatch.giftId})
                </p>
              )}
            </div>
            <form onSubmit={handleCreateInvitation} className="space-y-3">
              <select
                value={invForm.accessMode}
                onChange={(e) => setInvForm({ ...invForm, accessMode: e.target.value as 'general' | 'personalized' })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
              >
                <option value="general">General Shareable Invitation</option>
                <option value="personalized">Personalized Opaque Invitation</option>
              </select>
              <input
                required
                placeholder="Invitation Title *"
                value={invForm.title}
                onChange={(e) => setInvForm({ ...invForm, title: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
              />
              {invForm.accessMode === 'personalized' && (
                <input
                  placeholder="Recipient Name"
                  value={invForm.targetName}
                  onChange={(e) => setInvForm({ ...invForm, targetName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
                />
              )}
              <textarea
                rows={3}
                placeholder="Family Greeting Message"
                value={invForm.eventMessage}
                onChange={(e) => setInvForm({ ...invForm, eventMessage: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
              />
              <button className="w-full py-2.5 rounded-xl bg-bride-600 text-white text-sm font-semibold">
                Create &amp; Notify
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
