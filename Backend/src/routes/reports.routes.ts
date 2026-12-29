import { Router, Request, Response } from 'express';
import { authenticate, requireAdminPortal, requirePermission } from '../middleware/auth.js';
import * as reportsService from '../services/reports.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(authenticate, requireAdminPortal);

router.get(
  '/:reportType',
  requirePermission('reports:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const dataset = await reportsService.generateReportDataset(
      req.params.reportType as reportsService.ReportType,
      {
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
        status: req.query.status as string | undefined,
        familySide: req.query.familySide as string | undefined,
      }
    );
    res.json({ success: true, data: dataset });
  })
);

router.get(
  '/:reportType/export',
  requirePermission('reports:export'),
  asyncHandler(async (req: Request, res: Response) => {
    const format = (String(req.query.format || 'csv').toLowerCase() as 'csv' | 'xlsx' | 'pdf');
    const file = await reportsService.exportReportFile(
      req.params.reportType as reportsService.ReportType,
      format,
      {
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
        status: req.query.status as string | undefined,
        familySide: req.query.familySide as string | undefined,
      }
    );
    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    res.send(file.data);
  })
);

export default router;
