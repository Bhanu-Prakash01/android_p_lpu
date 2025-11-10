const { db, initializeDatabase } = require('./db');
const bcrypt = require('bcrypt');

function run(dbMethod, sql, params = []) {
  return new Promise((resolve, reject) => {
    dbMethod.call(db, sql, params, function handler(err) {
      if (err) return reject(err);
      resolve(this);
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

async function seed() {
  initializeDatabase();

  // Start clean for deterministic data (safe for local dev)
  await run(db.run, 'DELETE FROM enrollments');
  await run(db.run, 'DELETE FROM lessons');
  await run(db.run, 'DELETE FROM courses');
  await run(db.run, 'DELETE FROM users');

  // Users (at least 10): mix of students, teachers, one admin
  const users = [
    { email: 'admin@example.com', name: 'Admin One', role: 'admin', password: 'Password' },
    { email: 't1@example.com', name: 'Teacher One', role: 'teacher', password: 'Password' },
    { email: 't2@example.com', name: 'Teacher Two', role: 'teacher', password: 'Password' },
    { email: 't3@example.com', name: 'Teacher Three', role: 'teacher', password: 'Password' },
    { email: 's1@example.com', name: 'Student One', role: 'student', password: 'Password' },
    { email: 's2@example.com', name: 'Student Two', role: 'student', password: 'Password' },
    { email: 's3@example.com', name: 'Student Three', role: 'student', password: 'Password' },
    { email: 's4@example.com', name: 'Student Four', role: 'student', password: 'Password' },
    { email: 's5@example.com', name: 'Student Five', role: 'student', password: 'Password' },
    { email: 's6@example.com', name: 'Student Six', role: 'student', password: 'Password' },
  ];

  const passwordHashes = await Promise.all(users.map(u => bcrypt.hash(u.password, 10)));

  for (let i = 0; i < users.length; i += 1) {
    const u = users[i];
    await run(
      db.run,
      'INSERT INTO users (email, password_hash, name, role) VALUES (?, ?, ?, ?)',
      [u.email, passwordHashes[i], u.name, u.role]
    );
  }

  const userRows = await all('SELECT id, email, role FROM users');
  const emailToId = Object.fromEntries(userRows.map(u => [u.email, u.id]));
  const teacherIds = userRows.filter(u => u.role === 'teacher').map(u => u.id);
  const adminId = emailToId['admin@example.com'];

  // Courses (at least 10): categories, published mix, created_by some teacher/admin
  const categories = ['math', 'science', 'history', 'language', 'technology'];
  function randomItem(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function randomInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
  const courses = Array.from({ length: 10 }).map((_, idx) => {
    const teacherId = randomItem([...teacherIds, adminId]);
    return {
      title: `Course ${idx + 1}`,
      description: `This is the description for course ${idx + 1}.`,
      instructor: `Instructor ${idx + 1}`,
      category: randomItem(categories),
      published: Math.random() < 0.6 ? 1 : 0,
      created_by: teacherId,
    };
  });

  const courseIds = [];
  for (const c of courses) {
    const result = await run(
      db.run,
      'INSERT INTO courses (title, description, instructor, category, published, created_by) VALUES (?, ?, ?, ?, ?, ?)',
      [c.title, c.description, c.instructor, c.category, c.published, c.created_by]
    );
    courseIds.push(result.lastID);
  }

  // Lessons: create at least 10 lessons per course for robust listing tests
  for (let ci = 0; ci < courseIds.length; ci += 1) {
    const courseId = courseIds[ci];
    const count = 10;
    for (let li = 0; li < count; li += 1) {
      const title = `Course ${ci + 1} - Lesson ${li + 1}`;
      const content = `Content for lesson ${li + 1} of course ${ci + 1}.`;
      const asset = `/upload/lesson_${courseId}_${Date.now()}_${li + 1}.mp4`;
      const orderIdx = li + 1;
      await run(
        db.run,
        'INSERT INTO lessons (course_id, title, content, asset_url, order_index, download_count) VALUES (?, ?, ?, ?, ?, ?)',
        [courseId, title, content, asset, orderIdx, Math.floor(Math.random() * 25)]
      );
    }
  }

  // Publish a specific course via flag (already set), and ensure at least one unpublished
  console.log('Seeded users:', users.length);
  console.log('Seeded courses:', courseIds.length);
  const lessonCountRow = await get('SELECT COUNT(1) as cnt FROM lessons');
  console.log('Seeded lessons:', lessonCountRow.cnt);

  // Enrollments: enroll each student into 3-6 random courses, mark ~50% completed
  const studentIds = userRows.filter(u => u.role === 'student').map(u => u.id);
  let enrollmentInserts = 0;
  let completionUpdates = 0;
  for (const studentId of studentIds) {
    const numEnroll = randomInt(3, 6);
    const shuffled = [...courseIds].sort(() => Math.random() - 0.5).slice(0, numEnroll);
    for (const courseId of shuffled) {
      await run(db.run, 'INSERT OR IGNORE INTO enrollments (user_id, course_id, status) VALUES (?, ?, ?)', [studentId, courseId, 'enrolled']);
      enrollmentInserts += 1;
      if (Math.random() < 0.5) {
        await run(db.run, "UPDATE enrollments SET status = 'completed', completed_at = CURRENT_TIMESTAMP WHERE user_id = ? AND course_id = ?", [studentId, courseId]);
        completionUpdates += 1;
      }
    }
  }
  const enrollmentCountRow = await get('SELECT COUNT(1) as cnt FROM enrollments');
  const completedCountRow = await get("SELECT COUNT(1) as cnt FROM enrollments WHERE status = 'completed'");
  console.log('Seeded enrollments:', enrollmentCountRow.cnt, 'completed:', completedCountRow.cnt);
}

if (require.main === module) {
  seed()
    .then(() => {
      console.log('Dummy data seeding completed.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seeding failed:', err);
      process.exit(1);
    });
}

module.exports = { seed };


