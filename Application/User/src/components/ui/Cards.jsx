import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  ArrowLeft,
  Award,
  Baby,
  Cake,
  Calendar,
  ChevronRight,
  Clock,
  Heart,
  Home as HomeIcon,
  MapPin,
  Sparkles,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { RADIUS } from '../../theme/theme';
import { formatYYYYMMDDtoDDMMYYYY } from './DateTimePickers';
import { StatusIndicator } from './States';

export function AppHeader({ title, subtitle, onBack, rightElement, variant = 'light' }) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const isLight = variant === 'light';
  const bgColor = isLight ? theme.colors.surface : theme.colors.tabBar;
  const fgColor = isLight ? theme.colors.text : '#FFFFFF';
  const subColor = isLight ? theme.colors.textSecondary : 'rgba(255,255,255,0.78)';
  const backBg = isLight ? theme.colors.surfaceAlt : 'rgba(255,255,255,0.14)';
  const backBorder = isLight ? theme.colors.border : 'rgba(255,255,255,0.25)';

  return (
    <View
      style={[
        styles.header,
        {
          backgroundColor: bgColor,
          paddingTop: insets.top + 10,
          borderBottomWidth: 1,
          borderBottomColor: isLight ? theme.colors.border : 'transparent',
        },
      ]}
    >
      <View style={styles.headerLeft}>
        {onBack && (
          <TouchableOpacity
            onPress={onBack}
            activeOpacity={0.75}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            style={[styles.backBtn, { backgroundColor: backBg, borderColor: backBorder }]}
            accessibilityLabel="Back"
          >
            <ArrowLeft color={fgColor} size={18} />
          </TouchableOpacity>
        )}
        <View style={styles.headerTitleWrap}>
          <Text style={[styles.headerTitle, { color: fgColor }]} numberOfLines={1}>
            {title}
          </Text>
          {!!subtitle && (
            <Text style={[styles.headerSubtitle, { color: subColor }]} numberOfLines={1}>
              {subtitle}
            </Text>
          )}
        </View>
      </View>
      {rightElement ? <View style={styles.headerRight}>{rightElement}</View> : null}
    </View>
  );
}

export function SummaryCard({ items }) {
  const { theme } = useTheme();
  return (
    <View style={[styles.summaryCard, { backgroundColor: theme.colors.primary, borderColor: theme.colors.secondary }]}>
      <View style={styles.summaryRow}>
        {items.slice(0, 2).map((item, idx) => (
          <TouchableOpacity
            key={item.label}
            activeOpacity={0.8}
            onPress={item.onPress}
            style={[
              styles.summaryCell,
              idx === 0 && styles.summaryCellRightBorder,
              styles.summaryCellBottomBorder,
            ]}
          >
            <View style={styles.summaryInnerRow}>
              <View style={styles.summaryIconBadge}>{item.icon}</View>
              <View style={{ flex: 1 }}>
                <Text style={styles.summaryLabel}>{item.label}</Text>
                <Text style={styles.summaryValue} numberOfLines={1}>{item.value}</Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </View>
      <View style={styles.summaryRow}>
        {items.slice(2, 4).map((item, idx) => (
          <TouchableOpacity
            key={item.label}
            activeOpacity={0.8}
            onPress={item.onPress}
            style={[
              styles.summaryCell,
              idx === 0 && styles.summaryCellRightBorder,
              { paddingTop: 12, paddingBottom: 2 },
            ]}
          >
            <View style={styles.summaryInnerRow}>
              <View style={styles.summaryIconBadge}>{item.icon}</View>
              <View style={{ flex: 1 }}>
                <Text style={styles.summaryLabel}>{item.label}</Text>
                <Text style={styles.summaryValueSmall} numberOfLines={1}>{item.value}</Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

export function QuickActionCard({ icon, label, badgeCount, onPress }) {
  const { theme } = useTheme();
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[styles.quickCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
    >
      {badgeCount > 0 && (
        <View style={[styles.badgeCount, { backgroundColor: theme.colors.primary }]}>
          <Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{badgeCount}</Text>
        </View>
      )}
      {icon}
      <Text style={[styles.quickLabel, { color: theme.colors.text }]} numberOfLines={1}>{label}</Text>
    </TouchableOpacity>
  );
}

function getEventTypeIcon(code) {
  const c = String(code || '').toLowerCase();
  if (c.includes('birth') || c.includes('birthday')) return Cake;
  if (c.includes('naming') || c.includes('ear') || c.includes('baby')) return Baby;
  if (c.includes('house')) return HomeIcon;
  if (c.includes('retire') || c.includes('anniv')) return Award;
  if (c.includes('wedding') || c.includes('marriage') || c.includes('engage') || c.includes('recept')) return Heart;
  return Sparkles;
}

export function EventCard({ event, onPress }) {
  const { theme } = useTheme();
  const code = String(event.eventTypeCode || '').toLowerCase();
  const isDual =
    event.eventStructure === 'dual' ||
    Boolean(event.brideName && event.groomName) ||
    code.includes('wedding') ||
    code.includes('marriage') ||
    code.includes('engage');

  const title =
    event.brideName && event.groomName
      ? `${event.brideName} & ${event.groomName}`
      : event.honoreeName || event.eventName || 'Celebration Event';

  const dp = event.dynamicProfile || {};
  const photos = Array.isArray(event.eventPhotos) ? event.eventPhotos.filter(Boolean) : [];
  const bridePhoto = dp.bridePhoto || (isDual && photos.length >= 2 ? photos[0] : null);
  const groomPhoto = dp.groomPhoto || (isDual && photos.length >= 2 ? photos[1] : null);
  const singlePhoto = dp.couplePhoto || dp.honoreePhoto || dp.personPhoto || dp.familyPhoto || photos[0] || null;

  const formattedDate = event.weddingDate
    ? formatYYYYMMDDtoDDMMYYYY(new Date(event.weddingDate).toISOString().slice(0, 10))
    : '';
  const statusText = String(event.status || 'upcoming').replace(/_/g, ' ');
  const isCompleted = ['completed', 'cancelled'].includes(String(event.status || '').toLowerCase());
  const FallbackIcon = getEventTypeIcon(code || event.eventName);

  const invitingFamily =
    event.invitingFamilyName ||
    dp.familyName ||
    dp.hostFamilyName ||
    (event.brideFamilyId?.familyHeadName && event.groomFamilyId?.familyHeadName
      ? `${event.brideFamilyId.familyHeadName} & ${event.groomFamilyId.familyHeadName}`
      : event.hostFamilyId?.familyHeadName || event.brideFamilyId?.familyHeadName || event.groomFamilyId?.familyHeadName || '');

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPress}
      style={[styles.eventCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
    >
      {/* 16:9 Dynamic Event Media */}
      <View style={[styles.eventMediaWrap, { backgroundColor: theme.colors.surfaceAlt }]}>
        {isDual && bridePhoto && groomPhoto ? (
          <View style={styles.dualPhotoRow}>
            <View style={styles.dualPhotoHalf}>
              <Image source={{ uri: bridePhoto }} style={styles.fullImg} resizeMode="cover" />
              {!!event.brideName && (
                <View style={styles.personTag}>
                  <Text style={styles.personTagText} numberOfLines={1}>{event.brideName}</Text>
                </View>
              )}
            </View>
            <View style={styles.dualDivider} />
            <View style={styles.dualPhotoHalf}>
              <Image source={{ uri: groomPhoto }} style={styles.fullImg} resizeMode="cover" />
              {!!event.groomName && (
                <View style={styles.personTag}>
                  <Text style={styles.personTagText} numberOfLines={1}>{event.groomName}</Text>
                </View>
              )}
            </View>
          </View>
        ) : singlePhoto ? (
          <Image source={{ uri: singlePhoto }} style={styles.fullImg} resizeMode="cover" />
        ) : (
          <View style={styles.fallbackMedia}>
            <View style={[styles.fallbackIconCircle, { backgroundColor: theme.colors.surface, borderColor: theme.colors.secondary }]}>
              <FallbackIcon color={theme.colors.primary} size={32} />
            </View>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12, fontWeight: '700' }}>
              {event.eventName || 'Celebration'}
            </Text>
          </View>
        )}

        <View style={styles.mediaBadgeRow}>
          <View style={[styles.eventTypePill, { backgroundColor: theme.colors.primary }]}>
            <Text style={styles.eventTypePillText} numberOfLines={1}>{event.eventName || 'Event'}</Text>
          </View>
          <View style={[styles.statusPill, { backgroundColor: isCompleted ? 'rgba(30,41,59,0.85)' : 'rgba(22,128,60,0.9)' }]}>
            <Text style={styles.statusPillText}>{statusText.toUpperCase()}</Text>
          </View>
        </View>
      </View>

      {/* Card Body */}
      <View style={styles.eventBody}>
        <Text style={[styles.eventTitle, { color: theme.colors.text }]} numberOfLines={2}>
          {title}
        </Text>
        {!!invitingFamily && (
          <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: '700' }} numberOfLines={1}>
            Invited by {invitingFamily}
          </Text>
        )}

        <View style={styles.metaGrid}>
          {!!formattedDate && (
            <View style={styles.metaRow}>
              <Calendar color={theme.colors.primary} size={14} />
              <Text style={[styles.metaText, { color: theme.colors.textSecondary }]}>{formattedDate}</Text>
              {!!event.weddingTime && (
                <>
                  <Clock color={theme.colors.primary} size={14} style={{ marginLeft: 10 }} />
                  <Text style={[styles.metaText, { color: theme.colors.textSecondary }]}>{event.weddingTime}</Text>
                </>
              )}
            </View>
          )}
          {!!event.venue && (
            <View style={styles.metaRow}>
              <MapPin color={theme.colors.primary} size={14} />
              <Text style={[styles.metaText, { color: theme.colors.textSecondary, flex: 1 }]} numberOfLines={2}>
                {event.venue}{event.district ? `, ${event.district}` : ''}
              </Text>
            </View>
          )}
        </View>

        <View style={[styles.cardFooter, { borderTopColor: theme.colors.border }]}>
          <Text style={{ color: theme.colors.primary, fontSize: 13, fontWeight: '800' }}>View Invitation</Text>
          <ChevronRight color={theme.colors.primary} size={18} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

export function GiftCategoryCard({ icon, label, selected, onPress }) {
  const { theme } = useTheme();
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[
        styles.catCard,
        {
          backgroundColor: selected ? theme.colors.primary : theme.colors.surface,
          borderColor: selected ? theme.colors.primary : theme.colors.border,
        },
      ]}
    >
      {icon}
      <Text style={{ color: selected ? '#FFFFFF' : theme.colors.text, fontSize: 13, fontWeight: '700' }}>{label}</Text>
    </TouchableOpacity>
  );
}

export function GiftPlanCard({ title, subtitle, target, remaining, selected, onPress }) {
  const { theme } = useTheme();
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[
        styles.planCard,
        {
          backgroundColor: selected ? theme.colors.surfaceAlt : theme.colors.surface,
          borderColor: selected ? theme.colors.primary : theme.colors.border,
        },
      ]}
    >
      <Text style={{ color: theme.colors.text, fontSize: 14, fontWeight: '700' }}>{title}</Text>
      {!!subtitle && <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>{subtitle}</Text>}
      <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: '700', marginTop: 2 }}>
        Target: ₹{target} • Remaining: ₹{remaining}
      </Text>
    </TouchableOpacity>
  );
}

export function PaymentSummary({ rows, totalLabel = 'Total Payable', totalValue }) {
  const { theme } = useTheme();
  return (
    <View style={[styles.payBox, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      {rows.map((r) => (
        <View key={r.label} style={styles.rowBetween}>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>{r.label}</Text>
          <Text style={{ color: theme.colors.text, fontSize: 13, fontWeight: '600' }}>{r.value}</Text>
        </View>
      ))}
      <View style={[styles.totalRow, { backgroundColor: theme.colors.surfaceAlt }]}>
        <Text style={{ color: theme.colors.text, fontSize: 14, fontWeight: '800' }}>{totalLabel}</Text>
        <Text style={{ color: theme.colors.primary, fontSize: 17, fontWeight: '800' }}>{totalValue}</Text>
      </View>
    </View>
  );
}

export function TransactionCard({ title, subtitle, amountText, dateText, status, photo, onPress }) {
  const { theme } = useTheme();
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[styles.txCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
    >
      <Image
        source={photo ? { uri: photo } : require('../../assets/logo.png')}
        style={[styles.txThumb, { backgroundColor: theme.colors.surfaceAlt }]}
        resizeMode={photo ? 'cover' : 'contain'}
      />
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ color: theme.colors.text, fontSize: 14, fontWeight: '700' }} numberOfLines={1}>{title}</Text>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }} numberOfLines={1}>{subtitle}</Text>
        {!!status && <StatusIndicator status={status} />}
      </View>
      <View style={{ alignItems: 'flex-end', gap: 3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <Text style={{ color: theme.colors.success, fontSize: 15, fontWeight: '800' }}>{amountText}</Text>
          <ChevronRight color={theme.colors.textSecondary} size={16} />
        </View>
        {!!dateText && <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>{dateText}</Text>}
      </View>
    </TouchableOpacity>
  );
}

export function ProfileMenuItem({ icon, label, onPress, rightText, danger = false, spaced = false }) {
  const { theme } = useTheme();
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      style={[
        styles.menuRow,
        spaced
          ? {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderWidth: 1,
              borderRadius: 14,
              paddingHorizontal: 16,
              paddingVertical: 15,
            }
          : { borderBottomColor: theme.colors.border, borderBottomWidth: 1, paddingVertical: 14 },
      ]}
    >
      <View style={styles.menuLeft}>
        {icon}
        <Text style={{ color: danger ? theme.colors.danger : theme.colors.text, fontSize: 14, fontWeight: '600' }}>
          {label}
        </Text>
      </View>
      <View style={styles.menuRight}>
        {!!rightText && <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>{rightText}</Text>}
        <ChevronRight color={theme.colors.textSecondary} size={18} />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  headerLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, marginRight: 8 },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleWrap: { flex: 1 },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  headerSubtitle: { fontSize: 12, marginTop: 1 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  summaryCard: { borderRadius: RADIUS.xl, borderWidth: 1, padding: 14, elevation: 3 },
  summaryRow: { flexDirection: 'row' },
  summaryCell: { flex: 1, paddingHorizontal: 8, paddingVertical: 4 },
  summaryCellRightBorder: { borderRightWidth: 1, borderRightColor: 'rgba(232,201,129,0.22)' },
  summaryCellBottomBorder: { borderBottomWidth: 1, borderBottomColor: 'rgba(232,201,129,0.22)', paddingBottom: 12 },
  summaryInnerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  summaryIconBadge: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryLabel: { color: '#E8C981', fontSize: 11, fontWeight: '600' },
  summaryValue: { color: '#FFFFFF', fontSize: 19, fontWeight: '800', marginTop: 2 },
  summaryValueSmall: { color: '#FFFFFF', fontSize: 15, fontWeight: '800', marginTop: 2 },
  quickCard: {
    flex: 1,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 6,
    position: 'relative',
  },
  badgeCount: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  quickLabel: { fontSize: 11, fontWeight: '700' },
  eventCard: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  eventMediaWrap: {
    width: '100%',
    aspectRatio: 16 / 9,
    position: 'relative',
    overflow: 'hidden',
  },
  fullImg: { width: '100%', height: '100%' },
  dualPhotoRow: { flex: 1, flexDirection: 'row' },
  dualPhotoHalf: { flex: 1, position: 'relative' },
  dualDivider: { width: 2, backgroundColor: '#D4AF37' },
  personTag: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
    backgroundColor: 'rgba(33,27,28,0.68)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    alignItems: 'center',
  },
  personTagText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  fallbackMedia: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  fallbackIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaBadgeRow: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  eventTypePill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  eventTypePillText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusPillText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  eventBody: { padding: 14, gap: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eventTitle: { fontSize: 17, fontWeight: '800', lineHeight: 22 },
  metaGrid: { gap: 5, marginTop: 2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontSize: 12, fontWeight: '500' },
  cardFooter: {
    marginTop: 6,
    paddingTop: 10,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  catCard: {
    width: '48%',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    paddingVertical: 18,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 8,
  },
  planCard: { borderRadius: RADIUS.md, borderWidth: 1, padding: 14, gap: 3 },
  payBox: { borderRadius: RADIUS.lg, borderWidth: 1, padding: 16, gap: 10 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderRadius: RADIUS.md, marginTop: 4 },
  txCard: { borderRadius: RADIUS.lg, borderWidth: 1, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  txThumb: { width: 44, height: 44, borderRadius: 12 },
  menuRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  menuLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  menuRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
