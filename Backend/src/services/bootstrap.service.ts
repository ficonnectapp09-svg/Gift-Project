import bcrypt from 'bcryptjs';
import { AdminRole, EventType, Permission, SystemSetting, User } from '../models/index.js';
import { DEFAULT_ADMIN_ROLES, PERMISSION_CATALOG } from '../constants/permissions.js';

export async function bootstrapPermissionsAndRoles(): Promise<{
  permissionsCount: number;
  rolesCount: number;
}> {
  const defaultEventTypes = [
    {
      code: 'wedding',
      name: 'Wedding',
      category: 'Matrimony',
      structure: 'dual',
      familyRoleLabels: { primaryLabel: 'Bride Family', secondaryLabel: 'Groom Family' },
      profileFields: [
        { key: 'brideName', label: 'Bride Name', fieldType: 'text', required: true },
        { key: 'groomName', label: 'Groom Name', fieldType: 'text', required: true },
        { key: 'muhurthamTime', label: 'Muhurtham Time', fieldType: 'time', required: false },
      ],
      greetingTemplate: 'Together with our families, we joyfully invite you to our Wedding celebration.',
      enabledGiftCategories: ['Household', 'Kitchen', 'Electronics', 'Gold', 'Travel'],
      sortOrder: 1,
    },
    {
      code: 'engagement',
      name: 'Engagement',
      category: 'Matrimony',
      structure: 'dual',
      familyRoleLabels: { primaryLabel: 'Bride Family', secondaryLabel: 'Groom Family' },
      profileFields: [
        { key: 'brideName', label: 'Bride Name', fieldType: 'text', required: true },
        { key: 'groomName', label: 'Groom Name', fieldType: 'text', required: true },
      ],
      greetingTemplate: 'Join us as we celebrate our Engagement.',
      enabledGiftCategories: ['Gold', 'Travel', 'Custom'],
      sortOrder: 2,
    },
    {
      code: 'reception',
      name: 'Reception',
      category: 'Matrimony',
      structure: 'dual',
      familyRoleLabels: { primaryLabel: 'Bride Family', secondaryLabel: 'Groom Family' },
      profileFields: [
        { key: 'brideName', label: 'Bride Name', fieldType: 'text', required: true },
        { key: 'groomName', label: 'Groom Name', fieldType: 'text', required: true },
      ],
      greetingTemplate: 'We warmly invite you to our Wedding Reception.',
      enabledGiftCategories: ['Household', 'Electronics', 'Travel', 'Gold'],
      sortOrder: 3,
    },
    {
      code: 'ear_piercing',
      name: 'Ear Piercing Ceremony',
      category: 'Child Milestone',
      structure: 'single',
      familyRoleLabels: { primaryLabel: 'Host Family' },
      profileFields: [{ key: 'honoreeName', label: 'Child Name', fieldType: 'text', required: true }],
      greetingTemplate: 'Warmly inviting you to bless our child at the Ear Piercing Ceremony.',
      enabledGiftCategories: ['Gold', 'Custom'],
      sortOrder: 4,
    },
    {
      code: 'naming_ceremony',
      name: 'Naming Ceremony',
      category: 'Child Milestone',
      structure: 'single',
      familyRoleLabels: { primaryLabel: 'Host Family' },
      profileFields: [{ key: 'honoreeName', label: 'Baby Name', fieldType: 'text', required: true }],
      greetingTemplate: 'Come bless our little one at the Naming Ceremony.',
      enabledGiftCategories: ['Gold', 'Custom'],
      sortOrder: 5,
    },
    {
      code: 'baby_shower',
      name: 'Baby Shower',
      category: 'Family Celebration',
      structure: 'single',
      familyRoleLabels: { primaryLabel: 'Host Family' },
      profileFields: [{ key: 'honoreeName', label: 'Mother-to-be Name', fieldType: 'text', required: true }],
      greetingTemplate: 'Join us in blessing the parents-to-be at the Baby Shower.',
      enabledGiftCategories: ['Gold', 'Household', 'Custom'],
      sortOrder: 6,
    },
    {
      code: 'birthday',
      name: 'Birthday',
      category: 'Milestone',
      structure: 'single',
      familyRoleLabels: { primaryLabel: 'Host Family' },
      profileFields: [{ key: 'honoreeName', label: 'Celebrant Name', fieldType: 'text', required: true }],
      greetingTemplate: 'Come celebrate this joyful Birthday milestone with our family.',
      enabledGiftCategories: ['Electronics', 'Travel', 'Gold', 'Custom'],
      sortOrder: 7,
    },
    {
      code: 'housewarming',
      name: 'Housewarming',
      category: 'Home Milestone',
      structure: 'single',
      familyRoleLabels: { primaryLabel: 'Host Family' },
      profileFields: [{ key: 'honoreeName', label: 'Homeowners', fieldType: 'text', required: true }],
      greetingTemplate: 'We welcome you to bless our new home at our Housewarming Ceremony.',
      enabledGiftCategories: ['Household', 'Kitchen', 'Furniture', 'Appliances', 'Electronics'],
      sortOrder: 8,
    },
    {
      code: 'puberty_ceremony',
      name: 'Puberty Ceremony',
      category: 'Traditional',
      structure: 'single',
      familyRoleLabels: { primaryLabel: 'Host Family' },
      profileFields: [{ key: 'honoreeName', label: 'Honoree Name', fieldType: 'text', required: true }],
      greetingTemplate: 'Warmly inviting you to bless our daughter on this auspicious occasion.',
      enabledGiftCategories: ['Gold', 'Custom'],
      sortOrder: 9,
    },
    {
      code: 'tonsure_ceremony',
      name: 'Tonsure Ceremony',
      category: 'Traditional',
      structure: 'single',
      familyRoleLabels: { primaryLabel: 'Host Family' },
      profileFields: [{ key: 'honoreeName', label: 'Child Name', fieldType: 'text', required: true }],
      greetingTemplate: 'Join our family in offering prayers and blessings at the Tonsure Ceremony.',
      enabledGiftCategories: ['Gold', 'Custom'],
      sortOrder: 10,
    },
    {
      code: 'anniversary',
      name: 'Anniversary',
      category: 'Milestone',
      structure: 'single',
      familyRoleLabels: { primaryLabel: 'Host Family' },
      profileFields: [{ key: 'honoreeName', label: 'Couple Name', fieldType: 'text', required: true }],
      greetingTemplate: 'Celebrate years of togetherness with our family at our Anniversary.',
      enabledGiftCategories: ['Travel', 'Gold', 'Household', 'Custom'],
      sortOrder: 11,
    },
  ];

  for (const evt of defaultEventTypes) {
    await EventType.updateOne({ code: evt.code }, { $setOnInsert: evt }, { upsert: true });
  }

  for (const perm of PERMISSION_CATALOG) {
    await Permission.updateOne(
      { key: perm.key },
      {
        $set: {
          module: perm.module,
          action: perm.action,
          description: perm.description,
          isActive: true,
        },
      },
      { upsert: true }
    );
  }

  for (const roleDef of DEFAULT_ADMIN_ROLES) {
    await AdminRole.updateOne(
      { slug: roleDef.slug },
      {
        $setOnInsert: {
          name: roleDef.name,
          slug: roleDef.slug,
          description: roleDef.description,
          permissions: roleDef.permissions,
          isSystemRole: roleDef.isSystemRole,
          isActive: true,
        },
      },
      { upsert: true }
    );
  }

  const defaultSettings = [
    {
      settingKey: 'moi_card_colors',
      section: 'moi_card_colors',
      value: {
        brideSideColorHex: '#be185d',
        brideSideAccentHex: '#fff1f5',
        brideSideLabel: 'Bride Family Side',
        groomSideColorHex: '#1d4ed8',
        groomSideAccentHex: '#eff6ff',
        groomSideLabel: 'Groom Family Side',
      },
    },
    {
      settingKey: 'invitation_reminders',
      section: 'invitation',
      value: {
        enabled: true,
        reminderDaysBeforeWedding: [7, 4, 1, 0],
        defaultChannels: ['email', 'whatsapp'],
      },
    },
    {
      settingKey: 'security_policy',
      section: 'security',
      value: {
        passwordMinLength: 10,
        sessionTimeoutMinutes: 60,
        requireAuditReasonForFinancialActions: true,
      },
    },
  ];

  for (const setting of defaultSettings) {
    await SystemSetting.updateOne(
      { settingKey: setting.settingKey },
      {
        $setOnInsert: {
          settingKey: setting.settingKey,
          section: setting.section,
          value: setting.value,
          version: 1,
          history: [],
        },
      },
      { upsert: true }
    );
  }

  const [permissionsCount, rolesCount] = await Promise.all([
    Permission.countDocuments({}),
    AdminRole.countDocuments({}),
  ]);

  return { permissionsCount, rolesCount };
}

export async function ensureSuperAdminUser(params: {
  name: string;
  email: string;
  password: string;
}) {
  const superAdminRole = await AdminRole.findOne({ slug: 'super_admin' });
  if (!superAdminRole) {
    throw new Error('super_admin role missing; run bootstrapPermissionsAndRoles first.');
  }

  const normalizedEmail = params.email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    return { user: existing, created: false };
  }

  const passwordHash = await bcrypt.hash(params.password, 12);
  const user = await User.create({
    name: params.name.trim(),
    email: normalizedEmail,
    passwordHash,
    userType: 'admin',
    roleId: superAdminRole._id,
    status: 'active',
  });

  return { user, created: true };
}
