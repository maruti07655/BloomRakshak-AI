import { Router } from 'express';
import { getHealth, getServiceStatus, getSupportedCrops } from '../controllers/systemController.js';

const router = Router();
router.get('/health', getHealth);
router.get('/system/status', getServiceStatus);
router.get('/system/crops', getSupportedCrops);

export default router;
