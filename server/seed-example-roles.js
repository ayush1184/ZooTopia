/**
 * Seeds one example user for every role in the database.
 * Uses same DB config as server. Run: bun run seed-example-roles
 *
 * All example passwords: Example1!
 *
 * | Role         | Username (login)           | Permissions |
 * |--------------|----------------------------|-------------|
 * | Customer     | customer@zootopia.example  | View animals/events, purchase tickets/memberships, view own transaction history |
 * | Zookeeper    | zookeeper@zootopia.example | Manage feeding schedules, view enclosure assignments, view animal records |
 * | Veterinarian | vet@zootopia.example       | Create/update vet records, view animal health history |
 * | Vendor       | vendor@zootopia.example    | Process food and gift shop transactions, manage menu/product availability |
 * | Cleaner      | cleaner@zootopia.example   | Log and view maintenance tasks for assigned enclosures |
 * | Admin        | admin@zootopia.example     | Full access — manage all entities, view all reports, manage user accounts |
 */
import 'dotenv/config';
import mysql from 'mysql2/promise';
import bcrypt from 'bcrypt';

const SALT_ROUNDS = 10;
const EXAMPLE_PASSWORD = 'Example1!';

const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || 'localhost',
  port: Number(process.env.MYSQL_PORT) || 3306,
  user: process.env.MYSQL_USER || 'zootopia_user',
  password: process.env.MYSQL_PASSWORD || 'zootopia_password',
  database: process.env.MYSQL_DATABASE || 'zootopia_db',
  waitForConnections: true,
  connectionLimit: 5,
});

const STAFF_ROLES = [
  {
    jobRole: 'zookeeper',
    username: 'zookeeper@zootopia.example',
    firstName: 'Zoe',
    lastName: 'Keeper',
  },
  {
    jobRole: 'veterinarian',
    username: 'vet@zootopia.example',
    firstName: 'Victor',
    lastName: 'Vet',
  },
  {
    jobRole: 'vendor',
    username: 'vendor@zootopia.example',
    firstName: 'Vera',
    lastName: 'Vendor',
  },
  {
    jobRole: 'cleaner',
    username: 'cleaner@zootopia.example',
    firstName: 'Carl',
    lastName: 'Cleaner',
  },
  {
    jobRole: 'admin',
    username: 'admin@zootopia.example',
    firstName: 'Alex',
    lastName: 'Admin',
  },
];

async function seedExampleRoles() {
  const conn = await pool.getConnection();
  try {
    const passwordHash = await bcrypt.hash(EXAMPLE_PASSWORD, SALT_ROUNDS);

    // 1. Customer (customer row + user_account with role 'customer')
    const customerUsername = 'customer@zootopia.example';
    const [existingCustomer] = await conn.execute(
      'SELECT user_account_id FROM user_account WHERE username = ?',
      [customerUsername],
    );
    if (existingCustomer.length === 0) {
      const [customerResult] = await conn.execute(
        `INSERT INTO customer (first_name, last_name, email, phone, registration_date, date_of_birth)
         VALUES (?, ?, ?, NULL, CURDATE(), '1990-01-15')`,
        ['Chris', 'Customer', customerUsername],
      );
      const customerId = customerResult.insertId;
      await conn.execute(
        `INSERT INTO user_account (worker_id, customer_id, username, password_hash, role, is_active)
         VALUES (NULL, ?, ?, ?, 'customer', 1)`,
        [customerId, customerUsername, passwordHash],
      );
      console.log('  Customer: ' + customerUsername);
    } else {
      console.log('  Customer: ' + customerUsername + ' (already exists)');
    }

    // 2. Staff: one worker + user_account per role
    for (const { jobRole, username, firstName, lastName } of STAFF_ROLES) {
      const [existing] = await conn.execute(
        'SELECT user_account_id FROM user_account WHERE username = ?',
        [username],
      );
      if (existing.length > 0) {
        console.log('  ' + jobRole + ': ' + username + ' (already exists)');
        continue;
      }
      const accountRole = jobRole === 'admin' ? 'admin' : 'worker';
      const [workerInsert] = await conn.execute(
        `INSERT INTO worker (supervisor_id, first_name, last_name, role, hire_date, salary, phone)
         VALUES (NULL, ?, ?, ?, CURDATE(), 50000, NULL)`,
        [firstName, lastName, jobRole],
      );
      const workerId = workerInsert.insertId;
      await conn.execute(
        `INSERT INTO user_account (worker_id, customer_id, username, password_hash, role, is_active)
         VALUES (?, NULL, ?, ?, ?, 1)`,
        [workerId, username, passwordHash, accountRole],
      );
      console.log('  ' + jobRole + ': ' + username);
    }

    console.log(
      '\nExample users seeded. Password for all: ' + EXAMPLE_PASSWORD,
    );
    console.log(
      'Sign in as Customer for customer@zootopia.example; as Worker for staff accounts.',
    );
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  } finally {
    conn.release();
    await pool.end();
  }
}

seedExampleRoles();
