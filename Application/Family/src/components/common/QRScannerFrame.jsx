import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Flashlight, QrCode } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const QRScannerFrame = ({
  title = 'Align Moi QR Code inside frame',
  subtitle = 'Camera scans physical & digital Moi QR cards with live backend verification',
  flashOn = false,
  onToggleFlash,
  status = 'idle', // 'idle' | 'scanning' | 'valid' | 'invalid'
  children,
}) => {
  const { theme } = useTheme();
  const frameBorder =
    status === 'valid'
      ? theme.colors.success
      : status === 'invalid'
        ? theme.colors.danger
        : theme.colors.secondary;

  return (
    <View
      style={[
        styles.wrapper,
        { backgroundColor: theme.colors.heroBg, borderColor: theme.colors.goldBorder },
        theme.shadows.lg,
      ]}>
      <View style={styles.topActions}>
        <Text style={[TYPOGRAPHY.overline, { color: theme.colors.heroTextMuted }]}>
          QR MOI SCANNER
        </Text>
        {onToggleFlash && (
          <TouchableOpacity
            onPress={onToggleFlash}
            style={[styles.flashBtn, { backgroundColor: theme.colors.heroSurface }]}>
            <Flashlight size={16} color={flashOn ? theme.colors.secondary : theme.colors.white} />
            <Text style={[TYPOGRAPHY.captionMedium, styles.flashText, { color: theme.colors.white }]}>
              {flashOn ? 'Flash On' : 'Flash Off'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={[styles.viewfinder, { borderColor: frameBorder }]}>
        <QrCode size={68} color={theme.colors.secondary} />
        <Text style={[TYPOGRAPHY.subtitle, styles.title, { color: theme.colors.white }]}>
          {title}
        </Text>
        <Text style={[TYPOGRAPHY.caption, styles.subtitle, { color: theme.colors.heroTextMuted }]}>
          {subtitle}
        </Text>
        {children}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  flashBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.full,
  },
  flashText: {
    marginLeft: 6,
  },
  viewfinder: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  title: {
    marginTop: SPACING.md,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: SPACING.xs,
    textAlign: 'center',
  },
});

export default QRScannerFrame;
