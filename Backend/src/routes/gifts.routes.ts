import { Router, Request, Response } from 'express';
import { authenticate, requireAdminPortal, requirePermission } from '../middleware/auth.js';
import { validateSchema } from '../middleware/validate.js';
import * as giftsService from '../services/gifts.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { p } from '../utils/params.js';
import {
  addContributionSchema,
  createGiftRegistrySchema,
  giftFulfillmentSchema,
} from '../validators/domain.validator.js';

const router = Router();
router.use(authenticate, requireAdminPortal);

router.get(
  '/categories',
  requirePermission('gifts:read'),
  asyncHandler(async (_req: Request, res: Response) => {
    const categories = await giftsService.listGiftCategories();
    res.json({ success: true, data: categories });
  })
);

router.post(
  '/categories',
  requirePermission('gifts:create'),
  asyncHandler(async (req: Request, res: Response) => {
    const category = await giftsService.createGiftCategory(req.body, req);
    res.status(201).json({ success: true, data: category });
  })
);

router.get(
  '/vendors',
  requirePermission('gifts:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const vendors = await giftsService.listVendors(req.query);
    res.json({ success: true, data: vendors });
  })
);

router.post(
  '/vendors',
  requirePermission('gifts:create'),
  asyncHandler(async (req: Request, res: Response) => {
    const vendor = await giftsService.createVendor(req.body, req);
    res.status(201).json({ success: true, data: vendor });
  })
);

router.get(
  '/products',
  requirePermission('gifts:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const products = await giftsService.listGiftProducts(req.query);
    res.json({ success: true, data: products });
  })
);

router.post(
  '/products',
  requirePermission('gifts:create'),
  asyncHandler(async (req: Request, res: Response) => {
    const product = await giftsService.createGiftProduct(req.body, req);
    res.status(201).json({ success: true, data: product });
  })
);

router.get(
  '/registries',
  requirePermission('gifts:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const registries = await giftsService.listGiftRegistries(req.query, req);
    res.json({ success: true, data: registries });
  })
);

router.post(
  '/registries',
  requirePermission('gifts:create'),
  validateSchema(createGiftRegistrySchema),
  asyncHandler(async (req: Request, res: Response) => {
    const registry = await giftsService.createGiftRegistry(req.body, req);
    res.status(201).json({ success: true, data: registry });
  })
);

router.get(
  '/contributions',
  requirePermission('gifts:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const contributions = await giftsService.listGiftContributions(req.query);
    res.json({ success: true, data: contributions });
  })
);

router.post(
  '/registries/:id/contributions',
  requirePermission('gifts:update'),
  validateSchema(addContributionSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const result = await giftsService.addGiftContribution(p(req.params.id), req.body, req);
    res.status(201).json({ success: true, data: result });
  })
);

router.patch(
  '/registries/:id/fulfillment',
  requirePermission('gifts:fulfill'),
  validateSchema(giftFulfillmentSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const updated = await giftsService.updateGiftFulfillment(p(req.params.id), req.body, req);
    res.json({ success: true, data: updated });
  })
);

export default router;
