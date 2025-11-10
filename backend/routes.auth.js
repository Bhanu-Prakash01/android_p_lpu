const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { db } = require('./db');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: User authentication
 */

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';
const SALT_ROUNDS = 10;

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *               name:
 *                 type: string
 *     responses:
 *       201:
 *         description: Created
 *       400:
 *         description: Missing fields
 *       409:
 *         description: Email already registered
 */
router.post('/register', (req, res) => {
  const { email, password, name } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'email and password required' });
  }
  bcrypt.hash(password, SALT_ROUNDS).then((passwordHash) => {
    const stmt = db.prepare('INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)');
    stmt.run(email, passwordHash, name || null, function onInsert(err) {
      if (err) {
        if (err.message && err.message.includes('UNIQUE')) {
          return res.status(409).json({ error: 'email already registered' });
        }
        return res.status(500).json({ error: 'failed to register' });
      }
      const userId = this.lastID;
      const token = jwt.sign({ sub: userId, email }, JWT_SECRET, { expiresIn: '7d' });
      return res.status(201).json({ id: userId, email, name: name || null, token });
    });
    stmt.finalize();
  }).catch(() => res.status(500).json({ error: 'failed to hash password' }));
});

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Success
 *       401:
 *         description: Invalid credentials
 */
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'email and password required' });
  }
  db.get('SELECT id, email, password_hash, name FROM users WHERE email = ?', [email], (err, row) => {
    if (err) return res.status(500).json({ error: 'failed to query user' });
    if (!row) return res.status(401).json({ error: 'invalid credentials' });
    bcrypt.compare(password, row.password_hash).then((match) => {
      if (!match) return res.status(401).json({ error: 'invalid credentials' });
      const token = jwt.sign({ sub: row.id, email: row.email }, JWT_SECRET, { expiresIn: '7d' });
      return res.json({ id: row.id, email: row.email, name: row.name, token });
    }).catch(() => res.status(500).json({ error: 'failed to verify password' }));
  });
});

module.exports = router;


