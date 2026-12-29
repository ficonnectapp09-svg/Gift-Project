import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DateRangePicker } from '../components/common/DateTimePickers';
import {
  ResponsiveContainer,
  ComposedChart,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  HeartHandshake,
  CalendarClock,
  CheckCircle2,
  Clock,
  Users,
  Briefcase,
  UserCheck,
  CreditCard,
  IndianRupee,
  Banknote,
  Gift,
  Plane,
  ShieldCheck,
  Landmark,
  TrendingUp,
  Award,
  RotateCcw,
} from 'lucide-react';
import { dashboardApi, weddingsApi } from '../api/modules';
import { extractErrorMessage } from '../api/client';
import { DashboardSummary } from '../types';
import { formatDate, formatINR } from '../utils/formatters';
import { PageHeader, StatCard } from '../components/common/PageControls';
import { StatusBadge } from '../components/common/StatusBadge';
import { LoadingSpinner } from '../components/common/FeedbackStates';
import { useToast } from '../context/ToastContext';

const PIE_COLORS = ['#780B2C', '#075A46', '#C9952A', '#5B21B6', '#0284C7', '#BE185D'];

function ChartPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-[#E8E7E4] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <h3 className="text-base font-semibold text-[#17171C] mb-3">{title}</h3>
      <div className="h-64 w-full">{children}</div>
    </div>
  );
}

export function DashboardPage() {
  const { notify } = useToast();
  const [filters, setFilters] = useState({ startDate: '', endDate: '', status: 'all' });
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [recentWeddings, setRecentWeddings] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [res, wRes] = await Promise.all([
        dashboardApi.summary({
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
          status: filters.status !== 'all' ? filters.status : undefined,
        }),
        weddingsApi.list({ limit: 5, page: 1 }).catch(() => ({ items: [] })),
      ]);
      setData(res);
      setRecentWeddings((wRes as { items?: Record<string, unknown>[] })?.items || []);
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, notify]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  return (
    <div>
      <PageHeader
        overline="SUPER ADMIN"
        title="Platform overview"
        subtitle="Manage organizers, events, families and gifts across the platform."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <DateRangePicker
              startDate={filters.startDate}
              endDate={filters.endDate}
              onChangeStart={(v) => setFilters((p) => ({ ...p, startDate: v }))}
              onChangeEnd={(v) => setFilters((p) => ({ ...p, endDate: v }))}
            />
            <select
              aria-label="Wedding status filter"
              value={filters.status}
              onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="all">All Wedding Statuses</option>
              <option value="pending_approval">Pending Approval</option>
              <option value="approved">Approved</option>
              <option value="upcoming">Upcoming</option>
              <option value="completed">Completed</option>
            </select>
            <button
              type="button"
              onClick={() => setFilters({ startDate: '', endDate: '', status: 'all' })}
              className="px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg bg-white hover:bg-slate-50"
            >
              Reset
            </button>
          </div>
        }
      />

      {loading || !data ? (
        <LoadingSpinner label="Aggregating live platform metrics..." />
      ) : (
        <>
          {/* Primary 4 Pastel KPI Cards matching reference */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Link to="/weddings" className="block">
              <StatCard label="Total Events" value={data.kpis.totalWeddings} icon={<HeartHandshake className="h-5 w-5" />} tone="rose" />
            </Link>
            <Link to="/bride-families" className="block">
              <StatCard label="Total Families" value={data.kpis.totalFamilies} icon={<Users className="h-5 w-5" />} tone="mint" />
            </Link>
            <Link to="/gifts" className="block">
              <StatCard label="Total Gifts" value={formatINR((data.kpis.giftContributions || 0) + (data.kpis.totalDigitalMoi || 0) + (data.kpis.totalCashMoiRecorded || 0))} icon={<Gift className="h-5 w-5" />} tone="gold" />
            </Link>
            <Link to="/users" className="block">
              <StatCard label="Total Users" value={data.kpis.totalGuests + data.kpis.totalOrganizers} icon={<UserCheck className="h-5 w-5" />} tone="lavender" />
            </Link>
          </div>

          {/* Second Row: Event Activity (Maroon Line + Emerald Bars) & Recent Registrations */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
            <ChartPanel title="Event activity">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={data.charts.weddingRegistrationTrends || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8E7E4" />
                  <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="weddings" name="Events Completed" fill="#075A46" radius={[4, 4, 0, 0]} barSize={22} />
                  <Line type="monotone" dataKey="weddings" name="Events Created" stroke="#780B2C" strokeWidth={2.5} dot={{ r: 4, fill: '#780B2C' }} />
                </ComposedChart>
              </ResponsiveContainer>
            </ChartPanel>

            <div className="bg-white rounded-2xl border border-[#E8E7E4] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-semibold text-[#17171C]">Recent registrations</h3>
                <Link to="/weddings" className="text-xs font-semibold text-[#780B2C] hover:underline">
                  View all
                </Link>
              </div>
              {recentWeddings.length === 0 ? (
                <p className="text-xs text-[#64748B] py-10 text-center">No recent event registrations found.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E8E7E4] text-[#64748B]">
                        <th className="pb-2 font-semibold">Event</th>
                        <th className="pb-2 font-semibold">Family</th>
                        <th className="pb-2 font-semibold">Registered On</th>
                        <th className="pb-2 font-semibold text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8E7E4]">
                      {recentWeddings.map((w) => {
                        const title =
                          w.brideName && w.groomName
                            ? `${w.brideName} & ${w.groomName}`
                            : String(w.honoreeName || w.eventName || w.weddingCode || 'Event');
                        return (
                          <tr key={String(w._id)} className="hover:bg-[#FAF9F6]">
                            <td className="py-2.5 font-semibold text-[#17171C]">
                              <Link to={`/weddings/${w._id}`} className="hover:text-[#780B2C]">{title}</Link>
                            </td>
                            <td className="py-2.5 text-[#64748B]">{String(w.eventName || 'Celebration')}</td>
                            <td className="py-2.5 text-[#64748B]">{formatDate(String(w.createdAt || w.weddingDate || ''))}</td>
                            <td className="py-2.5 text-right">
                              <StatusBadge status={String(w.status || 'pending')} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4 mb-6">
            <StatCard label="Total Weddings" value={data.kpis.totalWeddings} icon={<HeartHandshake className="h-5 w-5" />} tone="brand" />
            <StatCard label="Upcoming Weddings" value={data.kpis.upcomingWeddings} icon={<CalendarClock className="h-5 w-5" />} tone="indigo" />
            <StatCard label="Completed Weddings" value={data.kpis.completedWeddings} icon={<CheckCircle2 className="h-5 w-5" />} tone="emerald" />
            <StatCard
              label="Pending Approvals"
              value={data.kpis.pendingApprovals}
              hint={`W:${data.kpis.pendingApprovalsBreakdown.weddings} O:${data.kpis.pendingApprovalsBreakdown.organizers} F:${data.kpis.pendingApprovalsBreakdown.brideFamilies + data.kpis.pendingApprovalsBreakdown.groomFamilies}`}
              icon={<Clock className="h-5 w-5" />}
              tone="amber"
            />
            <StatCard
              label="Total Families"
              value={data.kpis.totalFamilies}
              hint={`Bride: ${data.kpis.brideFamiliesCount} | Groom: ${data.kpis.groomFamiliesCount}`}
              icon={<Users className="h-5 w-5" />}
            />
            <StatCard label="Total Organizers" value={data.kpis.totalOrganizers} icon={<Briefcase className="h-5 w-5" />} />
            <StatCard label="Total Guests" value={data.kpis.totalGuests} icon={<UserCheck className="h-5 w-5" />} />
            <StatCard label="Moi Cards Issued" value={data.kpis.moiCardsIssued} icon={<CreditCard className="h-5 w-5" />} tone="indigo" />
            <StatCard label="Total Digital Moi" value={formatINR(data.kpis.totalDigitalMoi)} icon={<IndianRupee className="h-5 w-5" />} tone="emerald" />
            <StatCard label="Total Cash Moi Recorded" value={formatINR(data.kpis.totalCashMoiRecorded)} icon={<Banknote className="h-5 w-5" />} tone="brand" />
            <StatCard label="Gift Contributions" value={formatINR(data.kpis.giftContributions)} icon={<Gift className="h-5 w-5" />} />
            <StatCard label="Travel Sponsorship" value={formatINR(data.kpis.travelSponsorship)} icon={<Plane className="h-5 w-5" />} />
            <StatCard label="Successful Payments" value={data.kpis.successfulPayments} icon={<ShieldCheck className="h-5 w-5" />} tone="emerald" />
            <StatCard
              label="Pending Settlements"
              value={formatINR(data.kpis.pendingSettlements)}
              hint={`${data.kpis.pendingSettlementsCount} requests`}
              icon={<Landmark className="h-5 w-5" />}
              tone="amber"
            />
            <StatCard label="Platform Revenue" value={formatINR(data.kpis.platformRevenue)} icon={<TrendingUp className="h-5 w-5" />} tone="emerald" />
            <StatCard label="Organizer Commission Payable" value={formatINR(data.kpis.organizerCommissionPayable)} icon={<Award className="h-5 w-5" />} tone="indigo" />
            <StatCard
              label="Pending Refunds"
              value={formatINR(data.kpis.pendingRefunds)}
              hint={`${data.kpis.pendingRefundsCount} open`}
              icon={<RotateCcw className="h-5 w-5" />}
              tone="rose"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <ChartPanel title="1. Wedding Registration Trends">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.charts.weddingRegistrationTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="weddings" fill="#cc6a47" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartPanel>

            <ChartPanel title="2. Moi Collection Trends (INR)">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.charts.moiCollectionTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="totalAmount" stroke="#10b981" fill="#d1fae5" />
                </AreaChart>
              </ResponsiveContainer>
            </ChartPanel>

            <ChartPanel title="3. Online vs Offline Contributions">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.charts.onlineVsOfflineContributions}
                    dataKey="amount"
                    nameKey="channel"
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    label
                  >
                    {data.charts.onlineVsOfflineContributions.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </ChartPanel>

            <ChartPanel title="4. Payment Trends (Gross vs Net)">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.charts.paymentTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="grossAmount" stroke="#2563eb" strokeWidth={2} />
                  <Line type="monotone" dataKey="netAmount" stroke="#10b981" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </ChartPanel>

            <ChartPanel title="5. Platform Revenue">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.charts.platformRevenueTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="revenue" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartPanel>

            <ChartPanel title="6. Organizer Performance (Commission Earned)">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.charts.organizerPerformance} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="organizerName" width={110} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="totalCommission" fill="#f59e0b" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartPanel>

            <ChartPanel title="7. Gift Distribution by Category">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.charts.giftDistribution}
                    dataKey="totalAmount"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    label
                  >
                    {data.charts.giftDistribution.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </ChartPanel>

            <ChartPanel title="8. Travel Sponsorship Progress">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.charts.travelSponsorshipProgress}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="travelType" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="confirmedAmount" name="Confirmed Eligible" fill="#10b981" />
                  <Bar dataKey="targetAmount" name="Target Goal" fill="#cbd5e1" />
                </BarChart>
              </ResponsiveContainer>
            </ChartPanel>
          </div>
        </>
      )}
    </div>
  );
}
