import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../styles/theme';
import PrimaryButton from '../buttons/PrimaryButton';

const ConfirmModal = ({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmVariant = 'primary',
  loading = false,
  onConfirm,
  onCancel,
}) => {
  const { theme } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}>
      <TouchableOpacity
        activeOpacity={1}
        onPress={onCancel}
        style={[styles.overlay, { backgroundColor: theme.colors.overlay }]}>
        <TouchableOpacity
          activeOpacity={1}
          style={[
            styles.dialog,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}>
          <Text style={[TYPOGRAPHY.h3, { color: theme.colors.text }]}>{title}</Text>
          <Text
            style={[
              TYPOGRAPHY.body,
              { color: theme.colors.textSecondary, marginTop: SPACING.sm },
            ]}>
            {message}
          </Text>
          <View style={styles.actions}>
            <PrimaryButton
              title={cancelLabel}
              variant="outline"
              onPress={onCancel}
              disabled={loading}
              style={styles.actionBtn}
            />
            <PrimaryButton
              title={confirmLabel}
              variant={confirmVariant}
              loading={loading}
              onPress={onConfirm}
              style={styles.actionBtn}
            />
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  dialog: {
    width: '100%',
    maxWidth: 400,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.xl,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: SPACING.sm,
    marginTop: SPACING.xl,
  },
  actionBtn: {
    flex: 1,
  },
});

export default ConfirmModal;
