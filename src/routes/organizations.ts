import express from 'express';
import { Organization } from '../models/Organization';
import { User } from '../models/User';
import { Fleet } from '../models/Fleet';
import { ensureAuth } from '../middleware';

const router = express.Router();

// List user's organizations
router.get('/', ensureAuth, async (req, res) => {
  const userId = (req.user as any)._id;
  const orgs = await Organization.find({
    $or: [{ owner: userId }, { members: userId }],
  });
  res.json(orgs);
});

// Create organization
router.post('/', ensureAuth, async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });

  const existing = await Organization.findOne({ name });
  if (existing) return res.status(400).json({ error: 'organization name must be unique' });

  try {
    const userId = (req.user as any)._id;
    const org = new Organization({ name, owner: userId });
    await org.save();

    // Add to user's organizations
    await User.findByIdAndUpdate(userId, { $push: { organizations: org._id } });

    res.json(org);
  } catch (err: any) {
    return res.status(500).json({ error: 'failed to create organization' });
  }
});

// Delete organization
router.delete('/:id', ensureAuth, async (req, res) => {
  const org = await Organization.findById(req.params.id);
  if (!org) return res.status(404).json({ error: 'not found' });

  const userId = (req.user as any)._id;
  if (org.owner?.toString() !== userId.toString()) {
    return res.status(403).json({ error: 'only owner can delete' });
  }

  // Delete all fleets in organization
  await Fleet.deleteMany({ organizationId: req.params.id });

  // Delete organization
  await Organization.findByIdAndDelete(req.params.id);

  // Remove from user's organizations
  await User.findByIdAndUpdate(userId, { $pull: { organizations: req.params.id } });

  res.json({ ok: true });
});

export default router;
