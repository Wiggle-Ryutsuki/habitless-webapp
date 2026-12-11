import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
  deleteMoodEntry,
  getMoodMonth,
  postMoodEntry,
  upsertMoodEntry,
} from '../controllers/mood.controller.js';

const router = Router();

// All mood tracker endpoints require an authenticated participant
router.use(requireAuth);
router.use(requireRole([Role.PARTICIPANT], 'PARTICIPANT_ROLE_REQUIRED'));

router.get('/', getMoodMonth);
router.post('/', postMoodEntry);
router.put('/:date', upsertMoodEntry);
router.delete('/:date', deleteMoodEntry);

export default router;
