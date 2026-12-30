import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../api/client';

export function LoginPage() {
  const { login } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      notify('Signed in to Super Admin Console', 'success');
      navigate('/');
    } catch (err) {
      const msg = extractErrorMessage(err);
      setError(msg);
      notify(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-brand-900 p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 p-5 sm:p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <img src="/logo.png" alt="Gift Project" className="h-14 w-14 rounded-2xl object-contain bg-white p-1 shadow-lg mb-3" />
          <h1 className="text-2xl font-bold text-slate-900">Gift Project</h1>
          <p className="text-sm text-slate-500 mt-1">Super Admin Operations & Finance Portal</p>
        </div>

        {error ? (
          <div className="mb-4 rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">Admin Email</span>
            <div className="relative">
              <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@company.com"
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              />
            </div>
          </label>

          <label className="block">
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">Password</span>
            <div className="relative">
              <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              />
            </div>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow transition-colors disabled:opacity-50"
          >
            {submitting ? 'Authenticating...' : 'Sign In to Super Admin'}
          </button>

          {import.meta.env.DEV && (
            <button
              type="button"
              disabled={submitting}
              onClick={async () => {
                setEmail('dhanush@gmail.com');
                setPassword('Dhanush12@');
                setError('');
                setSubmitting(true);
                try {
                  await login('dhanush@gmail.com', 'Dhanush12@');
                  notify('Signed in to Super Admin Console', 'success');
                  navigate('/');
                } catch (err) {
                  const msg = extractErrorMessage(err);
                  setError(msg);
                  notify(msg, 'error');
                } finally {
                  setSubmitting(false);
                }
              }}
              className="w-full py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs border border-slate-200 transition-colors disabled:opacity-50"
            >
              Quick Demo Login (Super Admin)
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
