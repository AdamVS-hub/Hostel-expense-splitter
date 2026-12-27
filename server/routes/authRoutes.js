import { Router } from 'express';
import { register, login, currentUser } from '../controllers/authController.js';
import { requireAuth, endSession } from '../auth/session.js';

const router = Router();
router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

router.post('/register', register);
router.post('/login', login);
router.get('/me', requireAuth, currentUser);
router.post('/logout', endSession);

export default router;
