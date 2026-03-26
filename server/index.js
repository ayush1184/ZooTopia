import 'dotenv/config';
import http from 'http';
import crypto from 'crypto';
import mysql from 'mysql2/promise';
import bcrypt from 'bcrypt';

const port = Number(process.env.API_PORT) || 3001;
const SESSION_COOKIE_NAME = 'sid';
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7 days
const isProduction = process.env.NODE_ENV === 'production';

const sessions = new Map();

function parseCookies(req) {
  const raw = req.headers.cookie;
  if (!raw) return {};
  return Object.fromEntries(
    raw.split(';').map(s => {
      const i = s.indexOf('=');
      return [s.slice(0, i).trim(), s.slice(i + 1).trim()];
    }),
  );
}

function createSession(payload) {
  const sid = crypto.randomBytes(16).toString('hex');
  const now = Date.now();
  sessions.set(sid, { ...payload, createdAt: now, expiresAt: now + SESSION_MAX_AGE_SEC * 1000 });
  return sid;
}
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

function jsonResponse(res, data, status = 200, extraHeaders = {}) {
  const headers = { 'Content-Type': 'application/json', ...extraHeaders };
  res.writeHead(status, headers);
  res.end(JSON.stringify(data));
}

// Very small in-memory rate limiter for class-project security hardening.
// Buckets are per-IP, per-endpoint group.
const rateLimits = new Map();
const RATE_LIMITS = {
  signin: { max: 10, windowMs: 15 * 60 * 1000 }, // 10 / 15 min
  signup: { max: 5, windowMs: 15 * 60 * 1000 }, // 5 / 15 min
  admin: { max: 30, windowMs: 60 * 60 * 1000 }, // 30 / hour
};

function getClientIp(req) {
  const xf = req.headers['x-forwarded-for'];
  if (typeof xf === 'string' && xf.trim()) {
    return xf.split(',')[0].trim();
  }
  const cf = req.headers['cf-connecting-ip'];
  if (typeof cf === 'string' && cf.trim()) {
    return cf.trim();
  }
  const ip = req.socket?.remoteAddress || 'unknown';
  return ip.replace(/^::ffff:/, '');
}

function checkRateLimit({ ip, bucket, max, windowMs }) {
  const now = Date.now();
  const key = `${ip}:${bucket}`;
  const existing = rateLimits.get(key);
  if (!existing || now >= existing.resetAt) {
    rateLimits.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }

  if (existing.count >= max) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  existing.count += 1;
  return { allowed: true };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host}`);

  const clientIp = getClientIp(req);
  if (req.method === 'POST' && url.pathname === '/api/signin') {
    const rl = checkRateLimit({
      ip: clientIp,
      bucket: 'signin',
      max: RATE_LIMITS.signin.max,
      windowMs: RATE_LIMITS.signin.windowMs,
    });
    if (!rl.allowed) {
      jsonResponse(
        res,
        { error: 'Too many requests' },
        429,
        rl.retryAfterSec ? { 'Retry-After': String(rl.retryAfterSec) } : {},
      );
      return;
    }
  }
  if (req.method === 'POST' && url.pathname === '/api/signup') {
    const rl = checkRateLimit({
      ip: clientIp,
      bucket: 'signup',
      max: RATE_LIMITS.signup.max,
      windowMs: RATE_LIMITS.signup.windowMs,
    });
    if (!rl.allowed) {
      jsonResponse(
        res,
        { error: 'Too many requests' },
        429,
        rl.retryAfterSec ? { 'Retry-After': String(rl.retryAfterSec) } : {},
      );
      return;
    }
  }
  if (url.pathname.startsWith('/api/admin/')) {
    const rl = checkRateLimit({
      ip: clientIp,
      bucket: 'admin',
      max: RATE_LIMITS.admin.max,
      windowMs: RATE_LIMITS.admin.windowMs,
    });
    if (!rl.allowed) {
      jsonResponse(
        res,
        { error: 'Too many requests' },
        429,
        rl.retryAfterSec ? { 'Retry-After': String(rl.retryAfterSec) } : {},
      );
      return;
    }
  }

  if (url.pathname === '/api/signup' && req.method === 'POST') {
    const response = await handleSignup(req);
    jsonResponse(res, response.data, response.status, response.headers || {});
    return;
  }
  if (url.pathname === '/api/signin' && req.method === 'POST') {
    const response = await handleSignin(req);
    jsonResponse(res, response.data, response.status, response.headers || {});
    return;
  }
  if (url.pathname === '/api/me' && req.method === 'GET') {
    const response = await handleMe(req);
    jsonResponse(res, response.data, response.status, response.headers || {});
    return;
  }
  if (url.pathname === '/api/signout' && req.method === 'POST') {
    const response = await handleSignout(req);
    jsonResponse(res, response.data, response.status, response.headers || {});
    return;
  }
  if (url.pathname === '/api/animals' && req.method === 'GET') {
    const response = await listAnimals();
    jsonResponse(res, response.data, response.status);
    return;
  }
  const animalsIdMatch = url.pathname.match(/^\/api\/animals\/(\d+)$/);
  if (animalsIdMatch && req.method === 'GET') {
    const response = await getAnimal(Number(animalsIdMatch[1]));
    jsonResponse(res, response.data, response.status);
    return;
  }
  if (url.pathname === '/api/events' && req.method === 'GET') {
    const response = await listEvents();
    jsonResponse(res, response.data, response.status);
    return;
  }
  const eventsIdMatch = url.pathname.match(/^\/api\/events\/(\d+)$/);
  if (eventsIdMatch && req.method === 'GET') {
    const response = await getEvent(Number(eventsIdMatch[1]));
    jsonResponse(res, response.data, response.status);
    return;
  }
  if (url.pathname === '/api/enclosures' && req.method === 'GET') {
    const response = await listEnclosures();
    jsonResponse(res, response.data, response.status);
    return;
  }
  const enclosureIdMatch = url.pathname.match(/^\/api\/enclosures\/(\d+)$/);
  if (enclosureIdMatch && req.method === 'GET') {
    const response = await getEnclosure(Number(enclosureIdMatch[1]));
    jsonResponse(res, response.data, response.status);
    return;
  }
<<<<<<< HEAD
  if (url.pathname === '/api/tickets' && req.method === 'GET') {
    const response = await listTickets();
    jsonResponse(res, response.data, response.status);
    return;
  }
  const ticketsIdMatch = url.pathname.match(/^\/api\/tickets\/(\d+)$/);
  if (ticketsIdMatch && req.method === 'GET') {
    const response = await getTicket(Number(ticketsIdMatch[1]));
    jsonResponse(res, response.data, response.status);
    return;
  }

  // Support both spellings to avoid breaking either side.
  if (
    (url.pathname === '/api/giftshops' || url.pathname === '/api/gift-shops') &&
    req.method === 'GET'
  ) {
    const response = await listGiftShops();
    jsonResponse(res, response.data, response.status);
    return;
  }
  const giftShopsIdMatch = url.pathname.match(/^\/api\/giftshops\/(\d+)$/);
  if (giftShopsIdMatch && req.method === 'GET') {
    const response = await getGiftShop(Number(giftShopsIdMatch[1]));
    jsonResponse(res, response.data, response.status);
    return;
  }

  if (url.pathname === '/api/membership' && req.method === 'GET') {
    const response = await listCustomerMembership(req);
    jsonResponse(res, response.data, response.status);
    return;
  }
  if (url.pathname === '/api/transactions' && req.method === 'GET') {
    const response = await listCustomerTransactions(req);
    jsonResponse(res, response.data, response.status);
    return;
  }
  if (url.pathname === '/api/worker-transactions' && req.method === 'GET') {
    const response = await listWorkerTransactions(req);
    jsonResponse(res, response.data, response.status);
    return;
  }
  if (url.pathname === '/api/food-stands' && req.method === 'GET') {
    const response = await listFoodStands();
    jsonResponse(res, response.data, response.status);
    return;
  }
  if (url.pathname.startsWith('/api/admin/')) {
    try {
      const response = await handleAdmin(req, url);
      jsonResponse(res, response.data, response.status, response.headers || {});
    } catch (err) {
      console.error('admin route:', err);
      jsonResponse(res, { error: 'Request failed' }, 500);
    }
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
      'SELECT customer_id FROM Customer WHERE email = ?',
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
      'SELECT user_account_id FROM UserAccount WHERE username = ?',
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
      `INSERT INTO Customer (first_name, last_name, email, phone, registration_date, date_of_birth)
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
      `INSERT INTO UserAccount (worker_id, customer_id, email, username, password, role, is_active)
       VALUES (NULL, ?, ?, ?, ?, 'customer', 1)`,
      [
        customerId,
        email.trim().toLowerCase(),
        username.trim(),
        passwordHash,
      ],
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
      `SELECT user_account_id, password AS password_hash, customer_id, worker_id, role, is_active
       FROM UserAccount WHERE username = ?`,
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
      const sid = createSession({
        user_account_id: user.user_account_id,
        customer_id: user.customer_id,
        worker_id: null,
        username: username.trim(),
        role: String(user.role ?? '').trim().toLowerCase(),
      });
      const cookieParts = [
        `${SESSION_COOKIE_NAME}=${sid}`,
        'Path=/',
        'HttpOnly',
        'SameSite=Lax',
        isProduction ? 'Secure' : null,
        `Max-Age=${SESSION_MAX_AGE_SEC}`,
      ].filter(Boolean);
      const cookie = cookieParts.join('; ');
      const normRole = String(user.role ?? '').trim().toLowerCase();
      return {
        data: {
          success: true,
          username: username.trim(),
          role: normRole,
          customer_id: user.customer_id,
        },
        status: 200,
        headers: { 'Set-Cookie': cookie },
      };
    }

    if (userType === 'worker') {
      if (!isWorker) {
        return {
          data: { error: 'not_found', userType: 'worker' },
          status: 404,
        };
      }
      const sid = createSession({
        user_account_id: user.user_account_id,
        customer_id: null,
        worker_id: user.worker_id,
        username: username.trim(),
        role: String(user.role ?? '').trim().toLowerCase(),
      });
      const cookieParts = [
        `${SESSION_COOKIE_NAME}=${sid}`,
        'Path=/',
        'HttpOnly',
        'SameSite=Lax',
        isProduction ? 'Secure' : null,
        `Max-Age=${SESSION_MAX_AGE_SEC}`,
      ].filter(Boolean);
      const cookie = cookieParts.join('; ');
      const normRole = String(user.role ?? '').trim().toLowerCase();
      return {
        data: {
          success: true,
          username: username.trim(),
          role: normRole,
          worker_id: user.worker_id,
        },
        status: 200,
        headers: { 'Set-Cookie': cookie },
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

async function handleMe(req) {
  const session = getSession(req);
  if (!session) {
    return { data: { error: 'Unauthorized' }, status: 401 };
  }

  const conn = await pool.getConnection();
  try {
    if (session.customer_id != null) {
      const [rows] = await conn.execute(
        `SELECT c.first_name, c.last_name, c.email, c.phone, c.registration_date, c.date_of_birth
         FROM Customer c WHERE c.customer_id = ?`,
        [session.customer_id],
      );
      if (rows.length === 0) {
        return { data: { error: 'Unauthorized' }, status: 401 };
      }
      const c = rows[0];
      return {
        data: {
          type: 'customer',
          username: session.username,
          role: session.role,
          customer_id: session.customer_id,
          first_name: c.first_name,
          last_name: c.last_name,
          email: c.email,
          phone: c.phone ?? null,
          registration_date: c.registration_date
            ? String(c.registration_date)
            : null,
          date_of_birth: c.date_of_birth ? String(c.date_of_birth) : null,
        },
        status: 200,
      };
    }
    if (session.worker_id != null) {
      const [rows] = await conn.execute(
        `SELECT w.first_name, w.last_name, w.role AS job_role, w.hire_date, w.salary
         FROM Worker w WHERE w.worker_id = ?`,
        [session.worker_id],
      );
      if (rows.length === 0) {
        return { data: { error: 'Unauthorized' }, status: 401 };
      }
      const w = rows[0];
      return {
        data: {
          type: 'worker',
          username: session.username,
          role: session.role,
          worker_id: session.worker_id,
          first_name: w.first_name,
          last_name: w.last_name,
          job_role: w.job_role,
          hire_date: w.hire_date ? String(w.hire_date) : null,
          salary: w.salary != null ? Number(w.salary) : null,
        },
        status: 200,
      };
    }
    return { data: { error: 'Unauthorized' }, status: 401 };
  } finally {
    conn.release();
  }
}

async function handleSignout(req) {
  const cookies = parseCookies(req);
  const sid = cookies[SESSION_COOKIE_NAME];
  if (sid) {
    sessions.delete(sid);
  }
  const cookieParts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    isProduction ? 'Secure' : null,
    'Max-Age=0',
  ].filter(Boolean);
  const clearCookie = cookieParts.join('; ');
  return {
    data: { success: true },
    status: 200,
    headers: { 'Set-Cookie': clearCookie },
  };
}

function getSession(req) {
  const cookies = parseCookies(req);
  const sid = cookies[SESSION_COOKIE_NAME];
  if (!sid) return null;
  const session = sessions.get(sid) || null;
  if (!session) return null;
  if (session.expiresAt && Date.now() > session.expiresAt) {
    sessions.delete(sid);
    return null;
  }
  return session;
}

async function requireAdmin(req) {
  const session = getSession(req);
  if (!session?.user_account_id) {
    return { data: { error: 'Unauthorized' }, status: 401 };
  }
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT role FROM UserAccount WHERE user_account_id = ? AND is_active = 1`,
      [session.user_account_id],
    );
    if (rows.length === 0) {
      return { data: { error: 'Unauthorized' }, status: 401 };
    }
    const role = String(rows[0].role ?? '')
      .trim()
      .toLowerCase();
    if (role !== 'admin') {
      return { data: { error: 'Forbidden' }, status: 403 };
    }
    return null;
  } finally {
    conn.release();
  }
}

async function listAnimals() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT a.animal_id, a.name, a.birth_date, a.sex, a.health_status, a.weight,
              a.common_name AS species_name, a.scientific_name,
              e.name AS enclosure_name, e.location_zone
       FROM Animal a
       JOIN Enclosure e ON a.enclosure_id = e.enclosure_id
       ORDER BY a.common_name, a.name`,
    );
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('listAnimals:', err);
    return { data: { error: 'Failed to list animals' }, status: 500 };
  } finally {
    conn.release();
  }
}

async function listEvents() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT event_id, name, description, event_datetime, duration_minutes
       FROM Event
       ORDER BY event_datetime`,
    );
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('listEvents:', err);
    return { data: { error: 'Failed to list events' }, status: 500 };
  } finally {
    conn.release();
  }
}

async function getEvent(eventId) {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT e.event_id, e.name, e.description, e.event_datetime, e.duration_minutes,
              e.enclosure_id, enc.name AS enclosure_name
       FROM Event e
       JOIN Enclosure enc ON e.enclosure_id = enc.enclosure_id
       WHERE e.event_id = ?`,
      [eventId],
    );
    if (rows.length === 0) {
      return { data: { error: 'Event not found' }, status: 404 };
    }
    return { data: rows[0], status: 200 };
  } catch (err) {
    console.error('getEvent:', err);
    return { data: { error: 'Failed to load event' }, status: 500 };
  } finally {
    conn.release();
  }
}

async function listTickets() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT ticket_type_id AS ticket_id, name AS age_group, price, valid_days, description
       FROM ticket_type
       ORDER BY price, ticket_type_id`,
    );
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('listTickets:', err);
    return { data: { error: 'Failed to list tickets' }, status: 500 };
  } finally {
    conn.release();
  }
}

async function getTicket(ticketId) {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT ticket_type_id AS ticket_id, name AS age_group, price, valid_days, description
       FROM ticket_type
       WHERE ticket_type_id = ?`,
      [ticketId],
    );
    if (rows.length === 0) {
      return { data: { error: 'Ticket not found' }, status: 404 };
    }
    return { data: rows[0], status: 200 };
  } catch (err) {
    console.error('getTicket:', err);
    return { data: { error: 'Failed to load ticket' }, status: 500 };
  } finally {
    conn.release();
  }
}

async function listGiftShops() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT gift_shop_id, name, location, opening_time, closing_time
       FROM GiftShop
       ORDER BY name`,
    );
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('listGiftShops:', err);
    return { data: { error: 'Failed to list gift shops' }, status: 500 };
  } finally {
    conn.release();
  }
}

async function getGiftShop(giftShopId) {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT gift_shop_id, name, location, opening_time, closing_time
       FROM GiftShop
       WHERE gift_shop_id = ?`,
      [giftShopId],
    );
    if (rows.length === 0) {
      return { data: { error: 'Gift shop not found' }, status: 404 };
    }
    return { data: rows[0], status: 200 };
  } catch (err) {
    console.error('getGiftShop:', err);
    return { data: { error: 'Failed to load gift shop' }, status: 500 };
  } finally {
    conn.release();
  }
}

async function getAnimal(animalId) {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT a.animal_id, a.name, a.birth_date, a.sex, a.health_status, a.weight,
              a.enclosure_id,
              a.common_name AS species_name, a.scientific_name,
              NULL AS conservation_status, NULL AS diet_type,
              e.name AS enclosure_name, e.enclosure_type, e.location_zone, e.capacity
       FROM Animal a
       JOIN Enclosure e ON a.enclosure_id = e.enclosure_id
       WHERE a.animal_id = ?`,
      [animalId],
    );
    if (rows.length === 0) {
      return { data: { error: 'Animal not found' }, status: 404 };
    }
    return { data: rows[0], status: 200 };
  } catch (err) {
    console.error('getAnimal:', err);
    return { data: { error: 'Failed to load animal' }, status: 500 };
  } finally {
    conn.release();
  }
}

async function listEnclosures() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT enclosure_id, name, enclosure_type, capacity, current_occupancy, location_zone
       FROM Enclosure
       ORDER BY name`,
    );
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('listEnclosures:', err);
    return { data: { error: 'Failed to list enclosures' }, status: 500 };
  } finally {
    conn.release();
  }
}

async function listGiftShops() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT gift_shop_id, name, location, opening_time, closing_time
       FROM GiftShop
       ORDER BY name`,
    );
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('listGiftShops:', err);
    return { data: { error: 'Failed to list gift shops' }, status: 500 };
  } finally {
    conn.release();
  }
}

async function listFoodStands() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT food_stand_id, name, location, opening_time, closing_time
       FROM FoodStand
       ORDER BY name`,
    );
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('listFoodStands:', err);
    return { data: { error: 'Failed to list food stands' }, status: 500 };
  } finally {
    conn.release();
  }
}

async function listCustomerMembership(req) {
  const session = getSession(req);
  if (!session?.customer_id) {
    return { data: { error: 'Unauthorized' }, status: 401 };
  }

  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT membership_id, age, price, membership_tier, start_date, benefits
       FROM CustomerMembership
       WHERE customer_id = ?
       ORDER BY start_date DESC`,
      [session.customer_id],
    );

    return { data: rows, status: 200 };
  } catch (err) {
    console.error('listCustomerMembership:', err);
    return { data: { error: 'Failed to load membership' }, status: 500 };
  } finally {
    conn.release();
  }
}

async function listCustomerTransactions(req) {
  const session = getSession(req);
  if (!session?.customer_id) {
    return { data: { error: 'Unauthorized' }, status: 401 };
  }

  const conn = await pool.getConnection();
  try {
    const [txRows] = await conn.execute(
      `SELECT
          t.transaction_id,
          t.transaction_time,
          t.total_amount,
          t.gift_shop_id,
          gs.name AS gift_shop_name,
          t.food_stand_id,
          fs.name AS food_stand_name
       FROM \`Transaction\` t
       LEFT JOIN GiftShop gs ON t.gift_shop_id = gs.gift_shop_id
       LEFT JOIN FoodStand fs ON t.food_stand_id = fs.food_stand_id
       WHERE t.customer_id = ?
       ORDER BY t.transaction_time DESC`,
      [session.customer_id],
    );

    if (!Array.isArray(txRows) || txRows.length === 0) {
      return { data: [], status: 200 };
    }

    const txIds = txRows.map((t) => t.transaction_id);
    const placeholders = txIds.map(() => '?').join(',');

    const [itemRows] = await conn.execute(
      `SELECT
          ti.transaction_id,
          p.name AS product_name,
          ti.quantity,
          ti.product_price
       FROM TransactionItem ti
       JOIN Product p ON ti.product_id = p.product_id
       WHERE ti.transaction_id IN (${placeholders})
       ORDER BY ti.transaction_item_id ASC`,
      txIds,
    );

    const itemsByTx = new Map();
    for (const it of itemRows || []) {
      if (!itemsByTx.has(it.transaction_id)) itemsByTx.set(it.transaction_id, []);
      itemsByTx.get(it.transaction_id).push({
        product_name: it.product_name,
        quantity: it.quantity,
        product_price: it.product_price,
      });
    }

    const txWithItems = txRows.map((t) => ({
      transaction_id: t.transaction_id,
      transaction_time: t.transaction_time ? String(t.transaction_time) : null,
      total_amount: t.total_amount,
      gift_shop_name: t.gift_shop_name ?? null,
      food_stand_name: t.food_stand_name ?? null,
      items: itemsByTx.get(t.transaction_id) || [],
    }));

    return { data: txWithItems, status: 200 };
  } catch (err) {
    console.error('listCustomerTransactions:', err);
    return { data: { error: 'Failed to load transactions' }, status: 500 };
  } finally {
    conn.release();
  }
}

async function listWorkerTransactions(req) {
  const session = getSession(req);
  if (!session?.worker_id) {
    return { data: { error: 'Unauthorized' }, status: 401 };
  }

  const conn = await pool.getConnection();
  try {
    const [txRows] = await conn.execute(
      `SELECT
          t.transaction_id,
          t.transaction_time,
          t.total_amount,
          c.customer_id,
          CONCAT(c.first_name, ' ', c.last_name) AS customer_name,
          t.gift_shop_id,
          gs.name AS gift_shop_name,
          t.food_stand_id,
          fs.name AS food_stand_name
       FROM \`Transaction\` t
       JOIN Customer c ON t.customer_id = c.customer_id
       LEFT JOIN GiftShop gs ON t.gift_shop_id = gs.gift_shop_id
       LEFT JOIN FoodStand fs ON t.food_stand_id = fs.food_stand_id
       WHERE t.worker_id = ?
       ORDER BY t.transaction_time DESC`,
      [session.worker_id],
    );

    if (!Array.isArray(txRows) || txRows.length === 0) {
      return { data: [], status: 200 };
    }

    const txIds = txRows.map((t) => t.transaction_id);
    const placeholders = txIds.map(() => '?').join(',');

    const [itemRows] = await conn.execute(
      `SELECT
          ti.transaction_id,
          p.name AS product_name,
          ti.quantity,
          ti.product_price
       FROM TransactionItem ti
       JOIN Product p ON ti.product_id = p.product_id
       WHERE ti.transaction_id IN (${placeholders})
       ORDER BY ti.transaction_item_id ASC`,
      txIds,
    );

    const itemsByTx = new Map();
    for (const it of itemRows || []) {
      if (!itemsByTx.has(it.transaction_id)) itemsByTx.set(it.transaction_id, []);
      itemsByTx.get(it.transaction_id).push({
        product_name: it.product_name,
        quantity: it.quantity,
        product_price: it.product_price,
      });
    }

    const txWithItems = txRows.map((t) => ({
      transaction_id: t.transaction_id,
      transaction_time: t.transaction_time ? String(t.transaction_time) : null,
      total_amount: t.total_amount,
      customer_id: t.customer_id,
      customer_name: t.customer_name ?? null,
      gift_shop_name: t.gift_shop_name ?? null,
      food_stand_name: t.food_stand_name ?? null,
      items: itemsByTx.get(t.transaction_id) || [],
    }));

    return { data: txWithItems, status: 200 };
  } catch (err) {
    console.error('listWorkerTransactions:', err);
    return { data: { error: 'Failed to load worker transactions' }, status: 500 };
  } finally {
    conn.release();
  }
}

async function getEnclosure(enclosureId) {
  const conn = await pool.getConnection();
  try {
    const [enclosureRows] = await conn.execute(
      `SELECT enclosure_id, name, enclosure_type, capacity, current_occupancy, location_zone, maintenance_cost
       FROM Enclosure
       WHERE enclosure_id = ?`,
      [enclosureId],
    );

    if (enclosureRows.length === 0) {
      return { data: { error: 'Enclosure not found' }, status: 404 };
    }

    const [animals] = await conn.execute(
      `SELECT a.animal_id, a.name, a.birth_date, a.sex, a.health_status, a.weight,
              a.common_name AS species_name, a.scientific_name
       FROM Animal a
       WHERE a.enclosure_id = ?
       ORDER BY a.common_name, a.name`,
      [enclosureId],
    );

    const [events] = await conn.execute(
      `SELECT event_id, name, description, event_datetime, duration_minutes
       FROM Event
       WHERE enclosure_id = ?
       ORDER BY event_datetime`,
      [enclosureId],
    );

    return {
      data: {
        enclosure: enclosureRows[0],
        animals,
        events,
      },
      status: 200,
    };
  } catch (err) {
    console.error('getEnclosure:', err);
    return { data: { error: 'Failed to load enclosure' }, status: 500 };
  } finally {
    conn.release();
  }
}

async function handleAdmin(req, url) {
  const forbidden = await requireAdmin(req);
  if (forbidden) return forbidden;

  const path = url.pathname;
  const method = req.method;

  if (path === '/api/admin/species' && method === 'GET')
    return await adminListSpecies();
  if (path === '/api/admin/species' && method === 'POST')
    return await adminCreateSpecies(req);
  if (path === '/api/admin/enclosures' && method === 'GET')
    return await adminListEnclosures();
  if (path === '/api/admin/enclosures' && method === 'POST')
    return await adminCreateEnclosure(req);
  if (path === '/api/admin/ticket-types' && method === 'POST')
    return await adminCreateTicketType(req);
  if (path === '/api/admin/membership-types' && method === 'POST')
    return await adminCreateMembershipType(req);
  if (path === '/api/admin/animals' && method === 'POST')
    return await adminCreateAnimal(req);
  if (path === '/api/admin/events' && method === 'POST')
    return await adminCreateEvent(req);
  if (path === '/api/admin/gift-shops' && method === 'POST')
    return await adminCreateGiftShop(req);
  if (path === '/api/admin/food-stands' && method === 'POST')
    return await adminCreateFoodStand(req);
  if (path === '/api/admin/workers' && method === 'POST')
    return await adminCreateWorker(req);

  return { data: { error: 'Not found' }, status: 404 };
}

async function adminListSpecies() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      'SELECT species_id, common_name, scientific_name FROM species ORDER BY common_name',
    );
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('adminListSpecies:', err);
    return {
      data: { error: 'Could not load species (check database / species table).' },
      status: 500,
    };
  } finally {
    conn.release();
  }
}

async function adminCreateSpecies(req) {
  let body;
  try {
    body = await readBody(req);
  } catch {
    return { data: { error: 'Invalid JSON' }, status: 400 };
  }
  const { common_name, scientific_name, conservation_status, diet_type } =
    body || {};
  if (!common_name || !scientific_name) {
    return {
      data: { error: 'Missing common_name or scientific_name' },
      status: 400,
    };
  }
  const conn = await pool.getConnection();
  try {
    const [r] = await conn.execute(
      'INSERT INTO species (common_name, scientific_name, conservation_status, diet_type) VALUES (?, ?, ?, ?)',
      [
        String(common_name).trim(),
        String(scientific_name).trim(),
        conservation_status != null ? String(conservation_status).trim() : null,
        diet_type != null ? String(diet_type).trim() : null,
      ],
    );
    return { data: { success: true, species_id: r.insertId }, status: 201 };
  } catch (err) {
    console.error('adminCreateSpecies:', err);
    return { data: { error: 'Failed to create species' }, status: 500 };
  } finally {
    conn.release();
  }
}

async function adminListEnclosures() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      'SELECT enclosure_id, name, enclosure_type, capacity, current_occupancy, location_zone, maintenance_cost FROM Enclosure ORDER BY name',
    );
    return { data: rows, status: 200 };
  } finally {
    conn.release();
  }
}

async function adminCreateEnclosure(req) {
  let body;
  try {
    body = await readBody(req);
  } catch {
    return { data: { error: 'Invalid JSON' }, status: 400 };
  }
  const {
    name,
    enclosure_type,
    capacity,
    current_occupancy,
    location_zone,
    maintenance_cost,
  } = body || {};
  if (
    !name ||
    !enclosure_type ||
    capacity == null ||
    !location_zone ||
    maintenance_cost == null
  ) {
    return {
      data: {
        error:
          'Missing required fields: name, enclosure_type, capacity, location_zone, maintenance_cost',
      },
      status: 400,
    };
  }
  const conn = await pool.getConnection();
  try {
    const [r] = await conn.execute(
      `INSERT INTO Enclosure (name, enclosure_type, capacity, current_occupancy, location_zone, maintenance_cost)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        String(name).trim(),
        String(enclosure_type).trim(),
        Number(capacity),
        current_occupancy != null ? Number(current_occupancy) : 0,
        String(location_zone).trim(),
        Number(maintenance_cost),
      ],
    );
    return { data: { success: true, enclosure_id: r.insertId }, status: 201 };
  } catch (err) {
    console.error('adminCreateEnclosure:', err);
    return { data: { error: 'Failed to create enclosure' }, status: 500 };
  } finally {
    conn.release();
  }
}

async function adminCreateAnimal(req) {
  let body;
  try {
    body = await readBody(req);
  } catch {
    return { data: { error: 'Invalid JSON' }, status: 400 };
  }
  const {
    enclosure_id,
    name,
    common_name,
    scientific_name,
    birth_date,
    sex,
    health_status,
    weight,
  } = body || {};
  if (!enclosure_id || !name) {
    return {
      data: { error: 'Missing enclosure_id or name' },
      status: 400,
    };
  }
  const conn = await pool.getConnection();
  try {
    const [r] = await conn.execute(
      `INSERT INTO Animal (enclosure_id, common_name, scientific_name, name, birth_date, sex, health_status, weight)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(enclosure_id),
        common_name != null ? String(common_name).trim() : null,
        scientific_name != null ? String(scientific_name).trim() : null,
        String(name).trim(),
        birth_date || null,
        sex != null ? String(sex).trim() : null,
        health_status != null ? String(health_status).trim() : null,
        weight != null ? Number(weight) : null,
      ],
    );
    return { data: { success: true, animal_id: r.insertId }, status: 201 };
  } catch (err) {
    console.error('adminCreateAnimal:', err);
    return { data: { error: 'Failed to create animal' }, status: 500 };
  } finally {
    conn.release();
  }
}

async function adminCreateEvent(req) {
  let body;
  try {
    body = await readBody(req);
  } catch {
    return { data: { error: 'Invalid JSON' }, status: 400 };
  }
  const {
    enclosure_id,
    name,
    description,
    event_datetime,
    duration_minutes,
  } = body || {};
  if (!enclosure_id || !name || !event_datetime || duration_minutes == null) {
    return {
      data: {
        error:
          'Missing required fields: enclosure_id, name, event_datetime, duration_minutes',
      },
      status: 400,
    };
  }
  let eventDt = String(event_datetime).trim().replace('T', ' ');
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(eventDt)) eventDt += ':00';
  const conn = await pool.getConnection();
  try {
    const [r] = await conn.execute(
      `INSERT INTO Event (enclosure_id, name, description, event_datetime, duration_minutes)
       VALUES (?, ?, ?, ?, ?)`,
      [
        Number(enclosure_id),
        String(name).trim(),
        description != null ? String(description).trim() : null,
        eventDt,
        Number(duration_minutes),
      ],
    );
    return { data: { success: true, event_id: r.insertId }, status: 201 };
  } catch (err) {
    console.error('adminCreateEvent:', err);
    return { data: { error: 'Failed to create event' }, status: 500 };
  } finally {
    conn.release();
  }
}

async function adminCreateTicketType(req) {
  let body;
  try {
    body = await readBody(req);
  } catch {
    return { data: { error: 'Invalid JSON' }, status: 400 };
  }
  const { name, price, valid_days, description } = body || {};
  if (!name) {
    return { data: { error: 'Missing name' }, status: 400 };
  }
  const conn = await pool.getConnection();
  try {
    const [r] = await conn.execute(
      'INSERT INTO ticket_type (name, price, valid_days, description) VALUES (?, ?, ?, ?)',
      [
        String(name).trim(),
        price != null ? Number(price) : null,
        valid_days != null ? Number(valid_days) : null,
        description != null ? String(description).trim() : null,
      ],
    );
    return { data: { success: true, ticket_type_id: r.insertId }, status: 201 };
  } catch (err) {
    console.error('adminCreateTicketType:', err);
    return { data: { error: 'Failed to create ticket type' }, status: 500 };
  } finally {
    conn.release();
  }
}

async function adminCreateMembershipType(req) {
  let body;
  try {
    body = await readBody(req);
  } catch {
    return { data: { error: 'Invalid JSON' }, status: 400 };
  }
  const { name, price, duration_months, benefits } = body || {};
  if (!name) {
    return { data: { error: 'Missing name' }, status: 400 };
  }
  const conn = await pool.getConnection();
  try {
    const [r] = await conn.execute(
      'INSERT INTO membership_type (name, price, duration_months, benefits) VALUES (?, ?, ?, ?)',
      [
        String(name).trim(),
        price != null ? Number(price) : null,
        duration_months != null ? Number(duration_months) : null,
        benefits != null ? String(benefits).trim() : null,
      ],
    );
    return {
      data: { success: true, membership_type_id: r.insertId },
      status: 201,
    };
  } catch (err) {
    console.error('adminCreateMembershipType:', err);
    return { data: { error: 'Failed to create membership type' }, status: 500 };
  } finally {
    conn.release();
  }
}

async function adminCreateGiftShop(req) {
  let body;
  try {
    body = await readBody(req);
  } catch {
    return { data: { error: 'Invalid JSON' }, status: 400 };
  }
  const { name, location, opening_time, closing_time } = body || {};
  if (!name || !location || !opening_time || !closing_time) {
    return {
      data: {
        error:
          'Missing required fields: name, location, opening_time, closing_time',
      },
      status: 400,
    };
  }
  const conn = await pool.getConnection();
  try {
    const [r] = await conn.execute(
      'INSERT INTO GiftShop (name, location, opening_time, closing_time) VALUES (?, ?, ?, ?)',
      [
        String(name).trim(),
        String(location).trim(),
        opening_time,
        closing_time,
      ],
    );
    return { data: { success: true, gift_shop_id: r.insertId }, status: 201 };
  } catch (err) {
    console.error('adminCreateGiftShop:', err);
    return { data: { error: 'Failed to create gift shop' }, status: 500 };
  } finally {
    conn.release();
  }
}

async function adminCreateFoodStand(req) {
  let body;
  try {
    body = await readBody(req);
  } catch {
    return { data: { error: 'Invalid JSON' }, status: 400 };
  }
  const { name, location, opening_time, closing_time } = body || {};
  if (!name || !location || !opening_time || !closing_time) {
    return {
      data: {
        error:
          'Missing required fields: name, location, opening_time, closing_time',
      },
      status: 400,
    };
  }
  const conn = await pool.getConnection();
  try {
    const [r] = await conn.execute(
      'INSERT INTO FoodStand (name, location, opening_time, closing_time) VALUES (?, ?, ?, ?)',
      [
        String(name).trim(),
        String(location).trim(),
        opening_time,
        closing_time,
      ],
    );
    return { data: { success: true, food_stand_id: r.insertId }, status: 201 };
  } catch (err) {
    console.error('adminCreateFoodStand:', err);
    return { data: { error: 'Failed to create food stand' }, status: 500 };
  } finally {
    conn.release();
  }
}

async function adminCreateWorker(req) {
  let body;
  try {
    body = await readBody(req);
  } catch {
    return { data: { error: 'Invalid JSON' }, status: 400 };
  }
  const {
    first_name,
    last_name,
    email,
    role,
    hire_date,
    salary,
    username,
    password,
  } = body || {};
  if (
    !first_name ||
    !last_name ||
    !email ||
    !username ||
    !password ||
    !hire_date ||
    salary == null
  ) {
    return {
      data: {
        error:
          'Missing required fields: first_name, last_name, email, username, password, hire_date, salary',
      },
      status: 400,
    };
  }
  const jobRole = role === 'admin' ? 'admin' : 'worker';
  const conn = await pool.getConnection();
  try {
    const [r] = await conn.execute(
      `INSERT INTO Worker (supervisor_id, enclosure_id, first_name, last_name, role, hire_date, salary)
       VALUES (NULL, NULL, ?, ?, ?, ?, ?)`,
      [
        String(first_name).trim(),
        String(last_name).trim(),
        jobRole,
        (hire_date && String(hire_date).trim()) || null,
        Number(salary),
      ],
    );
    const workerId = r.insertId;
    const passwordHash = await hashPassword(String(password));
    await conn.execute(
      `INSERT INTO UserAccount (worker_id, customer_id, email, username, password, role, is_active)
       VALUES (?, NULL, ?, ?, ?, ?, 1)`,
      [
        workerId,
        String(email).trim().toLowerCase(),
        String(username).trim(),
        passwordHash,
        jobRole,
      ],
    );
    return { data: { success: true, worker_id: workerId }, status: 201 };
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return { data: { error: 'Username already exists' }, status: 400 };
    }
    console.error('adminCreateWorker:', err);
    return { data: { error: 'Failed to create worker' }, status: 500 };
  } finally {
    conn.release();
  }
}
