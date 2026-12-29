import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { PasswordInput, PhoneInput } from '../components/FormFields';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { normalizeEmail, validateEmail, validateIndianPhone, validateNewPassword } from '../utils/validation';

export function LoginPage() {
  const { login, demoLogin } = useAuth();
  const { t } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string; search?: string } })?.from;
  const redirectTarget = from ? `${from.pathname}${from.search || ''}` : '/';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(identifier, password);
      navigate(redirectTarget, { replace: true });
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Invalid credentials');
    } finally {
      setBusy(false);
    }
  };

  const onDemoLogin = async () => {
    setError('');
    setBusy(true);
    try {
      await demoLogin();
      navigate(redirectTarget, { replace: true });
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Demo login unavailable');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-amber-200/70 dark:border-slate-800 p-7 shadow-sm space-y-5">
        <div>
          <h1 className="text-2xl font-bold">{t('login')}</h1>
          <p className="text-xs text-slate-500 mt-1">
            Access your personalized Gift Project dashboard, saved invitations, and lifetime gift history.
          </p>
        </div>

        {error && <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs">{error}</div>}

        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Email or Mobile Number</label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="you@example.com or 9876543210"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              required
            />
          </div>
          <PasswordInput
            label="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-sm font-semibold disabled:opacity-60"
          >
            {busy ? 'Signing in...' : t('login')}
          </button>
        </form>

        <div className="relative flex py-1 items-center">
          <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
          <span className="shrink mx-3 text-[11px] text-slate-400 uppercase">or explore</span>
          <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
        </div>

        <button
          type="button"
          onClick={onDemoLogin}
          disabled={busy}
          className="w-full py-2.5 rounded-xl border-2 border-amber-400 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-amber-100 dark:hover:bg-amber-900/50 disabled:opacity-60"
        >
          <Sparkles className="w-4 h-4" />
          {t('demoLogin')}
        </button>

        <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          Demo Login opens a restricted read-only session with live payments disabled.
        </p>

        <p className="text-xs text-slate-500 text-center">
          <Link to="/forgot-password" className="text-rose-700 font-semibold">
            Forgot Password / Recover Account?
          </Link>
        </p>

        <p className="text-xs text-slate-500 text-center">
          New to Gift Project?{' '}
          <Link to="/register" state={{ from }} className="text-rose-700 font-semibold">
            {t('register')}
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { userApi } = await import('../services/userApi');
      const res = await userApi.forgotPassword(identifier);
      setStep('reset');
      setMsg(
        res?.devOtp
          ? `Recovery code generated (dev): ${res.devOtp}. Enter it below to reset your password.`
          : 'If an account matches, a recovery code has been sent.'
      );
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Unable to request recovery code');
    } finally {
      setBusy(false);
    }
  };

  const onReset = async (e: React.FormEvent) => {
    e.preventDefault();
    const pwdErr = validateNewPassword(newPassword);
    if (pwdErr) {
      setError(pwdErr);
      return;
    }
    if (confirmPassword !== newPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const { userApi } = await import('../services/userApi');
      await userApi.resetPassword({ identifier, otp, newPassword });
      navigate('/login', { replace: true });
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Invalid or expired recovery code');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-amber-200/70 dark:border-slate-800 p-7 shadow-sm space-y-4">
        <h1 className="text-2xl font-bold">Account Recovery</h1>
        <p className="text-xs text-slate-500">
          Resetting your password preserves your permanent User ID, events, and lifetime gift history.
        </p>
        {error && <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs">{error}</div>}
        {msg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs">{msg}</div>}

        {step === 'request' ? (
          <form onSubmit={onRequest} className="space-y-3">
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Registered Email or Mobile Number"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              required
            />
            <button type="submit" disabled={busy} className="w-full py-2.5 rounded-xl bg-rose-700 text-white text-sm font-semibold">
              {busy ? 'Sending...' : 'Send Recovery Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={onReset} className="space-y-3">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="6-digit Recovery Code"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              required
            />
            <PasswordInput
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New Password (min 8 chars, A-Z, a-z, 0-9)"
              showStrength
              required
            />
            <PasswordInput
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm New Password"
              required
            />
            <button type="submit" disabled={busy} className="w-full py-2.5 rounded-xl bg-rose-700 text-white text-sm font-semibold">
              {busy ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register, demoLogin } = useAuth();
  const { t } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string; search?: string } })?.from;
  const redirectTarget = from ? `${from.pathname}${from.search || ''}` : '/';

  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailErr = validateEmail(form.email, true);
    const phoneErr = validateIndianPhone(form.phone, false);
    const pwdErr = validateNewPassword(form.password);
    if (!form.name.trim()) {
      setError('Full name is required.');
      return;
    }
    if (emailErr || phoneErr || pwdErr) {
      setError(emailErr || phoneErr || pwdErr);
      return;
    }
    if (form.confirmPassword !== form.password) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      await register({
        name: form.name.trim(),
        email: normalizeEmail(form.email),
        phone: form.phone || undefined,
        password: form.password,
      });
      navigate(redirectTarget, { replace: true });
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Registration failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-amber-200/70 dark:border-slate-800 p-7 shadow-sm space-y-5">
        <div>
          <h1 className="text-2xl font-bold">{t('register')}</h1>
          <p className="text-xs text-slate-500 mt-1">
            Create one permanent Gift Project account for all invitations, Moi, and receipts.
          </p>
        </div>

        {error && <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs">{error}</div>}

        <form onSubmit={onSubmit} className="space-y-3">
          <input
            type="text"
            placeholder="Full Name *"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            required
          />
          <input
            type="email"
            placeholder="Email Address *"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            required
          />
          <PhoneInput
            placeholder="10-digit Mobile (optional)"
            value={form.phone}
            onChangeValue={(phone) => setForm({ ...form, phone })}
          />
          <PasswordInput
            placeholder="Password (min 8 chars, A-Z, a-z, 0-9)"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            showStrength
            required
          />
          <PasswordInput
            placeholder="Confirm Password *"
            value={form.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            required
          />
          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-sm font-semibold disabled:opacity-60"
          >
            {busy ? 'Creating Account...' : t('register')}
          </button>
        </form>

        <button
          type="button"
          onClick={async () => {
            setBusy(true);
            try {
              await demoLogin();
              navigate(redirectTarget, { replace: true });
            } catch (err: any) {
              setError(err?.response?.data?.message || 'Demo login unavailable');
            } finally {
              setBusy(false);
            }
          }}
          disabled={busy}
          className="w-full py-2.5 rounded-xl border border-amber-400 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 text-sm font-semibold"
        >
          {t('demoLogin')}
        </button>

        <p className="text-xs text-slate-500 text-center">
          Already have an account?{' '}
          <Link to="/login" state={{ from }} className="text-rose-700 font-semibold">
            {t('login')}
          </Link>
        </p>
      </div>
    </div>
  );
}
