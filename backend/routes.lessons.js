const express = require('express');
const { db } = require('./db');
const { authenticateJwt } = require('./middleware.auth');
const multer = require('multer');
const path = require('path');

const uploadDir = path.join(__dirname, 'upload');
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '';
    cb(null, `lesson_${req.params.id}_${Date.now()}${ext}`);
  }
});
const upload = multer({ storage });

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Lessons
 *   description: Lesson operations
 */

/**
 * @swagger
 * /api/lessons/{id}/download:
 *   post:
 *     summary: Mark lesson downloaded and return asset URL
 *     tags: [Lessons]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: OK
 *       404:
 *         description: Lesson not found
 */
// POST /lessons/:id/download — mark downloaded (or serve presigned URL)
router.post('/:id/download', authenticateJwt, (req, res) => {
  const { id } = req.params;
  db.run('UPDATE lessons SET download_count = download_count + 1 WHERE id = ?', [id], function onUpdate(err) {
    if (err) return res.status(500).json({ error: 'failed to mark download' });
    if (this.changes === 0) return res.status(404).json({ error: 'lesson not found' });
    db.get('SELECT id, asset_url, download_count FROM lessons WHERE id = ?', [id], (err2, row) => {
      if (err2) return res.status(500).json({ error: 'failed to load lesson' });
      // If you had real storage, generate a presigned URL here
      return res.json({ id: row.id, asset_url: row.asset_url, download_count: row.download_count });
    });
  });
});

/**
 * @swagger
 * /api/lessons/{id}/upload:
 *   post:
 *     summary: Upload lesson video file and set asset_url
 *     tags: [Lessons]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: OK
 *       400:
 *         description: Bad request
 */
// POST /lessons/:id/upload — upload lesson video and set asset_url
router.post('/:id/upload', authenticateJwt, upload.single('file'), (req, res) => {
  const { id } = req.params;
  if (!req.file) return res.status(400).json({ error: 'file is required' });
  const publicUrl = `/upload/${req.file.filename}`;
  db.run('UPDATE lessons SET asset_url = ? WHERE id = ?', [publicUrl, id], function onUpdate(err) {
    if (err) return res.status(500).json({ error: 'failed to save asset url' });
    if (this.changes === 0) return res.status(404).json({ error: 'lesson not found' });
    return res.status(200).json({ id: Number(id), asset_url: publicUrl });
  });
});

module.exports = router;


