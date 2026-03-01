import express from 'express';
import multer from 'multer';
import { Image } from '../models/Image';
import { ensureAuth } from '../middleware';

const upload = multer({ storage: multer.memoryStorage() });
const router = express.Router();

router.get('/', ensureAuth, async (req, res) => {
  const imgs = await Image.find({}, '-data').sort({ createdAt: -1 });
  res.json(imgs);
});

router.post('/', ensureAuth, upload.single('file'), async (req, res) => {
  // file + version + properties
  // @ts-ignore
  const file = req.file;
  if (!file) return res.status(400).json({ error: 'file required' });
  const { version } = req.body;
  const img = new Image({
    filename: file.originalname,
    data: file.buffer,
    size: file.size,
    version: version || '1.0',
    properties: {},
    customerId: req.body.customerId,
  });
  await img.save();
  res.json({ ok: true, id: img._id });
});

router.get('/:id', ensureAuth, async (req, res) => {
  const img = await Image.findById(req.params.id).select('-data');
  if (!img) return res.status(404).json({ error: 'not found' });
  res.json(img);
});

router.get('/:id/download', ensureAuth, async (req, res) => {
  const img = await Image.findById(req.params.id);
  if (!img) return res.status(404).json({ error: 'not found' });
  res.setHeader('Content-Disposition', `attachment; filename="${img.filename}"`);
  res.send(img.data);
});

router.put('/:id/properties', ensureAuth, async (req, res) => {
  const img = await Image.findById(req.params.id);
  if (!img) return res.status(404).json({ error: 'not found' });
  img.properties = { ...img.properties, ...req.body };
  await img.save();
  res.json({ ok: true, properties: img.properties });
});

router.delete('/:id/properties/:prop', ensureAuth, async (req, res) => {
  const img = await Image.findById(req.params.id);
  if (!img) return res.status(404).json({ error: 'not found' });
  delete img.properties[req.params.prop];
  await img.save();
  res.json({ ok: true });
});

// delete an image
router.delete('/:id', ensureAuth, async (req, res) => {
  const img = await Image.findByIdAndDelete(req.params.id);
  if (!img) return res.status(404).json({ error: 'not found' });
  res.json({ ok: true });
});

export default router;
