import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Lock, Mail, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/apiClient';
import { organizerApi } from '../../services/organizerApi';
import { Modal } from '../../components/common/Modal';

interface LoginForm {
  identifier: string;
  password: string;
}

export function LoginPage() {
  const { login, demoLogin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState('');
  const [demoBusy, setDemoBusy] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetFeedback, setResetFeedback] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>();

  const onSubmit = async (values: LoginForm) => {
    setErrorMsg('');
    try {
      await login(values.identifier, values.password);
      showToast('Welcome back to the Event Organizer Portal', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrorMsg(extractErrorMessage(err));
    }
  };

  const handleDemoLogin = async () => {
    setErrorMsg('');
    setDemoBusy(true);
    try {
      await demoLogin();
      showToast('Signed in with Demo Event Organizer account', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrorMsg(extractErrorMessage(err));
    } finally {
      setDemoBusy(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetFeedback('');
    try {
      const res = await organizerApi.forgotPassword(resetEmail);
      setResetFeedback(res.message + (res.resetToken ? ` (Dev token: ${res.resetToken})` : ''));
      setResetMode(true);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await organizerApi.resetPassword({ token: resetToken, newPassword });
      showToast('Password reset successful. Please sign in.', 'success');
      setForgotOpen(false);
      setResetMode(false);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-brand-50 via-white to-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200/80 p-5 sm:p-8">
        <div className="flex items-center gap-3 mb-6 min-w-0">
          <img src="/logo.png" alt="Gift Project" className="w-12 h-12 rounded-2xl object-contain bg-white p-1 shadow-md border border-slate-200 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-slate-900">Event Organizer Portal</h1>
            <p className="text-xs text-slate-500">Gift Project — Event, Moi Collection &amp; Gift Platform</p>
          </div>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email or Mobile Number</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="organizer@example.com or 9876543210"
                {...register('identifier', { required: 'Email or mobile number is required' })}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            {errors.identifier && <p className="text-xs text-rose-600 mt-1">{errors.identifier.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="password"
                placeholder="Enter your password"
                {...register('password', { required: 'Password is required' })}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            {errors.password && <p className="text-xs text-rose-600 mt-1">{errors.password.message}</p>}
          </div>

          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={() => {
                setForgotOpen(true);
                setResetMode(false);
                setResetFeedback('');
              }}
              className="text-xs font-medium text-brand-600 hover:text-brand-700"
            >
              Forgot password?
            </button>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-60"
          >
            <span>{isSubmitting ? 'Signing in...' : 'Sign In to Organizer Workspace'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={isSubmitting || demoBusy}
            onClick={handleDemoLogin}
            className="w-full py-2.5 px-4 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-semibold border border-brand-200 transition-colors disabled:opacity-60"
          >
            {demoBusy ? 'Signing in Demo Organizer...' : 'Quick Demo Login (Event Organizer)'}
          </button>
        </form>

        <div className="mt-5 text-center space-y-2">
          <p className="text-xs text-slate-600">
            New Event Organizer?{' '}
            <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">
              Register as Event Organizer
            </Link>
          </p>
          <p className="text-[11px] text-slate-500">
            Only approved and active Event Organizers can access this portal.
          </p>
        </div>
      </div>

      <Modal open={forgotOpen} title={resetMode ? 'Reset Password' : 'Forgot Password'} onClose={() => setForgotOpen(false)}>
        {!resetMode ? (
          <form onSubmit={handleForgotSubmit} className="space-y-4">
            <p className="text-xs text-slate-600">
              Enter your registered organizer email address to receive a password reset token.
            </p>
            <input
              type="email"
              required
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="organizer@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setForgotOpen(false)} className="px-4 py-2 text-xs font-medium text-slate-600">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold">
                Request Reset Token
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleResetSubmit} className="space-y-4">
            {resetFeedback && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 break-all">
                {resetFeedback}
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Reset Token</label>
              <input
                type="text"
                required
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">New Password (min 10 chars)</label>
              <input
                type="password"
                required
                minLength={10}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setResetMode(false)} className="px-4 py-2 text-xs font-medium text-slate-600">
                Back
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold">
                Reset Password
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
