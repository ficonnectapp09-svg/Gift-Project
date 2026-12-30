import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ArrowLeft, Building2, CheckCircle2, Lock, Mail, MapPin, Phone, User } from 'lucide-react';
import { organizerApi } from '../../services/organizerApi';
import { extractErrorMessage } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';

interface RegisterForm {
  fullName: string;
  companyName?: string;
  email: string;
  phone: string;
  city?: string;
  state?: string;
  password: string;
  confirmPassword: string;
}

export function RegisterPage() {
  const { showToast } = useToast();
  const [errorMsg, setErrorMsg] = useState('');
  const [successData, setSuccessData] = useState<{
    organizerCode: string;
    referralCode: string;
    approvalStatus: string;
    message: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>();

  const passwordVal = watch('password');

  const onSubmit = async (values: RegisterForm) => {
    setErrorMsg('');
    try {
      const res = await organizerApi.register({
        fullName: values.fullName,
        companyName: values.companyName,
        email: values.email,
        phone: values.phone,
        city: values.city,
        state: values.state,
        password: values.password,
      });
      setSuccessData(res);
      showToast('Event Organizer registration submitted!', 'success');
    } catch (err) {
      setErrorMsg(extractErrorMessage(err));
    }
  };

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-brand-50 via-white to-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-xl border border-slate-200/80 p-5 sm:p-8">
        <div className="flex items-center gap-3 mb-6 min-w-0">
          <img
            src="/logo.png"
            alt="Gift Project"
            className="w-12 h-12 rounded-2xl object-contain bg-white p-1 shadow-md border border-slate-200 shrink-0"
          />
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-slate-900">Register as Event Organizer</h1>
            <p className="text-xs text-slate-500">Gift Project — Partner Onboarding</p>
          </div>
        </div>

        {successData ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
              <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                <span>Application Submitted</span>
              </div>
              <p className="text-xs text-emerald-900 leading-relaxed">{successData.message}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 text-xs">
                <div className="p-2.5 rounded-xl bg-white border border-emerald-200">
                  <span className="text-slate-500 block text-[11px]">Organizer ID</span>
                  <span className="font-mono font-bold text-slate-900">{successData.organizerCode}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-emerald-200">
                  <span className="text-slate-500 block text-[11px]">Referral Code</span>
                  <span className="font-mono font-bold text-slate-900">{successData.referralCode}</span>
                </div>
              </div>
            </div>
            <Link
              to="/login"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Sign In</span>
            </Link>
          </div>
        ) : (
          <>
            {errorMsg && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      placeholder="Karthik Raja"
                      {...register('fullName', { required: 'Full name is required', minLength: { value: 2, message: 'Too short' } })}
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                  {errors.fullName && <p className="text-xs text-rose-600 mt-1">{errors.fullName.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Company / Agency</label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      placeholder="Sri Lakshmi Events"
                      {...register('companyName')}
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="email"
                      placeholder="organizer@example.com"
                      {...register('email', { required: 'Valid email is required' })}
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                  {errors.email && <p className="text-xs text-rose-600 mt-1">{errors.email.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number *</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="tel"
                      placeholder="9876543210"
                      {...register('phone', { required: 'Mobile number is required', minLength: { value: 10, message: 'Enter 10-digit mobile' } })}
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                  {errors.phone && <p className="text-xs text-rose-600 mt-1">{errors.phone.message}</p>}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      placeholder="Chennai"
                      {...register('city')}
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                  <input
                    type="text"
                    placeholder="Tamil Nadu"
                    {...register('state')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Password *</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="password"
                      placeholder="Min 8 characters"
                      {...register('password', { required: 'Password is required', minLength: { value: 8, message: 'At least 8 characters' } })}
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                  {errors.password && <p className="text-xs text-rose-600 mt-1">{errors.password.message}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm Password *</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="password"
                      placeholder="Re-enter password"
                      {...register('confirmPassword', {
                        required: 'Please confirm password',
                        validate: (val) => val === passwordVal || 'Passwords do not match',
                      })}
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                  {errors.confirmPassword && <p className="text-xs text-rose-600 mt-1">{errors.confirmPassword.message}</p>}
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-60"
              >
                {isSubmitting ? 'Submitting Application...' : 'Submit Organizer Registration'}
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-slate-600">
              Already an approved organizer?{' '}
              <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
                Sign In
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
