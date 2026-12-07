import { Router } from 'express';
import {
  listRegionalReports,
  createRegionalObservation,
} from '../controllers/reportController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/regional', listRegionalReports);
router.post('/regional', requireAuth, createRegionalObservation);

export default router;
