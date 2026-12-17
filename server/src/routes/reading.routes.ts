import { Router } from 'express';
import {
  createReadingController,
  deleteReadingController,
  getReadingByIdController,
  listReadingsController,
  updateReadingController,
} from '../controllers/reading.controller.ts';
import { requireAuth } from '../middleware/auth.middleware.ts';

const readingRouter = Router();

readingRouter.use(requireAuth);
readingRouter.get('/', listReadingsController);
readingRouter.get('/:id', getReadingByIdController);
readingRouter.post('/', createReadingController);
readingRouter.patch('/:id', updateReadingController);
readingRouter.delete('/:id', deleteReadingController);

export { readingRouter };
