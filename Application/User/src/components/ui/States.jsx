import React from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { RADIUS } from '../../theme/theme';
import { PrimaryButton, SecondaryButton } from './Buttons';

export function LoadingSkeleton({ label = 'Loading...' }) {
  const { theme } = useTheme();
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={theme.colors.primary} />
      <Text style={{ color: theme.colors.textSecondary, fontSize: 13, marginTop: 10 }}>{label}</Text>
    </View>
  );
}

export function EmptyState({ title, subtitle, actionLabel, onAction }) {
  const { theme } = useTheme();
  return (
    <View style={[styles.box, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      <Text style={[styles.title, { color: theme.colors.text }]}>{title}</Text>
      {!!subtitle && <Text style={[styles.sub, { color: theme.colors.textSecondary }]}>{subtitle}</Text>}
      {!!actionLabel && onAction && (
        <PrimaryButton title={actionLabel} onPress={onAction} style={{ marginTop: 12, width: '100%' }} />
      )}
    </View>
  );
}

export function ErrorState({ message = 'Unable to connect to server', onRetry }) {
  const { theme } = useTheme();
  return (
    <View style={[styles.box, { backgroundColor: theme.colors.dangerBg, borderColor: theme.colors.danger }]}>
      <Text style={[styles.title, { color: theme.colors.danger }]}>{message}</Text>
      {onRetry && (
        <TouchableOpacity
          onPress={onRetry}
          style={[styles.retryBtn, { backgroundColor: theme.colors.primary }]}
        >
          <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>Retry</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

export function StatusIndicator({ status }) {
  const { theme } = useTheme();
  const s = String(status || '').toLowerCase();
  const isOk = s === 'completed' || s === 'paid' || s === 'approved' || s === 'delivered' || s === 'active';
  const isBad = s === 'failed' || s === 'cancelled' || s === 'rejected' || s === 'blocked';
  const bg = isOk ? theme.colors.successBg : isBad ? theme.colors.dangerBg : theme.colors.warningBg;
  const fg = isOk ? theme.colors.success : isBad ? theme.colors.danger : theme.colors.warningText;
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={{ color: fg, fontSize: 10, fontWeight: '800', textTransform: 'uppercase' }}>{status}</Text>
    </View>
  );
}

export function ConfirmationDialog({ visible, title, message, onConfirm, onCancel, confirmLabel = 'Confirm' }) {
  const { theme } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.modalBg}>
        <View style={[styles.modalCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Text style={[styles.title, { color: theme.colors.text }]}>{title}</Text>
          <Text style={[styles.sub, { color: theme.colors.textSecondary }]}>{message}</Text>
          <View style={styles.modalBtns}>
            <SecondaryButton title="Cancel" onPress={onCancel} style={{ flex: 1 }} />
            <PrimaryButton title={confirmLabel} onPress={onConfirm} style={{ flex: 1 }} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  center: { padding: 32, alignItems: 'center', justifyContent: 'center' },
  box: { borderRadius: RADIUS.lg, borderWidth: 1, padding: 20, alignItems: 'center', gap: 6 },
  title: { fontSize: 15, fontWeight: '700', textAlign: 'center' },
  sub: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  retryBtn: { marginTop: 10, paddingHorizontal: 20, paddingVertical: 10, borderRadius: RADIUS.md },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.full },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: RADIUS.xl, borderWidth: 1, padding: 20, gap: 10 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 8 },
});
