import type { NextFunction, Request, Response } from 'express';
import {
  createReading,
  deleteReading,
  getReadingById,
  listReadings,
  updateReading,
} from '../services/reading.service.ts';
import { unauthorized } from '../utils/errors.ts';
import {
  createReadingSchema,
  listReadingsQuerySchema,
  readingIdParamSchema,
  updateReadingSchema,
} from '../validators/reading.validator.ts';

export async function listReadingsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw unauthorized();
    const query = listReadingsQuerySchema.parse(req.query);
    const result = await listReadings(req.user.id, query);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function getReadingByIdController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw unauthorized();
    const { id } = readingIdParamSchema.parse(req.params);
    const reading = await getReadingById(req.user.id, id);
    res.status(200).json({ reading });
  } catch (error) {
    next(error);
  }
}

export async function createReadingController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw unauthorized();
    const input = createReadingSchema.parse(req.body);
    const reading = await createReading(req.user.id, input);
    res.status(201).json({ reading });
  } catch (error) {
    next(error);
  }
}

export async function updateReadingController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw unauthorized();
    const { id } = readingIdParamSchema.parse(req.params);
    const input = updateReadingSchema.parse(req.body);
    const reading = await updateReading(req.user.id, id, input);
    res.status(200).json({ reading });
  } catch (error) {
    next(error);
  }
}

export async function deleteReadingController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) throw unauthorized();
    const { id } = readingIdParamSchema.parse(req.params);
    await deleteReading(req.user.id, id);
    res.status(200).json({ message: 'Reading deleted successfully.' });
  } catch (error) {
    next(error);
  }
}
