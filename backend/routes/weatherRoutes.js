import { Router } from 'express';
import { getWeatherReport, geocodeLocation } from '../controllers/weatherController.js';
import { validateQuery } from '../middleware/validate.js';
import { weatherQuerySchema } from '../validators/reviewValidators.js';

const router = Router();

router.get('/', validateQuery(weatherQuerySchema), getWeatherReport);
router.get('/geocode', geocodeLocation);

export default router;
