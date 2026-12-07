import { Router } from 'express';
import {
  submitForExpertReview,
  listMyReviews,
  listReviewerQueue,
  updateReviewDecision,
} from '../controllers/reviewController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { submitReviewSchema, updateReviewDecisionSchema } from '../validators/reviewValidators.js';

const router = Router();

router.use(requireAuth);
router.post('/', validateBody(submitReviewSchema), submitForExpertReview);
router.get('/my', listMyReviews);
router.get('/queue', requireRole('reviewer', 'admin'), listReviewerQueue);
router.patch(
  '/:id',
  requireRole('reviewer', 'admin'),
  validateBody(updateReviewDecisionSchema),
  updateReviewDecision
);

export default router;
