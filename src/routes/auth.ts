import express from 'express';
import passport from '../auth';
import { User } from '../models/User';

const router = express.Router();

router.post('/register', async (req, res) => {
  const { username, password, customerId } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'username/password required' });
  const existing = await User.findOne({ username });
  if (existing) return res.status(400).json({ error: 'user exists' });
  const user = new User({ username, password, customerId, role: 'user' });
  await user.save();
  res.json({ ok: true, id: user._id });
});

router.post('/login', passport.authenticate('local'), (req, res) => {
  res.json({ ok: true });
});

router.get('/logout', (req, res) => {
  req.logout(() => {});
  res.json({ ok: true });
});

router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));
router.get('/google/callback', passport.authenticate('google', { failureRedirect: '/' }), (req, res) => {
  res.redirect('/');
});

// return current user if logged in
router.get('/status', (req, res) => {
  if (req.isAuthenticated && req.isAuthenticated()) {
    return res.json({ user: req.user });
  }
  res.json({ user: null });
});

export default router;
