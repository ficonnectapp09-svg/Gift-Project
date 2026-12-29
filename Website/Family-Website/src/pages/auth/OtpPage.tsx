import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { apiClient, extractErrorMessage } from '../../services/apiClient';
import { ENDPOINTS } from '../../constants/endpoints';

export function OtpPage() {
  return (
    <div className="min-h-screen bg-ivory-100 dark:bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-ivory-300 dark:border-slate-800 p-8 shadow-lg space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-gold-50 text-gold-600 flex items-center justify-center">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-ivory-100">Password &amp; Recovery Login</h1>
        <p className="text-xs text-slate-600 dark:text-slate-300">
          Direct OTP login is disabled for security. Sign in with your registered mobile/email and password, or reset your password via Account Recovery.
        </p>
        <div className="flex flex-col gap-2.5 pt-2">
          <Link
            to="/login"
            className="w-full py-2.5 rounded-xl bg-[#780B2C] hover:bg-[#650824] text-white text-sm font-semibold text-center"
          >
            Go to Password Login
          </Link>
          <Link
            to="/forgot-password"
            className="w-full py-2.5 rounded-xl border border-[#780B2C] text-[#780B2C] text-sm font-semibold text-center"
          >
            Forgot Password / Reset
          </Link>
        </div>
      </div>
    </div>
  );
}

export function ForgotResetPage() {
  const [identifier, setIdentifier] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState<'forgot' | 'reset'>('forgot');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    try {
      await apiClient.post(ENDPOINTS.AUTH.FORGOT_PASSWORD, { identifier });
      setMsg('Reset instructions sent. Enter your token below.');
      setStep('reset');
    } catch (error) {
      setErr(extractErrorMessage(error));
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    try {
      await apiClient.post(ENDPOINTS.AUTH.RESET_PASSWORD, { identifier, token, newPassword });
      setMsg('Password updated. You can now sign in.');
    } catch (error) {
      setErr(extractErrorMessage(error));
    }
  };

  return (
    <div className="min-h-screen bg-ivory-100 dark:bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-ivory-300 dark:border-slate-800 p-8 shadow-lg">
        <h1 className="text-xl font-bold mb-2">
          {step === 'forgot' ? 'Forgot Password' : 'Reset Password'}
        </h1>
        {err && <div className="mb-3 p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs">{err}</div>}
        {msg && <div className="mb-3 p-2.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs">{msg}</div>}
        {step === 'forgot' ? (
          <form onSubmit={handleForgot} className="space-y-4">
            <input
              type="text"
              required
              placeholder="Registered email or mobile"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
            />
            <button className="w-full py-2.5 rounded-xl bg-bride-600 text-white text-sm font-semibold">
              Send Reset Code
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            <input
              type="text"
              required
              placeholder="Reset token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
            />
            <input
              type="password"
              required
              placeholder="New password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
            />
            <button className="w-full py-2.5 rounded-xl bg-bride-600 text-white text-sm font-semibold">
              Update Password
            </button>
          </form>
        )}
        <div className="mt-4 text-center text-xs">
          <Link to="/login" className="text-bride-600 font-semibold hover:underline">
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}

export function UnauthorizedPage() {
  return (
    <div className="min-h-screen bg-ivory-100 dark:bg-slate-950 flex items-center justify-center p-4">
      <div className="max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-rose-200 p-8 text-center shadow-lg">
        <h1 className="text-2xl font-bold text-rose-600">Unauthorized Access</h1>
        <p className="text-sm text-slate-500 mt-2 mb-5">
          Your current role does not have permission to view this portal module.
        </p>
        <Link
          to="/login"
          className="inline-flex px-5 py-2.5 rounded-xl bg-bride-600 text-white text-sm font-semibold"
        >
          Return to Login
        </Link>
      </div>
    </div>
  );
}
