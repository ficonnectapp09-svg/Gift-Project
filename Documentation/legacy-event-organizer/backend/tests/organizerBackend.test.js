import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import {
  Commission,
  CommissionRule,
  Notification,
  Organizer,
  OrganizerReferral,
  ReferredFamily,
  Wedding,
} from '../src/models/index.js';

let mongod;
let app;

let tokenA = '';
let tokenB = '';
let orgARefId = '';
let orgBWeddingId = '';
let orgACommissionId = '';
let settlementId = '';

describe('Independent Event Organizer Backend — Security, Isolation & Financial Suite', () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    app = createApp();

    const hash = await bcrypt.hash('Organizer@123', 10);
    const [orgA, orgB] = await Organizer.create([
      {
        organizerCode: 'ORG-A',
        fullName: 'Organizer Alpha',
        email: 'alpha@org.com',
        phone: '9000000001',
        passwordHash: hash,
        referralCode: 'ALPHAREF',
        approvalStatus: 'approved',
        kycVerified: true,
        isActive: true,
      },
      {
        organizerCode: 'ORG-B',
        fullName: 'Organizer Beta',
        email: 'beta@org.com',
        phone: '9000000002',
        passwordHash: hash,
        referralCode: 'BETAREF',
        approvalStatus: 'approved',
        kycVerified: true,
        isActive: true,
      },
      {
        organizerCode: 'ORG-P',
        fullName: 'Organizer Pending',
        email: 'pending@org.com',
        phone: '9000000003',
        passwordHash: hash,
        referralCode: 'PENDREF',
        approvalStatus: 'pending',
        isActive: true,
      },
    ]);

    const famA = await ReferredFamily.create({
      familyCode: 'FAM-A1',
      organizerId: orgA._id,
      familySide: 'bride',
      familyHeadName: 'Ramesh Rao',
      contactPersonName: 'Ramesh Rao',
      phone: '9111111111',
      approvalStatus: 'approved',
    });

    const [wedA, wedB] = await Wedding.create([
      {
        weddingCode: 'WED-A1',
        organizerId: orgA._id,
        referralCodeUsed: 'ALPHAREF',
        brideName: 'Ananya',
        groomName: 'Karthik',
        brideFamilyId: famA._id,
        weddingDate: new Date(Date.now() + 86400000 * 30),
        venue: 'Grand Palace',
        district: 'Chennai',
        state: 'Tamil Nadu',
        status: 'approved',
      },
      {
        weddingCode: 'WED-B1',
        organizerId: orgB._id,
        referralCodeUsed: 'BETAREF',
        brideName: 'Meera',
        groomName: 'Vikram',
        weddingDate: new Date(Date.now() + 86400000 * 40),
        venue: 'Royal Hall',
        district: 'Madurai',
        state: 'Tamil Nadu',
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

    const commA = await Commission.create({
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
      referredContactName: 'Beta Family',
      referredPhone: '9888888888',
      status: 'qualified',
    });

    await Notification.create({
      notificationCode: 'NTF-A1',
      organizerId: orgA._id,
      title: 'Commission Approved',
      message: 'Your commission COM-A1 is approved.',
      channel: 'in_app',
    });
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongod.stop();
  });

  it('1. Authenticates approved organizers (email or mobile) and rejects pending accounts', async () => {
    const pendingRes = await request(app)
      .post('/api/v1/organizer-portal/auth/login')
      .send({ identifier: 'pending@org.com', password: 'Organizer@123' });
    expect(pendingRes.status).toBe(403);

    const loginA = await request(app)
      .post('/api/v1/organizer-portal/auth/login')
      .send({ identifier: '9000000001', password: 'Organizer@123' });
    expect(loginA.status).toBe(200);
    tokenA = loginA.body.data.accessToken;

    const loginB = await request(app)
      .post('/api/v1/organizer-portal/auth/login')
      .send({ identifier: 'beta@org.com', password: 'Organizer@123' });
    expect(loginB.status).toBe(200);
    tokenB = loginB.body.data.accessToken;
  });

  it('2. Serves dashboard KPIs, referral QR, families, and prevents duplicate referrals', async () => {
    const dash = await request(app)
      .get('/api/v1/organizer-portal/dashboard')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(dash.status).toBe(200);
    expect(dash.body.data.kpis.totalFamiliesOnboarded).toBe(1);
    expect(dash.body.data.kpis.approvedCommission).toBe(5000);

    const fams = await request(app)
      .get('/api/v1/organizer-portal/families')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(fams.status).toBe(200);
    expect(fams.body.data.items.length).toBe(1);

    const qrRes = await request(app)
      .get('/api/v1/organizer-portal/referral-code')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(qrRes.status).toBe(200);
    expect(qrRes.body.data.qrCodeDataUrl).toContain('data:image/png;base64');

    const refCreate = await request(app)
      .post('/api/v1/organizer-portal/referrals')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ referredContactName: 'Sundar Family', referredPhone: '9777777777', familySide: 'bride' });
    expect(refCreate.status).toBe(201);
    orgARefId = refCreate.body.data._id;

    const dupRef = await request(app)
      .post('/api/v1/organizer-portal/referrals')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ referredContactName: 'Sundar Duplicate', referredPhone: '9777777777' });
    expect(dupRef.status).toBe(409);
  });

  it('3. Enforces strict cross-organizer IDOR isolation', async () => {
    const idorRef = await request(app)
      .get(`/api/v1/organizer-portal/referrals/${orgARefId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(idorRef.status).toBe(404);

    const idorWed = await request(app)
      .get(`/api/v1/organizer-portal/weddings/${orgBWeddingId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(idorWed.status).toBe(404);

    const idorComm = await request(app)
      .get(`/api/v1/organizer-portal/commissions/${orgACommissionId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(idorComm.status).toBe(404);
  });

  it('4. Enforces settlement balance, duplicate request prevention, and cancel balance release', async () => {
    const overReq = await request(app)
      .post('/api/v1/organizer-portal/settlements')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ requestedAmount: 9000 });
    expect(overReq.status).toBe(400);

    const validReq = await request(app)
      .post('/api/v1/organizer-portal/settlements')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ requestedAmount: 5000, remarks: 'Monthly payout' });
    expect(validReq.status).toBe(201);
    settlementId = validReq.body.data._id;

    const dupReq = await request(app)
      .post('/api/v1/organizer-portal/settlements')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ requestedAmount: 1000 });
    expect(dupReq.status).toBe(409);

    const cancelRes = await request(app)
      .patch(`/api/v1/organizer-portal/settlements/${settlementId}/cancel`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(cancelRes.status).toBe(200);

    const balAfter = await request(app)
      .get('/api/v1/organizer-portal/settlements/balance')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(balAfter.body.data.availableBalance).toBe(5000);
  });

  it('5. Persists notifications, support tickets, and audit logs', async () => {
    const notifs = await request(app)
      .get('/api/v1/organizer-portal/notifications')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(notifs.status).toBe(200);
    expect(notifs.body.data.items.length).toBe(1);

    const ticket = await request(app)
      .post('/api/v1/organizer-portal/support')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ subject: 'Payout query', description: 'Checking schedule', category: 'settlement' });
    expect(ticket.status).toBe(201);

    const audit = await request(app)
      .get('/api/v1/organizer-portal/audit-logs')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(audit.status).toBe(200);
    expect(audit.body.data.items.length).toBeGreaterThan(0);
  });
});
