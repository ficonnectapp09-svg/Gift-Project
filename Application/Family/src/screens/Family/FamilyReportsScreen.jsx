import React from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { FileSpreadsheet, FileText } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import SectionHeader from '../../components/common/SectionHeader';
import StatCard from '../../components/cards/StatCard';
import ListItemCard from '../../components/cards/ListItemCard';
import { useTheme } from '../../context/ThemeContext';
import { useApiResource } from '../../hooks/useApiResource';
import { familyService } from '../../services/familyService';
import { formatCurrency, formatNumber } from '../../utils/formatters';

const REPORT_TYPES = [
  { key: 'guests', title: 'Guest & RSVP Report', subtitle: 'Guests, invitations, RSVP & attendance' },
  { key: 'moi-cards', title: 'Moi Card & QR Scan Report', subtitle: 'Generated, assigned, active & blocked cards' },
  { key: 'collections', title: 'Moi Collection Report', subtitle: 'Cash, UPI, QR & collector-wise totals' },
  { key: 'gifts', title: 'Gifts, Gold & Honeymoon Report', subtitle: 'Registry, gold items & sponsorships' },
];

const FamilyReportsScreen = () => {
  const { theme } = useTheme();
  const { data: reports, isLoading, isRefreshing, error, refresh, refetch } = useApiResource(
    (signal) => familyService.getReports({}, signal),
    [],
  );

  const handleExport = (report) => {
    Alert.alert(
      'Export Report',
      `Backend export for "${report.title}" requires an active server export stream (PDF / Excel).`,
    );
  };

  if (isLoading && !reports) {
    return (
      <ScreenWrapper>
        <AppHeader title="Family Reports" showBack />
        <LoadingState message="Loading family reports..." />
      </ScreenWrapper>
    );
  }

  const summary = reports?.summary || reports || {};

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={refresh}>
      <AppHeader title="Family Reports" subtitle="Backend-verified analytics & exports" showBack />
      {Boolean(error) && <ErrorState compact message={error} onRetry={refetch} />}

      <SectionHeader title="Key Totals" />
      <View style={styles.grid}>
        <StatCard
          label="Total Guests"
          value={formatNumber(summary.totalGuests)}
          accentColor={theme.colors.primary}
        />
        <StatCard
          label="Total Moi"
          value={formatCurrency(summary.totalMoiCollected)}
          accentColor={theme.colors.success}
        />
        <StatCard
          label="Cash Moi"
          value={formatCurrency(summary.cashMoi)}
          accentColor={theme.colors.accent}
        />
        <StatCard
          label="Digital Moi"
          value={formatCurrency(summary.digitalMoi)}
          accentColor={theme.colors.info}
        />
      </View>

      <SectionHeader title="Downloadable Reports (PDF / Excel)" />
      {REPORT_TYPES.map((rep) => (
        <ListItemCard
          key={rep.key}
          leftIcon={rep.key === 'collections' ? FileSpreadsheet : FileText}
          title={rep.title}
          subtitle={rep.subtitle}
          metaRight="PDF / Excel"
          onPress={() => handleExport(rep)}
        />
      ))}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING_GAP,
    marginBottom: 12,
  },
});

const SPACING_GAP = 8;

export default FamilyReportsScreen;
