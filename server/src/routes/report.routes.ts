import { Router } from 'express';
import {
  dailyReportController,
  monthToDateReportController,
  previousMonthReportController,
} from '../controllers/report.controller.ts';
import { requireAuth } from '../middleware/auth.middleware.ts';

const reportRouter = Router();

reportRouter.use(requireAuth);
reportRouter.get('/daily', dailyReportController);
reportRouter.get('/month-to-date', monthToDateReportController);
reportRouter.get('/monthly', previousMonthReportController);

export { reportRouter };
