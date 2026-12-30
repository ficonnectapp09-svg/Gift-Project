import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Image,
  Linking,
  Modal,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Calendar, ChevronLeft, ChevronRight, MapPin, Maximize2, RotateCcw } from 'lucide-react-native';
import QRCode from 'react-native-qrcode-svg';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '../context/ThemeContext';
import { TYPOGRAPHY } from '../theme/theme';

function CornerOrnament({ position }) {
  const rotate =
    position === 'tr' ? '90deg' : position === 'br' ? '180deg' : position === 'bl' ? '270deg' : '0deg';
  const posStyle =
    position === 'tl'
      ? { top: 8, left: 8 }
      : position === 'tr'
      ? { top: 8, right: 8 }
      : position === 'br'
      ? { bottom: 8, right: 8 }
      : { bottom: 8, left: 8 };
  return (
    <View style={[{ position: 'absolute', transform: [{ rotate }] }, posStyle]} pointerEvents="none">
      <Svg width={28} height={28} viewBox="0 0 28 28">
        <Path d="M2 22 C2 10 10 2 22 2" stroke="#D4AF37" strokeWidth="1.8" fill="none" />
        <Path d="M2 14 C6 8 8 6 14 2" stroke="#E8C981" strokeWidth="1.2" fill="none" />
        <Circle cx="6" cy="6" r="2.2" fill="#D4AF37" />
      </Svg>
    </View>
  );
}

export default function InvitationBook({ data, slug, isAuthenticated }) {
  const { theme } = useTheme();
  const [pageIdx, setPageIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [staticMode, setStaticMode] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  const rotateAnim = useRef(new Animated.Value(0)).current;
  const flipAnim = useRef(new Animated.Value(0)).current;
  const openAnim = useRef(new Animated.Value(0.92)).current;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (enabled) setStaticMode(true);
    });
    Animated.spring(openAnim, { toValue: 1, useNativeDriver: true }).start();
  }, [openAnim]);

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
        isCover: true,
        label: 'Front Cover',
        title: event?.eventName || 'Wedding Ceremony',
        subtitle: primaryTitle,
        body: event?.greetingConfig?.headline || 'Cordially Inviting You & Your Family',
      },
      {
        key: 'greeting',
        label: 'Family Greeting',
        title: 'You are Invited',
        subtitle: data?.invitingFamily?.familyHeadName ? `${data.invitingFamily.familyHeadName} Family` : 'Host Family',
        body:
          event?.greetingConfig?.message ||
          data?.eventType?.greetingTemplate ||
          'cordially invites you to share in our celebration.',
      },
      {
        key: 'details',
        label: 'Event Details',
        title: primaryTitle,
        subtitle: event?.weddingDate
          ? `${new Date(event.weddingDate).toLocaleDateString('en-IN', { dateStyle: 'long' })} • ${event?.weddingTime || ''}`
          : '',
        body: `${event?.venue || ''}${event?.address ? `, ${event.address}` : ''}${event?.district ? `, ${event.district}` : ''}`,
      },
      {
        key: 'schedule',
        label: 'Event Schedule',
        title: 'Ceremony Schedule',
        subtitle: event?.weddingTime || 'Main Muhurtham',
        body: event?.dynamicProfile?.schedule || `Ceremony begins at ${event?.weddingTime || '09:30 AM'} at ${event?.venue || 'the venue'}.`,
      },
      {
        key: 'gifts',
        label: 'Gift Options',
        title: 'Blessings & Gift Options',
        subtitle: `${(data?.giftPlans || []).length} Gift Plans • ${(data?.travelPlans || []).length} Travel Plans`,
        body: 'Money Moi, Product Gift, Gold/Silver Gift, and Travel Sponsorships are open.',
      },
    ];

    if (isAuthenticated && data?.previousGiftRelationship) {
      list.push({
        key: 'relationship',
        label: 'Previous Gift Relationship',
        title: 'Private Gift History',
        subtitle: data.previousGiftRelationship.previousContributorName,
        body: `Previously contributed ₹${Number(data.previousGiftRelationship.totalConfirmedMonetary || 0).toLocaleString('en-IN')} across ${data.previousGiftRelationship.contributionCount} gift(s).`,
      });
    }

    list.push({
      key: 'qr',
      label: 'Collection QR',
      title: 'Authorized Collection QR',
      subtitle: `QR ID: ${qr?.qrCodeId || ''}`,
      body: 'Scan or tap Send Gift below to contribute securely.',
    });

    return list;
  }, [data, event, isAuthenticated, primaryTitle, qr]);

  const currentPage = pages[pageIdx] || pages[0];

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => !staticMode && Math.abs(g.dx) > 10,
      onPanResponderMove: (_, g) => {
        if (staticMode) return;
        const clamped = Math.max(-32, Math.min(32, g.dx * 0.25));
        rotateAnim.setValue(clamped);
      },
      onPanResponderRelease: (_, g) => {
        if (staticMode) return;
        if (g.dx < -55 && pageIdx < pages.length - 1) {
          setPageIdx((i) => Math.min(pages.length - 1, i + 1));
        } else if (g.dx > 55 && pageIdx > 0) {
          setPageIdx((i) => Math.max(0, i - 1));
        }
        Animated.spring(rotateAnim, { toValue: 0, useNativeDriver: true }).start();
      },
    })
  ).current;

  const goPrev = () => {
    setFlipped(false);
    flipAnim.setValue(0);
    setPageIdx((i) => Math.max(0, i - 1));
  };

  const goNext = () => {
    setFlipped(false);
    flipAnim.setValue(0);
    setPageIdx((i) => Math.min(pages.length - 1, i + 1));
  };

  const toggleFlip = () => {
    const next = !flipped;
    setFlipped(next);
    Animated.spring(flipAnim, { toValue: next ? 1 : 0, useNativeDriver: true }).start();
  };

  const resetRotation = () => {
    setFlipped(false);
    setZoomed(false);
    Animated.parallel([
      Animated.spring(rotateAnim, { toValue: 0, useNativeDriver: true }),
      Animated.spring(flipAnim, { toValue: 0, useNativeDriver: true }),
    ]).start();
  };

  const dragRotateY = rotateAnim.interpolate({
    inputRange: [-32, 0, 32],
    outputRange: ['-32deg', '0deg', '32deg'],
  });
  const frontFlipY = flipAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  const backFlipY = flipAnim.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] });

  const renderBook = () => (
    <View style={{ gap: 12 }}>
      {/* Top 3D Controls */}
      <View style={styles.toolbar}>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 12, fontWeight: '600' }}>
          Swipe or Rotate to View
        </Text>
        <View style={styles.toolBtns}>
          <TouchableOpacity style={[styles.toolChip, { borderColor: theme.colors.border }]} onPress={() => setStaticMode((v) => !v)}>
            <Text style={{ color: theme.colors.text, fontSize: 11, fontWeight: '600' }}>{staticMode ? '3D On' : 'Static'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.toolChip, { borderColor: theme.colors.border }]} onPress={toggleFlip}>
            <Text style={{ color: theme.colors.text, fontSize: 11, fontWeight: '600' }}>Flip</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.toolChip, { borderColor: theme.colors.border }]} onPress={resetRotation}>
            <RotateCcw color={theme.colors.text} size={13} />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.toolChip, { borderColor: theme.colors.border }]} onPress={() => setFullscreen((v) => !v)}>
            <Maximize2 color={theme.colors.text} size={13} />
          </TouchableOpacity>
        </View>
      </View>

      {/* 3D Book Stage with Floating Side Arrows */}
      <View style={styles.bookStageWrap}>
        <Animated.View
          {...panResponder.panHandlers}
          style={{ flex: 1, minHeight: 345, transform: [{ scale: zoomed ? 1.06 : openAnim }] }}
        >
          <Animated.View
            style={[
              styles.bookShadow,
              { backfaceVisibility: 'hidden' },
              !staticMode && { transform: [{ perspective: 1200 }, { rotateY: dragRotateY }, { rotateY: frontFlipY }] },
            ]}
          >
            {currentPage.isCover ? (
              <View style={styles.coverRow}>
                <View style={[styles.coverFace, { backgroundColor: '#780B2C', borderColor: '#D4AF37' }]}>
                  <CornerOrnament position="tl" />
                  <CornerOrnament position="tr" />
                  <CornerOrnament position="bl" />
                  <CornerOrnament position="br" />
                  <View style={styles.coverInnerBorder}>
                    {event?.eventPhotos?.[0] ? (
                      <Image source={{ uri: event.eventPhotos[0] }} style={styles.coverPhoto} />
                    ) : (
                      <Image source={require('../assets/logo.png')} style={styles.coverLogo} resizeMode="contain" />
                    )}
                    <Text style={[styles.coverTitle, { fontFamily: TYPOGRAPHY.serif }]}>{currentPage.title}</Text>
                    <Text style={styles.coverCouple}>{currentPage.subtitle}</Text>
                    <Text style={styles.coverTag}>{currentPage.body}</Text>
                  </View>
                </View>
                {/* Gold Book Pages Edge + Ribbon Tie */}
                <View style={styles.bookPagesEdge}>
                  <View style={styles.ribbonBow} />
                </View>
              </View>
            ) : (
              <View style={[styles.parchmentFace, { backgroundColor: '#FAF6ED', borderColor: '#D4AF37' }]}>
                <CornerOrnament position="tl" />
                <CornerOrnament position="tr" />
                <CornerOrnament position="bl" />
                <CornerOrnament position="br" />
                <View style={styles.parchmentInner}>
                  <Text style={[styles.parchmentHeading, { fontFamily: TYPOGRAPHY.serif }]}>{currentPage.title}</Text>
                  <View style={styles.ornateDivider} />
                  {!!currentPage.subtitle && (
                    <Text style={styles.parchmentSub}>{currentPage.subtitle}</Text>
                  )}
                  <Text style={styles.parchmentBody}>{currentPage.body}</Text>

                  {(currentPage.key === 'details' || currentPage.key === 'greeting') && !!event?.weddingDate && (
                    <View style={styles.detailMeta}>
                      <View style={styles.metaRow}>
                        <Calendar color="#780B2C" size={16} />
                        <Text style={styles.metaText}>
                          {new Date(event.weddingDate).toLocaleDateString('en-IN', { dateStyle: 'long' })} • {event?.weddingTime}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={styles.metaRow}
                        onPress={() =>
                          Linking.openURL(`https://maps.google.com/?q=${encodeURIComponent(`${event?.venue || ''} ${event?.district || ''}`)}`)
                        }
                      >
                        <MapPin color="#780B2C" size={16} />
                        <Text style={[styles.metaText, { textDecorationLine: 'underline' }]}>
                          {event?.venue}{event?.district ? `, ${event.district}` : ''}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {currentPage.key === 'qr' && (
                    <View style={styles.qrBox}>
                      <QRCode value={`https://giftproject.in/invite/${slug}`} size={115} />
                    </View>
                  )}
                </View>
              </View>
            )}
          </Animated.View>

          {!staticMode && (
            <Animated.View
              pointerEvents={flipped ? 'auto' : 'none'}
              style={[
                styles.backFace,
                { backgroundColor: '#490719', borderColor: '#D4AF37', backfaceVisibility: 'hidden' },
                { transform: [{ perspective: 1200 }, { rotateY: dragRotateY }, { rotateY: backFlipY }] },
              ]}
            >
              <Text style={styles.backTitle}>AUTHORIZED COLLECTION QR</Text>
              <View style={{ backgroundColor: '#fff', padding: 12, borderRadius: 14 }}>
                <QRCode value={`https://giftproject.in/invite/${slug}`} size={130} />
              </View>
              <Text style={styles.backSub}>QR ID: {qr?.qrCodeId}</Text>
            </Animated.View>
          )}
        </Animated.View>

        {/* Floating Left & Right Circular Arrows */}
        <TouchableOpacity
          disabled={pageIdx === 0}
          onPress={goPrev}
          style={[styles.floatArrow, styles.floatLeft, { opacity: pageIdx === 0 ? 0.35 : 0.9 }]}
        >
          <ChevronLeft color="#FFFFFF" size={18} />
        </TouchableOpacity>
        <TouchableOpacity
          disabled={pageIdx === pages.length - 1}
          onPress={goNext}
          style={[styles.floatArrow, styles.floatRight, { opacity: pageIdx === pages.length - 1 ? 0.35 : 0.9 }]}
        >
          <ChevronRight color="#FFFFFF" size={18} />
        </TouchableOpacity>
      </View>

      {/* Book Page Dots + Counter */}
      <View style={styles.navRow}>
        <TouchableOpacity disabled={pageIdx === 0} onPress={goPrev} style={{ padding: 6, opacity: pageIdx === 0 ? 0.3 : 1 }}>
          <ChevronLeft color={theme.colors.text} size={18} />
        </TouchableOpacity>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 13, fontWeight: '700' }}>
          {pageIdx + 1} / {pages.length}  •  {currentPage.label}
        </Text>
        <TouchableOpacity disabled={pageIdx === pages.length - 1} onPress={goNext} style={{ padding: 6, opacity: pageIdx === pages.length - 1 ? 0.3 : 1 }}>
          <ChevronRight color={theme.colors.text} size={18} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <>
      {renderBook()}
      <Modal visible={fullscreen} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={[styles.modalCard, { backgroundColor: theme.colors.background }]}>
            <TouchableOpacity onPress={() => setZoomed((z) => !z)} style={{ alignSelf: 'flex-end', marginBottom: 8 }}>
              <Text style={{ color: theme.colors.primary, fontWeight: '700', fontSize: 12 }}>{zoomed ? 'Reset Zoom' : 'Zoom In'}</Text>
            </TouchableOpacity>
            {renderBook()}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  toolBtns: { flexDirection: 'row', gap: 6 },
  toolChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, justifyContent: 'center' },
  bookStageWrap: { position: 'relative', justifyContent: 'center' },
  bookShadow: { borderRadius: 20, elevation: 7, shadowColor: '#000', shadowOpacity: 0.24, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  coverRow: { flexDirection: 'row', minHeight: 345 },
  coverFace: { flex: 1, borderTopLeftRadius: 18, borderBottomLeftRadius: 18, borderTopRightRadius: 8, borderBottomRightRadius: 8, borderWidth: 2, padding: 14, position: 'relative' },
  bookPagesEdge: {
    width: 14,
    backgroundColor: '#EFE4CA',
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
    borderWidth: 1,
    borderLeftWidth: 0,
    borderColor: '#D4AF37',
    justifyContent: 'center',
    alignItems: 'center',
  },
  ribbonBow: { width: 16, height: 28, borderRadius: 6, backgroundColor: '#D4AF37', borderWidth: 1, borderColor: '#B88A23' },
  coverInnerBorder: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: 'rgba(232,201,129,0.65)',
    padding: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  coverPhoto: { width: 104, height: 104, borderRadius: 52, borderWidth: 2, borderColor: '#D4AF37' },
  coverLogo: { width: 76, height: 76, backgroundColor: '#fff', borderRadius: 20 },
  coverTitle: { color: '#E8C981', fontSize: 28, fontWeight: '800', textAlign: 'center', fontStyle: 'italic' },
  coverCouple: { color: '#FFFFFF', fontSize: 17, fontWeight: '700', textAlign: 'center' },
  coverTag: { color: '#F3ECE0', fontSize: 12, textAlign: 'center' },
  parchmentFace: { borderRadius: 18, borderWidth: 2, padding: 14, minHeight: 345, position: 'relative' },
  parchmentInner: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: '#D4AF37',
    padding: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  parchmentHeading: { color: '#780B2C', fontSize: 26, fontWeight: '800', textAlign: 'center', fontStyle: 'italic' },
  ornateDivider: { width: 90, height: 1.5, backgroundColor: '#D4AF37', marginVertical: 2 },
  parchmentSub: { color: '#211B1C', fontSize: 15, fontWeight: '700', textAlign: 'center' },
  parchmentBody: { color: '#70676A', fontSize: 13, textAlign: 'center', lineHeight: 20 },
  detailMeta: { marginTop: 10, gap: 8, width: '100%' },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  metaText: { color: '#211B1C', fontSize: 13, fontWeight: '600' },
  qrBox: { backgroundColor: '#fff', padding: 10, borderRadius: 12, marginTop: 6 },
  backFace: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  backTitle: { color: '#E8C981', fontSize: 13, fontWeight: '800', letterSpacing: 1 },
  backSub: { color: '#F8F5F6', fontSize: 12 },
  floatArrow: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(33,27,28,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatLeft: { left: 6 },
  floatRight: { right: 6 },
  navRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 16 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: 16 },
  modalCard: { borderRadius: 22, padding: 16 },
});
