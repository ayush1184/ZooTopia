/**
 * Seeds the admin worker and user_account.
 * Uses same DB config as server. Run: bun run seed-admin
 *
 * Admin login: ayushkrsingh1184@gmail.com / Team11isbest
 */
import 'dotenv/config';
import mysql from 'mysql2/promise';
import bcrypt from 'bcrypt';

const SALT_ROUNDS = 10;
const ADMIN_EMAIL = 'ayushkrsingh1184@gmail.com';
const ADMIN_PASSWORD = 'Team11isbest';

const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || 'localhost',
  port: Number(process.env.MYSQL_PORT) || 3306,
  user: process.env.MYSQL_USER || 'zootopia_user',
  password: process.env.MYSQL_PASSWORD || 'zootopia_password',
  database: process.env.MYSQL_DATABASE || 'zootopia_db',
  waitForConnections: true,
  connectionLimit: 5,
});

async function seedAdmin() {
  const conn = await pool.getConnection();
  try {
    const [existing] = await conn.execute(
      'SELECT user_account_id FROM user_account WHERE username = ?',
      [ADMIN_EMAIL],
    );
    if (existing.length > 0) {
      console.log('Admin user already exists:', ADMIN_EMAIL);
      return;
    }

    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, SALT_ROUNDS);

    await conn.execute(
      `INSERT INTO worker (supervisor_id, first_name, last_name, role, hire_date, salary, phone)
       VALUES (NULL, 'Admin', 'User', 'admin', CURDATE(), 0, NULL)`,
    );
    const workerId = conn.threadId; // not the insert id
    const [r] = await conn.execute('SELECT LAST_INSERT_ID() AS id');
    const newWorkerId = r[0].id;

    await conn.execute(
      `INSERT INTO user_account (worker_id, customer_id, username, password_hash, role, is_active)
       VALUES (?, NULL, ?, ?, 'admin', 1)`,
      [newWorkerId, ADMIN_EMAIL, passwordHash],
    );

    console.log('Admin user added successfully.');
    console.log('  Username:', ADMIN_EMAIL);
    console.log('  Password: (as provided)');
    console.log('  Sign in as Worker/Admin with the above credentials.');
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  } finally {
    conn.release();
    await pool.end();
  }
}

seedAdmin();
