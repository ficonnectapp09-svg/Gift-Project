import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Calendar, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function formatYYYYMMDDtoDDMMYYYY(val) {
  if (!val || typeof val !== 'string') return '';
  const m = val.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return val;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

function toYYYYMMDD(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parseYYYYMMDD(val) {
  const m = (val || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return { year: Number(m[1]), month: Number(m[2]) - 1, day: Number(m[3]) };
}

function parseTime12h(val) {
  const m = (val || '').trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (m) return { hour: Math.min(12, Math.max(1, Number(m[1]))), minute: Math.min(59, Math.max(0, Number(m[2]))), period: m[3].toUpperCase() };
  const m24 = (val || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (m24) {
    const h24 = Number(m24[1]);
    return { hour: h24 % 12 === 0 ? 12 : h24 % 12, minute: Math.min(59, Math.max(0, Number(m24[2]))), period: h24 >= 12 ? 'PM' : 'AM' };
  }
  return { hour: 10, minute: 0, period: 'AM' };
}

export function DatePickerField({
  label,
  required = false,
  value = '',
  onChange,
  onChangeText,
  minDate,
  maxDate,
  placeholder = 'DD/MM/YYYY',
  error,
  disabled = false,
  readOnly = false,
  clearable = false,
}) {
  const { theme } = useTheme();
  const c = theme?.colors || {};
  const primary = c.primary || '#780B2C';
  const surface = c.surface || '#FFFFFF';
  const text = c.text || '#211B1C';
  const textMuted = c.textMuted || '#70676A';
  const border = c.border || '#E7DCCB';
  const danger = c.danger || '#B42318';

  const emit = onChange || onChangeText || (() => {});
  const [open, setOpen] = useState(false);

  const now = useMemo(() => new Date(), []);
  const todayStr = toYYYYMMDD(now.getFullYear(), now.getMonth(), now.getDate());
  const parsed = parseYYYYMMDD(value);
  const [viewYear, setViewYear] = useState(parsed?.year ?? now.getFullYear());
  const [viewMonth, setViewMonth] = useState(parsed?.month ?? now.getMonth());

  const openModal = () => {
    if (disabled || readOnly) return;
    const p = parseYYYYMMDD(value);
    setViewYear(p?.year ?? now.getFullYear());
    setViewMonth(p?.month ?? now.getMonth());
    setOpen(true);
  };

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else setViewMonth((m) => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else setViewMonth((m) => m + 1);
  };

  const isDisabledDay = (d) => {
    const ds = toYYYYMMDD(viewYear, viewMonth, d);
    if (minDate && ds < minDate) return true;
    if (maxDate && ds > maxDate) return true;
    return false;
  };

  const displayVal = formatYYYYMMDDtoDDMMYYYY(value);

  return (
    <View style={styles.fieldWrap}>
      {!!label && (
        <Text style={[styles.label, { color: text }]}>
          {label} {required ? <Text style={{ color: danger }}>*</Text> : null}
        </Text>
      )}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={openModal}
        disabled={disabled || readOnly}
        style={[
          styles.inputBox,
          {
            backgroundColor: surface,
            borderColor: error ? danger : border,
            opacity: disabled ? 0.55 : 1,
          },
        ]}
      >
        <Text style={[styles.inputText, { color: displayVal ? text : textMuted }]}>
          {displayVal || placeholder}
        </Text>
        <View style={styles.iconRow}>
          {clearable && !!value && !disabled && !readOnly && (
            <TouchableOpacity onPress={() => emit('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={{ marginRight: 6 }}>
              <X size={16} color={textMuted} />
            </TouchableOpacity>
          )}
          <Calendar size={18} color={primary} />
        </View>
      </TouchableOpacity>
      {!!error && <Text style={[styles.errorText, { color: danger }]}>{error}</Text>}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={[styles.modalCard, { backgroundColor: surface, borderColor: border }]} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setViewYear((y) => y - 1)} style={styles.navBtn}>
                <Text style={{ color: textMuted, fontWeight: '700', fontSize: 12 }}>« Yr</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={prevMonth} style={styles.navBtn}>
                <ChevronLeft size={18} color={text} />
              </TouchableOpacity>
              <Text style={[styles.monthTitle, { color: text }]}>
                {MONTHS[viewMonth]} {viewYear}
              </Text>
              <TouchableOpacity onPress={nextMonth} style={styles.navBtn}>
                <ChevronRight size={18} color={text} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setViewYear((y) => y + 1)} style={styles.navBtn}>
                <Text style={{ color: textMuted, fontWeight: '700', fontSize: 12 }}>Yr »</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.weekRow}>
              {WEEKDAYS.map((w) => (
                <Text key={w} style={[styles.weekCell, { color: textMuted }]}>
                  {w}
                </Text>
              ))}
            </View>

            <View style={styles.daysGrid}>
              {cells.map((d, idx) => {
                if (!d) return <View key={`e-${idx}`} style={styles.dayCell} />;
                const ds = toYYYYMMDD(viewYear, viewMonth, d);
                const selected = ds === value;
                const isToday = ds === todayStr;
                const dayOff = isDisabledDay(d);
                return (
                  <TouchableOpacity
                    key={ds}
                    disabled={dayOff}
                    onPress={() => {
                      emit(ds);
                      setOpen(false);
                    }}
                    style={[
                      styles.dayCell,
                      selected && { backgroundColor: primary },
                      !selected && isToday && { borderWidth: 1, borderColor: primary },
                      dayOff && { opacity: 0.3 },
                    ]}
                  >
                    <Text style={[styles.dayText, { color: selected ? '#FFFFFF' : text, fontWeight: selected || isToday ? '700' : '500' }]}>
                      {d}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                onPress={() => {
                  if (!(minDate && todayStr < minDate) && !(maxDate && todayStr > maxDate)) {
                    emit(todayStr);
                    setOpen(false);
                  }
                }}
              >
                <Text style={{ color: primary, fontWeight: '700', fontSize: 13 }}>Today</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setOpen(false)}>
                <Text style={{ color: textMuted, fontWeight: '600', fontSize: 13 }}>Close</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

export function TimePickerField({
  label,
  required = false,
  value = '',
  onChange,
  onChangeText,
  placeholder = 'hh:mm AM/PM',
  error,
  disabled = false,
  readOnly = false,
}) {
  const { theme } = useTheme();
  const c = theme?.colors || {};
  const primary = c.primary || '#780B2C';
  const surface = c.surface || '#FFFFFF';
  const text = c.text || '#211B1C';
  const textMuted = c.textMuted || '#70676A';
  const border = c.border || '#E7DCCB';
  const danger = c.danger || '#B42318';

  const emit = onChange || onChangeText || (() => {});
  const [open, setOpen] = useState(false);
  const initial = parseTime12h(value);
  const [hour, setHour] = useState(initial.hour);
  const [minute, setMinute] = useState(initial.minute);
  const [period, setPeriod] = useState(initial.period);

  const openModal = () => {
    if (disabled || readOnly) return;
    const p = parseTime12h(value);
    setHour(p.hour);
    setMinute(p.minute);
    setPeriod(p.period);
    setOpen(true);
  };

  const confirm = () => {
    emit(`${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${period}`);
    setOpen(false);
  };

  return (
    <View style={styles.fieldWrap}>
      {!!label && (
        <Text style={[styles.label, { color: text }]}>
          {label} {required ? <Text style={{ color: danger }}>*</Text> : null}
        </Text>
      )}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={openModal}
        disabled={disabled || readOnly}
        style={[
          styles.inputBox,
          {
            backgroundColor: surface,
            borderColor: error ? danger : border,
            opacity: disabled ? 0.55 : 1,
          },
        ]}
      >
        <Text style={[styles.inputText, { color: value ? text : textMuted }]}>{value || placeholder}</Text>
        <Clock size={18} color={primary} />
      </TouchableOpacity>
      {!!error && <Text style={[styles.errorText, { color: danger }]}>{error}</Text>}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={[styles.modalCard, { backgroundColor: surface, borderColor: border }]} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Text style={[styles.monthTitle, { color: text }]}>Select Time</Text>
              <TouchableOpacity onPress={() => setOpen(false)}>
                <X size={18} color={textMuted} />
              </TouchableOpacity>
            </View>

            <View style={[styles.timePreview, { borderColor: border }]}>
              <Text style={{ fontSize: 22, fontWeight: '800', color: primary }}>
                {String(hour).padStart(2, '0')}:{String(minute).padStart(2, '0')} {period}
              </Text>
            </View>

            <Text style={[styles.subLabel, { color: textMuted }]}>Hour</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => (
                <TouchableOpacity
                  key={h}
                  onPress={() => setHour(h)}
                  style={[styles.chip, { borderColor: border }, hour === h && { backgroundColor: primary, borderColor: primary }]}
                >
                  <Text style={{ color: hour === h ? '#FFFFFF' : text, fontWeight: '700', fontSize: 13 }}>{String(h).padStart(2, '0')}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={[styles.subLabel, { color: textMuted }]}>Minute</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((m) => (
                <TouchableOpacity
                  key={m}
                  onPress={() => setMinute(m)}
                  style={[styles.chip, { borderColor: border }, minute === m && { backgroundColor: primary, borderColor: primary }]}
                >
                  <Text style={{ color: minute === m ? '#FFFFFF' : text, fontWeight: '700', fontSize: 13 }}>{String(m).padStart(2, '0')}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.periodRow}>
              {['AM', 'PM'].map((p) => (
                <TouchableOpacity
                  key={p}
                  onPress={() => setPeriod(p)}
                  style={[styles.periodBtn, { borderColor: border }, period === p && { backgroundColor: primary, borderColor: primary }]}
                >
                  <Text style={{ color: period === p ? '#FFFFFF' : text, fontWeight: '700', fontSize: 13 }}>{p}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity onPress={confirm} style={[styles.confirmBtn, { backgroundColor: primary }]}>
              <Text style={styles.confirmText}>Set Time</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  fieldWrap: { marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  inputBox: {
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inputText: { fontSize: 14, fontWeight: '500' },
  iconRow: { flexDirection: 'row', alignItems: 'center' },
  errorText: { fontSize: 12, marginTop: 4, fontWeight: '600' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalCard: { width: '100%', maxWidth: 340, borderRadius: 18, borderWidth: 1, padding: 16 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  navBtn: { padding: 6 },
  monthTitle: { fontSize: 15, fontWeight: '700' },
  weekRow: { flexDirection: 'row', marginBottom: 6 },
  weekCell: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700' },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.285%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  dayText: { fontSize: 13 },
  modalFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#E7DCCB' },
  timePreview: { alignItems: 'center', paddingVertical: 10, borderRadius: 12, borderWidth: 1, marginBottom: 12 },
  subLabel: { fontSize: 12, fontWeight: '700', marginBottom: 6, marginTop: 4 },
  chipRow: { flexDirection: 'row', gap: 6, paddingBottom: 8 },
  chip: { minWidth: 40, height: 36, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  periodRow: { flexDirection: 'row', gap: 10, marginTop: 8, marginBottom: 14 },
  periodBtn: { flex: 1, height: 42, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  confirmBtn: { height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  confirmText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
});
