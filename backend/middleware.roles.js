const { db } = require('./db');

function requireRole(roles) {
  return (req, res, next) => {
    const userId = req.user && req.user.id;
    if (!userId) return res.status(401).json({ error: 'unauthorized' });
    db.get('SELECT role FROM users WHERE id = ?', [userId], (err, row) => {
      if (err) return res.status(500).json({ error: 'failed to load role' });
      if (!row) return res.status(401).json({ error: 'unauthorized' });
      if (!roles.includes(row.role)) return res.status(403).json({ error: 'forbidden' });
      return next();
    });
  };
}

module.exports = { requireRole };


