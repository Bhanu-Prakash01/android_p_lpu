const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data.sqlite');

const db = new sqlite3.Database(DB_PATH);

function initializeDatabase() {
  db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT,
      role TEXT DEFAULT 'student',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      instructor TEXT,
      category TEXT,
      published INTEGER DEFAULT 0,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS lessons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      content TEXT,
      asset_url TEXT,
      download_count INTEGER DEFAULT 0,
      order_index INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Best-effort ALTERs to add columns if DB was created earlier without them
    db.run("ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'student'", () => {});
    db.run('ALTER TABLE courses ADD COLUMN category TEXT', () => {});
    db.run('ALTER TABLE courses ADD COLUMN published INTEGER DEFAULT 0', () => {});
    db.run('ALTER TABLE courses ADD COLUMN created_by INTEGER', () => {});
    db.run('ALTER TABLE lessons ADD COLUMN asset_url TEXT', () => {});
    db.run('ALTER TABLE lessons ADD COLUMN download_count INTEGER DEFAULT 0', () => {});

    // Ensure enrollments optional columns exist for older DBs
    db.run("ALTER TABLE enrollments ADD COLUMN status TEXT DEFAULT 'enrolled'", () => {});
    db.run('ALTER TABLE enrollments ADD COLUMN completed_at DATETIME', () => {});

    db.run(`CREATE TABLE IF NOT EXISTS enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      course_id INTEGER NOT NULL,
      status TEXT DEFAULT 'enrolled',
      completed_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, course_id)
    )`);

    // Seed data
    seedDatabase();
  });
}

async function seedDatabase() {
  // Check if data already exists
  db.get('SELECT COUNT(*) as count FROM users', async (err, row) => {
    if (err) return console.error('Error checking users:', err);
    if (row.count > 0) return; // Data already seeded

    console.log('Seeding database with fake data...');

    // Dynamic import for ES module
    const { faker } = await import('@faker-js/faker');

    // Seed users
    const users = [];
    const roles = ['student', 'teacher', 'admin'];
    for (let i = 0; i < 20; i++) {
      const role = faker.helpers.arrayElement(roles);
      users.push({
        email: faker.internet.email(),
        password_hash: '$2b$10$dummy.hash.for.demo', // In real app, hash properly
        name: faker.person.fullName(),
        role: role
      });
    }

    // Insert users
    const userStmt = db.prepare('INSERT INTO users (email, password_hash, name, role) VALUES (?, ?, ?, ?)');
    users.forEach(user => {
      userStmt.run(user.email, user.password_hash, user.name, user.role);
    });
    userStmt.finalize();

    // Seed courses
    const categories = ['Programming', 'Design', 'Business', 'Science', 'Arts', 'Language', 'Health', 'Technology'];
    const courses = [];
    for (let i = 0; i < 50; i++) {
      const instructor = faker.helpers.arrayElement(users.filter(u => u.role === 'teacher').map(u => u.name));
      const createdBy = faker.helpers.arrayElement(users.filter(u => u.role === 'teacher').map(u => u.email));
      courses.push({
        title: faker.lorem.words({ min: 3, max: 8 }),
        description: faker.lorem.sentences({ min: 2, max: 5 }),
        instructor: instructor,
        category: faker.helpers.arrayElement(categories),
        published: faker.datatype.boolean() ? 1 : 0,
        created_by: users.find(u => u.email === createdBy)?.id || 1
      });
    }

    // Insert courses
    const courseStmt = db.prepare('INSERT INTO courses (title, description, instructor, category, published, created_by) VALUES (?, ?, ?, ?, ?, ?)');
    courses.forEach(course => {
      courseStmt.run(course.title, course.description, course.instructor, course.category, course.published, course.created_by);
    });
    courseStmt.finalize();

    // Seed lessons for each course
    courses.forEach((course, index) => {
      const courseId = index + 1; // Assuming IDs start from 1
      const lessonCount = faker.number.int({ min: 3, max: 15 });
      for (let j = 0; j < lessonCount; j++) {
        const lesson = {
          course_id: courseId,
          title: faker.lorem.words({ min: 2, max: 6 }),
          content: faker.lorem.paragraphs({ min: 1, max: 3 }),
          asset_url: faker.datatype.boolean() ? faker.internet.url() : null,
          download_count: faker.number.int({ min: 0, max: 100 }),
          order_index: j
        };
        db.run('INSERT INTO lessons (course_id, title, content, asset_url, download_count, order_index) VALUES (?, ?, ?, ?, ?, ?)',
          [lesson.course_id, lesson.title, lesson.content, lesson.asset_url, lesson.download_count, lesson.order_index]);
      }
    });

    // Seed enrollments
    const enrollments = [];
    for (let i = 0; i < 100; i++) {
      const student = faker.helpers.arrayElement(users.filter(u => u.role === 'student'));
      const course = faker.helpers.arrayElement(courses);
      const status = faker.helpers.arrayElement(['enrolled', 'completed']);
      enrollments.push({
        user_id: users.find(u => u.email === student.email)?.id || 1,
        course_id: courses.indexOf(course) + 1,
        status: status,
        completed_at: status === 'completed' ? faker.date.past() : null
      });
    }

    // Insert enrollments
    const enrollStmt = db.prepare('INSERT OR IGNORE INTO enrollments (user_id, course_id, status, completed_at) VALUES (?, ?, ?, ?)');
    enrollments.forEach(enrollment => {
      enrollStmt.run(enrollment.user_id, enrollment.course_id, enrollment.status, enrollment.completed_at);
    });
    enrollStmt.finalize();

    console.log('Database seeded successfully!');
  });
}

module.exports = { db, initializeDatabase };


