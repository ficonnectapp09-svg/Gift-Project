import { Router, Request, Response } from 'express';
import { FamilySide } from '../constants/enums.js';
import { authenticate, requireAdminPortal, requirePermission } from '../middleware/auth.js';
import { enforceFamilySideRoute } from '../middleware/familyIsolation.js';
import { validateSchema } from '../middleware/validate.js';
import * as familiesService from '../services/families.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { p } from '../utils/params.js';
import { approveFamilySchema, createFamilySchema } from '../validators/domain.validator.js';

export function createFamilyRouter(side: FamilySide): Router {
  const router = Router();
  const permPrefix = side === 'bride' ? 'bride_families' : side === 'host' ? 'host_families' : 'groom_families';

  router.use(authenticate, requireAdminPortal, enforceFamilySideRoute(side));

  router.get(
    '/',
    requirePermission(`${permPrefix}:read`),
    asyncHandler(async (req: Request, res: Response) => {
      const result = await familiesService.listFamilies(side, req.query, req);
      res.json({ success: true, data: result });
    })
  );

  router.post(
    '/',
    requirePermission(`${permPrefix}:create`),
    validateSchema(createFamilySchema),
    asyncHandler(async (req: Request, res: Response) => {
      const family = await familiesService.createFamily(side, req.body, req);
      res.status(201).json({ success: true, data: family });
    })
  );

  router.get(
    '/:id',
    requirePermission(`${permPrefix}:read`),
    asyncHandler(async (req: Request, res: Response) => {
      const details = await familiesService.getFamilyProfileDetails(side, p(req.params.id), req);
      res.json({ success: true, data: details });
    })
  );

  router.put(
    '/:id',
    requirePermission(`${permPrefix}:update`),
    validateSchema(createFamilySchema.partial()),
    asyncHandler(async (req: Request, res: Response) => {
      const family = await familiesService.updateFamily(side, p(req.params.id), req.body, req);
      res.json({ success: true, data: family });
    })
  );

  router.patch(
    '/:id/approval',
    requirePermission(`${permPrefix}:approve`),
    validateSchema(approveFamilySchema),
    asyncHandler(async (req: Request, res: Response) => {
      const family = await familiesService.approveFamily(side, p(req.params.id), req.body, req);
      res.json({ success: true, data: family });
    })
  );

  router.post(
    '/:id/assign-wedding',
    requirePermission(`${permPrefix}:update`),
    asyncHandler(async (req: Request, res: Response) => {
      const family = await familiesService.assignWeddingToFamily(side, p(req.params.id), String(req.body.weddingId), req);
      res.json({ success: true, data: family });
    })
  );

  return router;
}
