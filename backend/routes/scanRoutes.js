import { Router } from 'express';
import {
  analyzeFlowerScan,
  listScans,
  getScanById,
  translateScanReport,
  deleteScan,
  getDashboardSummary,
} from '../controllers/scanController.js';
import { requireAuth } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiter.js';
import { uploadFlowerImage } from '../middleware/upload.js';
import { validateBody } from '../middleware/validate.js';
import { translateScanSchema } from '../validators/scanValidators.js';

const router = Router();

router.use(requireAuth);
router.get('/dashboard/summary', getDashboardSummary);
router.post('/analyze', aiLimiter, uploadFlowerImage.single('image'), analyzeFlowerScan);
router.get('/', listScans);
router.get('/:scanId', getScanById);
router.post('/:scanId/translate', aiLimiter, validateBody(translateScanSchema), translateScanReport);
router.delete('/:scanId', deleteScan);

export default router;
