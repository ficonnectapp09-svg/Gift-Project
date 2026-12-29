import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { validateSchema } from '../middleware/validate.js';
import { EventType } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { p } from '../utils/params.js';

const router = Router();

const eventTypeSchema = z.object({
  code: z.string().trim().min(2).max(50).toLowerCase(),
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80),
  structure: z.enum(['single', 'dual']),
  familyRoleLabels: z.object({
    primaryLabel: z.string().trim().min(2).max(80),
    secondaryLabel: z.string().trim().max(80).optional(),
  }),
  profileFields: z
    .array(
      z.object({
        key: z.string().trim().min(1),
        label: z.string().trim().min(1),
        fieldType: z.enum(['text', 'date', 'time', 'textarea', 'url', 'number']).default('text'),
        required: z.boolean().default(false),
        placeholder: z.string().trim().optional(),
      })
    )
    .default([]),
  greetingTemplate: z.string().trim().max(500).optional(),
  enabledGiftCategories: z.array(z.string().trim()).default([]),
  collectionConfig: z
    .object({
      allowCashMoi: z.boolean().default(true),
      allowDigitalMoi: z.boolean().default(true),
      allowProductGifts: z.boolean().default(true),
      allowGoldGifts: z.boolean().default(true),
      allowTravelGifts: z.boolean().default(true),
    })
    .optional(),
  themePalette: z
    .object({
      primaryHex: z.string().trim().default('#7A1330'),
      secondaryHex: z.string().trim().default('#C89B3C'),
      backgroundHex: z.string().trim().default('#FAF5EE'),
    })
    .optional(),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().default(0),
});

// Active event types available to Organizers, Families, and Super Admin
router.get(
  '/',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const includeInactive = req.query.includeInactive === 'true' && req.user?.userType === 'admin';
    const filter = includeInactive ? {} : { isActive: true };
    const items = await EventType.find(filter).sort({ sortOrder: 1, name: 1 }).lean();
    res.json({ success: true, data: items });
  })
);

router.post(
  '/',
  authenticate,
  requirePermission('event_types:create'),
  validateSchema(eventTypeSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const exists = await EventType.findOne({ code: req.body.code }).lean();
    if (exists) {
      throw new AppError(409, 'Event type code already exists', 'EVENT_TYPE_EXISTS');
    }
    const created = await EventType.create(req.body);
    res.status(201).json({ success: true, data: created });
  })
);

router.patch(
  '/:id',
  authenticate,
  requirePermission('event_types:update'),
  validateSchema(eventTypeSchema.partial()),
  asyncHandler(async (req: Request, res: Response) => {
    const updated = await EventType.findByIdAndUpdate(p(req.params.id), { $set: req.body }, { new: true }).lean();
    if (!updated) {
      throw new AppError(404, 'Event type not found', 'EVENT_TYPE_NOT_FOUND');
    }
    res.json({ success: true, data: updated });
  })
);

export default router;
