const path = require('path');
const express = require('express');
const multer = require('multer');
const PDFDocument = require('pdfkit');
const {
  scanDocument,
  prepareForReview,
  warpFromCorners,
} = require('./scanner');
const imageStore = require('./imageStore');

const router = express.Router();

const memUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
});

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

// Editor page
router.get('/', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

// Detect 4 paper corners and cache the scaled image for follow-up calls.
router.post('/detect', memUpload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'file field is required' });
  try {
    const { png, width, height, corners, detected } = await prepareForReview(
      req.file.buffer,
    );
    const id = imageStore.newId();
    imageStore.set(id, png);
    res.json({ id, width, height, corners, detected });
  } catch (err) {
    console.error('detect failed:', err);
    res.status(500).json({ error: 'detect failed', detail: err.message });
  }
});

// Serve the cached scaled image so the browser editor can display it.
router.get('/image/:id', (req, res) => {
  const entry = imageStore.get(req.params.id);
  if (!entry) return res.status(404).end();
  res.type('png').send(entry.png);
});

// Apply user-confirmed corners and stream back a (possibly multi-page) PDF.
// Body shape:
//   { pages: [{ id, corners, rotate? }], enhance? }   — preferred, multi-page
//   { id, corners, rotate?, enhance? }                — back-compat, single page
router.post('/finalize', async (req, res) => {
  const body = req.body || {};
  const enhance = !!body.enhance;
  const pages = Array.isArray(body.pages)
    ? body.pages
    : body.id
      ? [{ id: body.id, corners: body.corners, rotate: body.rotate }]
      : [];

  if (pages.length === 0) {
    return res.status(400).json({ error: 'pages[] (or id+corners) required' });
  }
  for (const p of pages) {
    if (!p.id || !Array.isArray(p.corners) || p.corners.length !== 4) {
      return res.status(400).json({ error: 'each page needs id and 4 corners' });
    }
  }

  try {
    const rendered = [];
    for (const p of pages) {
      const entry = imageStore.get(p.id);
      if (!entry) {
        return res.status(404).json({ error: `image ${p.id} expired or not found` });
      }
      const r = await warpFromCorners(entry.png, p.corners, {
        enhance,
        rotate: Number(p.rotate) || 0,
      });
      rendered.push(r);
    }

    const filename = pages.length === 1
      ? `${pages[0].id}.pdf`
      : `scan-${Date.now()}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    const first = rendered[0];
    const doc = new PDFDocument({ size: [first.width, first.height], margin: 0 });
    doc.pipe(res);
    doc.image(first.png, 0, 0, { width: first.width, height: first.height });
    for (let i = 1; i < rendered.length; i++) {
      const p = rendered[i];
      doc.addPage({ size: [p.width, p.height], margin: 0 });
      doc.image(p.png, 0, 0, { width: p.width, height: p.height });
    }
    doc.end();
  } catch (err) {
    console.error('finalize failed:', err);
    res.status(500).json({ error: 'finalize failed', detail: err.message });
  }
});

// One-shot endpoint kept for Postman / curl compatibility.
router.post('/scan', memUpload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'file field is required (multipart/form-data)' });
  }
  const enhance = req.query.enhance === '1' || req.body.enhance === '1';
  const mode = req.query.mode === 'warp' || req.body.mode === 'warp' ? 'warp' : 'mask';

  try {
    const { png, width, height, detected } = await scanDocument(req.file.buffer, {
      enhance,
      mode,
    });

    res.setHeader('X-Document-Detected', detected ? 'true' : 'false');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="scan-${Date.now()}.pdf"`);
    const doc = new PDFDocument({ size: [width, height], margin: 0 });
    doc.pipe(res);
    doc.image(png, 0, 0, { width, height });
    doc.end();
  } catch (err) {
    console.error('scan failed:', err);
    res.status(500).json({ error: 'failed to process image', detail: err.message });
  }
});

module.exports = router;
