import React, { useMemo } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import { HelpCircle, Plus } from 'lucide-react-native';
import ScreenWrapper from '../../components/common/ScreenWrapper';
import AppHeader from '../../components/common/AppHeader';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import ListItemCard from '../../components/cards/ListItemCard';
import { useTheme } from '../../context/ThemeContext';
import { useApiResource } from '../../hooks/useApiResource';
import { supportService } from '../../services/supportService';
import { DASHBOARD_ROUTES } from '../../constants/routes';
import { formatDate } from '../../utils/formatters';
import { RADIUS } from '../../styles/theme';

const SupportListScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const { data, isLoading, isRefreshing, error, refresh, refetch } = useApiResource(
    (signal) => supportService.getTickets({}, signal),
    [],
  );

  const tickets = useMemo(() => {
    if (Array.isArray(data)) {
      return data;
    }
    return data?.items || data?.tickets || [];
  }, [data]);

  return (
    <ScreenWrapper scrollable refreshing={isRefreshing} onRefresh={refresh}>
      <AppHeader
        title="Support Tickets"
        subtitle="Need help? Contact organizer support"
        showBack
        rightAction={
          <TouchableOpacity
            onPress={() => navigation.navigate(DASHBOARD_ROUTES.CREATE_TICKET)}
            accessibilityLabel="Create support ticket"
            style={[styles.addBtn, { backgroundColor: theme.colors.primary }]}>
            <Plus size={18} color={theme.colors.white} />
          </TouchableOpacity>
        }
      />

      {isLoading && !data ? (
        <LoadingState message="Loading support tickets..." />
      ) : error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : tickets.length === 0 ? (
        <EmptyState
          icon={HelpCircle}
          title="No support tickets"
          description="Create a support ticket whenever you need assistance with referrals, weddings, or payouts."
          actionLabel="Create Ticket"
          onAction={() => navigation.navigate(DASHBOARD_ROUTES.CREATE_TICKET)}
        />
      ) : (
        tickets.map((item) => {
          const id = item.id || item._id;
          return (
            <ListItemCard
              key={String(id)}
              leftIcon={HelpCircle}
              title={item.subject || `Ticket #${id}`}
              subtitle={item.category ? `Category: ${item.category}` : item.lastMessage}
              metaLeft={formatDate(item.updatedAt || item.createdAt)}
              metaRight={item.ticketCode || `#${id}`}
              status={item.status}
              onPress={() =>
                navigation.navigate(DASHBOARD_ROUTES.TICKET_DETAILS, { id })
              }
            />
          );
        })
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default SupportListScreen;
