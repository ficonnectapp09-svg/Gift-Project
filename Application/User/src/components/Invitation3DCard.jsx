import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Linking,
  Modal,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useTheme } from '../context/ThemeContext';

export default function Invitation3DCard({ data, slug, isAuthenticated, onSelectGiftPress }) {
  const { theme } = useTheme();
  const [pageIdx, setPageIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [staticMode, setStaticMode] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const rotateAnim = useRef(new Animated.Value(0)).current;
  const flipAnim = useRef(new Animated.Value(0)).current;
  const lastRotRef = useRef(0);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (enabled) setStaticMode(true);
    });
  }, []);

  const event = data?.event;
  const qr = data?.qr;
  const isDual = event?.eventStructure === 'dual';
  const primaryTitle = isDual
    ? `${event?.brideName || 'Bride'} & ${event?.groomName || 'Groom'}`
    : event?.honoreeName || event?.eventName || 'Celebration';

  const pages = useMemo(() => {
    const list = [
      {
        key: 'cover',
        label: 'FRONT COVER',
        title: primaryTitle,
        subtitle: `${data?.eventType?.name || event?.eventName || 'Event'} • ${(qr?.familySide || 'bride').toUpperCase()} FAMILY`,
        body: event?.greetingConfig?.headline || 'Cordially Inviting You & Your Family',
      },
      {
        key: 'greeting',
        label: 'FAMILY GREETINGS',
        title: data?.invitingFamily?.familyHeadName ? `From ${data.invitingFamily.familyHeadName}` : 'Warm Family Greetings',
        subtitle: data?.invitingFamily?.city || '',
        body: event?.greetingConfig?.message || data?.eventType?.greetingTemplate || 'Your presence and blessings mean everything.',
      },
      {
        key: 'details',
        label: 'EVENT DETAILS',
        title: 'Date, Time & Venue',
        subtitle: event?.weddingDate ? `${new Date(event.weddingDate).toLocaleDateString('en-IN')} • ${event?.weddingTime || ''}` : '',
        body: `${event?.venue || ''}${event?.district ? `, ${event.district}` : ''}`,
      },
      {
        key: 'schedule',
        label: 'EVENT SCHEDULE',
        title: 'Ceremony Timings',
        subtitle: event?.weddingTime || '',
        body: event?.dynamicProfile?.schedule || `Ceremony begins at ${event?.weddingTime || '10:00 AM'} at ${event?.venue || 'the venue'}.`,
      },
      {
        key: 'gifts',
        label: 'GIFT OPTIONS',
        title: 'Moi & Gift Sponsorship',
        subtitle: `${(data?.giftPlans || []).length} Gift Plans • ${(data?.travelPlans || []).length} Travel Plans`,
        body: 'Select Money Moi, Product Gift, Gold/Silver, or Travel Gift in the step-by-step checkout below.',
      },
    ];

    if (isAuthenticated && data?.previousGiftRelationship) {
      list.push({
        key: 'relationship',
        label: 'PREVIOUS GIFT RELATIONSHIP',
        title: 'Private Gift History',
        subtitle: data.previousGiftRelationship.previousContributorName,
        body: `Previously contributed ₹${Number(data.previousGiftRelationship.totalConfirmedMonetary || 0).toLocaleString('en-IN')} across ${data.previousGiftRelationship.contributionCount} gift(s).`,
      });
    }

    list.push({
      key: 'qr',
      label: 'COLLECTION QR',
      title: 'Authorized Collection QR',
      subtitle: `QR ID: ${qr?.qrCodeId || ''}`,
      body: 'Scan or proceed below to send your gift securely.',
    });

    return list;
  }, [data, event, isAuthenticated, primaryTitle, qr]);

  const currentPage = pages[pageIdx] || pages[0];

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => !staticMode && Math.abs(g.dx) > 10,
      onPanResponderMove: (_, g) => {
        if (staticMode) return;
        const clamped = Math.max(-35, Math.min(35, lastRotRef.current + g.dx * 0.25));
        rotateAnim.setValue(clamped);
      },
      onPanResponderRelease: (_, g) => {
        if (staticMode) return;
        if (g.dx < -60 && pageIdx < pages.length - 1) {
          setPageIdx((i) => Math.min(pages.length - 1, i + 1));
        } else if (g.dx > 60 && pageIdx > 0) {
          setPageIdx((i) => Math.max(0, i - 1));
        }
        lastRotRef.current = 0;
        Animated.spring(rotateAnim, { toValue: 0, useNativeDriver: true }).start();
      },
    })
  ).current;

  const toggleFlip = () => {
    const next = !flipped;
    setFlipped(next);
    Animated.spring(flipAnim, { toValue: next ? 1 : 0, useNativeDriver: true }).start();
  };

  const resetRotation = () => {
    lastRotRef.current = 0;
    setFlipped(false);
    Animated.parallel([
      Animated.spring(rotateAnim, { toValue: 0, useNativeDriver: true }),
      Animated.spring(flipAnim, { toValue: 0, useNativeDriver: true }),
    ]).start();
  };

  const dragRotateY = rotateAnim.interpolate({
    inputRange: [-35, 0, 35],
    outputRange: ['-35deg', '0deg', '35deg'],
  });
  const frontFlipY = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });
  const backFlipY = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['180deg', '360deg'],
  });

  const heroBg = qr?.familySide === 'groom' ? '#065f46' : qr?.familySide === 'host' ? '#3730a3' : '#7A1330';

  const renderCard = () => (
    <View style={{ gap: 10 }}>
      <View style={styles.toolbar}>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 12, fontWeight: '700' }}>
          3D Card ({pageIdx + 1}/{pages.length})
        </Text>
        <View style={styles.toolBtns}>
          <TouchableOpacity style={[styles.toolChip, { borderColor: theme.colors.border }]} onPress={() => setStaticMode((v) => !v)}>
            <Text style={{ color: theme.colors.text, fontSize: 11, fontWeight: '600' }}>{staticMode ? '3D On' : 'Static'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.toolChip, { borderColor: theme.colors.border }]} onPress={toggleFlip}>
            <Text style={{ color: theme.colors.text, fontSize: 11, fontWeight: '600' }}>Flip</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.toolChip, { borderColor: theme.colors.border }]} onPress={resetRotation}>
            <Text style={{ color: theme.colors.text, fontSize: 11, fontWeight: '600' }}>Reset</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.toolChip, { borderColor: theme.colors.border }]} onPress={() => setFullscreen((v) => !v)}>
            <Text style={{ color: theme.colors.text, fontSize: 11, fontWeight: '600' }}>{fullscreen ? 'Close' : 'Expand'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View {...panResponder.panHandlers} style={{ minHeight: 240 }}>
        <Animated.View
          style={[
            styles.cardFace,
            { backgroundColor: heroBg, backfaceVisibility: 'hidden' },
            !staticMode && {
              transform: [{ perspective: 1200 }, { rotateY: dragRotateY }, { rotateY: frontFlipY }],
            },
          ]}
        >
          <Text style={styles.badge}>{currentPage.label} • Swipe or Drag</Text>
          <Text style={styles.title}>{currentPage.title}</Text>
          {!!currentPage.subtitle && <Text style={styles.sub}>{currentPage.subtitle}</Text>}
          <Text style={styles.body}>{currentPage.body}</Text>

          {currentPage.key === 'details' && (
            <TouchableOpacity
              onPress={() =>
                Linking.openURL(`https://maps.google.com/?q=${encodeURIComponent(`${event?.venue || ''} ${event?.district || ''}`)}`)
              }
            >
              <Text style={[styles.sub, { textDecorationLine: 'underline', marginTop: 4 }]}>Open Venue in Maps →</Text>
            </TouchableOpacity>
          )}

          {currentPage.key === 'qr' && (
            <View style={{ backgroundColor: '#fff', padding: 8, borderRadius: 12, alignSelf: 'flex-start', marginTop: 6 }}>
              <QRCode value={`https://giftproject.in/invite/${slug}`} size={90} />
            </View>
          )}

          {currentPage.key === 'gifts' && onSelectGiftPress && (
            <TouchableOpacity
              onPress={onSelectGiftPress}
              style={{ backgroundColor: '#FDE68A', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, alignSelf: 'flex-start', marginTop: 6 }}
            >
              <Text style={{ color: '#241419', fontWeight: '800', fontSize: 12 }}>Send Gift Below ↓</Text>
            </TouchableOpacity>
          )}
        </Animated.View>

        {!staticMode && (
          <Animated.View
            pointerEvents={flipped ? 'auto' : 'none'}
            style={[
              styles.cardFace,
              styles.backFace,
              { backgroundColor: theme.colors.surface, borderWidth: 2, borderColor: theme.colors.secondary, backfaceVisibility: 'hidden' },
              { transform: [{ perspective: 1200 }, { rotateY: dragRotateY }, { rotateY: backFlipY }] },
            ]}
          >
            <Text style={{ color: theme.colors.primary, fontWeight: '800', fontSize: 12, marginBottom: 8 }}>
              AUTHORIZED COLLECTION QR
            </Text>
            <View style={{ backgroundColor: '#fff', padding: 10, borderRadius: 14 }}>
              <QRCode value={`https://giftproject.in/invite/${slug}`} size={120} />
            </View>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 11, marginTop: 8 }}>
              QR ID: {qr?.qrCodeId}
            </Text>
          </Animated.View>
        )}
      </View>

      <View style={styles.navRow}>
        <TouchableOpacity
          disabled={pageIdx === 0}
          onPress={() => {
            setFlipped(false);
            flipAnim.setValue(0);
            setPageIdx((i) => Math.max(0, i - 1));
          }}
          style={[styles.navBtn, { borderColor: theme.colors.border, opacity: pageIdx === 0 ? 0.4 : 1 }]}
        >
          <Text style={{ color: theme.colors.text, fontSize: 12, fontWeight: '700' }}>← Prev</Text>
        </TouchableOpacity>
        <View style={styles.dots}>
          {pages.map((p, idx) => (
            <View
              key={p.key}
              style={[
                styles.dot,
                { backgroundColor: idx === pageIdx ? theme.colors.primary : theme.colors.border, width: idx === pageIdx ? 18 : 7 },
              ]}
            />
          ))}
        </View>
        <TouchableOpacity
          disabled={pageIdx === pages.length - 1}
          onPress={() => {
            setFlipped(false);
            flipAnim.setValue(0);
            setPageIdx((i) => Math.min(pages.length - 1, i + 1));
          }}
          style={[styles.navBtn, { borderColor: theme.colors.border, opacity: pageIdx === pages.length - 1 ? 0.4 : 1 }]}
        >
          <Text style={{ color: theme.colors.text, fontSize: 12, fontWeight: '700' }}>Next →</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <>
      {renderCard()}
      <Modal visible={fullscreen} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={[styles.modalCard, { backgroundColor: theme.colors.background }]}>{renderCard()}</View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  toolBtns: { flexDirection: 'row', gap: 6 },
  toolChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1 },
  cardFace: { borderRadius: 20, padding: 20, minHeight: 240, justifyContent: 'center', gap: 6 },
  backFace: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center' },
  badge: { color: '#FDE68A', fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
  title: { color: '#FFFFFF', fontSize: 23, fontWeight: '800' },
  sub: { color: '#FEF3C7', fontSize: 13, fontWeight: '600' },
  body: { color: '#FFE4E6', fontSize: 13, lineHeight: 19 },
  navRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  navBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, borderWidth: 1 },
  dots: { flexDirection: 'row', gap: 5, alignItems: 'center' },
  dot: { height: 7, borderRadius: 4 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: 16 },
  modalCard: { borderRadius: 22, padding: 16 },
});
