import express from 'express';
import { ensureAuth, ensureAdmin } from '../middleware';
import { User } from '../models/User';
import { Customer } from '../models/Customer';

const router = express.Router();

// require authentication + admin role
router.use(ensureAuth, ensureAdmin);

router.get('/users', async (req, res) => {
  const users = await User.find().select('-password -__v');
  res.json(users);
});

router.get('/customers', async (req, res) => {
  const customers = await Customer.find();
  res.json(customers);
});

router.post('/customers', async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });
  const c = new Customer({ name });
  await c.save();
  res.json(c);
});

export default router;
