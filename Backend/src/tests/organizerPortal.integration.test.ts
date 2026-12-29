import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app.js';
import {
  CommissionRule,
  Notification,
  Organizer,
  OrganizerCommission,
  OrganizerReferral,
  User,
  Wedding,
} from '../models/index.js';
import { bootstrapPermissionsAndRoles, ensureSuperAdminUser } from '../services/bootstrap.service.js';

let mongod: MongoMemoryServer;
let app: ReturnType<typeof createApp>;

let orgAToken = '';
let orgBToken = '';
let orgAId = '';
let orgBId = '';
let orgARefId = '';
let orgBWeddingId = '';
let orgACommissionId = '';
let orgASettlementId = '';

describe('Event Organizer Portal — Security, Isolation & Financial Integration Suite', () => {
  beforeAll(async () => {
    process.env.JWT_ACCESS_SECRET = 'test_access_secret_key_123456';
    process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_key_123456';
    process.env.QR_HMAC_SECRET = 'test_qr_hmac_secret_key_123456';

    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await bootstrapPermissionsAndRoles();
    await ensureSuperAdminUser({
      name: 'Super Admin',
      email: 'admin@test.com',
      password: 'AdminPassword@123',
    });

    app = createApp();

    const hashA = await bcrypt.hash('Organizer@123', 10);
    const hashB = await bcrypt.hash('Organizer@123', 10);

    const [userA, userB, userPending] = await User.create([
      { name: 'Organizer Alpha', email: 'alpha@org.com', phone: '9000000001', passwordHash: hashA, userType: 'organizer', status: 'active' },
      { name: 'Organizer Beta', email: 'beta@org.com', phone: '9000000002', passwordHash: hashB, userType: 'organizer', status: 'active' },
      { name: 'Organizer Pending', email: 'pending@org.com', phone: '9000000003', passwordHash: hashA, userType: 'organizer', status: 'active' },
    ]);

    const [orgA, orgB] = await Organizer.create([
      {
        organizerCode: 'ORG-ALPHA',
        userId: userA._id,
        fullName: 'Organizer Alpha',
        email: 'alpha@org.com',
        phone: '9000000001',
        referralCode: 'ALPHAREF',
        approvalStatus: 'approved',
        kycVerified: true,
        isActive: true,
      },
      {
        organizerCode: 'ORG-BETA',
        userId: userB._id,
        fullName: 'Organizer Beta',
        email: 'beta@org.com',
        phone: '9000000002',
        referralCode: 'BETAREF',
        approvalStatus: 'approved',
        kycVerified: true,
        isActive: true,
      },
      {
        organizerCode: 'ORG-PEND',
        userId: userPending._id,
        fullName: 'Organizer Pending',
        email: 'pending@org.com',
        phone: '9000000003',
        referralCode: 'PENDREF',
        approvalStatus: 'pending',
        isActive: true,
      },
    ]);

    orgAId = String(orgA._id);
    orgBId = String(orgB._id);

    const [wedA, wedB] = await Wedding.create([
      {
        weddingCode: 'WED-A1',
        brideName: 'Ananya',
        groomName: 'Karthik',
        weddingDate: new Date(Date.now() + 86400000 * 30),
        weddingTime: '09:30 AM',
        venue: 'Grand Palace',
        address: '123 Main Rd',
        state: 'Tamil Nadu',
        district: 'Chennai',
        pincode: '600001',
        organizerId: orgA._id,
        referralCodeUsed: 'ALPHAREF',
        status: 'approved',
      },
      {
        weddingCode: 'WED-B1',
        brideName: 'Meera',
        groomName: 'Vikram',
        weddingDate: new Date(Date.now() + 86400000 * 40),
        weddingTime: '10:00 AM',
        venue: 'Royal Hall',
        address: '456 Park St',
        state: 'Tamil Nadu',
        district: 'Madurai',
        pincode: '625001',
        organizerId: orgB._id,
        referralCodeUsed: 'BETAREF',
        status: 'approved',
      },
    ]);
    orgBWeddingId = String(wedB._id);

    const rule = await CommissionRule.create({
      ruleCode: 'RULE-STD',
      name: 'Standard 5%',
      calculationType: 'percentage',
      percentageRate: 5,
      fixedAmount: 0,
      minEligibleAmount: 0,
      isDefault: true,
      isActive: true,
    });

    const commA = await OrganizerCommission.create({
      commissionCode: 'COM-A1',
      organizerId: orgA._id,
      weddingId: wedA._id,
      commissionRuleId: rule._id,
      basisAmount: 100000,
      calculatedAmount: 5000,
      ruleSnapshot: {
        name: rule.name,
        calculationType: 'percentage',
        percentageRate: 5,
        fixedAmount: 0,
        minEligibleAmount: 0,
      },
      eligibilityStatus: 'approved',
      settlementStatus: 'unsettled',
    });
    orgACommissionId = String(commA._id);

    await OrganizerReferral.create({
      organizerId: orgB._id,
      referralCode: 'BETAREF',
      weddingId: wedB._id,
      referredContactName: 'Beta Family Secret',
      referredPhone: '9888888888',
      status: 'qualified',
    });

    await Notification.create({
      notificationCode: 'NTF-A1',
      recipientUserId: userA._id,
      title: 'Commission Approved',
      message: 'Your commission COM-A1 is approved.',
      channel: 'in_app',
    });
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongod.stop();
  });

  it('1. Enforces organizer authentication, rejects pending/admin accounts, and blocks organizer from Super Admin APIs', async () => {
    // Pending organizer rejected
    const pendingRes = await request(app)
      .post('/api/v1/organizer-portal/auth/login')
      .send({ identifier: 'pending@org.com', password: 'Organizer@123' });
    expect(pendingRes.status).toBe(403);

    // Admin rejected from organizer portal
    const adminRes = await request(app)
      .post('/api/v1/organizer-portal/auth/login')
      .send({ identifier: 'admin@test.com', password: 'AdminPassword@123' });
    expect(adminRes.status).toBe(403);

    // Valid Organizer A login by mobile
    const loginA = await request(app)
      .post('/api/v1/organizer-portal/auth/login')
      .send({ identifier: '9000000001', password: 'Organizer@123' });
    expect(loginA.status).toBe(200);
    expect(loginA.body.data.organizer.organizerCode).toBe('ORG-ALPHA');
    orgAToken = loginA.body.data.accessToken;

    // Valid Organizer B login by email
    const loginB = await request(app)
      .post('/api/v1/organizer-portal/auth/login')
      .send({ identifier: 'beta@org.com', password: 'Organizer@123' });
    expect(loginB.status).toBe(200);
    orgBToken = loginB.body.data.accessToken;

    // Organizer A cannot access Super Admin endpoints
    const superAdminAttempt = await request(app)
      .get('/api/v1/organizers')
      .set('Authorization', `Bearer ${orgAToken}`);
    expect(superAdminAttempt.status).toBe(403);
  });

  it('2. Returns real dashboard KPIs, referral code + QR, and prevents duplicate referrals', async () => {
    const dash = await request(app)
      .get('/api/v1/organizer-portal/dashboard')
      .set('Authorization', `Bearer ${orgAToken}`);
    expect(dash.status).toBe(200);
    expect(dash.body.data.kpis.totalWeddingsReferred).toBe(1);
    expect(dash.body.data.kpis.approvedCommission).toBe(5000);

    const qrRes = await request(app)
      .get('/api/v1/organizer-portal/referral-code')
      .set('Authorization', `Bearer ${orgAToken}`);
    expect(qrRes.status).toBe(200);
    expect(qrRes.body.data.referralCode).toBe('ALPHAREF');
    expect(qrRes.body.data.qrCodeDataUrl).toContain('data:image/png;base64');

    const refCreate = await request(app)
      .post('/api/v1/organizer-portal/referrals')
      .set('Authorization', `Bearer ${orgAToken}`)
      .send({
        referredContactName: 'Sundar Family',
        referredPhone: '9777777777',
        referredEmail: 'sundar@family.com',
        familySide: 'bride',
      });
    expect(refCreate.status).toBe(201);
    orgARefId = refCreate.body.data._id;

    // Duplicate referral blocked
    const dupRef = await request(app)
      .post('/api/v1/organizer-portal/referrals')
      .set('Authorization', `Bearer ${orgAToken}`)
      .send({
        referredContactName: 'Sundar Duplicate',
        referredPhone: '9777777777',
      });
    expect(dupRef.status).toBe(409);
  });

  it('3. Enforces strict cross-organizer IDOR isolation', async () => {
    // Organizer B cannot read Organizer A referral
    const idorRef = await request(app)
      .get(`/api/v1/organizer-portal/referrals/${orgARefId}`)
      .set('Authorization', `Bearer ${orgBToken}`);
    expect(idorRef.status).toBe(404);

    // Organizer A cannot read Organizer B wedding
    const idorWed = await request(app)
      .get(`/api/v1/organizer-portal/weddings/${orgBWeddingId}`)
      .set('Authorization', `Bearer ${orgAToken}`);
    expect(idorWed.status).toBe(404);

    // Organizer B cannot read Organizer A commission
    const idorComm = await request(app)
      .get(`/api/v1/organizer-portal/commissions/${orgACommissionId}`)
      .set('Authorization', `Bearer ${orgBToken}`);
    expect(idorComm.status).toBe(404);

    // Organizer A profile update cannot escalate approvalStatus
    const profilePatch = await request(app)
      .put('/api/v1/organizer-portal/profile')
      .set('Authorization', `Bearer ${orgAToken}`)
      .send({ city: 'Coimbatore', approvalStatus: 'suspended', referralCode: 'HACKED' });
    expect(profilePatch.status).toBe(200);
    expect(profilePatch.body.data.city).toBe('Coimbatore');
    expect(profilePatch.body.data.approvalStatus).toBe('approved');
    expect(profilePatch.body.data.referralCode).toBe('ALPHAREF');
  });

  it('4. Enforces settlement balance, prevents over-balance and duplicate requests, and releases balance on cancel', async () => {
    const bal = await request(app)
      .get('/api/v1/organizer-portal/settlements/balance')
      .set('Authorization', `Bearer ${orgAToken}`);
    expect(bal.status).toBe(200);
    expect(bal.body.data.availableBalance).toBe(5000);

    // Over-balance rejected
    const overReq = await request(app)
      .post('/api/v1/organizer-portal/settlements')
      .set('Authorization', `Bearer ${orgAToken}`)
      .send({ requestedAmount: 9000 });
    expect(overReq.status).toBe(400);

    // Valid settlement request
    const validReq = await request(app)
      .post('/api/v1/organizer-portal/settlements')
      .set('Authorization', `Bearer ${orgAToken}`)
      .send({ requestedAmount: 5000, remarks: 'Monthly payout' });
    expect(validReq.status).toBe(201);
    orgASettlementId = validReq.body.data._id;

    // Duplicate pending settlement request rejected
    const dupSettle = await request(app)
      .post('/api/v1/organizer-portal/settlements')
      .set('Authorization', `Bearer ${orgAToken}`)
      .send({ requestedAmount: 1000 });
    expect(dupSettle.status).toBe(409);

    // Cancel settlement request
    const cancelRes = await request(app)
      .patch(`/api/v1/organizer-portal/settlements/${orgASettlementId}/cancel`)
      .set('Authorization', `Bearer ${orgAToken}`);
    expect(cancelRes.status).toBe(200);

    // Balance restored
    const balAfter = await request(app)
      .get('/api/v1/organizer-portal/settlements/balance')
      .set('Authorization', `Bearer ${orgAToken}`);
    expect(balAfter.body.data.availableBalance).toBe(5000);
  });

  it('5. Persists notifications and support tickets scoped to the organizer', async () => {
    const notifs = await request(app)
      .get('/api/v1/organizer-portal/notifications')
      .set('Authorization', `Bearer ${orgAToken}`);
    expect(notifs.status).toBe(200);
    expect(notifs.body.data.items.length).toBe(1);

    const ticket = await request(app)
      .post('/api/v1/organizer-portal/support')
      .set('Authorization', `Bearer ${orgAToken}`)
      .send({ subject: 'Payout query', description: 'Checking payout schedule', category: 'settlement' });
    expect(ticket.status).toBe(201);

    const orgBTickets = await request(app)
      .get('/api/v1/organizer-portal/support')
      .set('Authorization', `Bearer ${orgBToken}`);
    expect(orgBTickets.status).toBe(200);
    expect(orgBTickets.body.data.items.length).toBe(0);

    // Referral code validation (public)
    const validCode = await request(app).get('/api/v1/organizer-portal/referral-code/validate/ALPHAREF');
    expect(validCode.status).toBe(200);
    expect(validCode.body.data.valid).toBe(true);

    const invalidCode = await request(app).get('/api/v1/organizer-portal/referral-code/validate/NOPE999');
    expect(invalidCode.status).toBe(404);

    // Organizer audit logs
    const auditRes = await request(app)
      .get('/api/v1/organizer-portal/audit-logs')
      .set('Authorization', `Bearer ${orgAToken}`);
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.data.items.length).toBeGreaterThan(0);

    // OpenAPI spec includes organizer-portal
    const docsRes = await request(app).get('/api/docs/openapi.json');
    expect(docsRes.status).toBe(200);
    expect(docsRes.body.paths['/organizer-portal/dashboard']).toBeDefined();
  });
});
