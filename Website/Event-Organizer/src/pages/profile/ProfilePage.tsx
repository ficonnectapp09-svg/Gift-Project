import { useCallback, useEffect, useState } from 'react';
import { Camera, ShieldCheck, KeyRound } from 'lucide-react';
import { organizerApi } from '../../services/organizerApi';
import { extractErrorMessage } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { formatDateTime } from '../../utils/formatters';
import { LoadingSpinner, ErrorState } from '../../components/common/FeedbackStates';
import { StatusBadge } from '../../components/common/StatusBadge';

export function ProfilePage() {
  const { showToast } = useToast();
  const { refreshSession } = useAuth();
  const [profileData, setProfileData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    companyName: '',
    phone: '',
    address: '',
    city: '',
    district: '',
    state: '',
    pincode: '',
    bankDetails: {
      accountHolderName: '',
      bankName: '',
      accountNumberMasked: '',
      ifscCode: '',
      upiId: '',
    },
  });

  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '' });

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await organizerApi.getProfile();
      setProfileData(data);
      const org = data.organizer;
      setForm({
        fullName: org.fullName || '',
        companyName: org.companyName || '',
        phone: org.phone || '',
        address: org.address || '',
        city: org.city || '',
        district: org.district || '',
        state: org.state || '',
        pincode: org.pincode || '',
        bankDetails: {
          accountHolderName: org.bankDetails?.accountHolderName || '',
          bankName: org.bankDetails?.bankName || '',
          accountNumberMasked: org.bankDetails?.accountNumberMasked || '',
          ifscCode: org.bankDetails?.ifscCode || '',
          upiId: org.bankDetails?.upiId || '',
        },
      });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await organizerApi.updateProfile(form);
      await refreshSession();
      showToast('Profile updated successfully', 'success');
      void loadProfile();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await organizerApi.uploadPhoto(file);
      await refreshSession();
      showToast('Profile photo updated', 'success');
      void loadProfile();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await organizerApi.changePassword(pwdForm);
      setPwdForm({ currentPassword: '', newPassword: '' });
      showToast('Password updated successfully', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading profile..." />;
  if (error) return <ErrorState message={error} onRetry={loadProfile} />;

  const org = profileData?.organizer;
  const activity = profileData?.recentActivity || [];

  return (
    <div className="space-y-6">
      {/* Header Summary Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            {org?.profilePhotoUrl ? (
              <img src={org.profilePhotoUrl} alt={org.fullName} className="w-16 h-16 rounded-2xl object-cover border border-slate-200" />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-brand-100 text-brand-700 flex items-center justify-center text-xl font-bold">
                {(org?.fullName || 'EO').slice(0, 2).toUpperCase()}
              </div>
            )}
            <label className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-brand-600 text-white flex items-center justify-center cursor-pointer shadow hover:bg-brand-700">
              <Camera className="w-3.5 h-3.5" />
              <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handlePhotoChange} />
            </label>
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{org?.fullName}</h2>
            <p className="text-xs text-slate-500">
              Organizer ID: <span className="font-mono font-semibold text-slate-700">{org?.organizerCode}</span> • Referral Code:{' '}
              <span className="font-mono font-semibold text-brand-700">{org?.referralCode}</span>
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <StatusBadge status={org?.approvalStatus} />
              <StatusBadge status={org?.isActive ? 'active' : 'inactive'} />
              {org?.kycVerified && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <ShieldCheck className="w-3.5 h-3.5" /> KYC Verified
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="text-xs text-slate-500">
          Registered: <span className="font-medium text-slate-700">{formatDateTime(org?.createdAt)}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Editable Profile Form */}
        <form onSubmit={handleSaveProfile} className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
          <h3 className="text-base font-semibold text-slate-900">Organizer Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Company / Agency Name</label>
              <input
                type="text"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email (Read-only)</label>
              <input type="email" disabled value={org?.email || ''} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Mobile Number</label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">District</label>
              <input
                type="text"
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">State</label>
              <input
                type="text"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Pincode</label>
              <input
                type="text"
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <h4 className="text-sm font-semibold text-slate-900 mb-3">Payout Bank / UPI Reference</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Account Holder Name"
                value={form.bankDetails.accountHolderName}
                onChange={(e) => setForm({ ...form, bankDetails: { ...form.bankDetails, accountHolderName: e.target.value } })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="text"
                placeholder="Bank Name"
                value={form.bankDetails.bankName}
                onChange={(e) => setForm({ ...form, bankDetails: { ...form.bankDetails, bankName: e.target.value } })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="text"
                placeholder="Account Number (Masked e.g. XXXX1234)"
                value={form.bankDetails.accountNumberMasked}
                onChange={(e) => setForm({ ...form, bankDetails: { ...form.bankDetails, accountNumberMasked: e.target.value } })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="text"
                placeholder="IFSC Code"
                value={form.bankDetails.ifscCode}
                onChange={(e) => setForm({ ...form, bankDetails: { ...form.bankDetails, ifscCode: e.target.value } })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="text"
                placeholder="UPI ID"
                value={form.bankDetails.upiId}
                onChange={(e) => setForm({ ...form, bankDetails: { ...form.bankDetails, upiId: e.target.value } })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm sm:col-span-2"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>

        {/* Change Password & Activity */}
        <div className="space-y-6">
          <form onSubmit={handlePasswordChange} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-brand-600" />
              <h3 className="text-sm font-semibold text-slate-900">Change Password</h3>
            </div>
            <input
              type="password"
              required
              placeholder="Current Password"
              value={pwdForm.currentPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="password"
              required
              minLength={10}
              placeholder="New Password (min 10 chars)"
              value={pwdForm.newPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <button type="submit" className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold">
              Update Password
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">Recent Account Activity</h3>
            {activity.length === 0 ? (
              <p className="text-xs text-slate-500">No recent activity recorded.</p>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto">
                {activity.map((log: any) => (
                  <div key={log._id} className="text-xs border-b border-slate-100 pb-2">
                    <p className="font-medium text-slate-800">{log.action}</p>
                    <p className="text-slate-500">{formatDateTime(log.createdAt)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
