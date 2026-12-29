import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface PasswordInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function PasswordInput({ label, error, className = '', ...rest }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      {label && <label className="block text-xs font-semibold mb-1">{label}</label>}
      <div className="relative">
        <input
          type={visible ? 'text' : 'password'}
          className={`w-full px-3.5 py-2.5 pr-10 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm ${className}`}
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
      {error && <p className="text-[11px] text-rose-600 mt-1">{error}</p>}
    </div>
  );
}
