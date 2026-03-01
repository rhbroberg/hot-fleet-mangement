import express from 'express';
import multer from 'multer';
import { Fleet } from '../models/Fleet';
import { Device } from '../models/Device';
import { Image } from '../models/Image';
import { OTAJob } from '../models/OTAJob';
import { Organization } from '../models/Organization';
import { ensureAuth } from '../middleware';

const upload = multer({ storage: multer.memoryStorage() });
const router = express.Router({ mergeParams: true });

// All fleet routes are now scoped under /api/orgs/:orgId/fleets

router.get('/', ensureAuth, async (req, res) => {
  const orgId = req.params.orgId;
  const org = await Organization.findById(orgId);
  if (!org) return res.status(404).json({ error: 'organization not found' });

  const fleets = await Fleet.find({ organizationId: orgId });
  res.json(fleets);
});

router.post('/', ensureAuth, async (req, res) => {
  const orgId = req.params.orgId;
  const org = await Organization.findById(orgId);
  if (!org) return res.status(404).json({ error: 'organization not found' });

  const { name, customerId } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });

  const existing = await Fleet.findOne({ name, organizationId: orgId });
  if (existing) return res.status(400).json({ error: 'fleet name must be unique in organization' });

  try {
    const f = new Fleet({ name, organizationId: orgId, customerId });
    await f.save();
    res.json(f);
  } catch (err: any) {
    return res.status(500).json({ error: 'failed to create fleet' });
  }
});

router.delete('/:fleetId', ensureAuth, async (req, res) => {
  const orgId = req.params.orgId;
  const f = await Fleet.findOneAndDelete({ _id: req.params.fleetId, organizationId: orgId });
  if (!f) return res.status(404).json({ error: 'not found' });
  // remove devices in fleet
  await Device.deleteMany({ fleetId: req.params.fleetId });
  res.json({ ok: true });
});

router.post('/:fleetId/devices', ensureAuth, async (req, res) => {
  const { deviceId, properties } = req.body;
  if (!deviceId) return res.status(400).json({ error: 'deviceId required' });
  const orgId = req.params.orgId;
  const fleet = await Fleet.findOne({ _id: req.params.fleetId, organizationId: orgId });
  if (!fleet) return res.status(404).json({ error: 'fleet not found' });
  // enforce global uniqueness of deviceId
  const exists = await Device.findOne({ deviceId });
  if (exists) return res.status(400).json({ error: 'deviceId must be unique' });
  try {
    const d = new Device({ deviceId, fleetId: req.params.fleetId, properties: properties || {} });
    await d.save();
    res.json(d);
  } catch (err: any) {
    return res.status(500).json({ error: 'failed to create device' });
  }
});

router.delete('/:fleetId/devices/:deviceId', ensureAuth, async (req, res) => {
  const orgId = req.params.orgId;
  const fleet = await Fleet.findOne({ _id: req.params.fleetId, organizationId: orgId });
  if (!fleet) return res.status(404).json({ error: 'fleet not found' });
  const dev = await Device.findOneAndDelete({ deviceId: req.params.deviceId, fleetId: req.params.fleetId });
  if (!dev) return res.status(404).json({ error: 'device not found' });
  res.json({ ok: true });
});

router.get('/:fleetId/devices', ensureAuth, async (req, res) => {
  const orgId = req.params.orgId;
  const fleet = await Fleet.findOne({ _id: req.params.fleetId, organizationId: orgId });
  if (!fleet) return res.status(404).json({ error: 'fleet not found' });
  const devices = await Device.find({ fleetId: req.params.fleetId }).populate('currentImage', '-data');
  res.json(devices);
});

router.post('/:fleetId/flash', ensureAuth, async (req, res) => {
  const orgId = req.params.orgId;
  const fleet = await Fleet.findOne({ _id: req.params.fleetId, organizationId: orgId });
  if (!fleet) return res.status(404).json({ error: 'fleet not found' });

  const { imageId, deviceIds, scope } = req.body;
  if (!imageId) return res.status(400).json({ error: 'imageId required' });
  const image = await Image.findById(imageId);
  if (!image) return res.status(404).json({ error: 'image not found' });

  let devicesToFlash = [] as any[];
  if (scope === 'all') {
    devicesToFlash = await Device.find({ fleetId: req.params.fleetId });
  } else if (Array.isArray(deviceIds) && deviceIds.length) {
    devicesToFlash = await Device.find({ fleetId: req.params.fleetId, deviceId: { $in: deviceIds } });
  }

  const ota = new OTAJob({
    imageId,
    deviceIds: devicesToFlash.map((d) => d._id),
    fleetId: req.params.fleetId,
    status: 'running',
  });
  await ota.save();

  await Promise.all(
    devicesToFlash.map(async (d) => {
      d.currentImage = image._id as any;
      await d.save();
    }),
  );

  ota.status = 'done';
  await ota.save();

  res.json({ ok: true, flashed: devicesToFlash.length });
});

router.get('/:fleetId/images', ensureAuth, async (req, res) => {
  const orgId = req.params.orgId;
  const fleet = await Fleet.findOne({ _id: req.params.fleetId, organizationId: orgId });
  if (!fleet) return res.status(404).json({ error: 'fleet not found' });
  const images = await Image.find({ fleetId: req.params.fleetId }, '-data');
  res.json(images);
});

router.post('/:fleetId/images', ensureAuth, upload.single('file'), async (req, res) => {
  const orgId = req.params.orgId;
  const fleet = await Fleet.findOne({ _id: req.params.fleetId, organizationId: orgId });
  if (!fleet) return res.status(404).json({ error: 'fleet not found' });

  // @ts-ignore
  const file = req.file;
  if (!file) return res.status(400).json({ error: 'file required' });
  const { version } = req.body;
  if (!version) return res.status(400).json({ error: 'version required' });

  try {
    const img = new Image({
      filename: file.originalname,
      data: file.buffer,
      size: file.size,
      version,
      fleetId: req.params.fleetId,
      properties: {},
    });
    await img.save();
    res.json({ _id: img._id, filename: img.filename, version: img.version, size: img.size });
  } catch (err: any) {
    return res.status(500).json({ error: 'failed to upload image' });
  }
});

router.put('/:fleetId/devices/:deviceId/image', ensureAuth, async (req, res) => {
  const orgId = req.params.orgId;
  const fleet = await Fleet.findOne({ _id: req.params.fleetId, organizationId: orgId });
  if (!fleet) return res.status(404).json({ error: 'fleet not found' });

  const { imageId } = req.body;
  if (!imageId) return res.status(400).json({ error: 'imageId required' });

  const image = await Image.findOne({ _id: imageId, fleetId: req.params.fleetId });
  if (!image) return res.status(404).json({ error: 'image not found in fleet' });

  const device = await Device.findOneAndUpdate(
    { deviceId: req.params.deviceId, fleetId: req.params.fleetId },
    { currentImage: imageId },
    { new: true },
  ).populate('currentImage', '-data');
  if (!device) return res.status(404).json({ error: 'device not found' });

  res.json(device);
});

export default router;
