import { Router } from 'express';
import {
  updateProfile,
  updatePreferences,
  changePassword,
  exportUserData,
  deleteAccount,
} from '../controllers/userController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  updateProfileSchema,
  updatePreferencesSchema,
  changePasswordSchema,
} from '../validators/authValidators.js';

const router = Router();

router.use(requireAuth);
router.patch('/profile', validateBody(updateProfileSchema), updateProfile);
router.patch('/preferences', validateBody(updatePreferencesSchema), updatePreferences);
router.post('/change-password', validateBody(changePasswordSchema), changePassword);
router.get('/export', exportUserData);
router.delete('/account', deleteAccount);

export default router;
