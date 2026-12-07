import { Router } from 'express';
import {
  chatWithAssistant,
  streamAssistantChat,
  listChatSessions,
  deleteChatSession,
} from '../controllers/assistantController.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import { assistantChatSchema } from '../validators/reviewValidators.js';

const router = Router();

router.post('/chat', aiLimiter, optionalAuth, validateBody(assistantChatSchema), chatWithAssistant);
router.post('/stream', aiLimiter, optionalAuth, validateBody(assistantChatSchema), streamAssistantChat);
router.get('/sessions', requireAuth, listChatSessions);
router.delete('/sessions/:id', requireAuth, deleteChatSession);

export default router;
