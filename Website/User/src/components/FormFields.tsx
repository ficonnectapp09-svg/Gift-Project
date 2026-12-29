import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { getPasswordStrength, normalizeIndianPhone } from '../utils/validation';

interface PasswordInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  showStrength?: boolean;
}

export function PasswordInput({ label, error, showStrength = false, className = '', value = '', ...rest }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const str = showStrength ? getPasswordStrength(String(value)) : null;

  return (
    <div>
      {label && <label className="block text-xs font-semibold mb-1">{label}</label>}
      <div className="relative">
        <input
          type={visible ? 'text' : 'password'}
          value={value}
          className={`w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm ${className}`}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      {showStrength && String(value) && str && (
        <div className="flex items-center gap-2 mt-1.5">
          <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div
              className={`h-full transition-all ${
                str.score >= 4 ? 'bg-emerald-600' : str.score >= 3 ? 'bg-amber-500' : 'bg-rose-600'
              }`}
              style={{ width: `${(str.score / 4) * 100}%` }}
            />
          </div>
          <span className="text-[11px] font-semibold text-slate-500">{str.label}</span>
        </div>
      )}
      {error && <p className="text-[11px] text-rose-600 mt-1">{error}</p>}
    </div>
  );
}

interface PhoneInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  label?: string;
  error?: string;
  onChangeValue: (val: string) => void;
}

export function PhoneInput({ label, error, onChangeValue, className = '', ...rest }: PhoneInputProps) {
  return (
    <div>
      {label && <label className="block text-xs font-semibold mb-1">{label}</label>}
      <div className="flex items-center rounded-xl border border-slate-300 dark:border-slate-700 overflow-hidden">
        <span className="px-3 py-2.5 text-xs font-bold text-slate-500 bg-slate-50 dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700">
          +91
        </span>
        <input
          type="tel"
          inputMode="numeric"
          maxLength={14}
          onChange={(e) => onChangeValue(normalizeIndianPhone(e.target.value))}
          className={`flex-1 px-3 py-2.5 bg-transparent text-sm outline-none ${className}`}
          {...rest}
        />
      </div>
      {error && <p className="text-[11px] text-rose-600 mt-1">{error}</p>}
    </div>
  );
}
