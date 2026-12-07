import { Router } from 'express';
import { getDemoWorkspace } from '../controllers/demoController.js';

const router = Router();
router.get('/workspace', getDemoWorkspace);

export default router;
