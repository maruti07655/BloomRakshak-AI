import { Router } from 'express';
import { listFarms, createFarm, updateFarm, deleteFarm } from '../controllers/farmController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createFarmSchema, updateFarmSchema } from '../validators/farmCropValidators.js';

const router = Router();

router.use(requireAuth);
router.get('/', listFarms);
router.post('/', validateBody(createFarmSchema), createFarm);
router.patch('/:id', validateBody(updateFarmSchema), updateFarm);
router.delete('/:id', deleteFarm);

export default router;
