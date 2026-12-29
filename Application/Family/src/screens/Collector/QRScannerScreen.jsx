import React, { useState } from 'react';
import { PermissionsAndroid, Platform, StyleSheet, View } from 'react-native';
import { Camera, ShieldCheck } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import QRScannerFrame from '../../components/common/QRScannerFrame';
import FormInput from '../../components/forms/FormInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import ErrorState from '../../components/common/ErrorState';
import { useTheme } from '../../context/ThemeContext';
import { useNetwork } from '../../context/NetworkContext';
import { collectorService } from '../../services/collectorService';
import { COLLECTOR_ROUTES } from '../../constants/routes';
import { extractApiError } from '../../utils/errorHandler';
import { RADIUS, SPACING } from '../../theme/theme';

const QRScannerScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const { isConnected } = useNetwork();
  const [qrToken, setQrToken] = useState('');
  const [flashOn, setFlashOn] = useState(false);
  const [cameraGranted, setCameraGranted] = useState(Platform.OS !== 'android');
  const [scanStatus, setScanStatus] = useState('idle');
  const [verifying, setVerifying] = useState(false);
  const [apiError, setApiError] = useState(null);

  const requestCameraPermission = async () => {
    if (Platform.OS !== 'android') {
      setCameraGranted(true);
      return;
    }
    try {
      const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA, {
        title: 'Camera Permission Required',
        message: 'Moi Collector needs camera access to scan guest QR Moi cards.',
        buttonPositive: 'Allow',
        buttonNegative: 'Deny',
      });
      setCameraGranted(granted === PermissionsAndroid.RESULTS.GRANTED);
    } catch {
      setCameraGranted(false);
    }
  };

  const handleVerifyToken = async () => {
    const token = qrToken.trim();
    if (!token) {
      setScanStatus('invalid');
      setApiError('Scan or enter a valid QR Moi card token.');
      return;
    }
    if (!isConnected) {
      setScanStatus('invalid');
      setApiError('Internet connection is required to validate QR cards with the backend.');
      return;
    }
    setVerifying(true);
    setScanStatus('scanning');
    setApiError(null);
    try {
      const verified = await collectorService.verifyQrToken({ qrToken: token });
      setScanStatus('valid');
      navigation.navigate(COLLECTOR_ROUTES.GUEST_VERIFICATION, {
        verifiedCard: verified,
        qrToken: token,
      });
    } catch (err) {
      setScanStatus('invalid');
      setApiError(extractApiError(err));
    } finally {
      setVerifying(false);
    }
  };

  return (
    <ScreenWrapper scrollable>
      <AppHeader title="Scan Moi QR Card" subtitle="Backend-verified card validation" />

      {Boolean(apiError) && <ErrorState compact message={apiError} />}

      <QRScannerFrame
        flashOn={flashOn}
        onToggleFlash={() => setFlashOn((prev) => !prev)}
        status={scanStatus}
        title={cameraGranted ? 'Camera Ready for QR Scan' : 'Camera Permission Needed'}>
        {!cameraGranted && (
          <PrimaryButton
            title="Grant Camera Permission"
            size="sm"
            variant="secondary"
            icon={<Camera size={16} color={theme.colors.primary} />}
            onPress={requestCameraPermission}
            style={styles.permBtn}
          />
        )}
      </QRScannerFrame>

      <View
        style={[
          styles.manualCard,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          theme.shadows.sm,
        ]}>
        <FormInput
          label="Manual QR Token / Serial Entry"
          value={qrToken}
          onChangeText={(t) => {
            setQrToken(t);
            setScanStatus('idle');
            setApiError(null);
          }}
          placeholder="Enter QR token or serial (e.g., BRIDE-001)"
          autoCapitalize="none"
          leftIcon={<ShieldCheck size={18} color={theme.colors.primary} />}
          helperText="Every QR code is verified by the backend for wedding, family side, and card status."
        />

        <PrimaryButton
          title="Verify QR Card"
          onPress={handleVerifyToken}
          loading={verifying}
          disabled={!isConnected}
        />
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  permBtn: {
    marginTop: SPACING.md,
  },
  manualCard: {
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.lg,
  },
});

export default QRScannerScreen;
