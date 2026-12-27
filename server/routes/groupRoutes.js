import { Router } from 'express';
import { requireAuth } from '../auth/session.js';
import { createGroup, getGroup, listGroups } from '../controllers/groupController.js';
import { createInvite, requireInvite, previewInvite, joinGroup } from '../controllers/inviteController.js';

const router = Router();

router.use(requireAuth);
router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
router.get('/', listGroups);
router.post('/', createGroup);
router.get('/:groupId', getGroup);
router.post('/:groupId/invites', createInvite);
router.post('/invites/preview', requireInvite, previewInvite);
router.post('/invites/join', requireInvite, joinGroup);

export default router;
