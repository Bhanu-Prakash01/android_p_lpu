const express = require('express');
const { db } = require('./db');
const { authenticateJwt } = require('./middleware.auth');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Users
 *   description: User profiles
 */

/**
 * @swagger
 * /api/users/me:
 *   get:
 *     summary: Get current user profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: OK (includes stats.enrolled and stats.completed counts)
 */
// GET /users/me — auth required → current user profile
router.get('/me', authenticateJwt, (req, res) => {
  db.get('SELECT id, email, name, role, created_at FROM users WHERE id = ?', [req.user.id], (err, row) => {
    if (err) return res.status(500).json({ error: 'failed to load profile' });
    if (!row) return res.status(404).json({ error: 'user not found' });
    db.get('SELECT COUNT(1) AS enrolled FROM enrollments WHERE user_id = ?', [req.user.id], (e2, c1) => {
      if (e2) return res.status(500).json({ error: 'failed to count enrollments' });
      db.get("SELECT COUNT(1) AS completed FROM enrollments WHERE user_id = ? AND status = 'completed'", [req.user.id], (e3, c2) => {
        if (e3) return res.status(500).json({ error: 'failed to count completions' });
        return res.json({ ...row, stats: { enrolled: c1.enrolled, completed: c2.completed } });
      });
    });
  });
});

/**
 * @swagger
 * /api/users/me:
 *   put:
 *     summary: Update current user profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *     responses:
 *       200:
 *         description: OK
 */
// PUT /users/me — update profile
router.put('/me', authenticateJwt, (req, res) => {
  const { name } = req.body;
  db.run('UPDATE users SET name = COALESCE(?, name) WHERE id = ?', [name || null, req.user.id], function onUpdate(err) {
    if (err) return res.status(500).json({ error: 'failed to update profile' });
    if (this.changes === 0) return res.status(404).json({ error: 'user not found' });
    db.get('SELECT id, email, name, role, created_at FROM users WHERE id = ?', [req.user.id], (err2, row) => {
      if (err2) return res.status(500).json({ error: 'failed to load profile' });
      return res.json(row);
    });
  });
});

/**
 * @swagger
 * /api/users/{id}:
 *   get:
 *     summary: Get public user profile
 *     tags: [Users]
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
// GET /users/:id — public profile (teacher)
router.get('/:id', (req, res) => {
  const { id } = req.params;
  db.get('SELECT id, name, role FROM users WHERE id = ?', [id], (err, row) => {
    if (err) return res.status(500).json({ error: 'failed to load user' });
    if (!row) return res.status(404).json({ error: 'user not found' });
    return res.json(row);
  });
});

module.exports = router;


