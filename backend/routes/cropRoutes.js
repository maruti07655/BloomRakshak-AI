import { Router } from 'express';
import {
  listCrops,
  createCrop,
  updateCrop,
  addCropObservation,
  deleteOrArchiveCrop,
} from '../controllers/cropController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  createCropSchema,
  updateCropSchema,
  addObservationSchema,
} from '../validators/farmCropValidators.js';

const router = Router();

router.use(requireAuth);
router.get('/', listCrops);
router.post('/', validateBody(createCropSchema), createCrop);
router.patch('/:id', validateBody(updateCropSchema), updateCrop);
router.post('/:id/observations', validateBody(addObservationSchema), addCropObservation);
router.delete('/:id', deleteOrArchiveCrop);

export default router;
