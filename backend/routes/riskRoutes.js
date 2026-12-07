import { Router } from 'express';
import { assessDiseaseRisk, getRiskRules } from '../controllers/riskController.js';
import { optionalAuth } from '../middleware/auth.js';
import { validateQuery } from '../middleware/validate.js';
import { riskAssessmentSchema } from '../validators/reviewValidators.js';

const router = Router();

router.get('/assess', optionalAuth, validateQuery(riskAssessmentSchema), assessDiseaseRisk);
router.get('/rules', getRiskRules);

export default router;
