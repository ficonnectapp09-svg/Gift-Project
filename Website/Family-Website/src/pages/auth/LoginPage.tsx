import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, KeyRound, Mail, Moon, Sun } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/apiClient';
import { getRoleDefaultDashboard } from '../../constants/roles';
import { FamilyLogo } from '../../components/FamilyLogo';

const DEMO_ROLES = [
  { label: 'Bride Family', email: 'bride.family@wedding.com', cls: 'bg-bride-50 text-bride-700 border-bride-100 hover:bg-bride-100' },
  { label: 'Groom Family', email: 'groom.family@wedding.com', cls: 'bg-groom-50 text-groom-700 border-groom-100 hover:bg-groom-100' },
  { label: 'Bride Collector', email: 'bride.collector@wedding.com', cls: 'bg-gold-50 text-bride-700 border-gold-100 hover:bg-gold-100' },
  { label: 'Groom Collector', email: 'groom.collector@wedding.com', cls: 'bg-gold-50 text-groom-700 border-gold-100 hover:bg-gold-100' },
];

export function LoginPage() {
  const { login, sessionExpired } = useAuth();
  const { isDark, toggleDark } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submitCredentials = async (idValue: string, pwdValue: string) => {
    setError('');
    setLoading(true);
    try {
      const role = await login(idValue, pwdValue);
      showToast('Signed in successfully', 'success');
      navigate(getRoleDefaultDashboard(role), { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitCredentials(identifier, password);
  };

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-bride-900 via-bride-700 to-groom-800 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-ivory-50 dark:bg-slate-900 rounded-3xl shadow-2xl border border-gold-400/40 p-5 sm:p-8">
        <div className="flex items-center justify-between mb-6">
          <FamilyLogo />
          <button
            type="button"
            onClick={toggleDark}
            className="p-2 rounded-xl border border-ivory-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            aria-label="Toggle theme"
          >
            {isDark ? <Sun className="w-4 h-4 text-gold-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
          </button>
        </div>

        <h1 className="text-2xl font-bold text-slate-900 dark:text-ivory-100">Login to Family</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-6">
          Your role (Bride Family, Groom Family, or Moi Collector) is verified by the backend.
        </p>

        {(error || sessionExpired) && (
          <div className="mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-200">
            {error || 'Your session has expired. Please sign in again.'}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Mobile Number or Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="+91 98765 43210 or email"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Password
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type={showPwd ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
              />
              <button
                type="button"
                onClick={() => setShowPwd((p) => !p)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                aria-label="Toggle password visibility"
              >
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs">
            <Link to="/otp" className="font-semibold text-bride-600 dark:text-gold-400 hover:underline">
              Verify via OTP
            </Link>
            <Link to="/forgot-password" className="font-semibold text-bride-600 dark:text-gold-400 hover:underline">
              Forgot Password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-bride-600 hover:bg-bride-700 text-white font-semibold text-sm shadow-md transition disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Login'}
          </button>
        </form>

        {import.meta.env.DEV && (
          <div className="mt-6 pt-5 border-t border-ivory-300 dark:border-slate-800">
            <p className="text-[11px] font-bold uppercase tracking-wider text-center text-slate-400 mb-3">
              Quick Demo Login (4 Roles)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DEMO_ROLES.map((d) => (
                <button
                  key={d.email}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setIdentifier(d.email);
                    setPassword('Password@123');
                    submitCredentials(d.email, 'Password@123');
                  }}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition ${d.cls}`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
