# MongoDB Database Schema Documentation (40 Collections)

All schemas are implemented in `server/src/models/` using Mongoose ODM with `timestamps: true`, explicit collection names, compound indexes, and integrity guards.

| # | Collection Name | Model File | Key Indexes & Controls |
| --- | --- | --- | --- |
| 1 | `users` | `User.ts` | `email` (unique), `userType`, `roleId`, `tokenVersion`, `familySideScope`, `passwordHash` (`select: false`) |
| 2 | `admin_roles` | `AdminRole.ts` | `slug` (unique), `name` (unique), `permissions[]`, `isSystemRole` |
| 3 | `permissions` | `Permission.ts` | `key` (unique), `module`, `action` |
| 4 | `weddings` | `Wedding.ts` | `weddingCode` (unique), `{status, weddingDate}`, text index, `brideFamilyId`, `groomFamilyId`, `organizerId` |
| 5 | `bride_families` | `BrideFamily.ts` | `familyCode` (unique), `email` (unique), `familySide` (`immutable: 'bride'`) |
| 6 | `groom_families` | `GroomFamily.ts` | `familyCode` (unique), `email` (unique), `familySide` (`immutable: 'groom'`) |
| 7 | `organizers` | `Organizer.ts` | `organizerCode` (unique), `referralCode` (unique uppercase), `email` (unique), `commissionRuleId` |
| 8 | `organizer_referrals` | `OrganizerReferral.ts` | `{organizerId, weddingId}` (unique sparse), `referralCode`, `status` |
| 9 | `organizer_commissions` | `OrganizerCommission.ts` | `commissionCode` (unique), `organizerId`, `weddingId`, `ruleSnapshot`, `settlementStatus` |
| 10 | `guests` | `Guest.ts` | `guestCode` (unique), `{weddingId, familySide, rsvpStatus}` |
| 11 | `moi_cards` | `MoiCard.ts` | `cardId` (unique), `serialNumber` (unique), `qrTokenId` (unique), `qrTokenHash`/`qrSignature` (`select: false`) |
| 12 | `moi_card_batches` | `MoiCardBatch.ts` | `batchCode` (unique), `weddingId`, `familySide`, `cardColorHex` |
| 13 | `moi_card_scans` | `MoiCardScan.ts` | `moiCardId`, `weddingId`, `verificationResult`, `scannedAt` (never creates payment) |
| 14 | `moi_transactions` | `MoiTransaction.ts` | `transactionId` (unique), `{weddingId, familySide, transactionStatus, transactedAt}`, delete-blocked pre-hooks |
| 15 | `collection_executives` | `CollectionExecutive.ts` | `executiveCode` (unique), `email` (unique), cash totals |
| 16 | `collection_assignments` | `CollectionAssignment.ts` | `assignmentCode` (unique), `executiveId`, `weddingId`, `familySideAccess`, `acknowledgementStatus` |
| 17 | `invitations` | `Invitation.ts` | `invitationCode` (unique), `shareSlug` (unique), `reminderSchedule.daysBefore` validated against `[7,4,1,0]` |
| 18 | `invitation_orders` | `InvitationOrder.ts` | `orderCode` (unique), `invitationId`, `printStatus` |
| 19 | `invitation_dispatches` | `InvitationDispatch.ts` | `dispatchCode` (unique), `dispatchType`, `channel`, `deliveryStatus` |
| 20 | `gift_categories` | `GiftCategory.ts` | `slug` (unique), `name` (unique) |
| 21 | `gift_products` | `GiftProduct.ts` | `sku` (unique), `categoryId`, `vendorId` |
| 22 | `gift_registry` | `GiftRegistry.ts` | `registryCode` (unique), `weddingId`, `familySide`, `confirmedAmount`, `fulfillmentStatus` |
| 23 | `gift_contributions` | `GiftContribution.ts` | `contributionCode` (unique), `registryId`, `status`, `refundStatus`, `isEligible` |
| 24 | `vendors` | `Vendor.ts` | `vendorCode` (unique), `email` (unique), `vendorType` |
| 25 | `travel_partners` | `TravelPartner.ts` | `partnerCode` (unique), `email` (unique) |
| 26 | `travel_packages` | `TravelPackage.ts` | `packageCode` (unique), `packageType`, `partnerId` |
| 27 | `travel_goals` | `TravelGoal.ts` | `goalCode` (unique), `confirmedEligibleAmount`, `bookingStatus` |
| 28 | `travel_contributions` | `TravelContribution.ts` | `contributionCode` (unique), `travelGoalId`, `isConfirmed`, `isEligible`, `refundStatus` |
| 29 | `payment_transactions` | `PaymentTransaction.ts` | `paymentCode` (unique), `providerPaymentId` (unique sparse), `webhookEventId` (unique sparse), `webhookVerified` |
| 30 | `financial_ledger_entries` | `FinancialLedgerEntry.ts` | `entryCode` (unique), `accountType`, `entryType`, `isSettledInBank`; immutable pre-hooks |
| 31 | `commission_rules` | `CommissionRule.ts` | `ruleCode` (unique), `calculationType`, `percentageRate`, `fixedAmount`, `minEligibleAmount` |
| 32 | `platform_fee_rules` | `PlatformFeeRule.ts` | `ruleCode` (unique), `applicableModule`, `feeType`, `taxPercentage` |
| 33 | `settlement_requests` | `SettlementRequest.ts` | `requestCode` (unique), `beneficiaryType`, `netPayableAmount`, `status` |
| 34 | `settlement_records` | `SettlementRecord.ts` | `settlementCode` (unique), `bankUtrOrProviderPayoutId`, `payoutExecutionStatus` |
| 35 | `refund_requests` | `RefundRequest.ts` | `refundCode` (unique), `sourceModule`, `sourceRecordId`, `status` |
| 36 | `reconciliation_records` | `ReconciliationRecord.ts` | `reconciliationCode` (unique), `expectedTotalAmount`, `recordedTotalAmount`, `varianceAmount` |
| 37 | `notifications` | `Notification.ts` | `notificationCode` (unique), `channel`, `deliveryStatus`, `isRead` |
| 38 | `support_tickets` | `SupportTicket.ts` | `ticketNumber` (unique), `priority`, `status`, `internalNotes[]` |
| 39 | `system_settings` | `SystemSetting.ts` | `settingKey` (unique), `section`, `version`, `history[]` |
| 40 | `audit_logs` | `AuditLog.ts` | `module`, `action`, `timestamp`; immutable pre-hooks blocking updates & deletes |
