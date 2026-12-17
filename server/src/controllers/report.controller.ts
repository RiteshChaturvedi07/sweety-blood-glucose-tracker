import type { NextFunction, Request, Response } from 'express';
import {
  getDailyReport,
  getMonthToDateReport,
  getPreviousMonthReport,
} from '../services/report.service.ts';
import { unauthorized } from '../utils/errors.ts';
import { reportQuerySchema } from '../validators/reading.validator.ts';

export async function dailyReportController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw unauthorized();
    const { date } = reportQuerySchema.parse(req.query);
    const report = await getDailyReport(req.user.id, date);
    res.status(200).json(report);
  } catch (error) {
    next(error);
  }
}

export async function monthToDateReportController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw unauthorized();
    const { date } = reportQuerySchema.parse(req.query);
    const report = await getMonthToDateReport(req.user.id, date);
    res.status(200).json(report);
  } catch (error) {
    next(error);
  }
}

export async function previousMonthReportController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw unauthorized();
    const { date } = reportQuerySchema.parse(req.query);
    const report = await getPreviousMonthReport(req.user.id, date);
    res.status(200).json(report);
  } catch (error) {
    next(error);
  }
}
