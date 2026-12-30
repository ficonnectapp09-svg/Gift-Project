import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, PermissionsAndroid, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Camera } from 'react-native-camera-kit';
import { launchImageLibrary } from 'react-native-image-picker';
import { Flashlight, Image as ImageIcon, Link2, QrCode, RefreshCw } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { userApi } from '../services/userApi';
import { AppHeader, FormInput, KeyboardAwareModal, PrimaryButton, SecondaryButton } from '../components/ui';

export default function ScanScreen({ navigation }) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [hasPermission, setHasPermission] = useState(Platform.OS === 'ios');
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [linkModal, setLinkModal] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [validating, setValidating] = useState(false);
  const [error, setError] = useState('');
  const lastCodeRef = useRef('');

  const requestCameraPermission = async () => {
    setError('');
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA, {
          title: 'Camera Permission',
          message: 'Gift Project needs camera access to scan event invitation QR codes.',
          buttonPositive: 'Allow',
          buttonNegative: 'Deny',
        });
        const ok = granted === PermissionsAndroid.RESULTS.GRANTED;
        setHasPermission(ok);
        setPermissionDenied(!ok);
      } catch {
        setHasPermission(false);
        setPermissionDenied(true);
      }
    } else {
      setHasPermission(true);
    }
  };

  useEffect(() => {
    requestCameraPermission();
  }, []);

  const validateAndOpen = async (rawValue) => {
    const trimmed = String(rawValue || '').trim();
    if (!trimmed || validating || lastCodeRef.current === trimmed) return;
    lastCodeRef.current = trimmed;
    setValidating(true);
    setError('');
    try {
      const result = await userApi.validateQr(trimmed);
      setLinkModal(false);
      navigation.navigate('EventDetail', { slug: result.publicSlug });
      setTimeout(() => {
        lastCodeRef.current = '';
      }, 1500);
    } catch (err) {
      lastCodeRef.current = '';
      setError(err?.response?.data?.message || 'Invalid or blocked QR code.');
    } finally {
      setValidating(false);
    }
  };

  const handlePickFromGallery = async () => {
    setError('');
    const res = await launchImageLibrary({ mediaType: 'photo', selectionLimit: 1 });
    if (res?.didCancel) return;
    if (!res?.assets?.[0]?.uri) {
      setError('No image selected.');
      return;
    }
    setLinkModal(true);
    setError('Image selected. Paste the invitation link below if offline image decoding is unavailable.');
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#12080B' }}>
      <AppHeader
        title="Scan QR"
        onBack={() => navigation.goBack()}
        rightElement={
          <TouchableOpacity onPress={() => setTorchOn((v) => !v)} style={{ padding: 6 }}>
            <Flashlight color={torchOn ? '#D4AF37' : '#FFFFFF'} size={22} />
          </TouchableOpacity>
        }
      />

      <View style={styles.cameraArea}>
        {hasPermission ? (
          <Camera
            style={StyleSheet.absoluteFill}
            scanBarcode
            showFrame
            laserColor="#D4AF37"
            frameColor="#D4AF37"
            torchMode={torchOn ? 'on' : 'off'}
            onReadCode={(event) => {
              const code = event?.nativeEvent?.codeStringValue;
              if (code) validateAndOpen(code);
            }}
          />
        ) : (
          <View style={styles.permBox}>
            <QrCode color="#D4AF37" size={48} />
            <Text style={styles.permText}>
              {permissionDenied ? 'Camera permission denied. Allow camera access or enter an invitation link below.' : 'Requesting camera permission...'}
            </Text>
            <TouchableOpacity style={[styles.retryBtn, { backgroundColor: theme.colors.primary }]} onPress={requestCameraPermission}>
              <RefreshCw color="#fff" size={14} />
              <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>Grant Camera Access</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.reticleWrap} pointerEvents="none">
          <View style={styles.reticle}>
            <View style={[styles.corner, styles.cTL]} />
            <View style={[styles.corner, styles.cTR]} />
            <View style={[styles.corner, styles.cBL]} />
            <View style={[styles.corner, styles.cBR]} />
          </View>
        </View>

        <View style={styles.overlayBottom}>
          {validating && <ActivityIndicator color="#D4AF37" style={{ marginBottom: 6 }} />}
          {!!error && <Text style={styles.errText}>{error}</Text>}
          <Text style={styles.scanHint}>Scan the Event QR Code</Text>
        </View>
      </View>

      <View style={[styles.bottomBar, { paddingBottom: Math.max(18, insets.bottom + 8), backgroundColor: '#2A0B15' }]}>
        <TouchableOpacity style={styles.bottomBtn} onPress={handlePickFromGallery}>
          <ImageIcon color="#E8C981" size={20} />
          <Text style={styles.bottomLabel}>Upload from Gallery</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.bottomBtn} onPress={() => setLinkModal(true)}>
          <Link2 color="#E8C981" size={20} />
          <Text style={styles.bottomLabel}>Enter Invite Link</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAwareModal visible={linkModal} onRequestClose={() => setLinkModal(false)}>
        <Text style={{ color: theme.colors.text, fontSize: 16, fontWeight: '800' }}>Enter Invitation Link or Code</Text>
        <FormInput value={manualInput} onChangeText={setManualInput} placeholder="https://.../invite/slug or code" />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <SecondaryButton title="Cancel" onPress={() => setLinkModal(false)} style={{ flex: 1 }} />
          <PrimaryButton title="Open" onPress={() => validateAndOpen(manualInput)} loading={validating} style={{ flex: 1 }} />
        </View>
      </KeyboardAwareModal>
    </View>
  );
}

const styles = StyleSheet.create({
  cameraArea: { flex: 1, position: 'relative', justifyContent: 'center', alignItems: 'center' },
  permBox: { padding: 24, alignItems: 'center', gap: 12 },
  permText: { color: '#F8F5F6', textAlign: 'center', fontSize: 13 },
  retryBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
  overlayBottom: { position: 'absolute', bottom: 18, left: 20, right: 20, alignItems: 'center', gap: 6 },
  scanHint: { color: '#F8F5F6', fontSize: 14, fontWeight: '700', backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20 },
  errText: { color: '#FCA5A5', backgroundColor: 'rgba(69,10,10,0.85)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, fontSize: 12, textAlign: 'center' },
  bottomBar: { flexDirection: 'row', paddingHorizontal: 16, paddingTop: 14, gap: 12 },
  bottomBtn: { flex: 1, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 14, paddingVertical: 12, alignItems: 'center', gap: 6, borderWidth: 1, borderColor: 'rgba(232,201,129,0.35)' },
  bottomLabel: { color: '#F8F5F6', fontSize: 12, fontWeight: '700' },
  reticleWrap: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', paddingBottom: 36 },
  reticle: { width: 220, height: 220, position: 'relative' },
  corner: { position: 'absolute', width: 32, height: 32, borderColor: '#E8C981' },
  cTL: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 12 },
  cTR: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 12 },
  cBL: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 12 },
  cBR: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 12 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: 20, borderWidth: 1, padding: 20, gap: 12 },
});
