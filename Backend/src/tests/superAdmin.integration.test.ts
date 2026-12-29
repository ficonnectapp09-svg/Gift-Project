import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { clearEnvCache } from '../config/env.js';
import { createApp } from '../app.js';
import { bootstrapPermissionsAndRoles, ensureSuperAdminUser } from '../services/bootstrap.service.js';
import { AdminRole, AuditLog, MoiTransaction, User } from '../models/index.js';

describe('Wedding Planning Super Admin — End-to-End MERN Integration Suite', () => {
  let mongod: MongoMemoryServer;
  let app: ReturnType<typeof createApp>;

  let superAdminToken = '';
  let superAdminRefresh = '';
  let reportsViewerToken = '';
  let brideScopedToken = '';

  let organizerId = '';
  let brideFamilyId = '';
  let groomFamilyId = '';
  let weddingId = '';
  let guestId = '';
  let cardId = '';
  let cardDbId = '';
  let qrPayload = '';
  let moiTxId = '';
  let registryId = '';
  let travelGoalId = '';
  let travelContribPendingId = '';
  let travelContribConfirmedId = '';
  let invitationId = '';
  let execId = '';
  let assignmentId = '';
  let settlementRequestId = '';
  let settlementRecordId = '';

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_ACCESS_SECRET = 'test-access-secret-minimum-32-chars-ok';
    process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-minimum-32-chars-ok';
    process.env.QR_HMAC_SECRET = 'test-qr-hmac-secret-minimum-32-chars-ok';
    process.env.RAZORPAY_WEBHOOK_SECRET = 'test-razorpay-webhook-secret-key';
    clearEnvCache();

    mongod = await MongoMemoryServer.create();
    process.env.MONGODB_URI = mongod.getUri();
    await connectDatabase(process.env.MONGODB_URI);
    await bootstrapPermissionsAndRoles();

    await ensureSuperAdminUser({
      name: 'Primary Super Admin',
      email: 'superadmin@weddingmoi.test',
      password: 'SuperSecurePassword123!',
    });

    const viewerRole = await AdminRole.findOne({ slug: 'reports_viewer' });
    const opsRole = await AdminRole.findOne({ slug: 'operations_admin' });
    const hash = await bcrypt.hash('ViewerPassword123!', 10);

    await User.create({
      name: 'Reports Viewer User',
      email: 'viewer@weddingmoi.test',
      passwordHash: hash,
      userType: 'admin',
      roleId: viewerRole!._id,
      status: 'active',
    });

    await User.create({
      name: 'Bride Side Operator',
      email: 'bride.ops@weddingmoi.test',
      passwordHash: hash,
      userType: 'admin',
      roleId: opsRole!._id,
      familySideScope: 'bride',
      status: 'active',
    });

    await User.create({
      name: 'Non-Admin Organizer Account',
      email: 'external.org@weddingmoi.test',
      passwordHash: hash,
      userType: 'organizer',
      status: 'active',
    });

    app = createApp();
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongod) await mongod.stop();
  });

  it('1. Enforces authentication, rejects non-admin accounts, and verifies login/refresh/logout lifecycle', async () => {
    const unauth = await request(app).get('/api/v1/dashboard/summary');
    expect(unauth.status).toBe(401);

    const nonAdminLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'external.org@weddingmoi.test', password: 'ViewerPassword123!' });
    expect(nonAdminLogin.status).toBe(403);

    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'superadmin@weddingmoi.test', password: 'SuperSecurePassword123!' });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.accessToken).toBeTruthy();
    superAdminToken = loginRes.body.data.accessToken;
    superAdminRefresh = loginRes.body.data.refreshToken;

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.roleSlug).toBe('super_admin');

    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: superAdminRefresh });
    expect(refreshRes.status).toBe(200);
    superAdminToken = refreshRes.body.data.accessToken;

    const viewerLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'viewer@weddingmoi.test', password: 'ViewerPassword123!' });
    reportsViewerToken = viewerLogin.body.data.accessToken;

    const brideOpsLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'bride.ops@weddingmoi.test', password: 'ViewerPassword123!' });
    brideScopedToken = brideOpsLogin.body.data.accessToken;
  });

  it('2. Enforces RBAC role permissions and input validation', async () => {
    const viewerAllowed = await request(app)
      .get('/api/v1/dashboard/summary')
      .set('Authorization', `Bearer ${reportsViewerToken}`);
    expect(viewerAllowed.status).toBe(200);

    const viewerBlocked = await request(app)
      .post('/api/v1/weddings')
      .set('Authorization', `Bearer ${reportsViewerToken}`)
      .send({ brideName: 'A', groomName: 'B' });
    expect(viewerBlocked.status).toBe(403);

    const invalidWedding = await request(app)
      .post('/api/v1/weddings')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ brideName: 'A' });
    expect(invalidWedding.status).toBe(400);
  });

  it('3. Configures backend commission & fee rules, registers/approves organizer, and enforces family-side isolation', async () => {
    const commRuleRes = await request(app)
      .post('/api/v1/finance/commission-rules')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        name: 'Standard 4% + 250 Tier',
        calculationType: 'hybrid',
        percentageRate: 4,
        fixedAmount: 250,
        minEligibleAmount: 2000,
        isDefault: true,
        isActive: true,
      });
    expect(commRuleRes.status).toBe(201);

    const feeRuleRes = await request(app)
      .post('/api/v1/finance/platform-fee-rules')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        name: 'Moi 2% Platform Fee',
        applicableModule: 'moi_transaction',
        feeType: 'percentage',
        percentageRate: 2,
        fixedFee: 0,
        taxPercentage: 18,
        isActive: true,
      });
    expect(feeRuleRes.status).toBe(201);

    const orgRes = await request(app)
      .post('/api/v1/organizers')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        fullName: 'Kaveri Events',
        companyName: 'Kaveri Planners Pvt Ltd',
        email: 'kaveri@events.test',
        phone: '9876543210',
        referralCode: 'KAVERI26',
        kycVerified: true,
      });
    expect(orgRes.status).toBe(201);
    organizerId = orgRes.body.data._id;

    const orgApprove = await request(app)
      .patch(`/api/v1/organizers/${organizerId}/approval`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ approvalStatus: 'approved' });
    expect(orgApprove.status).toBe(200);

    const brideRes = await request(app)
      .post('/api/v1/bride-families')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        familyHeadName: 'Sundar Rajan',
        contactPersonName: 'Meena Sundar',
        email: 'bride.family@test.com',
        phone: '9000011111',
      });
    expect(brideRes.status).toBe(201);
    brideFamilyId = brideRes.body.data._id;

    const groomRes = await request(app)
      .post('/api/v1/groom-families')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        familyHeadName: 'Venkatesh Iyer',
        contactPersonName: 'Karthik Venkatesh',
        email: 'groom.family@test.com',
        phone: '9000022222',
      });
    expect(groomRes.status).toBe(201);
    groomFamilyId = groomRes.body.data._id;

    // Family-side isolation tests
    const crossEndpointBlocked = await request(app)
      .get('/api/v1/groom-families')
      .set('Authorization', `Bearer ${brideScopedToken}`);
    expect(crossEndpointBlocked.status).toBe(403);

    const mismatchWeddingFamily = await request(app)
      .post('/api/v1/weddings')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        brideName: 'Ananya',
        groomName: 'Vikram',
        weddingDate: new Date(Date.now() + 7 * 86400000).toISOString(),
        weddingTime: '09:00 AM',
        venue: 'Grand Mandapam',
        address: '12 Anna Salai',
        state: 'Tamil Nadu',
        district: 'Chennai',
        pincode: '600002',
        brideFamilyId: groomFamilyId, // Deliberately wrong side!
      });
    expect(mismatchWeddingFamily.status).toBe(400);
  });

  it('4. Creates & approves wedding via referral code, tests all 13 workspace tabs, and manages guests', async () => {
    const wedDate = new Date();
    wedDate.setUTCDate(wedDate.getUTCDate() + 7);

    const wedRes = await request(app)
      .post('/api/v1/weddings')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        brideName: 'Ananya',
        groomName: 'Vikram',
        weddingDate: wedDate.toISOString(),
        weddingTime: '09:30 AM',
        venue: 'Sri Krishna Mahal',
        address: '45 Mount Road',
        state: 'Tamil Nadu',
        district: 'Chennai',
        pincode: '600001',
        referralCodeUsed: 'KAVERI26',
        brideFamilyId,
        groomFamilyId,
      });
    expect(wedRes.status).toBe(201);
    weddingId = wedRes.body.data._id;

    const approveRes = await request(app)
      .patch(`/api/v1/weddings/${weddingId}/approval`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ status: 'approved', remarks: 'Verified venue & families' });
    expect(approveRes.status).toBe(200);

    const guestRes = await request(app)
      .post('/api/v1/guests')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        weddingId,
        familySide: 'bride',
        familyId: brideFamilyId,
        fullName: 'Ramesh Uncle',
        phone: '9888877777',
        email: 'ramesh@guest.test',
        rsvpStatus: 'accepted',
      });
    expect(guestRes.status).toBe(201);
    guestId = guestRes.body.data._id;

    // Verify Bride-scoped operator cannot create a Groom guest
    const crossGuest = await request(app)
      .post('/api/v1/guests')
      .set('Authorization', `Bearer ${brideScopedToken}`)
      .send({
        weddingId,
        familySide: 'groom',
        fullName: 'Blocked Guest',
        phone: '9111111111',
      });
    expect(crossGuest.status).toBe(403);

    // Check all 13 Wedding Workspace Tabs
    const tabs = [
      'overview', 'bride_family', 'groom_family', 'guests', 'moi_cards',
      'moi_transactions', 'gift_registry', 'travel_sponsorship', 'invitations',
      'collections', 'finance', 'reports', 'activity_history',
    ];
    for (const tab of tabs) {
      const ws = await request(app)
        .get(`/api/v1/weddings/${weddingId}/workspace?tab=${tab}`)
        .set('Authorization', `Bearer ${superAdminToken}`);
      expect(ws.status).toBe(200);
      expect(ws.body.data.tab).toBe(tab);
    }
  });

  it('5. Generates Moi card batch + QR, ensures QR scan NEVER auto-creates payment, and replaces lost card', async () => {
    const batchRes = await request(app)
      .post('/api/v1/moi-cards/batches')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        weddingId,
        familySide: 'bride',
        familyId: brideFamilyId,
        templateName: 'Lotus Rose',
        quantity: 3,
        autoIssue: true,
      });
    expect(batchRes.status).toBe(201);
    cardDbId = batchRes.body.data.cards[0]._id;
    cardId = batchRes.body.data.cards[0].cardId;
    qrPayload = batchRes.body.data.qrPayloads[0].qrPayloadString;

    // Invalid QR fails HMAC
    const tamperedScan = await request(app)
      .post('/api/v1/moi-cards/scan')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ qrPayload: `${qrPayload}tampered` });
    expect(tamperedScan.status).toBe(400);

    // Valid QR scan logs scan only and NEVER creates a payment
    const validScan = await request(app)
      .post('/api/v1/moi-cards/scan')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ qrPayload, scanContext: 'counter_check' });
    expect(validScan.status).toBe(200);
    expect(validScan.body.data.verificationResult).toBe('valid');
    expect(validScan.body.data.paymentCreated).toBe(false);
    expect(await MoiTransaction.countDocuments({ weddingId })).toBe(0);

    // Print sheet generates QR Data URLs
    const printRes = await request(app)
      .get(`/api/v1/moi-cards/batches/${batchRes.body.data.batch._id}/print-sheet`)
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(printRes.status).toBe(200);
    expect(printRes.body.data.cards[0].qrDataUrl).toMatch(/^data:image\/png;base64,/);

    // Lost & replace card
    const replaceRes = await request(app)
      .post(`/api/v1/moi-cards/${cardDbId}/replace`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ reason: 'Card misplaced' });
    expect(replaceRes.status).toBe(201);
    expect(replaceRes.body.data.lostCard.status).toBe('replaced');
    expect(replaceRes.body.data.replacement.status).toBe('active');
  });

  it('6. Records Moi transactions, protects completed transactions from silent edits, and evaluates dynamic commission', async () => {
    const txRes = await request(app)
      .post('/api/v1/moi-transactions')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        weddingId,
        familySide: 'bride',
        familyId: brideFamilyId,
        guestId,
        contributorName: 'Ramesh Uncle',
        amount: 5000,
        category: 'digital',
        paymentMethod: 'digital_upi',
        providerReference: 'UPI123456',
        transactionStatus: 'completed',
      });
    expect(txRes.status).toBe(201);
    moiTxId = txRes.body.data._id;

    // Silent edit of amount on completed transaction MUST be rejected (409)
    const illegalEdit = await request(app)
      .patch(`/api/v1/moi-transactions/${moiTxId}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ amount: 9999 });
    expect(illegalEdit.status).toBe(409);

    // Organizer commission should equal (5000 * 4%) + 250 = 450 (strictly from CommissionRule!)
    const orgDetails = await request(app)
      .get(`/api/v1/organizers/${organizerId}`)
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(orgDetails.status).toBe(200);
    expect(orgDetails.body.data.commissions[0].calculatedAmount).toBe(450);
  });

  it('7. Manages Gift Registry multi-contributor partial sponsorship and Travel Sponsorship confirmed-eligible math', async () => {
    const cat = await request(app)
      .post('/api/v1/gifts/categories')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ name: 'Home Appliances' });
    const vnd = await request(app)
      .post('/api/v1/gifts/vendors')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ businessName: 'Chennai Electronics', contactName: 'Balu', email: 'sales@chelec.test', phone: '9444455555' });
    const prod = await request(app)
      .post('/api/v1/gifts/products')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ name: 'Smart Refrigerator', categoryId: cat.body.data._id, vendorId: vnd.body.data._id, price: 20000 });
    const reg = await request(app)
      .post('/api/v1/gifts/registries')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ weddingId, familySide: 'bride', productId: prod.body.data._id, sponsorshipType: 'partial' });
    registryId = reg.body.data._id;

    await request(app)
      .post(`/api/v1/gifts/registries/${registryId}/contributions`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ contributorName: 'Guest A', amount: 8000, paymentMethod: 'digital_upi' });
    const c2 = await request(app)
      .post(`/api/v1/gifts/registries/${registryId}/contributions`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ contributorName: 'Guest B', amount: 12000, paymentMethod: 'digital_card' });
    expect(c2.body.data.registry.confirmedAmount).toBe(20000);
    expect(c2.body.data.registry.fulfillmentStatus).toBe('fully_funded');

    // Travel Goal + confirmed eligible filter
    const tg = await request(app)
      .post('/api/v1/travel/goals')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        weddingId,
        title: 'Munnar Honeymoon',
        travelType: 'domestic_honeymoon',
        destination: 'Munnar, Kerala',
        targetAmount: 50000,
      });
    travelGoalId = tg.body.data._id;

    // Pending/unconfirmed contribution must NOT reduce remainingAmount
    const tcUnconfirmed = await request(app)
      .post(`/api/v1/travel/goals/${travelGoalId}/contributions`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ contributorName: 'Pending Sponsor', familySide: 'bride', amount: 15000, paymentMethod: 'digital_upi', isConfirmed: false, status: 'pending' });
    travelContribPendingId = tcUnconfirmed.body.data.contribution._id;
    expect(tcUnconfirmed.body.data.confirmedEligibleAmount).toBe(0);
    expect(tcUnconfirmed.body.data.remainingAmount).toBe(50000);

    // Confirmed eligible contribution DOES reduce remainingAmount
    const tcConfirmed = await request(app)
      .post(`/api/v1/travel/goals/${travelGoalId}/contributions`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ contributorName: 'Confirmed Sponsor', familySide: 'groom', amount: 22000, paymentMethod: 'digital_upi', isConfirmed: true, isEligible: true });
    travelContribConfirmedId = tcConfirmed.body.data.contribution._id;
    expect(tcConfirmed.body.data.confirmedEligibleAmount).toBe(22000);
    expect(tcConfirmed.body.data.remainingAmount).toBe(28000);
  });

  it('8. Tests Invitations (design approval, bulk CSV, 7d/4d/1d/0d reminders) & Collection Executives', async () => {
    const inv = await request(app)
      .post('/api/v1/invitations')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        weddingId,
        title: 'Ananya & Vikram Muhurtham Invite',
        channelType: 'hybrid',
        templateName: 'Lotus Gold',
      });
    expect(inv.status).toBe(201);
    invitationId = inv.body.data._id;

    // Print order blocked before approval
    const blockedOrder = await request(app)
      .post(`/api/v1/invitations/${invitationId}/orders`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ printQuantity: 200, unitCost: 25 });
    expect(blockedOrder.status).toBe(400);

    await request(app)
      .patch(`/api/v1/invitations/${invitationId}/design-approval`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ designStatus: 'approved' });

    const okOrder = await request(app)
      .post(`/api/v1/invitations/${invitationId}/orders`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ printQuantity: 200, unitCost: 25 });
    expect(okOrder.status).toBe(201);

    const csvUpload = await request(app)
      .post(`/api/v1/invitations/${invitationId}/bulk-addresses`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .field('familySide', 'bride')
      .attach('file', Buffer.from('recipientName,phone,address\nLakshmi,9876500001,Madurai\n'), 'addresses.csv');
    expect(csvUpload.status).toBe(201);
    expect(csvUpload.body.data.importedCount).toBe(1);

    // Process 7-day reminder (wedding was set +7 days from today)
    const remRes = await request(app)
      .post('/api/v1/invitations/reminders/process')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({});
    expect(remRes.status).toBe(200);
    expect(remRes.body.data[0].offsetDays).toBe(7);

    // Collection executive flow
    const cex = await request(app)
      .post('/api/v1/collection-executives')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ fullName: 'Arun Collector', email: 'arun@collect.test', phone: '9123456789' });
    execId = cex.body.data._id;

    const asn = await request(app)
      .post('/api/v1/collection-executives/assignments')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        executiveId: execId,
        weddingId,
        familySideAccess: 'bride',
        shiftDate: new Date().toISOString(),
      });
    assignmentId = asn.body.data._id;

    const ack = await request(app)
      .patch(`/api/v1/collection-executives/assignments/${assignmentId}/acknowledge`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ cashSubmittedAmount: 3000, acknowledgementStatus: 'acknowledged' });
    expect(ack.status).toBe(200);
  });

  it('9. Tests Payment Webhook HMAC verification, Settlements vs Bank Payout UTR, Refunds, Reports (CSV/XLSX/PDF), and Audit Log immutability', async () => {
    const webhookBody = {
      id: 'evt_rzp_001',
      paymentId: 'pay_rzp_001',
      amount: 3500,
      weddingId,
      familySide: 'groom',
      sourceModule: 'moi_transaction',
    };
    const rawStr = JSON.stringify(webhookBody);

    const badSig = await request(app)
      .post('/api/v1/finance/webhooks/razorpay')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', 'invalid_signature')
      .send(rawStr);
    expect(badSig.status).toBe(401);

    const validSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET!)
      .update(rawStr)
      .digest('hex');

    const okWebhook = await request(app)
      .post('/api/v1/finance/webhooks/razorpay')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', validSig)
      .send(rawStr);
    expect(okWebhook.status).toBe(200);
    expect(okWebhook.body.data.paymentTransaction.webhookVerified).toBe(true);

    // Settlement & Bank Payout separation
    const sReq = await request(app)
      .post('/api/v1/finance/settlement-requests')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        beneficiaryType: 'bride_family',
        beneficiaryId: brideFamilyId,
        weddingId,
        familySide: 'bride',
        requestedAmount: 2000,
      });
    settlementRequestId = sReq.body.data._id;

    const sRev = await request(app)
      .patch(`/api/v1/finance/settlement-requests/${settlementRequestId}/review`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ status: 'approved', payoutMode: 'neft' });
    settlementRecordId = sRev.body.data.settlementRecord._id;

    // Cannot confirm bank payout without UTR
    const noUtr = await request(app)
      .patch(`/api/v1/finance/settlement-records/${settlementRecordId}/bank-payout`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ payoutExecutionStatus: 'bank_payout_confirmed' });
    expect(noUtr.status).toBe(400);

    const okUtr = await request(app)
      .patch(`/api/v1/finance/settlement-records/${settlementRecordId}/bank-payout`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ payoutExecutionStatus: 'bank_payout_confirmed', bankUtrOrProviderPayoutId: 'UTR99887766' });
    expect(okUtr.status).toBe(200);
    expect(okUtr.body.data.payoutExecutionStatus).toBe('bank_payout_confirmed');

    // Refund on confirmed travel contribution reduces confirmedEligibleAmount
    const refReq = await request(app)
      .post('/api/v1/finance/refunds')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        sourceModule: 'travel_contribution',
        sourceRecordId: travelContribConfirmedId,
        weddingId,
        familySide: 'groom',
        refundAmount: 22000,
        reason: 'Guest cancelled contribution',
      });
    expect(refReq.status).toBe(201);

    await request(app)
      .patch(`/api/v1/finance/refunds/${refReq.body.data._id}/process`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ status: 'refunded', providerRefundId: 'RF_1001' });

    const goalsAfterRefund = await request(app)
      .get(`/api/v1/travel/goals?weddingId=${weddingId}`)
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(goalsAfterRefund.body.data.items[0].confirmedEligibleAmount).toBe(0);
    expect(goalsAfterRefund.body.data.items[0].remainingAmount).toBe(50000);

    // Dashboard summary reflects real aggregated values
    const dash = await request(app)
      .get('/api/v1/dashboard/summary')
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(dash.status).toBe(200);
    expect(dash.body.data.kpis.totalWeddings).toBe(1);
    expect(dash.body.data.kpis.totalDigitalMoi).toBe(5000);
    expect(dash.body.data.kpis.giftContributions).toBe(20000);
    expect(dash.body.data.kpis.organizerCommissionPayable).toBe(450);

    // Reports Exports (CSV, XLSX, PDF)
    const csvRep = await request(app)
      .get('/api/v1/reports/moi_collections/export?format=csv')
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(csvRep.status).toBe(200);
    expect(csvRep.text).toContain('Ramesh Uncle');

    const binaryParser = (res: NodeJS.ReadableStream, cb: (err: Error | null, body: Buffer) => void) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () => cb(null, Buffer.concat(chunks)));
    };

    const xlsxRep = await request(app)
      .get('/api/v1/reports/weddings/export?format=xlsx')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .buffer(true)
      .parse(binaryParser);
    expect(xlsxRep.status).toBe(200);
    expect(Buffer.from(xlsxRep.body).subarray(0, 2).toString('utf8')).toBe('PK');

    const pdfRep = await request(app)
      .get('/api/v1/reports/weddings/export?format=pdf')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .buffer(true)
      .parse(binaryParser);
    expect(pdfRep.status).toBe(200);
    expect(Buffer.from(pdfRep.body).subarray(0, 5).toString('utf8')).toBe('%PDF-');

    // Audit Logs must be immutable
    const auditRes = await request(app)
      .get('/api/v1/audit-logs')
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.data.items.length).toBeGreaterThan(5);

    await expect(AuditLog.deleteMany({})).rejects.toThrow(/immutable/i);

    // Logout revokes tokenVersion
    await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${superAdminToken}`);

    const revokedCheck = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(revokedCheck.status).toBe(401);
  });
});
