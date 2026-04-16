/**
 * Seeds admin, worker, and customer users for local testing.
 * Run: bun run seed-users
 *
 * Default password for all seeded users: team11isbest
 *
 * Staff (including vets) sign in with userType "worker"; vets receive role "vet" in the response.
 */
import 'dotenv/config';
import mysql from 'mysql2/promise';
import bcrypt from 'bcrypt';

const SALT_ROUNDS = 10;
const DEFAULT_PASSWORD = 'team11isbest';

const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || 'localhost',
  port: Number(process.env.MYSQL_PORT) || 3306,
  user: process.env.MYSQL_USER || 'zootopia_user',
  password: process.env.MYSQL_PASSWORD || 'zootopia_password',
  database: process.env.MYSQL_DATABASE || 'zootopia_db',
  waitForConnections: true,
  connectionLimit: 5,
});

const ADMIN_USER = {
  first_name: 'Ayush',
  last_name: 'Admin',
  email: 'admin1@zootopia.local',
  username: 'admin1',
  role: 'admin',
  salary: 90000,
};

const WORKER_USERS = [
  {
    first_name: 'Zoe',
    last_name: 'Keeper',
    email: 'worker1@zootopia.local',
    username: 'worker1',
    job_role: 'zookeeper',
    salary: 55000,
  },
  {
    first_name: 'Vera',
    last_name: 'Vendor',
    email: 'worker2@zootopia.local',
    username: 'worker2',
    job_role: 'vendor',
    salary: 50000,
  },
  {
    first_name: 'Maya',
    last_name: 'Mammals',
    email: 'worker3@zootopia.local',
    username: 'worker3',
    job_role: 'zookeeper',
    salary: 52000,
  },
  {
    first_name: 'Sam',
    last_name: 'Savanna',
    email: 'worker4@zootopia.local',
    username: 'worker4',
    job_role: 'zookeeper',
    salary: 53000,
  },
  {
    first_name: 'Rio',
    last_name: 'Reptiles',
    email: 'worker5@zootopia.local',
    username: 'worker5',
    job_role: 'zookeeper',
    salary: 51500,
  },
  {
    first_name: 'Dana',
    last_name: 'Diaz',
    email: 'vet1@zootopia.local',
    username: 'vet1',
    job_role: 'vet',
    salary: 95000,
  },
  {
    first_name: 'Elliot',
    last_name: 'Evans',
    email: 'vet2@zootopia.local',
    username: 'vet2',
    job_role: 'vet',
    salary: 92000,
  },
];

const CUSTOMER_USERS = [
  {
    first_name: 'Chris',
    last_name: 'Customer',
    email: 'customer1@zootopia.local',
    username: 'customer1',
    phone: '111-111-1111',
    date_of_birth: '1998-05-10',
  },
  {
    first_name: 'Nina',
    last_name: 'Visitor',
    email: 'customer2@zootopia.local',
    username: 'customer2',
    phone: '222-222-2222',
    date_of_birth: '2001-09-21',
  },
];

async function getExistingUser(conn, username) {
  const [rows] = await conn.execute(
    'SELECT user_account_id FROM UserAccount WHERE username = ?',
    [username],
  );
  return rows[0] || null;
}

async function insertAdmin(conn, passwordHash) {
  const existing = await getExistingUser(conn, ADMIN_USER.username);
  if (existing) {
    console.log(`Admin exists: ${ADMIN_USER.username}`);
    return;
  }

  const [workerRes] = await conn.execute(
    `INSERT INTO Worker (supervisor_id, enclosure_id, first_name, last_name, role, hire_date, salary)
     VALUES (NULL, NULL, ?, ?, ?, CURDATE(), ?)`,
    [
      ADMIN_USER.first_name,
      ADMIN_USER.last_name,
      ADMIN_USER.role,
      Number(ADMIN_USER.salary),
    ],
  );
  const workerId = workerRes.insertId;

  await conn.execute(
    `INSERT INTO UserAccount (worker_id, customer_id, email, username, password, role, is_active)
     VALUES (?, NULL, ?, ?, ?, 'admin', 1)`,
    [
      workerId,
      ADMIN_USER.email.toLowerCase(),
      ADMIN_USER.username,
      passwordHash,
    ],
  );

  console.log(`Admin created: ${ADMIN_USER.username}`);
}

async function insertWorkers(conn, passwordHash) {
  for (const user of WORKER_USERS) {
    const existing = await getExistingUser(conn, user.username);
    if (existing) {
      console.log(`Worker exists: ${user.username}`);
      continue;
    }

    const workerTableRole = user.job_role === 'vet' ? 'vet' : user.job_role;
    const accountRole = user.job_role === 'vet' ? 'vet' : 'worker';

    const [workerRes] = await conn.execute(
      `INSERT INTO Worker (supervisor_id, enclosure_id, first_name, last_name, role, hire_date, salary)
       VALUES (NULL, NULL, ?, ?, ?, CURDATE(), ?)`,
      [user.first_name, user.last_name, workerTableRole, Number(user.salary)],
    );
    const workerId = workerRes.insertId;

    await conn.execute(
      `INSERT INTO UserAccount (worker_id, customer_id, email, username, password, role, is_active)
       VALUES (?, NULL, ?, ?, ?, ?, 1)`,
      [workerId, user.email.toLowerCase(), user.username, passwordHash, accountRole],
    );

    console.log(`Worker created: ${user.username}`);
  }
}

async function insertCustomers(conn, passwordHash) {
  for (const user of CUSTOMER_USERS) {
    const existing = await getExistingUser(conn, user.username);
    if (existing) {
      console.log(`Customer exists: ${user.username}`);
      continue;
    }

    const [customerRes] = await conn.execute(
      `INSERT INTO Customer (first_name, last_name, email, phone, registration_date, date_of_birth)
       VALUES (?, ?, ?, ?, CURDATE(), ?)`,
      [
        user.first_name,
        user.last_name,
        user.email.toLowerCase(),
        user.phone || null,
        user.date_of_birth,
      ],
    );
    const customerId = customerRes.insertId;

    await conn.execute(
      `INSERT INTO UserAccount (worker_id, customer_id, email, username, password, role, is_active)
       VALUES (NULL, ?, ?, ?, ?, 'customer', 1)`,
      [customerId, user.email.toLowerCase(), user.username, passwordHash],
    );

    console.log(`Customer created: ${user.username}`);
  }
}

async function seedUsers() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, SALT_ROUNDS);

    await insertAdmin(conn, passwordHash);
    await insertWorkers(conn, passwordHash);
    await insertCustomers(conn, passwordHash);

    await conn.commit();
    console.log('\nUsers seeded successfully.');
    console.log('Password for all seeded users:', DEFAULT_PASSWORD);
  } catch (err) {
    await conn.rollback();
    console.error('Seed failed:', err.message);
    process.exit(1);
  } finally {
    conn.release();
    await pool.end();
  }
}

seedUsers();
