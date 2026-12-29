import React, { useState } from 'react';
import { Alert, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Calendar, Plus, X } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import { EventCard } from '../../components/cards/DomainCards';
import FormInput from '../../components/forms/FormInput';
import { DatePickerField, TimePickerField } from '../../components/forms/DateTimePickers';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import { useTheme } from '../../context/ThemeContext';
import { useApiResource } from '../../hooks/useApiResource';
import apiClient, { unwrapData } from '../../services/apiClient';
import { ENDPOINTS } from '../../constants/endpoints';
import { extractApiError } from '../../utils/errorHandler';
import { RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';

const EventsScheduleScreen = () => {
  const { theme } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [venue, setVenue] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [time, setTime] = useState('');
  const [saving, setSaving] = useState(false);

  const { data, isLoading, isRefreshing, error, refresh, refetch } = useApiResource(
    async (signal) => {
      try {
        const res = await apiClient.get(ENDPOINTS.FAMILY.EVENTS, { signal });
        return unwrapData(res);
      } catch (err) {
        if (err?.response?.status === 404) {
          return [];
        }
        throw err;
      }
    },
    [],
  );

  const events = Array.isArray(data) ? data : data?.items || data?.events || [];

  const handleAddEvent = async () => {
    if (!title.trim()) {
      Alert.alert('Required', 'Please enter an event title.');
      return;
    }
    setSaving(true);
    try {
      await apiClient.post(ENDPOINTS.FAMILY.EVENTS, {
        title: title.trim(),
        venue: venue.trim() || undefined,
        eventDate: eventDate.trim() || undefined,
        time: time.trim() || undefined,
      });
      setModalVisible(false);
      setTitle('');
      setVenue('');
      setEventDate('');
      setTime('');
      refetch();
    } catch (err) {
      Alert.alert('Unable to Save Event', extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={refresh}>
      <AppHeader
        title="Events & Schedule"
        subtitle="Ceremonies, reception & reminders"
        showBack
        rightAction={
          <TouchableOpacity
            onPress={() => setModalVisible(true)}
            accessibilityLabel="Add Event"
            style={[styles.addBtn, { backgroundColor: theme.colors.primary }]}>
            <Plus size={18} color={theme.colors.white} />
          </TouchableOpacity>
        }
      />

      {Boolean(error) && <ErrorState compact message={error} onRetry={refetch} />}

      {isLoading && !data ? (
        <LoadingSkeleton cards={3} />
      ) : events.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No events scheduled yet"
          description="Add ceremonies such as Muhurtham, Reception, or Sangeet."
          actionLabel="Add Event"
          onAction={() => setModalVisible(true)}
        />
      ) : (
        events.map((ev) => <EventCard key={String(ev.id || ev._id)} event={ev} />)
      )}

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={[styles.overlay, { backgroundColor: theme.colors.overlay }]}>
          <View style={[styles.modalCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[TYPOGRAPHY.h3, { color: theme.colors.text }]}>Add Wedding Event</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <X size={20} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>
            <FormInput label="Event Title *" value={title} onChangeText={setTitle} placeholder="e.g., Reception" />
            <FormInput label="Venue" value={venue} onChangeText={setVenue} placeholder="Hall or address" />
            <DatePickerField label="Date" value={eventDate} onChange={setEventDate} />
            <TimePickerField label="Time" value={time} onChange={setTime} />
            <PrimaryButton title="Save Event" onPress={handleAddEvent} loading={saving} />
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
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalCard: {
    borderTopLeftRadius: RADIUS.xxl,
    borderTopRightRadius: RADIUS.xxl,
    borderTopWidth: 1,
    padding: SPACING.xl,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
});

export default EventsScheduleScreen;
