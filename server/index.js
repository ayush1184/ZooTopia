import 'dotenv/config';
import http from 'http';
import mysql from 'mysql2/promise';
import bcrypt from 'bcrypt';

const port = Number(process.env.API_PORT) || 3001;
// When MySQL runs in Docker, connections from the host appear as 192.168.65.1.
// The DB user must be allowed from that host (e.g. 'user'@'%' or 'user'@'192.168.65.1').
const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || 'localhost',
  port: Number(process.env.MYSQL_PORT) || 3306,
  user: process.env.MYSQL_USER || 'zootopia_user',
  password: process.env.MYSQL_PASSWORD || 'zootopia_password',
  database: process.env.MYSQL_DATABASE || 'zootopia_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

const SALT_ROUNDS = 10;

async function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', chunk => chunks.push(chunk));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw.trim()) {
        resolve(null);
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function jsonResponse(res, data, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host}`);
  if (url.pathname === '/api/signup' && req.method === 'POST') {
    const response = await handleSignup(req);
    jsonResponse(res, response.data, response.status);
    return;
  }
  if (url.pathname === '/api/signin' && req.method === 'POST') {
    const response = await handleSignin(req);
    jsonResponse(res, response.data, response.status);
    return;
  }
  jsonResponse(res, { error: 'Not found' }, 404);
});

server.listen(port, () => {
  console.log(`API server running at http://localhost:${port}`);
});

async function handleSignup(req) {
  let body;
  try {
    body = await readBody(req);
  } catch {
    return { data: { error: 'Invalid JSON' }, status: 400 };
  }

  if (body === null) {
    return { data: { error: 'Invalid JSON' }, status: 400 };
  }

  const {
    first_name,
    last_name,
    email,
    phone,
    date_of_birth,
    username,
    password,
  } = body;

  if (
    !first_name ||
    !last_name ||
    !email ||
    !date_of_birth ||
    !username ||
    !password
  ) {
    return {
      data: {
        error:
          'Missing required fields: first_name, last_name, email, date_of_birth, username, password',
      },
      status: 400,
    };
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [existingEmail] = await conn.execute(
      'SELECT customer_id FROM customer WHERE email = ?',
      [email.trim()],
    );
    if (existingEmail.length > 0) {
      await conn.rollback();
      return {
        data: { error: 'An account with this email already exists.' },
        status: 409,
      };
    }

    const [existingUsername] = await conn.execute(
      'SELECT user_account_id FROM user_account WHERE username = ?',
      [username.trim()],
    );
    if (existingUsername.length > 0) {
      await conn.rollback();
      return {
        data: { error: 'This username is already taken.' },
        status: 409,
      };
    }

    const [customerResult] = await conn.execute(
      `INSERT INTO customer (first_name, last_name, email, phone, registration_date, date_of_birth)
       VALUES (?, ?, ?, ?, CURDATE(), ?)`,
      [
        first_name.trim(),
        last_name.trim(),
        email.trim().toLowerCase(),
        phone?.trim() || null,
        date_of_birth,
      ],
    );
    const customerId = customerResult.insertId;

    const passwordHash = await hashPassword(password);

    await conn.execute(
      `INSERT INTO user_account (worker_id, customer_id, username, password_hash, role, is_active)
       VALUES (NULL, ?, ?, ?, 'customer', 1)`,
      [customerId, username.trim(), passwordHash],
    );

    await conn.commit();
    return { data: { success: true, customer_id: customerId }, status: 201 };
  } catch (err) {
    await conn.rollback();
    console.error('Signup error:', err);
    return {
      data: {
        error:
          err.code === 'ER_NO_REFERENCED_ROW_2'
            ? 'Database constraint error.'
            : 'Registration failed. Please try again.',
      },
      status: 500,
    };
  } finally {
    conn.release();
  }
}

async function handleSignin(req) {
  let body;
  try {
    body = await readBody(req);
  } catch {
    return { data: { error: 'Invalid JSON' }, status: 400 };
  }

  if (body === null) {
    return { data: { error: 'Invalid JSON' }, status: 400 };
  }

  const { username, password, userType } = body;
  if (!username || !password || !userType) {
    return {
      data: { error: 'Missing required fields: username, password, userType' },
      status: 400,
    };
  }
  if (userType !== 'customer' && userType !== 'worker') {
    return {
      data: { error: 'userType must be "customer" or "worker"' },
      status: 400,
    };
  }

  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT user_account_id, password_hash, customer_id, worker_id, role, is_active
       FROM user_account WHERE username = ?`,
      [username.trim()],
    );
    if (rows.length === 0) {
      return { data: { error: 'not_found', userType }, status: 404 };
    }

    const user = rows[0];
    if (!user.is_active) {
      return { data: { error: 'Account is inactive.' }, status: 403 };
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return { data: { error: 'Invalid username or password.' }, status: 401 };
    }

    const isCustomer = user.customer_id != null;
    const isWorker = user.worker_id != null;

    if (userType === 'customer') {
      if (!isCustomer) {
        return {
          data: { error: 'not_found', userType: 'customer' },
          status: 404,
        };
      }
      return {
        data: {
          success: true,
          username: username.trim(),
          role: user.role,
          customer_id: user.customer_id,
        },
        status: 200,
      };
    }

    if (userType === 'worker') {
      if (!isWorker) {
        return {
          data: { error: 'not_found', userType: 'worker' },
          status: 404,
        };
      }
      return {
        data: {
          success: true,
          username: username.trim(),
          role: user.role,
          worker_id: user.worker_id,
        },
        status: 200,
      };
    }
  } catch (err) {
    console.error('Signin error:', err);
    return {
      data: { error: 'Sign in failed. Please try again.' },
      status: 500,
    };
  } finally {
    conn.release();
  }
}
