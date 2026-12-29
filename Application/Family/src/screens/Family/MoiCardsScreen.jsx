import React, { useMemo, useState } from 'react';
import { Alert, Modal, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Plus, QrCode, Share2, ShieldAlert, X } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import SearchBar from '../../components/common/SearchBar';
import FilterChips from '../../components/common/FilterChips';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import ListItemCard from '../../components/cards/ListItemCard';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import { useTheme } from '../../context/ThemeContext';
import { useApiResource } from '../../hooks/useApiResource';
import { familyService } from '../../services/familyService';
import { FAMILY_ROUTES } from '../../constants/routes';
import { extractApiError } from '../../utils/errorHandler';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const CARD_FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Unassigned', value: 'unassigned' },
  { label: 'Assigned', value: 'assigned' },
  { label: 'Active', value: 'active' },
  { label: 'Blocked', value: 'blocked' },
];

const MoiCardsScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedCard, setSelectedCard] = useState(null);
  const [updating, setUpdating] = useState(false);

  const { data, isLoading, isRefreshing, error, refresh, refetch } = useApiResource(
    (signal) =>
      familyService.getMoiCards(
        statusFilter === 'all' ? {} : { status: statusFilter },
        signal,
      ),
    [statusFilter],
  );

  const cards = useMemo(() => {
    const raw = Array.isArray(data) ? data : data?.items || data?.cards || [];
    if (!search.trim()) {
      return raw;
    }
    const q = search.trim().toLowerCase();
    return raw.filter(
      (c) =>
        String(c.serialNumber || c.cardCode || '').toLowerCase().includes(q) ||
        String(c.assignedGuestName || c.guestName || '').toLowerCase().includes(q),
    );
  }, [data, search]);

  const handleToggleBlock = async (card) => {
    const nextStatus = card.status === 'blocked' ? 'active' : 'blocked';
    setUpdating(true);
    try {
      await familyService.updateMoiCardStatus(card.id || card._id, { status: nextStatus });
      setSelectedCard(null);
      refetch();
    } catch (err) {
      Alert.alert('Status Update Failed', extractApiError(err));
    } finally {
      setUpdating(false);
    }
  };

  const handleShareCard = async (card) => {
    try {
      await Share.share({
        title: `Moi Card ${card.serialNumber || card.cardCode}`,
        message: `Digital Moi Card #${card.serialNumber || card.cardCode} (${card.cardType || 'Digital QR'}). Token: ${card.qrToken || card.id}`,
      });
    } catch {
      // Ignore cancel
    }
  };

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={refresh}>
      <AppHeader
        title="QR Moi Cards"
        subtitle="Digital & physical card registry"
        showBack
        rightAction={
          <TouchableOpacity
            onPress={() => navigation.navigate(FAMILY_ROUTES.GENERATE_MOI_CARDS)}
            accessibilityLabel="Generate Moi Cards"
            style={[styles.addBtn, { backgroundColor: theme.colors.primary }]}>
            <Plus size={18} color={theme.colors.white} />
          </TouchableOpacity>
        }
      />

      <SearchBar value={search} onChangeText={setSearch} placeholder="Search serial number or guest..." />
      <FilterChips options={CARD_FILTERS} selected={statusFilter} onSelect={setStatusFilter} />

      {Boolean(error) && <ErrorState compact message={error} onRetry={refetch} />}

      {isLoading && cards.length === 0 ? (
        <LoadingState message="Loading Moi cards..." />
      ) : cards.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon={QrCode}
            title="No Moi cards found"
            description="Generate Physical or Digital QR Moi cards for your family guests."
            actionLabel="Generate Cards"
            onAction={() => navigation.navigate(FAMILY_ROUTES.GENERATE_MOI_CARDS)}
          />
        </View>
      ) : (
        cards.map((item) => {
          const id = item.id || item._id;
          return (
            <ListItemCard
              key={String(id)}
              leftIcon={QrCode}
              title={`Card #${item.serialNumber || item.cardCode || id}`}
              subtitle={
                item.assignedGuestName || item.guestName
                  ? `Assigned to: ${item.assignedGuestName || item.guestName}`
                  : 'Unassigned card'
              }
              metaLeft={item.cardType || 'Digital QR'}
              metaRight={item.designColor || ''}
              status={item.status || 'generated'}
              onPress={() => setSelectedCard(item)}
            />
          );
        })
      )}

      <Modal
        visible={Boolean(selectedCard)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedCard(null)}>
        <View style={[styles.modalOverlay, { backgroundColor: theme.colors.overlay }]}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
              theme.shadows.lg,
            ]}>
            <View style={styles.modalHeader}>
              <Text style={[TYPOGRAPHY.h3, { color: theme.colors.text }]}>
                Card #{selectedCard?.serialNumber || selectedCard?.cardCode || '—'}
              </Text>
              <TouchableOpacity onPress={() => setSelectedCard(null)}>
                <X size={20} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>
            <View style={styles.qrBoxWrap}>
              {/* QR codes require a crisp white quiet-zone background for reliable camera scanning */}
              <View style={styles.qrWhiteBox}>
                <QRCode
                  value={String(selectedCard?.qrToken || selectedCard?.id || 'MOI-CARD')}
                  size={164}
                />
              </View>
            </View>
            <Text style={[TYPOGRAPHY.caption, styles.qrHint, { color: theme.colors.textSecondary }]}>
              {selectedCard?.assignedGuestName
                ? `Guest: ${selectedCard.assignedGuestName}`
                : 'Unassigned — ready to assign or scan'}
            </Text>
            <View style={styles.modalActions}>
              <PrimaryButton
                title="Share"
                variant="outline"
                icon={<Share2 size={16} color={theme.colors.text} />}
                onPress={() => handleShareCard(selectedCard)}
                style={styles.modalBtn}
              />
              <PrimaryButton
                title={selectedCard?.status === 'blocked' ? 'Unblock' : 'Block Card'}
                variant="danger"
                loading={updating}
                icon={<ShieldAlert size={16} color={theme.colors.white} />}
                onPress={() => handleToggleBlock(selectedCard)}
                style={styles.modalBtn}
              />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyWrap: {
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.xl,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  qrBoxWrap: {
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  qrWhiteBox: {
    backgroundColor: '#FFFFFF',
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
  },
  qrHint: {
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  modalActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  modalBtn: {
    flex: 1,
  },
});

export default MoiCardsScreen;
