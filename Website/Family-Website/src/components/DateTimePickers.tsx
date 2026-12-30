import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatYYYYMMDDtoDDMMYYYY(val?: string): string {
  if (!val) return '';
  const m = String(val).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(val);
  return `${m[3]}/${m[2]}/${m[1]}`;
}

function parseYYYYMMDD(val?: string): { y: number; m: number; d: number } | null {
  if (!val) return null;
  const m = String(val).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  return { y: Number(m[1]), m: Number(m[2]) - 1, d: Number(m[3]) };
}

export interface DatePickerFieldProps {
  label?: string;
  required?: boolean;
  value: string;
  onChange: (yyyyMmDd: string) => void;
  minDate?: string;
  maxDate?: string;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  readOnly?: boolean;
  clearable?: boolean;
  className?: string;
}

export function DatePickerField({
  label,
  required = false,
  value,
  onChange,
  minDate,
  maxDate,
  placeholder = 'DD/MM/YYYY',
  error,
  disabled = false,
  readOnly = false,
  clearable = true,
  className = '',
}: DatePickerFieldProps) {
  const now = new Date();
  const parsed = parseYYYYMMDD(value);
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(parsed?.y ?? now.getFullYear());
  const [viewMonth, setViewMonth] = useState(parsed?.m ?? now.getMonth());
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (parsed) {
      setViewYear(parsed.y);
      setViewMonth(parsed.m);
    }
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const todayStr = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;

  const yearOptions = useMemo(() => {
    const start = 1930;
    const end = now.getFullYear() + 15;
    const arr: number[] = [];
    for (let y = end; y >= start; y -= 1) arr.push(y);
    return arr;
  }, [now]);

  const selectDay = (day: number) => {
    const iso = `${viewYear}-${pad2(viewMonth + 1)}-${pad2(day)}`;
    if (minDate && iso < minDate) return;
    if (maxDate && iso > maxDate) return;
    onChange(iso);
    setOpen(false);
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const isLocked = disabled || readOnly;

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      {label && (
        <label className="block text-xs font-semibold mb-1">
          {label} {required && <span className="text-rose-600">*</span>}
        </label>
      )}
      <div
        role="button"
        tabIndex={isLocked ? -1 : 0}
        onClick={() => !isLocked && setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (!isLocked && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            setOpen((o) => !o);
          }
        }}
        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-sm ${
          error
            ? 'border-rose-500'
            : 'border-slate-300 dark:border-slate-700'
        } ${isLocked ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer bg-white dark:bg-slate-900'}`}
      >
        <span className={value ? 'text-slate-900 dark:text-slate-100 font-medium' : 'text-slate-400'}>
          {value ? formatYYYYMMDDtoDDMMYYYY(value) : placeholder}
        </span>
        <div className="flex items-center gap-1.5">
          {clearable && value && !isLocked && (
            <button
              type="button"
              aria-label="Clear date"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              className="p-0.5 text-slate-400 hover:text-rose-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <Calendar className="w-4 h-4 text-rose-700 dark:text-amber-400 shrink-0" />
        </div>
      </div>
      {error && <p className="text-[11px] text-rose-600 mt-1">{error}</p>}

      {open && !isLocked && (
        <div className="absolute left-0 z-50 mt-1.5 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl p-3 space-y-3">
          <div className="flex items-center justify-between gap-1">
            <button type="button" onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Previous month">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1">
              <select
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                className="text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-1.5 py-1"
              >
                {MONTHS.map((m, idx) => (
                  <option key={m} value={idx}>{m}</option>
                ))}
              </select>
              <select
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className="text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-1.5 py-1"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <button type="button" onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Next month">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-400">
            {DAYS.map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const iso = `${viewYear}-${pad2(viewMonth + 1)}-${pad2(day)}`;
              const isSelected = value && value.startsWith(iso);
              const isToday = iso === todayStr;
              const outOfRange = Boolean((minDate && iso < minDate) || (maxDate && iso > maxDate));
              return (
                <button
                  key={day}
                  type="button"
                  disabled={outOfRange}
                  onClick={() => selectDay(day)}
                  className={`h-8 rounded-lg font-medium transition-colors ${
                    isSelected
                      ? 'bg-rose-700 text-white font-bold'
                      : isToday
                        ? 'border border-amber-500 text-rose-700 dark:text-amber-300 font-bold'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                  } ${outOfRange ? 'opacity-30 cursor-not-allowed' : ''}`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export interface TimePickerFieldProps {
  label?: string;
  required?: boolean;
  value: string;
  onChange: (timeStr: string) => void;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  readOnly?: boolean;
  className?: string;
}

function parseTime12h(val?: string): { hour: number; minute: number; period: 'AM' | 'PM' } {
  const m = String(val || '').trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!m) return { hour: 9, minute: 30, period: 'AM' };
  let h = Number(m[1]);
  const min = Math.min(59, Math.max(0, Number(m[2])));
  let period: 'AM' | 'PM' = (m[3]?.toUpperCase() as 'AM' | 'PM') || (h >= 12 ? 'PM' : 'AM');
  if (h === 0) {
    h = 12;
    period = 'AM';
  } else if (h > 12) {
    h -= 12;
    period = 'PM';
  }
  return { hour: h, minute: min, period };
}

export function TimePickerField({
  label,
  required = false,
  value,
  onChange,
  placeholder = 'Select time',
  error,
  disabled = false,
  readOnly = false,
  className = '',
}: TimePickerFieldProps) {
  const [open, setOpen] = useState(false);
  const parsed = parseTime12h(value);
  const [hour, setHour] = useState(parsed.hour);
  const [minute, setMinute] = useState(parsed.minute);
  const [period, setPeriod] = useState<'AM' | 'PM'>(parsed.period);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const p = parseTime12h(value);
    setHour(p.hour);
    setMinute(p.minute);
    setPeriod(p.period);
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  const commit = (h: number, m: number, p: 'AM' | 'PM') => {
    onChange(`${pad2(h)}:${pad2(m)} ${p}`);
  };

  const isLocked = disabled || readOnly;

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      {label && (
        <label className="block text-xs font-semibold mb-1">
          {label} {required && <span className="text-rose-600">*</span>}
        </label>
      )}
      <div
        role="button"
        tabIndex={isLocked ? -1 : 0}
        onClick={() => !isLocked && setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (!isLocked && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            setOpen((o) => !o);
          }
        }}
        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-sm ${
          error ? 'border-rose-500' : 'border-slate-300 dark:border-slate-700'
        } ${isLocked ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer bg-white dark:bg-slate-900'}`}
      >
        <span className={value ? 'text-slate-900 dark:text-slate-100 font-medium' : 'text-slate-400'}>
          {value || placeholder}
        </span>
        <Clock className="w-4 h-4 text-rose-700 dark:text-amber-400 shrink-0" />
      </div>
      {error && <p className="text-[11px] text-rose-600 mt-1">{error}</p>}

      {open && !isLocked && (
        <div className="absolute left-0 z-50 mt-1.5 w-64 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl p-3 space-y-3">
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div>
              <p className="text-[10px] font-bold text-slate-400 mb-1">Hour</p>
              <select
                value={hour}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setHour(next);
                  commit(next, minute, period);
                }}
                className="w-full px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
              >
                {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((h) => (
                  <option key={h} value={h}>{pad2(h)}</option>
                ))}
              </select>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 mb-1">Min</p>
              <select
                value={minute}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setMinute(next);
                  commit(hour, next, period);
                }}
                className="w-full px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
              >
                {Array.from({ length: 12 }).map((_, i) => i * 5).map((m) => (
                  <option key={m} value={m}>{pad2(m)}</option>
                ))}
              </select>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 mb-1">AM/PM</p>
              <div className="flex flex-col gap-1">
                {(['AM', 'PM'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setPeriod(p);
                      commit(hour, minute, p);
                    }}
                    className={`py-1 rounded-lg text-[11px] font-bold border ${
                      period === p
                        ? 'bg-rose-700 text-white border-rose-700'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              commit(hour, minute, period);
              setOpen(false);
            }}
            className="w-full py-1.5 rounded-xl bg-rose-700 text-white text-xs font-semibold"
          >
            Done
          </button>
        </div>
      )}
    </div>
  );
}

export function DateRangePicker({
  startDate,
  endDate,
  onChangeStart,
  onChangeEnd,
}: {
  startDate: string;
  endDate: string;
  onChangeStart: (v: string) => void;
  onChangeEnd: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <DatePickerField
        value={startDate}
        onChange={onChangeStart}
        maxDate={endDate || undefined}
        placeholder="From (DD/MM/YYYY)"
        className="w-full sm:w-44"
      />
      <DatePickerField
        value={endDate}
        onChange={onChangeEnd}
        minDate={startDate || undefined}
        placeholder="To (DD/MM/YYYY)"
        className="w-full sm:w-44"
      />
    </div>
  );
}
