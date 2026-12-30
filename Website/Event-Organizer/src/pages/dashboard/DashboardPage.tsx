import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DateRangePicker } from '../../components/common/DateTimePickers';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  Clock,
  Filter,
  HeartHandshake,
  Landmark,
  MapPin,
  RefreshCw,
  TrendingUp,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import { organizerApi } from '../../services/organizerApi';
import { extractErrorMessage } from '../../services/apiClient';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { LoadingSpinner, ErrorState } from '../../components/common/FeedbackStates';
import { StatusBadge } from '../../components/common/StatusBadge';

const PIE_COLORS = ['#f59e0b', '#3b82f6', '#10b981', '#cc6a47', '#ef4444'];

export function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [weddingsList, setWeddingsList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    referralStatus: 'all',
    weddingStatus: 'all',
    commissionStatus: 'all',
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const cleanParams: Record<string, string> = {};
      Object.entries(filters).forEach(([k, v]) => {
        if (v && v !== 'all') cleanParams[k] = v;
      });
      const [res, wRes] = await Promise.all([
        organizerApi.getDashboard(cleanParams),
        organizerApi.listWeddings({ limit: 8, page: 1 }).catch(() => ({ items: [] })),
      ]);
      setData(res);
      setWeddingsList(wRes?.items || []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (loading && !data) return <LoadingSpinner label="Loading organizer dashboard..." />;
  if (error && !data) return <ErrorState message={error} onRetry={loadDashboard} />;

  const kpis = data?.kpis || {};
  const monthlySeries = data?.charts?.monthlySeries || [];
  const onboardingStatus = data?.charts?.onboardingStatusBreakdown || [];
  const recent = data?.recentActivity || {};
  const featured = weddingsList[0] || null;
  const featuredTitle = featured
    ? featured.brideName && featured.groomName
      ? `${featured.brideName} & ${featured.groomName}`
      : featured.honoreeName || featured.eventName || 'Celebration Event'
    : '';
  const featuredPhoto = featured?.eventPhotos?.[0] || featured?.dynamicProfile?.couplePhoto || featured?.dynamicProfile?.honoreePhoto || null;

  const kpiCards = [
    { label: 'Total Referrals', value: kpis.totalReferrals ?? 0, icon: Users, color: 'text-slate-700 bg-slate-100' },
    { label: 'Pending Referrals', value: kpis.pendingReferrals ?? 0, icon: Clock, color: 'text-amber-700 bg-amber-50' },
    { label: 'Approved Referrals', value: kpis.approvedReferrals ?? 0, icon: CheckCircle2, color: 'text-emerald-700 bg-emerald-50' },
    { label: 'Rejected Referrals', value: kpis.rejectedReferrals ?? 0, icon: XCircle, color: 'text-rose-700 bg-rose-50' },
    { label: 'Families Onboarded', value: kpis.totalFamiliesOnboarded ?? 0, icon: Users, color: 'text-indigo-700 bg-indigo-50' },
    { label: 'Weddings Referred', value: kpis.totalWeddingsReferred ?? 0, icon: HeartHandshake, color: 'text-brand-700 bg-brand-50' },
    { label: 'Active Weddings', value: kpis.activeWeddings ?? 0, icon: HeartHandshake, color: 'text-sky-700 bg-sky-50' },
    { label: 'Completed Weddings', value: kpis.completedWeddings ?? 0, icon: CheckCircle2, color: 'text-teal-700 bg-teal-50' },
    { label: 'Eligible Commission', value: formatCurrency(kpis.eligibleCommission), icon: Wallet, color: 'text-teal-700 bg-teal-50' },
    { label: 'Pending Commission', value: formatCurrency(kpis.pendingCommission), icon: Clock, color: 'text-amber-700 bg-amber-50' },
    { label: 'Approved Commission', value: formatCurrency(kpis.approvedCommission), icon: TrendingUp, color: 'text-emerald-700 bg-emerald-50' },
    { label: 'Paid Commission', value: formatCurrency(kpis.paidCommission), icon: CheckCircle2, color: 'text-emerald-800 bg-emerald-100' },
    { label: 'Pending Settlements', value: formatCurrency(kpis.pendingSettlements), icon: Landmark, color: 'text-brand-700 bg-brand-50' },
    { label: 'Conversion Rate', value: `${kpis.conversionRate ?? 0}%`, icon: TrendingUp, color: 'text-indigo-700 bg-indigo-50' },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header matching reference */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#780B2C]">EVENT ORGANIZER</p>
          <h1 className="text-[28px] leading-tight font-bold tracking-tight text-[#17171C]">Events workspace</h1>
          <p className="text-sm text-[#64748B] mt-0.5">Create, manage and track your celebration events.</p>
        </div>
        <Link
          to="/weddings"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#780B2C] hover:bg-[#650824] text-white text-sm font-semibold shadow-sm shrink-0"
        >
          <CalendarPlus className="w-4 h-4" />
          Register event
        </Link>
      </div>

      {/* Main Featured Event Card */}
      {featured ? (
        <div className="rounded-2xl bg-white border border-[#E8E7E4] overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.03)] grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-6 bg-[#FAF1DC]/50 min-h-[220px] flex items-center justify-center overflow-hidden">
            {featuredPhoto ? (
              <img src={featuredPhoto} alt={featuredTitle} className="w-full h-full max-h-[280px] object-cover" />
            ) : (
              <div className="flex flex-col items-center justify-center p-8 text-center gap-2">
                <div className="w-16 h-16 rounded-full bg-[#F6E4E8] text-[#780B2C] flex items-center justify-center">
                  <HeartHandshake className="w-8 h-8" />
                </div>
                <span className="text-xs font-semibold text-[#64748B]">{featured.eventName || 'Celebration'}</span>
              </div>
            )}
          </div>
          <div className="lg:col-span-6 p-6 flex flex-col justify-center space-y-3 bg-[#FAF9F6]/60">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#C9952A]">
                {featured.eventName || 'Celebration Event'}
              </span>
              <StatusBadge status={featured.status || 'upcoming'} />
            </div>
            <h2 className="text-2xl font-bold text-[#17171C]">{featuredTitle}</h2>
            <div className="space-y-2 text-sm text-[#64748B]">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#780B2C]" />
                <span>{formatDate(featured.weddingDate)}</span>
              </div>
              {featured.weddingTime ? (
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#780B2C]" />
                  <span>{featured.weddingTime}</span>
                </div>
              ) : null}
              {featured.venue ? (
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#780B2C]" />
                  <span>{featured.venue}{featured.district ? `, ${featured.district}` : ''}</span>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {/* 4 Pastel KPI Cards matching reference */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#F6E4E8] border border-[#E8E7E4] p-4">
          <HeartHandshake className="w-5 h-5 text-[#780B2C] mb-2" />
          <p className="text-2xl font-bold text-[#17171C]">{kpis.totalWeddingsReferred ?? 0}</p>
          <p className="text-xs font-medium text-[#64748B]">Total Events</p>
        </div>
        <div className="rounded-2xl bg-[#E2F3EB] border border-[#E8E7E4] p-4">
          <Clock className="w-5 h-5 text-[#075A46] mb-2" />
          <p className="text-2xl font-bold text-[#17171C]">{kpis.activeWeddings ?? 0}</p>
          <p className="text-xs font-medium text-[#64748B]">Upcoming</p>
        </div>
        <div className="rounded-2xl bg-[#FAF1DC] border border-[#E8E7E4] p-4">
          <CheckCircle2 className="w-5 h-5 text-[#C9952A] mb-2" />
          <p className="text-2xl font-bold text-[#17171C]">{kpis.completedWeddings ?? 0}</p>
          <p className="text-xs font-medium text-[#64748B]">Completed</p>
        </div>
        <div className="rounded-2xl bg-[#EEE9F6] border border-[#E8E7E4] p-4">
          <Users className="w-5 h-5 text-[#5B21B6] mb-2" />
          <p className="text-2xl font-bold text-[#17171C]">{kpis.totalReferrals ?? 0}</p>
          <p className="text-xs font-medium text-[#64748B]">Total Referrals</p>
        </div>
      </div>

      {/* Lower Reference Section: Upcoming Events Table + Event Participants */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E8E7E4] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-semibold text-[#17171C]">Upcoming events</h3>
            <Link to="/weddings" className="text-xs font-semibold text-[#780B2C] hover:underline">
              View all
            </Link>
          </div>
          {weddingsList.length === 0 ? (
            <p className="text-xs text-[#64748B] py-8 text-center">No upcoming events assigned yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E8E7E4] text-[#64748B]">
                    <th className="pb-2 font-semibold">Event</th>
                    <th className="pb-2 font-semibold">Date &amp; Time</th>
                    <th className="pb-2 font-semibold">Venue</th>
                    <th className="pb-2 font-semibold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E7E4]">
                  {weddingsList.slice(0, 5).map((w) => {
                    const name = w.brideName && w.groomName ? `${w.brideName} & ${w.groomName}` : w.honoreeName || w.eventName;
                    return (
                      <tr key={w._id} className="hover:bg-[#FAF9F6]">
                        <td className="py-2.5 font-semibold text-[#17171C]">{name}</td>
                        <td className="py-2.5 text-[#64748B]">
                          {formatDate(w.weddingDate)}{w.weddingTime ? `, ${w.weddingTime}` : ''}
                        </td>
                        <td className="py-2.5 text-[#64748B]">{w.venue || '—'}</td>
                        <td className="py-2.5 text-right"><StatusBadge status={w.status || 'upcoming'} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E8E7E4] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <h3 className="text-base font-semibold text-[#17171C] mb-3">Event participants</h3>
          {weddingsList.length === 0 ? (
            <p className="text-xs text-[#64748B] py-8 text-center">No participants to display.</p>
          ) : (
            <div className="space-y-3">
              {weddingsList.slice(0, 4).map((w) => {
                const name = w.brideName && w.groomName ? `${w.brideName} & ${w.groomName}` : w.honoreeName || w.eventName;
                const photo = w.eventPhotos?.[0] || w.dynamicProfile?.couplePhoto || w.dynamicProfile?.honoreePhoto || null;
                return (
                  <Link
                    key={w._id}
                    to="/weddings"
                    className="flex items-center gap-3 p-2.5 rounded-xl border border-[#E8E7E4] hover:bg-[#FAF9F6] transition"
                  >
                    {photo ? (
                      <img src={photo} alt={name} className="w-11 h-11 rounded-xl object-cover shrink-0" />
                    ) : (
                      <div className="w-11 h-11 rounded-xl bg-[#F6E4E8] text-[#780B2C] flex items-center justify-center shrink-0">
                        <HeartHandshake className="w-5 h-5" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#17171C] truncate">{name}</p>
                      <p className="text-xs text-[#64748B] truncate">
                        {w.eventName || 'Celebration'} • {formatDate(w.weddingDate)}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#64748B] shrink-0" />
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mr-2">
            <Filter className="w-4 h-4 text-brand-600" />
            <span>Filters</span>
          </div>
          <DateRangePicker
            startDate={filters.startDate}
            endDate={filters.endDate}
            onChangeStart={(v) => setFilters((f) => ({ ...f, startDate: v }))}
            onChangeEnd={(v) => setFilters((f) => ({ ...f, endDate: v }))}
          />
          <select
            value={filters.referralStatus}
            onChange={(e) => setFilters((f) => ({ ...f, referralStatus: e.target.value }))}
            className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs"
          >
            <option value="all">All Referral Statuses</option>
            <option value="registered">Registered</option>
            <option value="wedding_created">Wedding Created</option>
            <option value="wedding_approved">Wedding Approved</option>
            <option value="qualified">Qualified</option>
            <option value="rejected">Rejected</option>
          </select>
          <select
            value={filters.weddingStatus}
            onChange={(e) => setFilters((f) => ({ ...f, weddingStatus: e.target.value }))}
            className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs"
          >
            <option value="all">All Wedding Statuses</option>
            <option value="pending_approval">Pending Approval</option>
            <option value="approved">Approved</option>
            <option value="upcoming">Upcoming</option>
            <option value="ongoing">Ongoing</option>
            <option value="completed">Completed</option>
          </select>
          <select
            value={filters.commissionStatus}
            onChange={(e) => setFilters((f) => ({ ...f, commissionStatus: e.target.value }))}
            className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs"
          >
            <option value="all">All Commission Statuses</option>
            <option value="pending">Pending</option>
            <option value="eligible">Eligible</option>
            <option value="approved">Approved</option>
            <option value="ineligible">Ineligible</option>
          </select>
          <button
            onClick={() => void loadDashboard()}
            className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{card.label}</span>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${card.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className="text-xl font-bold text-slate-900 mt-2">{card.value}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Monthly Referral Performance</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="referrals" name="Total Referrals" fill="#cc6a47" radius={[6, 6, 0, 0]} />
                <Bar dataKey="qualified" name="Qualified" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Wedding Registration Trends</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="weddings" name="Weddings" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Commission Earnings Over Time</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="commission" name="Commission (₹)" stroke="#10b981" fill="#d1fae5" strokeWidth={2} />
                <Area type="monotone" dataKey="settled" name="Settled (₹)" stroke="#b65031" fill="#f9ebe5" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Family Onboarding Status</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={onboardingStatus} dataKey="count" nameKey="stage" cx="50%" cy="50%" outerRadius={72}>
                  {onboardingStatus.map((_: unknown, idx: number) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Latest Referrals & Wedding Updates</h3>
          {(recent.latestReferrals || []).length === 0 ? (
            <p className="text-xs text-slate-500 py-4">No referrals recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recent.latestReferrals.map((r: any) => (
                <div key={r._id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{r.referredContactName || r.referredEmail || 'Family Referral'}</p>
                    <p className="text-xs text-slate-500">{formatDate(r.createdAt)}</p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Recent Commission & Settlement Updates</h3>
          {(recent.latestCommissions || []).length === 0 && (recent.latestSettlements || []).length === 0 ? (
            <p className="text-xs text-slate-500 py-4">No commission or settlement activity yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {(recent.latestCommissions || []).map((c: any) => (
                <div key={c._id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {c.commissionCode} — {formatCurrency(c.calculatedAmount)}
                    </p>
                    <p className="text-xs text-slate-500">{c.weddingId?.weddingCode || 'Wedding'}</p>
                  </div>
                  <StatusBadge status={c.eligibilityStatus} />
                </div>
              ))}
              {(recent.latestSettlements || []).map((s: any) => (
                <div key={s._id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      Settlement {s.requestCode} — {formatCurrency(s.netPayableAmount)}
                    </p>
                    <p className="text-xs text-slate-500">{formatDate(s.createdAt)}</p>
                  </div>
                  <StatusBadge status={s.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
