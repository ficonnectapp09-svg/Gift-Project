import React from 'react';
import { Bell, Calendar, Gift, UserCheck, Users, Wallet } from 'lucide-react-native';
import ListItemCard from './ListItemCard';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/formatters';

export const GuestCard = ({ guest, onPress }) => (
  <ListItemCard
    leftIcon={Users}
    title={guest.fullName || guest.name || 'Guest'}
    subtitle={`${guest.relationship || guest.category || 'Guest'} • ${guest.mobileNumber || guest.phone || 'No phone'}`}
    metaLeft={guest.city || guest.familyGroup || '—'}
    metaRight={guest.assignedMoiCardCode ? `Card: ${guest.assignedMoiCardCode}` : 'No Card'}
    status={guest.rsvpStatus || 'pending'}
    onPress={onPress}
  />
);

export const TransactionCard = ({ transaction, onPress }) => (
  <ListItemCard
    leftIcon={Wallet}
    title={transaction.guestName || transaction.contributorName || 'Guest'}
    subtitle={`${transaction.paymentMethod || 'Cash'} • ${transaction.collectorName ? `Collector: ${transaction.collectorName}` : `Card: ${transaction.cardCode || '—'}`}`}
    metaLeft={formatDateTime(transaction.createdAt || transaction.collectionDate)}
    metaRight={formatCurrency(transaction.amount)}
    status={transaction.status || transaction.transactionStatus || 'successful'}
    onPress={onPress}
    showChevron={Boolean(onPress)}
  />
);

export const EventCard = ({ event, onPress }) => (
  <ListItemCard
    leftIcon={Calendar}
    title={event.title || event.name || 'Wedding Event'}
    subtitle={`${event.venue || 'Venue TBD'} • ${event.time || event.startTime || ''}`}
    metaLeft={formatDate(event.eventDate || event.date)}
    status={event.status || 'upcoming'}
    onPress={onPress}
    showChevron={Boolean(onPress)}
  />
);

export const GiftCard = ({ gift, onPress }) => (
  <ListItemCard
    leftIcon={Gift}
    title={gift.name || gift.giftName || 'Gift Item'}
    subtitle={gift.category || gift.description}
    metaLeft={`Qty: ${gift.quantity || 1}`}
    metaRight={`${formatCurrency(gift.contributionReceived)} / ${formatCurrency(gift.estimatedValue || gift.sponsorshipTarget)}`}
    status={gift.status || 'open'}
    onPress={onPress}
    showChevron={Boolean(onPress)}
  />
);

export const CollectorCard = ({ collector, onPress }) => (
  <ListItemCard
    leftIcon={UserCheck}
    title={collector.fullName || collector.name || 'Collector'}
    subtitle={`${collector.mobileNumber || collector.phone || '—'} • ${collector.email || ''}`}
    metaLeft={`Collected: ${formatCurrency(collector.totalCollected)}`}
    status={collector.status || 'active'}
    onPress={onPress}
  />
);

export const NotificationCard = ({ notification, onPress }) => (
  <ListItemCard
    leftIcon={Bell}
    title={notification.title || 'Notification'}
    subtitle={notification.message || notification.body}
    metaLeft={formatDateTime(notification.createdAt)}
    status={notification.isRead ? 'read' : 'unread'}
    onPress={onPress}
    showChevron={false}
  />
);
