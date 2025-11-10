const express = require('express');
const { db } = require('./db');
const { authenticateJwt, optionalAuthenticateJwt } = require('./middleware.auth');
const { requireRole } = require('./middleware.roles');
const { db: dbConn } = require('./db');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Courses
 *   description: Course management
 */

/**
 * @swagger
 * /api/courses:
 *   get:
 *     summary: List courses
 *     tags: [Courses]
 *     parameters:
 *       - in: query
 *         name: q
 *         schema:
 *           type: string
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: OK
 */
// List courses
router.get('/', (req, res) => {
  const { q, category, page = 1, limit = 10 } = req.query;
  const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 10));
  const offset = (Math.max(1, parseInt(page, 10) || 1) - 1) * limitNum;

  const conditions = [];
  const params = [];
  if (q) {
    conditions.push('(title LIKE ? OR description LIKE ?)');
    params.push(`%${q}%`, `%${q}%`);
  }
  if (category) {
    conditions.push('category = ?');
    params.push(category);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const sql = `SELECT id, title, description, instructor, category, published, created_by, created_at
                FROM courses ${where}
                ORDER BY id DESC
                LIMIT ? OFFSET ?`;
  db.all(sql, [...params, limitNum, offset], (err, rows) => {
    if (err) return res.status(500).json({ error: 'failed to list courses' });
    // Convert published to boolean
    const items = rows.map(row => ({
      ...row,
      published: Boolean(row.published)
    }));
    return res.json({ page: Number(page || 1), limit: limitNum, items });
  });
});

/**
 * @swagger
 * /api/courses/{id}:
 *   get:
 *     summary: Get course by id
 *     tags: [Courses]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *     responses:
 *       200:
 *         description: OK
 *       404:
 *         description: Not found
 */
// Get by id
router.get('/:id', (req, res) => {
  const { id } = req.params;
  db.get('SELECT id, title, description, instructor, category, published, created_by, created_at FROM courses WHERE id = ?', [id], (err, row) => {
    if (err) return res.status(500).json({ error: 'failed to get course' });
    if (!row) return res.status(404).json({ error: 'course not found' });
    // Convert published to boolean
    row.published = Boolean(row.published);
    db.all('SELECT id, title, content, asset_url, order_index, created_at FROM lessons WHERE course_id = ? ORDER BY order_index ASC, id ASC', [id], (err2, lessons) => {
      if (err2) return res.status(500).json({ error: 'failed to get lessons' });
      return res.json({ ...row, lessons });
    });
  });
});

/**
 * @swagger
 * /api/courses:
 *   post:
 *     summary: Create a course
 *     tags: [Courses]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title]
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               instructor:
 *                 type: string
 *     responses:
 *       201:
 *         description: Created
 *       400:
 *         description: Bad request
 */
// Create (auth required)
router.post('/', authenticateJwt, (req, res) => {
  const { title, description, instructor, category } = req.body;
  if (!title) return res.status(400).json({ error: 'title required' });
  const stmt = db.prepare('INSERT INTO courses (title, description, instructor, category, created_by) VALUES (?, ?, ?, ?, ?)');
  stmt.run(title, description || null, instructor || null, category || null, req.user.id, function onInsert(err) {
    if (err) return res.status(500).json({ error: 'failed to create course' });
    return res.status(201).json({ id: this.lastID, title, description: description || null, instructor: instructor || null, category: category || null, created_by: req.user.id });
  });
  stmt.finalize();
});

// Create lesson under course (auth required)
router.post('/:courseId/lessons', authenticateJwt, (req, res) => {
  const { courseId } = req.params;
  const { title, content, asset_url, order_index } = req.body;
  if (!title) return res.status(400).json({ error: 'title required' });
  const stmt = db.prepare('INSERT INTO lessons (course_id, title, content, asset_url, order_index) VALUES (?, ?, ?, ?, COALESCE(?, 0))');
  stmt.run(courseId, title, content || null, asset_url || null, Number.isFinite(order_index) ? order_index : null, function onInsert(err) {
    if (err) return res.status(500).json({ error: 'failed to create lesson' });
    return res.status(201).json({ id: this.lastID, course_id: Number(courseId), title, content: content || null, asset_url: asset_url || null, order_index: order_index || 0 });
  });
  stmt.finalize();
});

/**
 * @swagger
 * /api/courses/{courseId}/lessons:
 *   get:
 *     summary: List lessons for a course
 *     tags: [Courses]
 *     parameters:
 *       - in: path
 *         name: courseId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: OK
 *       404:
 *         description: Course not found
 */
// List all lessons for a course
router.get('/:courseId/lessons', (req, res) => {
  const { courseId } = req.params;
  db.get('SELECT id FROM courses WHERE id = ?', [courseId], (err, row) => {
    if (err) return res.status(500).json({ error: 'failed to load course' });
    if (!row) return res.status(404).json({ error: 'course not found' });
    db.all('SELECT id, course_id, title, content, asset_url, order_index, download_count, created_at FROM lessons WHERE course_id = ? ORDER BY order_index ASC, id ASC', [courseId], (err2, rows) => {
      if (err2) return res.status(500).json({ error: 'failed to list lessons' });
      return res.json(rows);
    });
  });
});

// Get single lesson under course
router.get('/:courseId/lessons/:lessonId', (req, res) => {
  const { courseId, lessonId } = req.params;
  db.get('SELECT id, course_id, title, content, asset_url, order_index, download_count, created_at FROM lessons WHERE id = ? AND course_id = ?', [lessonId, courseId], (err, row) => {
    if (err) return res.status(500).json({ error: 'failed to get lesson' });
    if (!row) return res.status(404).json({ error: 'lesson not found' });
    return res.json(row);
  });
});

/**
 * @swagger
 * /api/courses/{id}:
 *   put:
 *     summary: Update a course
 *     tags: [Courses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               instructor:
 *                 type: string
 *     responses:
 *       200:
 *         description: OK
 *       404:
 *         description: Not found
 */
// Update (auth required)
router.put('/:id', authenticateJwt, (req, res) => {
  const { id } = req.params;
  const { title, description, instructor, category } = req.body;
  db.run(
    'UPDATE courses SET title = COALESCE(?, title), description = COALESCE(?, description), instructor = COALESCE(?, instructor), category = COALESCE(?, category) WHERE id = ?',
    [title || null, description || null, instructor || null, category || null, id],
    function onUpdate(err) {
      if (err) return res.status(500).json({ error: 'failed to update course' });
      if (this.changes === 0) return res.status(404).json({ error: 'course not found' });
      return res.json({ id: Number(id), title, description, instructor, category });
    }
  );
});

/**
 * @swagger
 * /api/courses/{id}:
 *   delete:
 *     summary: Delete a course
 *     tags: [Courses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *     responses:
 *       204:
 *         description: No content
 *       404:
 *         description: Not found
 */
// Delete (auth required)
router.delete('/:id', authenticateJwt, (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM courses WHERE id = ?', [id], function onDelete(err) {
    if (err) return res.status(500).json({ error: 'failed to delete course' });
    if (this.changes === 0) return res.status(404).json({ error: 'course not found' });
    return res.status(204).send();
  });
});

/**
 * @swagger
 * /api/courses/{id}/publish:
 *   post:
 *     summary: Publish a course
 *     tags: [Courses]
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
 *         description: Not found
 */
// Publish course (teacher/admin)
router.post('/:id/publish', authenticateJwt, (req, res) => {
  const { id } = req.params;
  // Check role
  db.get('SELECT role FROM users WHERE id = ?', [req.user.id], (err, row) => {
    if (err) return res.status(500).json({ error: 'failed to verify role' });
    if (!row || !['teacher', 'admin'].includes(row.role)) return res.status(403).json({ error: 'forbidden' });
    db.run('UPDATE courses SET published = 1 WHERE id = ?', [id], function onPub(err2) {
      if (err2) return res.status(500).json({ error: 'failed to publish' });
      if (this.changes === 0) return res.status(404).json({ error: 'course not found' });
      return res.json({ id: Number(id), published: 1 });
    });
  });
});

/**
 * @swagger
 * /api/courses/{id}/register:
 *   post:
 *     summary: Register current user to a course
 *     tags: [Courses]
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
 */
router.post('/:id/register', authenticateJwt, (req, res) => {
  const { id } = req.params;
  db.run('INSERT OR IGNORE INTO enrollments (user_id, course_id, status) VALUES (?, ?, ?)', [req.user.id, id, 'enrolled'], function onEnroll(err) {
    if (err) return res.status(500).json({ error: 'failed to register to course' });
    return res.json({ course_id: Number(id), user_id: req.user.id, status: 'enrolled' });
  });
});

/**
 * @swagger
 * /api/courses/{id}/complete:
 *   post:
 *     summary: Mark current user course enrollment as completed
 *     tags: [Courses]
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
 *         description: Not enrolled
 */
router.post('/:id/complete', authenticateJwt, (req, res) => {
  const { id } = req.params;
  db.run('UPDATE enrollments SET status = ?, completed_at = CURRENT_TIMESTAMP WHERE user_id = ? AND course_id = ?', ['completed', req.user.id, id], function onComplete(err) {
    if (err) return res.status(500).json({ error: 'failed to complete course' });
    if (this.changes === 0) return res.status(404).json({ error: 'not enrolled' });
    return res.json({ course_id: Number(id), user_id: req.user.id, status: 'completed' });
  });
});

module.exports = router;


