import 'dotenv/config';
import http from 'http';
import crypto from 'crypto';
import mysql from 'mysql2/promise';
import bcrypt from 'bcrypt';
import {
  normalizeMembershipTier,
  membershipTierRank,
  discountRatesForTier,
  applyDiscountFraction,
} from './membershipDiscounts.js';

const port = Number(process.env.API_PORT) || 3001;
const SESSION_COOKIE_NAME = 'sid';
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7 days
const isProduction = process.env.NODE_ENV === 'production';

// Use SESSION_SAME_SITE=none when the SPA is on a different site than the API (e.g. Vercel → api.…).
// Browsers require SameSite=None for credentialed cross-site fetch; None implies Secure.
const SESSION_SAME_SITE =
  String(process.env.SESSION_SAME_SITE || 'lax').toLowerCase() === 'none' ? 'None' : 'Lax';

function sessionCookieParts(nameValue, maxAgeDirective) {
  const parts = [nameValue, 'Path=/', 'HttpOnly', `SameSite=${SESSION_SAME_SITE}`];
  if (SESSION_SAME_SITE === 'None' || isProduction) parts.push('Secure');
  parts.push(maxAgeDirective);
  return parts.filter(Boolean);
}

// Admin UI triggers many GETs; counting them in the same bucket as writes caused 429s during normal use.
// When enabled, only POST/PUT/PATCH/DELETE are limited; GETs (dropdown data) are excluded.
// Opt-in: RATE_LIMIT_ADMIN_ENABLED=true (and optional RATE_LIMIT_ADMIN_MAX). Force off: RATE_LIMIT_ADMIN_DISABLED=true
const adminRateLimitExplicitlyOff =
  process.env.RATE_LIMIT_ADMIN_DISABLED === 'true' ||
  process.env.RATE_LIMIT_ADMIN_DISABLED === '1';
const adminRateLimitExplicitlyOn =
  process.env.RATE_LIMIT_ADMIN_ENABLED === 'true' ||
  process.env.RATE_LIMIT_ADMIN_ENABLED === '1';
const shouldRateLimitAdmin =
  isProduction &&
  adminRateLimitExplicitlyOn &&
  !adminRateLimitExplicitlyOff;

const ADMIN_RATE_LIMIT_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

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

// Always return dates as YYYY-MM-DD strings regardless of how mysql2 returns them
function fmtDate(d) {
  if (!d) return null;
  if (d instanceof Date) return d.toISOString().slice(0, 10);
  const m = String(d).match(/(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

/** Today as YYYY-MM-DD in the server process local timezone (for ticket visit_date validation). */
function todayYmdLocal() {
  const d = new Date();
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const da = String(d.getDate()).padStart(2, '0');
  return `${y}-${mo}-${da}`;
}

/** Accepts YYYY-MM-DD only; returns normalized string or null if invalid calendar date. */
function parseYmdDateString(raw) {
  const m = String(raw ?? '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const da = Number(m[3]);
  const dt = new Date(y, mo - 1, da);
  if (
    dt.getFullYear() !== y ||
    dt.getMonth() !== mo - 1 ||
    dt.getDate() !== da
  ) {
    return null;
  }
  return `${m[1]}-${m[2]}-${m[3]}`;
}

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

// Comma-separated list (e.g. production site + Vercel preview URLs) for browser clients
// that call the API from a different origin than the static frontend.
const CORS_ORIGINS = (process.env.CORS_ORIGIN || 'https://zoo.ayushkrsingh.work')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);

function corsAllowOrigin(req) {
  const origin = req.headers.origin;
  if (typeof origin === 'string' && CORS_ORIGINS.includes(origin)) return origin;
  return CORS_ORIGINS[0] || '*';
}

function securityHeaders(req) {
  return {
    'Access-Control-Allow-Origin': corsAllowOrigin(req),
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  };
}

function jsonResponse(req, res, data, status = 200, extraHeaders = {}) {
  const headers = { 'Content-Type': 'application/json', ...securityHeaders(req), ...extraHeaders };
  res.writeHead(status, headers);
  res.end(JSON.stringify(data));
}

// Very small in-memory rate limiter for class-project security hardening.
// Buckets are per-IP, per-endpoint group.
const rateLimits = new Map();
const adminMaxFromEnv = Number(process.env.RATE_LIMIT_ADMIN_MAX);
const RATE_LIMITS = {
  signin: { max: 10, windowMs: 15 * 60 * 1000 }, // 10 / 15 min
  signup: { max: 5, windowMs: 15 * 60 * 1000 }, // 5 / 15 min
  admin: {
    max: Number.isFinite(adminMaxFromEnv) && adminMaxFromEnv > 0 ? adminMaxFromEnv : 30,
    windowMs: 60 * 60 * 1000,
  },
};

// Only trust forwarded-IP headers when the TCP connection comes from a known
// local proxy (Cloudflare Tunnel or a local reverse proxy on the same machine).
const TRUSTED_PROXY_IPS = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

function getClientIp(req) {
  const remoteIp = (req.socket?.remoteAddress || '').replace(/^::ffff:/, '');
  if (TRUSTED_PROXY_IPS.has(remoteIp) || TRUSTED_PROXY_IPS.has(req.socket?.remoteAddress)) {
    const cf = req.headers['cf-connecting-ip'];
    if (typeof cf === 'string' && cf.trim()) return cf.trim();
    const xf = req.headers['x-forwarded-for'];
    if (typeof xf === 'string' && xf.trim()) return xf.split(',')[0].trim();
  }
  return remoteIp || 'unknown';
}

// Per-account brute-force tracking (independent of IP).
const accountLoginAttempts = new Map();
const ACCOUNT_MAX_ATTEMPTS = 10;
const ACCOUNT_WINDOW_MS = 15 * 60 * 1000;

function checkAccountRateLimit(username) {
  if (!isProduction) return true;
  const now = Date.now();
  const entry = accountLoginAttempts.get(username);
  if (!entry || now > entry.resetAt) {
    accountLoginAttempts.set(username, { count: 1, resetAt: now + ACCOUNT_WINDOW_MS });
    return true;
  }
  if (entry.count >= ACCOUNT_MAX_ATTEMPTS) return false;
  entry.count += 1;
  return true;
}

function checkRateLimit({ ip, bucket, max, windowMs }) {
  // In development, React StrictMode + HMR can easily double-call effects and
  // trip our tiny in-memory limiter, especially for admin pages that load many endpoints.
  if (!isProduction) return { allowed: true };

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
  try {
  // Handle CORS preflight for all routes
  if (req.method === 'OPTIONS') {
    res.writeHead(204, securityHeaders(req));
    res.end();
    return;
  }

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
        req,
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
        req,
        res,
        { error: 'Too many requests' },
        429,
        rl.retryAfterSec ? { 'Retry-After': String(rl.retryAfterSec) } : {},
      );
      return;
    }
  }
  if (
    url.pathname.startsWith('/api/admin/') &&
    shouldRateLimitAdmin &&
    ADMIN_RATE_LIMIT_METHODS.has(req.method)
  ) {
    const rl = checkRateLimit({
      ip: clientIp,
      bucket: 'admin',
      max: RATE_LIMITS.admin.max,
      windowMs: RATE_LIMITS.admin.windowMs,
    });
    if (!rl.allowed) {
      jsonResponse(
        req,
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
    jsonResponse(req, res, response.data, response.status, response.headers || {});
    return;
  }
  if (url.pathname === '/api/signin' && req.method === 'POST') {
    const response = await handleSignin(req);
    jsonResponse(req, res, response.data, response.status, response.headers || {});
    return;
  }
  if (url.pathname === '/api/me' && req.method === 'GET') {
    const response = await handleMe(req);
    jsonResponse(req, res, response.data, response.status, response.headers || {});
    return;
  }
  if (url.pathname === '/api/me' && req.method === 'PUT') {
    const response = await handleUpdateMe(req);
    jsonResponse(req, res, response.data, response.status, response.headers || {});
    return;
  }
  if (url.pathname === '/api/me' && req.method === 'DELETE') {
    const response = await handleDeleteMe(req);
    jsonResponse(req, res, response.data, response.status, response.headers || {});
    return;
  }
  if (url.pathname === '/api/signout' && req.method === 'POST') {
    const response = await handleSignout(req);
    jsonResponse(req, res, response.data, response.status, response.headers || {});
    return;
  }
  if (url.pathname === '/api/animals' && req.method === 'GET') {
    const response = await listAnimals(req);
    jsonResponse(req, res, response.data, response.status);
    return;
  }
  const animalsIdMatch = url.pathname.match(/^\/api\/animals\/(\d+)$/);
  if (animalsIdMatch && req.method === 'GET') {
    const response = await getAnimal(req, Number(animalsIdMatch[1]));
    jsonResponse(req, res, response.data, response.status);
    return;
  }
  if (url.pathname === '/api/enclosures' && req.method === 'GET') {
    const response = await listEnclosures(req);
    jsonResponse(req, res, response.data, response.status);
    return;
  }
  const enclosureIdMatch = url.pathname.match(/^\/api\/enclosures\/(\d+)$/);
  if (enclosureIdMatch && req.method === 'GET') {
    const response = await getEnclosure(req, Number(enclosureIdMatch[1]));
    jsonResponse(req, res, response.data, response.status);
    return;
  }
  if (url.pathname === '/api/events' && req.method === 'GET') {
    const response = await listPublicEvents();
    jsonResponse(req, res, response.data, response.status);
    return;
  }
  const publicEventIdMatch = url.pathname.match(/^\/api\/events\/(\d+)$/);
  if (publicEventIdMatch && req.method === 'GET') {
    const response = await getPublicEvent(Number(publicEventIdMatch[1]));
    jsonResponse(req, res, response.data, response.status);
    return;
  }
  if (url.pathname === '/api/tickets' && req.method === 'GET') {
    const response = await listPublicTickets();
    jsonResponse(req, res, response.data, response.status);
    return;
  }
  const publicTicketIdMatch = url.pathname.match(/^\/api\/tickets\/(\d+)$/);
  if (publicTicketIdMatch && req.method === 'GET') {
    const response = await getPublicTicket(Number(publicTicketIdMatch[1]));
    jsonResponse(req, res, response.data, response.status);
    return;
  }
  if (url.pathname === '/api/gift-shops' && req.method === 'GET') {
    const response = await listGiftShops();
    jsonResponse(req, res, response.data, response.status);
    return;
  }
  if (url.pathname === '/api/membership-types' && req.method === 'GET') {
    const response = await listPublicMembershipTypes();
    jsonResponse(req, res, response.data, response.status);
    return;
  }
  if (url.pathname === '/api/membership' && req.method === 'GET') {
    const response = await listCustomerMembership(req);
    jsonResponse(req, res, response.data, response.status);
    return;
  }
  if (url.pathname === '/api/membership-discounts' && req.method === 'GET') {
    const response = await getMembershipDiscounts(req);
    jsonResponse(req, res, response.data, response.status);
    return;
  }
  if (url.pathname === '/api/my-tickets' && req.method === 'GET') {
    const response = await listCustomerTickets(req);
    jsonResponse(req, res, response.data, response.status);
    return;
  }
  if (url.pathname === '/api/purchase/tickets' && req.method === 'POST') {
    const response = await purchaseTickets(req);
    jsonResponse(req, res, response.data, response.status);
    return;
  }
  if (url.pathname === '/api/purchase/membership' && req.method === 'POST') {
    const response = await purchaseMembership(req);
    jsonResponse(req, res, response.data, response.status);
    return;
  }
  if (url.pathname === '/api/transactions' && req.method === 'GET') {
    const response = await listCustomerTransactions(req);
    jsonResponse(req, res, response.data, response.status);
    return;
  }
  if (url.pathname === '/api/worker-transactions' && req.method === 'GET') {
    const response = await listWorkerTransactions(req);
    jsonResponse(req, res, response.data, response.status);
    return;
  }
  if (url.pathname === '/api/food-stands' && req.method === 'GET') {
    const response = await listFoodStands();
    jsonResponse(req, res, response.data, response.status);
    return;
  }
  if (url.pathname === '/api/products' && req.method === 'GET') {
    const category = url.searchParams.get('category') || null;
    const response = await listProducts(category);
    jsonResponse(req, res, response.data, response.status);
    return;
  }
  if (url.pathname === '/api/transactions' && req.method === 'POST') {
    const response = await createTransaction(req);
    jsonResponse(req, res, response.data, response.status);
    return;
  }
  if (url.pathname.startsWith('/api/admin/')) {
    try {
      const response = await handleAdmin(req, url);
      jsonResponse(req, res, response.data, response.status, response.headers || {});
    } catch (err) {
      console.error('admin route:', err);
      jsonResponse(req, res, { error: 'Request failed' }, 500);
    }
    return;
  }
  if (url.pathname.startsWith('/api/vet/')) {
    try {
      const response = await handleVet(req, url);
      jsonResponse(req, res, response.data, response.status, response.headers || {});
    } catch (err) {
      console.error('vet route:', err);
      jsonResponse(req, res, { error: 'Request failed' }, 500);
    }
    return;
  }
  if (url.pathname.startsWith('/api/worker/')) {
    try {
      const response = await handleWorker(req, url);
      jsonResponse(req, res, response.data, response.status, response.headers || {});
    } catch (err) {
      console.error('worker route:', err);
      jsonResponse(req, res, { error: 'Request failed' }, 500);
    }
    return;
  }
  if (url.pathname === '/api/my-notifications' && req.method === 'GET') {
    const response = await listCustomerNotifications(req)
    jsonResponse(req, res, response.data, response.status)
    return
  }
  const notifReadMatch = url.pathname.match(/^\/api\/my-notifications\/(\d+)\/read$/)
  if (notifReadMatch && req.method === 'PUT') {
    const response = await markCustomerNotificationRead(req, Number(notifReadMatch[1]))
    jsonResponse(req, res, response.data, response.status)
    return
  }
  jsonResponse(req, res, { error: 'Not found' }, 404);
  } catch (err) {
    console.error('Unhandled request error:', err);
    if (!res.headersSent) {
      jsonResponse(req, res, { error: 'Internal server error' }, 500);
    }
  }
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});
process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
  process.exit(1);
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

    const [accountRows] = await conn.execute(
      'SELECT user_account_id FROM UserAccount WHERE customer_id = ?',
      [customerId],
    );
    await conn.commit();

    const userAccountId = accountRows[0]?.user_account_id;
    const sid = createSession({
      user_account_id: userAccountId,
      customer_id: customerId,
      worker_id: null,
      username: username.trim(),
      role: 'customer',
    });
    const cookieParts = sessionCookieParts(`${SESSION_COOKIE_NAME}=${sid}`, `Max-Age=${SESSION_MAX_AGE_SEC}`);
    return {
      data: { success: true, username: username.trim(), role: 'customer', customer_id: customerId },
      status: 201,
      headers: { 'Set-Cookie': cookieParts.join('; ') },
    };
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
    conn?.release();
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

  if (!checkAccountRateLimit(username.trim())) {
    return { data: { error: 'Too many login attempts. Try again later.' }, status: 429 };
  }

  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT user_account_id, password AS password_hash, customer_id, worker_id, role, is_active
       FROM UserAccount WHERE username = ?`,
      [username.trim()],
    );
    if (rows.length === 0) {
      return { data: { error: 'Invalid credentials.' }, status: 401 };
    }

    const user = rows[0];
    if (!user.is_active) {
      return { data: { error: 'Invalid credentials.' }, status: 401 };
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return { data: { error: 'Invalid credentials.' }, status: 401 };
    }

    const isCustomer = user.customer_id != null;
    const isWorker = user.worker_id != null;

    if (userType === 'customer') {
      if (!isCustomer) {
        return { data: { error: 'Invalid credentials.' }, status: 401 };
      }
      const sid = createSession({
        user_account_id: user.user_account_id,
        customer_id: user.customer_id,
        worker_id: null,
        username: username.trim(),
        role: String(user.role ?? '').trim().toLowerCase(),
      });
      const cookie = sessionCookieParts(`${SESSION_COOKIE_NAME}=${sid}`, `Max-Age=${SESSION_MAX_AGE_SEC}`).join(
        '; ',
      );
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
        return { data: { error: 'Invalid credentials.' }, status: 401 };
      }
      const sid = createSession({
        user_account_id: user.user_account_id,
        customer_id: null,
        worker_id: user.worker_id,
        username: username.trim(),
        role: String(user.role ?? '').trim().toLowerCase(),
      });
      const cookie = sessionCookieParts(`${SESSION_COOKIE_NAME}=${sid}`, `Max-Age=${SESSION_MAX_AGE_SEC}`).join(
        '; ',
      );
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
    conn?.release();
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
          registration_date: fmtDate(c.registration_date),
          date_of_birth: fmtDate(c.date_of_birth),
        },
        status: 200,
      };
    }
    if (session.worker_id != null) {
      const [rows] = await conn.execute(
        `SELECT w.first_name, w.last_name, w.role AS job_role, w.hire_date, w.salary, w.enclosure_id
         FROM Worker w WHERE w.worker_id = ? AND w.is_active = 1`,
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
          hire_date: fmtDate(w.hire_date),
          salary: w.salary != null ? Number(w.salary) : null,
          enclosure_id: w.enclosure_id != null ? Number(w.enclosure_id) : null,
        },
        status: 200,
      };
    }
    return { data: { error: 'Unauthorized' }, status: 401 };
  } finally {
    conn?.release();
  }
}

async function handleSignout(req) {
  const cookies = parseCookies(req);
  const sid = cookies[SESSION_COOKIE_NAME];
  if (sid) {
    sessions.delete(sid);
  }
  const clearCookie = sessionCookieParts(`${SESSION_COOKIE_NAME}=`, 'Max-Age=0').join('; ');
  return {
    data: { success: true },
    status: 200,
    headers: { 'Set-Cookie': clearCookie },
  };
}

async function handleUpdateMe(req) {
  const session = getSession(req);
  if (!session) return { data: { error: 'Unauthorized' }, status: 401 };

  let body;
  try {
    body = await readBody(req);
  } catch {
    return { data: { error: 'Invalid JSON' }, status: 400 };
  }
  if (!body) return { data: { error: 'No data provided' }, status: 400 };

  const conn = await pool.getConnection();
  try {
    if (session.customer_id != null) {
      const { first_name, last_name, email, phone, date_of_birth } = body;
      if (!first_name || !last_name || !email || !date_of_birth) {
        return { data: { error: 'first_name, last_name, email, and date_of_birth are required' }, status: 400 };
      }
      const [existing] = await conn.execute(
        'SELECT customer_id FROM Customer WHERE email = ? AND customer_id != ?',
        [email.trim().toLowerCase(), session.customer_id],
      );
      if (existing.length > 0) {
        return { data: { error: 'Email already in use.' }, status: 409 };
      }
      await conn.execute(
        `UPDATE Customer SET first_name = ?, last_name = ?, email = ?, phone = ?, date_of_birth = ?
         WHERE customer_id = ?`,
        [
          first_name.trim(),
          last_name.trim(),
          email.trim().toLowerCase(),
          phone?.trim() || null,
          date_of_birth,
          session.customer_id,
        ],
      );
      return { data: { success: true }, status: 200 };
    }

    if (session.worker_id != null) {
      // Worker table has no mutable profile columns exposed via this endpoint
      return { data: { success: true }, status: 200 };
    }

    return { data: { error: 'Unauthorized' }, status: 401 };
  } catch (err) {
    console.error('Update me error:', err);
    return { data: { error: 'Update failed. Please try again.' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function handleDeleteMe(req) {
  const session = getSession(req);
  if (!session) return { data: { error: 'Unauthorized' }, status: 401 };

  if (session.customer_id == null) {
    return { data: { error: 'Only customer accounts can be self-deleted.' }, status: 403 };
  }

  const conn = await pool.getConnection();
  try {
    await conn.execute(
      'UPDATE UserAccount SET is_active = 0 WHERE customer_id = ?',
      [session.customer_id],
    );

    const cookies = parseCookies(req);
    const sid = cookies[SESSION_COOKIE_NAME];
    if (sid) sessions.delete(sid);

    const clearCookie = sessionCookieParts(`${SESSION_COOKIE_NAME}=`, 'Max-Age=0').join('; ');

    return {
      data: { success: true },
      status: 200,
      headers: { 'Set-Cookie': clearCookie },
    };
  } catch (err) {
    console.error('Delete me error:', err);
    return { data: { error: 'Deletion failed. Please try again.' }, status: 500 };
  } finally {
    conn?.release();
  }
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
    conn?.release();
  }
}

async function requireWorker(req) {
  const session = getSession(req);
  if (!session?.worker_id) return { data: { error: 'Unauthorized' }, status: 401 };
  return null;
}

async function requireVet(req) {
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
    const role = String(rows[0].role ?? '').trim().toLowerCase();
    if (role !== 'vet' && role !== 'admin') {
      return { data: { error: 'Forbidden' }, status: 403 };
    }
    return null;
  } finally {
    conn?.release();
  }
}

/** Staff with UserAccount role `worker` (not vet/admin) — scoped to assigned enclosure for animal data. */
function isPlainWorkerSession(session) {
  if (!session?.worker_id) return false;
  const r = String(session.role ?? '').trim().toLowerCase();
  return r === 'worker';
}

async function getWorkerAssignedEnclosureIdConn(conn, workerId) {
  const [wRows] = await conn.execute(
    'SELECT enclosure_id FROM Worker WHERE worker_id = ? AND is_active = 1',
    [workerId],
  );
  const raw = wRows[0]?.enclosure_id;
  return raw != null ? Number(raw) : null;
}

async function listAnimals(req) {
  const session = getSession(req);
  const conn = await pool.getConnection();
  try {
    let sql = `SELECT a.animal_id, a.name, a.birth_date, a.sex, a.health_status, a.weight,
              a.common_name AS species_name, a.scientific_name,
              e.name AS enclosure_name, e.location_zone
       FROM Animal a
       JOIN Enclosure e ON a.enclosure_id = e.enclosure_id
       WHERE a.is_active = 1 AND e.is_active = 1`;
    const params = [];
    if (isPlainWorkerSession(session)) {
      const encId = await getWorkerAssignedEnclosureIdConn(conn, session.worker_id);
      if (encId == null) {
        return { data: [], status: 200 };
      }
      sql += ' AND a.enclosure_id = ?';
      params.push(encId);
    }
    sql += ' ORDER BY a.common_name, a.name';
    const [rows] = await conn.execute(sql, params);
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('listAnimals:', err);
    return { data: { error: 'Failed to list animals' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function getAnimal(req, animalId) {
  const session = getSession(req);
  const conn = await pool.getConnection();
  try {
    let sql = `SELECT a.animal_id, a.name, a.birth_date, a.sex, a.health_status, a.weight,
              a.enclosure_id,
              a.common_name AS species_name, a.scientific_name,
              NULL AS conservation_status, NULL AS diet_type,
              e.name AS enclosure_name, e.enclosure_type, e.location_zone, e.capacity
       FROM Animal a
       JOIN Enclosure e ON a.enclosure_id = e.enclosure_id
       WHERE a.animal_id = ? AND a.is_active = 1 AND e.is_active = 1`;
    const params = [animalId];
    if (isPlainWorkerSession(session)) {
      const encId = await getWorkerAssignedEnclosureIdConn(conn, session.worker_id);
      if (encId == null) {
        return { data: { error: 'Animal not found' }, status: 404 };
      }
      sql += ' AND a.enclosure_id = ?';
      params.push(encId);
    }
    const [rows] = await conn.execute(sql, params);
    if (rows.length === 0) {
      return { data: { error: 'Animal not found' }, status: 404 };
    }
    return { data: rows[0], status: 200 };
  } catch (err) {
    console.error('getAnimal:', err);
    return { data: { error: 'Failed to load animal' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function listEnclosures(req) {
  const session = getSession(req);
  const conn = await pool.getConnection();
  try {
    let sql = `SELECT enclosure_id, name, enclosure_type, capacity, current_occupancy, location_zone
       FROM Enclosure
       WHERE is_active = 1`;
    const params = [];
    if (isPlainWorkerSession(session)) {
      const encId = await getWorkerAssignedEnclosureIdConn(conn, session.worker_id);
      if (encId == null) {
        return { data: [], status: 200 };
      }
      sql += ' AND enclosure_id = ?';
      params.push(encId);
    }
    sql += ' ORDER BY name';
    const [rows] = await conn.execute(sql, params);
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('listEnclosures:', err);
    return { data: { error: 'Failed to list enclosures' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function listGiftShops() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT gift_shop_id, name, location, opening_time, closing_time
       FROM GiftShop
       WHERE is_active = 1
       ORDER BY name`,
    );
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('listGiftShops:', err);
    return { data: { error: 'Failed to list gift shops' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function listFoodStands() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT food_stand_id, name, location, opening_time, closing_time
       FROM FoodStand
       WHERE is_active = 1
       ORDER BY name`,
    );
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('listFoodStands:', err);
    return { data: { error: 'Failed to list food stands' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function listProducts(category) {
  const conn = await pool.getConnection();
  try {
    let rows;
    if (category) {
      [rows] = await conn.execute(
        `SELECT product_id, name, product_price, category, description
         FROM Product WHERE category = ? ORDER BY product_id ASC`,
        [category],
      );
    } else {
      [rows] = await conn.execute(
        `SELECT product_id, name, product_price, category, description
         FROM Product ORDER BY product_id ASC`,
      );
    }
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('listProducts:', err);
    return { data: { error: 'Failed to load products' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function createTransaction(req) {
  const session = getSession(req);
  if (!session?.customer_id) {
    return { data: { error: 'Unauthorized' }, status: 401 };
  }

  let body;
  try {
    body = await readBody(req);
  } catch {
    return { data: { error: 'Invalid JSON' }, status: 400 };
  }

  const { items, venue_type, venue_id } = body || {};
  if (!Array.isArray(items) || items.length === 0) {
    return { data: { error: 'items must be a non-empty array' }, status: 400 };
  }
  if (venue_type !== 'gift_shop' && venue_type !== 'food_stand') {
    return { data: { error: 'venue_type must be "gift_shop" or "food_stand"' }, status: 400 };
  }
  if (!venue_id) {
    return { data: { error: 'venue_id is required' }, status: 400 };
  }
  for (const item of items) {
    if (!item.product_id || !item.quantity || item.quantity < 1) {
      return { data: { error: 'Each item needs product_id and quantity >= 1' }, status: 400 };
    }
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [workers] = await conn.execute('SELECT worker_id FROM Worker WHERE is_active = 1 LIMIT 1');
    if (!workers.length) {
      await conn.rollback();
      return { data: { error: 'No staff available to process transaction' }, status: 503 };
    }
    const worker_id = workers[0].worker_id;

    const productIds = items.map((i) => i.product_id);
    const placeholders = productIds.map(() => '?').join(',');
    const [products] = await conn.execute(
      `SELECT product_id, product_price FROM Product WHERE product_id IN (${placeholders})`,
      productIds,
    );
    if (products.length !== productIds.length) {
      await conn.rollback();
      return { data: { error: 'One or more products not found' }, status: 400 };
    }

    if (venue_type === 'gift_shop') {
      const [venues] = await conn.execute(
        'SELECT gift_shop_id FROM GiftShop WHERE gift_shop_id = ? AND is_active = 1',
        [venue_id],
      );
      if (!venues.length) {
        await conn.rollback();
        return { data: { error: 'Gift shop not found' }, status: 400 };
      }
    } else {
      const [venues] = await conn.execute(
        'SELECT food_stand_id FROM FoodStand WHERE food_stand_id = ? AND is_active = 1',
        [venue_id],
      );
      if (!venues.length) {
        await conn.rollback();
        return { data: { error: 'Food stand not found' }, status: 400 };
      }
    }

    const priceMap = new Map(products.map((p) => [p.product_id, Number(p.product_price)]));
    const tier = await fetchCustomerMembershipTier(conn, session.customer_id);
    const rates = discountRatesForTier(tier);
    const discountFraction = venue_type === 'gift_shop' ? rates.gift_shop : rates.food_stand;

    let total = 0;
    for (const item of items) {
      const base = priceMap.get(item.product_id);
      const unit = applyDiscountFraction(base, discountFraction);
      total += unit * item.quantity;
    }
    total = Math.round(total * 100) / 100;

    const transactionTime = new Date().toISOString().slice(0, 19).replace('T', ' ');
    const gift_shop_id = venue_type === 'gift_shop' ? venue_id : null;
    const food_stand_id = venue_type === 'food_stand' ? venue_id : null;

    const [txResult] = await conn.execute(
      `INSERT INTO \`Transaction\` (customer_id, worker_id, gift_shop_id, food_stand_id, transaction_time, total_amount)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [session.customer_id, worker_id, gift_shop_id, food_stand_id, transactionTime, total],
    );
    const transaction_id = txResult.insertId;

    for (const item of items) {
      const base = priceMap.get(item.product_id);
      const unit = applyDiscountFraction(base, discountFraction);
      await conn.execute(
        'INSERT INTO TransactionItem (transaction_id, product_id, quantity, product_price) VALUES (?, ?, ?, ?)',
        [transaction_id, item.product_id, item.quantity, unit],
      );
    }

    await conn.commit();
    return { data: { success: true, transaction_id, total_amount: total }, status: 201 };
  } catch (err) {
    await conn.rollback();
    console.error('createTransaction:', err);
    return { data: { error: 'Failed to create transaction' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function fetchCustomerMembershipTier(conn, customerId) {
  const [rows] = await conn.execute(
    `SELECT membership_tier FROM CustomerMembership WHERE customer_id = ? ORDER BY start_date DESC, membership_id DESC LIMIT 1`,
    [customerId],
  );
  if (!rows.length) return null;
  return normalizeMembershipTier(rows[0].membership_tier);
}

async function getMembershipDiscounts(req) {
  const session = getSession(req);
  if (!session?.customer_id) {
    return { data: { error: 'Unauthorized' }, status: 401 };
  }

  const conn = await pool.getConnection();
  try {
    const tier = await fetchCustomerMembershipTier(conn, session.customer_id);
    const rates = discountRatesForTier(tier);
    return {
      data: {
        tier,
        discounts: {
          tickets: rates.tickets,
          gift_shop: rates.gift_shop,
          food_stand: rates.food_stand,
        },
      },
      status: 200,
    };
  } catch (err) {
    console.error('getMembershipDiscounts:', err);
    return { data: { error: 'Failed to load membership discounts' }, status: 500 };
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
       ORDER BY start_date DESC, membership_id DESC`,
      [session.customer_id],
    );

    const formatted = rows.map(r => ({ ...r, start_date: fmtDate(r.start_date) }));
    return { data: formatted, status: 200 };
  } catch (err) {
    console.error('listCustomerMembership:', err);
    return { data: { error: 'Failed to load membership' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function listCustomerTickets(req) {
  const session = getSession(req);
  if (!session?.customer_id) {
    return { data: { error: 'Unauthorized' }, status: 401 };
  }

  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT ticket_id, age, price, valid_days, description, visit_date, date_bought, date_expired
       FROM Ticket
       WHERE customer_id = ?
       ORDER BY ticket_id DESC`,
      [session.customer_id],
    );
    const formatted = (rows || []).map((r) => ({
      ...r,
      price: r.price != null ? Number(r.price) : null,
      visit_date: fmtDate(r.visit_date),
      date_bought: fmtDate(r.date_bought),
      date_expired: fmtDate(r.date_expired),
    }));
    return { data: formatted, status: 200 };
  } catch (err) {
    console.error('listCustomerTickets:', err);
    return { data: { error: 'Failed to load tickets' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function purchaseTickets(req) {
  const session = getSession(req);
  if (!session?.customer_id) {
    return { data: { error: 'Unauthorized' }, status: 401 };
  }

  let body;
  try {
    body = await readBody(req);
  } catch {
    return { data: { error: 'Invalid JSON' }, status: 400 };
  }

  const { items, visit_date: visitDateRaw } = body || {};
  if (!Array.isArray(items) || items.length === 0) {
    return { data: { error: 'items must be a non-empty array' }, status: 400 };
  }

  const visitDateStr = parseYmdDateString(visitDateRaw);
  if (!visitDateStr) {
    return { data: { error: 'visit_date is required (YYYY-MM-DD)' }, status: 400 };
  }
  if (visitDateStr < todayYmdLocal()) {
    return { data: { error: 'visit_date cannot be in the past' }, status: 400 };
  }

  const normalized = [];
  for (const it of items) {
    const tid = it?.ticket_type_id;
    const qty = it?.quantity;
    if (!tid || !Number.isFinite(Number(tid)) || Number(tid) <= 0) {
      return { data: { error: 'Each item needs a valid ticket_type_id' }, status: 400 };
    }
    if (!Number.isFinite(Number(qty)) || qty < 1 || qty > 99) {
      return { data: { error: 'Each item needs quantity between 1 and 99' }, status: 400 };
    }
    normalized.push({ ticket_type_id: Number(tid), quantity: Math.floor(Number(qty)) });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const typeIds = [...new Set(normalized.map((x) => x.ticket_type_id))];
    const ph = typeIds.map(() => '?').join(',');
    const [typeRows] = await conn.execute(
      `SELECT ticket_type_id, name, price, valid_days, description
       FROM ticket_type WHERE ticket_type_id IN (${ph}) AND is_active = 1`,
      typeIds,
    );
    const byId = new Map((typeRows || []).map((r) => [r.ticket_type_id, r]));
    if (byId.size !== typeIds.length) {
      await conn.rollback();
      return { data: { error: 'One or more ticket types not found' }, status: 404 };
    }

    const tier = await fetchCustomerMembershipTier(conn, session.customer_id);
    const ticketDiscount = discountRatesForTier(tier).tickets;

    let inserted = 0;
    for (const { ticket_type_id, quantity } of normalized) {
      const t = byId.get(ticket_type_id);
      const basePrice = t.price != null ? Number(t.price) : 0;
      const paidPrice = applyDiscountFraction(basePrice, ticketDiscount);
      const vdRaw = t.valid_days != null ? Number(t.valid_days) : 0;
      const vdForWindow = Number.isFinite(vdRaw) && vdRaw > 0 ? Math.floor(vdRaw) : 1;
      const expiryOffsetDays = vdForWindow - 1;
      for (let i = 0; i < quantity; i++) {
        await conn.execute(
          `INSERT INTO Ticket (customer_id, age, price, valid_days, description, visit_date, date_bought, date_expired)
           VALUES (?, ?, ?, ?, ?, ?, CURDATE(), DATE_ADD(?, INTERVAL ? DAY))`,
          [
            session.customer_id,
            t.name,
            paidPrice,
            t.valid_days != null ? Number(t.valid_days) : 0,
            t.description ?? null,
            visitDateStr,
            visitDateStr,
            expiryOffsetDays,
          ],
        );
        inserted += 1;
      }
    }

    await conn.commit();
    return { data: { success: true, tickets_created: inserted }, status: 201 };
  } catch (err) {
    await conn.rollback();
    console.error('purchaseTickets:', err);
    return { data: { error: 'Failed to purchase tickets' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function purchaseMembership(req) {
  const session = getSession(req);
  if (!session?.customer_id) {
    return { data: { error: 'Unauthorized' }, status: 401 };
  }

  let body;
  try {
    body = await readBody(req);
  } catch {
    return { data: { error: 'Invalid JSON' }, status: 400 };
  }

  const mid = body?.membership_type_id;
  if (!mid || !Number.isFinite(Number(mid)) || Number(mid) <= 0) {
    return { data: { error: 'membership_type_id is required' }, status: 400 };
  }

  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT membership_type_id, name, price, duration_months, benefits
       FROM membership_type WHERE membership_type_id = ? AND is_active = 1`,
      [Number(mid)],
    );
    if (!rows.length) {
      return { data: { error: 'Membership type not found' }, status: 404 };
    }

    const m = rows[0];
    const newCatalog = m.price != null ? Number(m.price) : 0;

    const [currentRows] = await conn.execute(
      `SELECT membership_tier, price
       FROM CustomerMembership
       WHERE customer_id = ?
       ORDER BY start_date DESC, membership_id DESC
       LIMIT 1`,
      [session.customer_id],
    );

    let amountToCharge = newCatalog;
    if (currentRows.length > 0) {
      const cur = currentRows[0];
      const [tierMatch] = await conn.execute(
        `SELECT price FROM membership_type WHERE name = ? AND is_active = 1`,
        [cur.membership_tier],
      );
      let currentCatalog;
      if (tierMatch.length > 0 && tierMatch[0].price != null) {
        currentCatalog = Number(tierMatch[0].price);
      } else {
        const cr = membershipTierRank(cur.membership_tier);
        const [allTypes] = await conn.execute(
          `SELECT name, price FROM membership_type WHERE is_active = 1`,
        );
        const ranked = (allTypes || []).filter((row) => {
          const r = membershipTierRank(row.name);
          return r > 0 && r <= cr;
        });
        if (ranked.length > 0) {
          currentCatalog = Math.max(
            ...ranked.map((row) => (row.price != null ? Number(row.price) : 0)),
          );
        } else {
          currentCatalog = Number(cur.price);
        }
      }
      if (newCatalog <= currentCatalog) {
        return {
          data: {
            error:
              'You already have this membership or a higher tier. You can only upgrade to a more expensive plan and pay the price difference.',
          },
          status: 400,
        };
      }
      amountToCharge = newCatalog - currentCatalog;
    }

    const priceInt = Math.round(amountToCharge);
    const startStr = fmtDate(new Date());

    await conn.execute(
      `INSERT INTO CustomerMembership (customer_id, age, price, membership_tier, start_date, benefits)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        session.customer_id,
        'Member',
        priceInt,
        m.name,
        startStr,
        m.benefits ?? null,
      ],
    );

    return { data: { success: true, amount_charged: priceInt }, status: 201 };
  } catch (err) {
    console.error('purchaseMembership:', err);
    return { data: { error: 'Failed to purchase membership' }, status: 500 };
  } finally {
    conn?.release();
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
    conn?.release();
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
    conn?.release();
  }
}

async function workerListAnimals(req) {
  const session = getSession(req);
  const conn = await pool.getConnection();
  try {
    const [wRows] = await conn.execute(
      'SELECT enclosure_id FROM Worker WHERE worker_id = ? AND is_active = 1',
      [session.worker_id],
    );
    const encId = wRows[0]?.enclosure_id;
    if (encId == null) {
      return { data: [], status: 200 };
    }
    const sql = `SELECT a.animal_id, a.name, a.common_name AS species_name, a.health_status,
              e.name AS enclosure_name
       FROM Animal a
       JOIN Enclosure e ON a.enclosure_id = e.enclosure_id
       WHERE a.is_active = 1 AND e.is_active = 1 AND a.enclosure_id = ?
       ORDER BY a.common_name, a.name`;
    const [rows] = await conn.execute(sql, [Number(encId)]);
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('workerListAnimals:', err);
    return { data: { error: 'Failed to list animals' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function workerReportSick(req) {
  const session = getSession(req);
  let body;
  try { body = await readBody(req); } catch {
    return { data: { error: 'Invalid JSON' }, status: 400 };
  }
  const { animal_id, notes } = body || {};
  if (!animal_id) return { data: { error: 'Missing required field: animal_id' }, status: 400 };
  const conn = await pool.getConnection();
  try {
    const [workerRows] = await conn.execute(
      'SELECT enclosure_id FROM Worker WHERE worker_id = ? AND is_active = 1',
      [session.worker_id],
    );
    if (!workerRows.length) {
      return { data: { error: 'Unauthorized' }, status: 401 };
    }
    const assignedEnc = workerRows[0].enclosure_id;
    if (assignedEnc == null) {
      return { data: { error: 'Not assigned to an enclosure' }, status: 403 };
    }

    const [animals] = await conn.execute(
      'SELECT animal_id, health_status, enclosure_id FROM Animal WHERE animal_id = ? AND is_active = 1',
      [Number(animal_id)],
    );
    if (!Array.isArray(animals) || animals.length === 0) {
      return { data: { error: 'Animal not found' }, status: 404 };
    }
    if (Number(animals[0].enclosure_id) !== Number(assignedEnc)) {
      return { data: { error: 'Not your enclosure' }, status: 403 };
    }
    const [existing] = await conn.execute(
      `SELECT sick_report_id FROM SickReport WHERE animal_id = ? AND worker_id = ? AND status = 'pending'`,
      [Number(animal_id), session.worker_id],
    );
    if (existing.length > 0) {
      return { data: { error: 'You already have a pending report for this animal' }, status: 409 };
    }
    const [r] = await conn.execute(
      'INSERT INTO SickReport (animal_id, worker_id, notes) VALUES (?, ?, ?)',
      [Number(animal_id), session.worker_id, notes ? String(notes).trim() : null],
    );
    // Trigger trg_sick_report_auto_status handles the health_status update automatically
    return { data: { success: true, sick_report_id: r.insertId }, status: 201 };
  } catch (err) {
    console.error('workerReportSick:', err);
    return { data: { error: 'Failed to submit sick report' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function listCustomerNotifications(req) {
  const session = getSession(req)
  if (!session?.customer_id) {
    return { data: { error: 'Unauthorized' }, status: 401 }
  }
  const conn = await pool.getConnection()
  try {
    const today = new Date().toISOString().slice(0, 10)
    const [rows] = await conn.execute(
      `SELECT notification_id, message, is_read, created_at
       FROM CustomerNotification
       WHERE customer_id = ?
       AND DATE(created_at) <= ?
       ORDER BY created_at DESC`,
      [session.customer_id, today]
    )
    return { data: rows, status: 200 }
  } catch (err) {
    console.error('listCustomerNotifications:', err)
    return { data: { error: 'Failed to load notifications' }, status: 500 }
  } finally {
    conn?.release()
  }
}

async function markCustomerNotificationRead(req, notificationId) {
  const session = getSession(req)
  if (!session?.customer_id) {
    return { data: { error: 'Unauthorized' }, status: 401 }
  }
  const conn = await pool.getConnection()
  try {
    const [r] = await conn.execute(
      'UPDATE CustomerNotification SET is_read = 1 WHERE notification_id = ? AND customer_id = ?',
      [notificationId, session.customer_id]
    )
    if (r.affectedRows === 0) return { data: { error: 'Notification not found' }, status: 404 }
    return { data: { success: true }, status: 200 }
  } catch (err) {
    console.error('markCustomerNotificationRead:', err)
    return { data: { error: 'Failed to update notification' }, status: 500 }
  } finally {
    conn?.release()
  }
}

async function workerListNotifications(req) {
  const session = getSession(req);
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT wn.notification_id, wn.message, wn.is_read, wn.created_at,
              a.name AS animal_name, a.common_name AS species_name, wn.animal_id
       FROM WorkerNotification wn
       JOIN Animal a ON wn.animal_id = a.animal_id
       WHERE wn.worker_id = ?
       ORDER BY wn.created_at DESC`,
      [session.worker_id],
    );
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('workerListNotifications:', err);
    return { data: { error: 'Failed to load notifications' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function workerMarkNotificationRead(req, notificationId) {
  const session = getSession(req);
  const conn = await pool.getConnection();
  try {
    const [r] = await conn.execute(
      'UPDATE WorkerNotification SET is_read = 1 WHERE notification_id = ? AND worker_id = ?',
      [notificationId, session.worker_id],
    );
    if (r.affectedRows === 0) return { data: { error: 'Notification not found' }, status: 404 };
    return { data: { success: true }, status: 200 };
  } catch (err) {
    console.error('workerMarkNotificationRead:', err);
    return { data: { error: 'Failed to update notification' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function workerGetAnimalVetRecords(req, animalId) {
  const session = getSession(req);
  const conn = await pool.getConnection();
  try {
    const [workerRows] = await conn.execute(
      'SELECT enclosure_id FROM Worker WHERE worker_id = ? AND is_active = 1',
      [session.worker_id],
    );
    if (!workerRows.length) {
      return { data: { error: 'Unauthorized' }, status: 401 };
    }
    const assignedEnc = workerRows[0].enclosure_id;
    if (assignedEnc == null) {
      return { data: { error: 'Not your enclosure' }, status: 403 };
    }

    const [animalRows] = await conn.execute(
      'SELECT animal_id, enclosure_id FROM Animal WHERE animal_id = ? AND is_active = 1',
      [animalId],
    );
    if (!animalRows.length) {
      return { data: { error: 'Animal not found' }, status: 404 };
    }
    if (Number(animalRows[0].enclosure_id) !== Number(assignedEnc)) {
      return { data: { error: 'Not your enclosure' }, status: 403 };
    }

    const [rows] = await conn.execute(
      `SELECT vr.vet_record_id, vr.visit_date, vr.diagnosis, vr.treatment, vr.notes, vr.cost,
              w.first_name, w.last_name
       FROM VetRecord vr
       LEFT JOIN Worker w ON vr.worker_id = w.worker_id AND w.is_active = 1
       JOIN Animal a ON a.animal_id = vr.animal_id
       WHERE vr.animal_id = ?
         AND a.is_active = 1
       ORDER BY vr.visit_date DESC`,
      [animalId],
    );
    return {
      data: rows.map(r => ({ ...r, visit_date: fmtDate(r.visit_date) })),
      status: 200,
    };
  } catch (err) {
    console.error('workerGetAnimalVetRecords:', err);
    return { data: { error: 'Failed to load vet records' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function handleWorker(req, url) {
  const forbidden = await requireWorker(req);
  if (forbidden) return forbidden;

  const path = url.pathname;
  const method = req.method;
  const notifReadMatch = path.match(/^\/api\/worker\/notifications\/(\d+)\/read$/);
  const animalVetRecordsMatch = path.match(/^\/api\/worker\/animals\/(\d+)\/vet-records$/);

  if (path === '/api/worker/animals' && method === 'GET') return workerListAnimals(req);
  if (animalVetRecordsMatch && method === 'GET')
    return workerGetAnimalVetRecords(req, Number(animalVetRecordsMatch[1]));
  if (path === '/api/worker/report-sick' && method === 'POST') return workerReportSick(req);
  if (path === '/api/worker/notifications' && method === 'GET') return workerListNotifications(req);
  if (notifReadMatch && method === 'PUT') return workerMarkNotificationRead(req, Number(notifReadMatch[1]));

  return { data: { error: 'Not found' }, status: 404 };
}

async function getEnclosure(req, enclosureId) {
  const session = getSession(req);
  const conn = await pool.getConnection();
  try {
    if (isPlainWorkerSession(session)) {
      const assignedEnc = await getWorkerAssignedEnclosureIdConn(conn, session.worker_id);
      if (assignedEnc == null || Number(enclosureId) !== assignedEnc) {
        return { data: { error: 'Enclosure not found' }, status: 404 };
      }
    }

    const [enclosureRows] = await conn.execute(
      `SELECT enclosure_id, name, enclosure_type, capacity, current_occupancy, location_zone, maintenance_cost
       FROM Enclosure
       WHERE enclosure_id = ? AND is_active = 1`,
      [enclosureId],
    );

    if (enclosureRows.length === 0) {
      return { data: { error: 'Enclosure not found' }, status: 404 };
    }

    const [animals] = await conn.execute(
      `SELECT a.animal_id, a.name, a.birth_date, a.sex, a.health_status, a.weight,
              a.common_name AS species_name, a.scientific_name
       FROM Animal a
       WHERE a.enclosure_id = ? AND a.is_active = 1
       ORDER BY a.common_name, a.name`,
      [enclosureId],
    );

    const [events] = await conn.execute(
      `SELECT event_id, name, description, event_datetime, duration_minutes
       FROM Event
       WHERE enclosure_id = ? AND is_active = 1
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
    conn?.release();
  }
}

async function listPublicEvents() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT ev.event_id, ev.name, ev.description, ev.event_datetime, ev.duration_minutes, ev.enclosure_id, e.name AS enclosure_name
       FROM Event ev
       JOIN Enclosure e ON e.enclosure_id = ev.enclosure_id
       WHERE ev.is_active = 1 AND e.is_active = 1
       ORDER BY ev.event_datetime ASC, ev.event_id ASC`,
    );
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('listPublicEvents:', err);
    return { data: { error: 'Failed to list events' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function getPublicEvent(eventId) {
  if (!Number.isFinite(eventId) || eventId <= 0) {
    return { data: { error: 'Invalid event id' }, status: 400 };
  }
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT ev.event_id, ev.name, ev.description, ev.event_datetime, ev.duration_minutes, ev.enclosure_id, e.name AS enclosure_name
       FROM Event ev
       JOIN Enclosure e ON e.enclosure_id = ev.enclosure_id
       WHERE ev.event_id = ? AND ev.is_active = 1 AND e.is_active = 1`,
      [eventId],
    );
    if (rows.length === 0) {
      return { data: { error: 'Event not found' }, status: 404 };
    }
    return { data: rows[0], status: 200 };
  } catch (err) {
    console.error('getPublicEvent:', err);
    return { data: { error: 'Failed to load event' }, status: 500 };
  } finally {
    conn?.release();
  }
}

function mapTicketTypeRow(r) {
  return {
    ticket_id: r.ticket_type_id,
    age_group: r.name,
    price: r.price,
    valid_days: r.valid_days,
    description: r.description,
  };
}

function mapPublicMembershipTypeRow(r) {
  return {
    membership_type_id: r.membership_type_id,
    name: r.name,
    price: r.price != null ? Number(r.price) : null,
    duration_months: r.duration_months,
    benefits: r.benefits,
  };
}

async function listPublicMembershipTypes() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT membership_type_id, name, price, duration_months, benefits
       FROM membership_type WHERE is_active = 1 ORDER BY price ASC, membership_type_id ASC`,
    );
    const data = (rows || []).map(mapPublicMembershipTypeRow);
    return { data, status: 200 };
  } catch (err) {
    console.error('listPublicMembershipTypes:', err);
    return { data: { error: 'Failed to load membership types' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function listPublicTickets() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT ticket_type_id, name, price, valid_days, description
       FROM ticket_type WHERE is_active = 1 ORDER BY name`,
    );
    const data = (rows || []).map(mapTicketTypeRow);
    return { data, status: 200 };
  } catch (err) {
    console.error('listPublicTickets:', err);
    return { data: { error: 'Failed to load tickets' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function getPublicTicket(ticketId) {
  if (!Number.isFinite(ticketId) || ticketId <= 0) {
    return { data: { error: 'Invalid ticket id' }, status: 400 };
  }
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT ticket_type_id, name, price, valid_days, description
       FROM ticket_type WHERE ticket_type_id = ? AND is_active = 1`,
      [ticketId],
    );
    if (rows.length === 0) {
      return { data: { error: 'Ticket not found' }, status: 404 };
    }
    return { data: mapTicketTypeRow(rows[0]), status: 200 };
  } catch (err) {
    console.error('getPublicTicket:', err);
    return { data: { error: 'Failed to load ticket' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function handleAdmin(req, url) {
  const forbidden = await requireAdmin(req);
  if (forbidden) return forbidden;

  const path = url.pathname;
  const method = req.method;
  const reportRowDetailsMatch = path.match(/^\/api\/admin\/reports\/([a-z0-9_-]+)\/row-details$/);
  const reportIdMatch = path.match(/^\/api\/admin\/reports\/([a-z0-9_-]+)$/);
  const animalsIdMatch = path.match(/^\/api\/admin\/animals\/(\d+)$/);
  const speciesIdMatch = path.match(/^\/api\/admin\/species\/(\d+)$/);
  const enclosuresIdMatch = path.match(/^\/api\/admin\/enclosures\/(\d+)$/);
  const eventsIdMatch = path.match(/^\/api\/admin\/events\/(\d+)$/);
  const ticketTypeIdMatch = path.match(/^\/api\/admin\/ticket-types\/(\d+)$/);
  const membershipTypeIdMatch = path.match(/^\/api\/admin\/membership-types\/(\d+)$/);
  const giftShopIdMatch = path.match(/^\/api\/admin\/gift-shops\/(\d+)$/);
  const foodStandIdMatch = path.match(/^\/api\/admin\/food-stands\/(\d+)$/);
  const workersIdMatch = path.match(/^\/api\/admin\/workers\/(\d+)$/);

  if (path === '/api/admin/reports' && method === 'GET')
    return await adminListReports();
  if (reportRowDetailsMatch && method === 'POST')
    return await adminGetReportRowDetails(req, reportRowDetailsMatch[1]);
  if (reportIdMatch && method === 'GET')
    return await adminGetReport(reportIdMatch[1], url);

  if (path === '/api/admin/species' && method === 'GET')
    return await adminListSpecies();
  if (path === '/api/admin/species' && method === 'POST')
    return await adminCreateSpecies(req);
  if (speciesIdMatch && method === 'PUT')
    return await adminUpdateSpecies(req, Number(speciesIdMatch[1]));
  if (speciesIdMatch && method === 'DELETE')
    return await adminDeleteSpecies(Number(speciesIdMatch[1]));
  if (path === '/api/admin/enclosures' && method === 'GET')
    return await adminListEnclosures();
  if (path === '/api/admin/enclosures' && method === 'POST')
    return await adminCreateEnclosure(req);
  if (enclosuresIdMatch && method === 'PUT')
    return await adminUpdateEnclosure(req, Number(enclosuresIdMatch[1]));
  if (enclosuresIdMatch && method === 'DELETE')
    return await adminDeleteEnclosure(Number(enclosuresIdMatch[1]));
  if (path === '/api/admin/ticket-types' && method === 'POST')
    return await adminCreateTicketType(req);
  if (path === '/api/admin/ticket-types' && method === 'GET')
    return await adminListTicketTypes();
  if (ticketTypeIdMatch && method === 'PUT')
    return await adminUpdateTicketType(req, Number(ticketTypeIdMatch[1]));
  if (ticketTypeIdMatch && method === 'DELETE')
    return await adminDeleteTicketType(Number(ticketTypeIdMatch[1]));
  if (path === '/api/admin/membership-types' && method === 'POST')
    return await adminCreateMembershipType(req);
  if (path === '/api/admin/membership-types' && method === 'GET')
    return await adminListMembershipTypes();
  if (membershipTypeIdMatch && method === 'PUT')
    return await adminUpdateMembershipType(req, Number(membershipTypeIdMatch[1]));
  if (membershipTypeIdMatch && method === 'DELETE')
    return await adminDeleteMembershipType(Number(membershipTypeIdMatch[1]));
  if (path === '/api/admin/animals' && method === 'POST')
    return await adminCreateAnimal(req);
  if (path === '/api/admin/animals' && method === 'GET')
    return await adminListAnimals();
  if (animalsIdMatch && method === 'PUT')
    return await adminUpdateAnimal(req, Number(animalsIdMatch[1]));
  if (animalsIdMatch && method === 'DELETE')
    return await adminDeleteAnimal(Number(animalsIdMatch[1]));
  if (path === '/api/admin/events' && method === 'POST')
    return await adminCreateEvent(req);
  if (path === '/api/admin/events' && method === 'GET')
    return await adminListEvents();
  if (eventsIdMatch && method === 'PUT')
    return await adminUpdateEvent(req, Number(eventsIdMatch[1]));
  if (eventsIdMatch && method === 'DELETE')
    return await adminDeleteEvent(Number(eventsIdMatch[1]));
  if (path === '/api/admin/gift-shops' && method === 'POST')
    return await adminCreateGiftShop(req);
  if (path === '/api/admin/gift-shops' && method === 'GET')
    return await adminListGiftShops();
  if (giftShopIdMatch && method === 'PUT')
    return await adminUpdateGiftShop(req, Number(giftShopIdMatch[1]));
  if (giftShopIdMatch && method === 'DELETE')
    return await adminDeleteGiftShop(Number(giftShopIdMatch[1]));
  if (path === '/api/admin/food-stands' && method === 'POST')
    return await adminCreateFoodStand(req);
  if (path === '/api/admin/food-stands' && method === 'GET')
    return await adminListFoodStands();
  if (foodStandIdMatch && method === 'PUT')
    return await adminUpdateFoodStand(req, Number(foodStandIdMatch[1]));
  if (foodStandIdMatch && method === 'DELETE')
    return await adminDeleteFoodStand(Number(foodStandIdMatch[1]));
  if (path === '/api/admin/workers' && method === 'POST')
    return await adminCreateWorker(req);
  if (path === '/api/admin/workers' && method === 'GET')
    return await adminListWorkers();
  if (workersIdMatch && method === 'PUT')
    return await adminUpdateWorker(req, Number(workersIdMatch[1]));
  if (workersIdMatch && method === 'DELETE')
    return await adminDeleteWorker(Number(workersIdMatch[1]));

  return { data: { error: 'Not found' }, status: 404 };
}

const ADMIN_REPORTS = [
  {
    id: 'animal_health_summary',
    label: 'Animal health summary',
    description: 'Latest vet visit + total vet spend per animal.',
    view: 'v_animal_health_summary',
  },
  {
    id: 'revenue_breakdown_by_venue',
    label: 'Revenue breakdown by venue',
    description: 'Total revenue per venue + top product by quantity sold.',
    view: 'v_revenue_breakdown_by_venue',
  },
  {
    id: 'worker_workload',
    label: 'Worker workload',
    description: 'Counts of feeding schedules, vet records, and events per worker.',
    view: 'v_worker_workload',
  },
  {
    id: 'financial_summary',
    label: 'Financial summary',
    description: 'Earned revenue vs expenses by category with optional date range.',
  },
];

async function adminListReports() {
  return {
    data: ADMIN_REPORTS.map(({ id, label, description }) => ({ id, label, description })),
    status: 200,
  };
}

/** Column order when a report returns zero rows (must match view SELECT lists). */
const REPORT_COLUMNS = {
  animal_health_summary: [
    'animal_id',
    'animal_name',
    'species',
    'enclosure_name',
    'health_status',
    'latest_visit_date',
    'latest_diagnosis',
    'latest_treatment',
    'total_vet_spend',
  ],
  revenue_breakdown_by_venue: [
    'venue_type',
    'venue_id',
    'venue_name',
    'total_revenue',
    'top_product_id',
    'top_product_name',
    'top_product_qty',
    'top_product_revenue',
  ],
  worker_workload: [
    'worker_id',
    'worker_name',
    'role',
    'enclosure_name',
    'feeding_schedule_count',
    'vet_record_count',
    'events_count',
    'total_responsibilities',
  ],
  financial_summary: [
    'flow_type',
    'source_type',
    'category',
    'record_count',
    'total_amount',
  ],
};

function isValidDateFormat(s) {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
}

/** Rejects impossible calendar dates (e.g. 2025-02-30) so MySQL never throws. */
function isCalendarDateString(s) {
  if (!isValidDateFormat(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

async function adminGetReport(reportId, url) {
  const def = ADMIN_REPORTS.find((r) => r.id === reportId);
  if (!def) return { data: { error: 'Unknown report' }, status: 404 };

  const rawFrom = url?.searchParams?.get('from') ?? null;
  const rawTo = url?.searchParams?.get('to') ?? null;
  const hasFromParam = rawFrom != null && String(rawFrom).trim() !== '';
  const hasToParam = rawTo != null && String(rawTo).trim() !== '';

  const fromDate =
    hasFromParam && isValidDateFormat(rawFrom) && isCalendarDateString(rawFrom) ? rawFrom : null;
  const toDate = hasToParam && isValidDateFormat(rawTo) && isCalendarDateString(rawTo) ? rawTo : null;

  const rawVenueType = url?.searchParams?.get('venue_type') ?? null;
  const venueType = ['GiftShop', 'FoodStand'].includes(rawVenueType) ? rawVenueType : null;

  const emptyReportPayload = () => ({
    data: {
      report: { id: def.id, label: def.label },
      columns: REPORT_COLUMNS[def.id] ?? [],
      rows: [],
    },
    status: 200,
  });

  if ((def.id === 'revenue_breakdown_by_venue' || def.id === 'financial_summary') && (hasFromParam || hasToParam)) {
    if (hasFromParam && (!isValidDateFormat(rawFrom) || !isCalendarDateString(rawFrom))) {
      return emptyReportPayload();
    }
    if (hasToParam && (!isValidDateFormat(rawTo) || !isCalendarDateString(rawTo))) {
      return emptyReportPayload();
    }
    if (fromDate && toDate && fromDate > toDate) {
      return emptyReportPayload();
    }
  }

  const conn = await pool.getConnection();
  try {
    let queryStr;
    let queryParams = [];

    if (def.id === 'revenue_breakdown_by_venue' && (fromDate || toDate || venueType)) {
      const dateClauses = [];
      if (fromDate) { dateClauses.push('DATE(t.transaction_time) >= ?'); queryParams.push(fromDate); }
      if (toDate)   { dateClauses.push('DATE(t.transaction_time) <= ?'); queryParams.push(toDate); }
      const dateWhere = dateClauses.length ? ' AND ' + dateClauses.join(' AND ') : '';

      const venueTypeWhere = venueType === 'GiftShop'
        ? ' AND t.gift_shop_id IS NOT NULL'
        : venueType === 'FoodStand'
        ? ' AND t.food_stand_id IS NOT NULL'
        : '';

      queryStr = `
        WITH sales AS (
          SELECT
            CASE WHEN t.gift_shop_id IS NOT NULL THEN 'GiftShop'
                 WHEN t.food_stand_id IS NOT NULL THEN 'FoodStand'
                 ELSE 'Unknown' END AS venue_type,
            COALESCE(t.gift_shop_id, t.food_stand_id) AS venue_id,
            COALESCE(gs.name, fs.name) AS venue_name,
            ti.product_id,
            SUM(ti.quantity) AS qty_sold,
            SUM(ti.quantity * ti.product_price) AS product_revenue
          FROM \`Transaction\` t
          JOIN TransactionItem ti ON ti.transaction_id = t.transaction_id
          LEFT JOIN GiftShop gs ON gs.gift_shop_id = t.gift_shop_id AND gs.is_active = 1
          LEFT JOIN FoodStand fs ON fs.food_stand_id = t.food_stand_id AND fs.is_active = 1
          WHERE (t.gift_shop_id IS NOT NULL OR t.food_stand_id IS NOT NULL)
            AND (
              (t.gift_shop_id IS NOT NULL AND gs.gift_shop_id IS NOT NULL)
              OR (t.food_stand_id IS NOT NULL AND fs.food_stand_id IS NOT NULL)
            )
            ${dateWhere}${venueTypeWhere}
          GROUP BY
            CASE WHEN t.gift_shop_id IS NOT NULL THEN 'GiftShop'
                 WHEN t.food_stand_id IS NOT NULL THEN 'FoodStand'
                 ELSE 'Unknown' END,
            COALESCE(t.gift_shop_id, t.food_stand_id),
            COALESCE(gs.name, fs.name),
            ti.product_id
        ),
        totals AS (
          SELECT venue_type, venue_id, venue_name, SUM(product_revenue) AS total_revenue
          FROM sales GROUP BY venue_type, venue_id, venue_name
        ),
        ranked AS (
          SELECT s.*, RANK() OVER (PARTITION BY s.venue_type, s.venue_id ORDER BY s.qty_sold DESC) AS rnk
          FROM sales s
        )
        SELECT t.venue_type, t.venue_id, t.venue_name, t.total_revenue,
               r.product_id AS top_product_id, p.name AS top_product_name,
               r.qty_sold AS top_product_qty, r.product_revenue AS top_product_revenue
        FROM totals t
        JOIN ranked r ON r.venue_type = t.venue_type AND r.venue_id = t.venue_id
                      AND r.venue_name = t.venue_name AND r.rnk = 1
        LEFT JOIN Product p ON p.product_id = r.product_id
        LIMIT 500
      `;
    } else if (def.id === 'financial_summary') {
      const txDate = [];
      const memDate = [];
      const vetDate = [];
      if (fromDate) {
        txDate.push('DATE(t.transaction_time) >= ?');  queryParams.push(fromDate);
        memDate.push('start_date >= ?');               queryParams.push(fromDate);
        vetDate.push('visit_date >= ?');               queryParams.push(fromDate);
      }
      if (toDate) {
        txDate.push('DATE(t.transaction_time) <= ?');  queryParams.push(toDate);
        memDate.push('start_date <= ?');               queryParams.push(toDate);
        vetDate.push('visit_date <= ?');               queryParams.push(toDate);
      }
      const txWhere  = txDate.length  ? ' AND ' + txDate.join(' AND ')  : '';
      const memWhere = memDate.length ? ' AND ' + memDate.join(' AND ') : '';
      const vetWhere = vetDate.length ? ' AND ' + vetDate.join(' AND ') : '';

      queryStr = `
        WITH transactions_earned AS (
          SELECT
            'earned' AS flow_type,
            CASE WHEN t.gift_shop_id IS NOT NULL THEN 'GiftShop' ELSE 'FoodStand' END AS source_type,
            'Store Sales' AS category,
            COUNT(DISTINCT t.transaction_id) AS record_count,
            SUM(t.total_amount) AS total_amount
          FROM \`Transaction\` t
          WHERE (t.gift_shop_id IS NOT NULL OR t.food_stand_id IS NOT NULL)${txWhere}
          GROUP BY CASE WHEN t.gift_shop_id IS NOT NULL THEN 'GiftShop' ELSE 'FoodStand' END
        ),
        memberships_earned AS (
          SELECT
            'earned' AS flow_type,
            'Memberships' AS source_type,
            'Membership Sales' AS category,
            COUNT(*) AS record_count,
            SUM(price) AS total_amount
          FROM CustomerMembership
          WHERE 1=1${memWhere}
        ),
        tickets_earned AS (
          SELECT
            'earned' AS flow_type,
            'Tickets' AS source_type,
            'Admission Tickets' AS category,
            COUNT(*) AS record_count,
            SUM(price) AS total_amount
          FROM Ticket
        ),
        vet_expenses AS (
          SELECT
            'expense' AS flow_type,
            'VetCosts' AS source_type,
            'Veterinary Care' AS category,
            COUNT(*) AS record_count,
            SUM(COALESCE(cost, 0)) AS total_amount
          FROM VetRecord
          WHERE 1=1${vetWhere}
        )
        SELECT * FROM transactions_earned
        UNION ALL SELECT * FROM memberships_earned
        UNION ALL SELECT * FROM tickets_earned
        UNION ALL SELECT * FROM vet_expenses
        LIMIT 500
      `;
    } else {
      queryStr = `SELECT * FROM ${def.view} LIMIT 500`;
    }

    const [rows] = await conn.execute(queryStr, queryParams);
    let columns =
      Array.isArray(rows) && rows.length > 0 && rows[0] && typeof rows[0] === 'object'
        ? Object.keys(rows[0])
        : [];
    if (Array.isArray(rows) && rows.length === 0 && REPORT_COLUMNS[def.id]) {
      columns = REPORT_COLUMNS[def.id];
    }
    return { data: { report: { id: def.id, label: def.label }, columns, rows }, status: 200 };
  } catch (err) {
    console.error('adminGetReport:', err);
    return { data: { error: 'Failed to load report' }, status: 500 };
  } finally {
    conn?.release();
  }
}

const REPORT_ROW_DETAILS_LIMIT = 150;
const REPORT_TX_LINE_ITEMS_LIMIT = 200;

function parseReportRowContext(body) {
  const ctx = body?.context ?? {};
  const rawFrom = ctx.from ?? null;
  const rawTo = ctx.to ?? null;
  const hasFromParam = rawFrom != null && String(rawFrom).trim() !== '';
  const hasToParam = rawTo != null && String(rawTo).trim() !== '';
  const fromDate =
    hasFromParam && isValidDateFormat(rawFrom) && isCalendarDateString(rawFrom) ? rawFrom : null;
  const toDate = hasToParam && isValidDateFormat(rawTo) && isCalendarDateString(rawTo) ? rawTo : null;
  const rawVenueType = ctx.venue_type ?? null;
  const venueType = ['GiftShop', 'FoodStand'].includes(rawVenueType) ? rawVenueType : null;
  return { fromDate, toDate, venueType };
}

function fmtDateTimeVal(d) {
  if (!d) return null;
  if (d instanceof Date) return d.toISOString().slice(0, 19).replace('T', ' ');
  const s = String(d);
  const m = s.match(/(\d{4}-\d{2}-\d{2})[T\s](\d{2}:\d{2}:\d{2})/);
  if (m) return `${m[1]} ${m[2]}`;
  return s;
}

async function adminGetReportRowDetails(req, reportId) {
  const def = ADMIN_REPORTS.find((r) => r.id === reportId);
  if (!def) return { data: { error: 'Unknown report' }, status: 404 };

  const body = await readJsonBody(req);
  if (!body || typeof body !== 'object') {
    return { data: { error: 'Invalid JSON' }, status: 400 };
  }
  const row = body.row;
  if (!row || typeof row !== 'object') {
    return { data: { error: 'Missing row' }, status: 400 };
  }

  const { fromDate, toDate, venueType: ctxVenueType } = parseReportRowContext(body);
  if (fromDate && toDate && fromDate > toDate) {
    return { data: { error: 'Invalid date range' }, status: 400 };
  }

  const conn = await pool.getConnection();
  try {
    let provenance = { title: def.label, viewOrQuery: '', description: '' };
    const sections = [];

    if (reportId === 'animal_health_summary') {
      const animalId = Number(row.animal_id);
      if (!Number.isFinite(animalId) || animalId <= 0) {
        return { data: { error: 'Invalid animal_id' }, status: 400 };
      }
      provenance = {
        title: 'Animal health summary',
        viewOrQuery: 'v_animal_health_summary',
        description:
          'Each row combines Animal (identity and health_status), Enclosure (name), the latest VetRecord per animal (diagnosis, treatment, visit_date), and SUM(cost) from all VetRecord rows for total vet spend.',
      };

      const [animals] = await conn.execute(
        `SELECT a.animal_id, a.name AS animal_name, a.common_name AS species, e.name AS enclosure_name, a.health_status
         FROM Animal a
         JOIN Enclosure e ON e.enclosure_id = a.enclosure_id
         WHERE a.animal_id = ? AND a.is_active = 1`,
        [animalId],
      );

      const [vetRows] = await conn.execute(
        `SELECT vr.vet_record_id, vr.worker_id,
                CONCAT(w.first_name, ' ', w.last_name) AS vet_worker_name,
                vr.visit_date, vr.diagnosis, vr.treatment, vr.notes, vr.cost, vr.isUnderTreatment
         FROM VetRecord vr
         JOIN Worker w ON w.worker_id = vr.worker_id
         WHERE vr.animal_id = ?
         ORDER BY vr.visit_date DESC, vr.vet_record_id DESC
         LIMIT ${REPORT_ROW_DETAILS_LIMIT}`,
        [animalId],
      );

      sections.push({
        id: 'animal_snapshot',
        title: 'Animal and enclosure (tables: Animal, Enclosure)',
        columns: ['animal_id', 'animal_name', 'species', 'enclosure_name', 'health_status'],
        rows: (animals || []).map((r) => ({
          ...r,
          health_status: r.health_status ?? '',
        })),
        truncated: false,
      });
      sections.push({
        id: 'vet_visits',
        title: `All vet visits (table: VetRecord; join: Worker) — up to ${REPORT_ROW_DETAILS_LIMIT} rows`,
        columns: [
          'vet_record_id',
          'worker_id',
          'vet_worker_name',
          'visit_date',
          'diagnosis',
          'treatment',
          'notes',
          'cost',
          'isUnderTreatment',
        ],
        rows: (vetRows || []).map((r) => ({
          ...r,
          visit_date: fmtDate(r.visit_date),
          cost: r.cost != null ? Number(r.cost) : null,
        })),
        truncated: vetRows.length >= REPORT_ROW_DETAILS_LIMIT,
      });
    } else if (reportId === 'revenue_breakdown_by_venue') {
      const vtype = String(row.venue_type ?? '');
      const vid = Number(row.venue_id);
      if (!['GiftShop', 'FoodStand'].includes(vtype) || !Number.isFinite(vid) || vid <= 0) {
        return { data: { error: 'Invalid venue row' }, status: 400 };
      }

      provenance = {
        title: 'Revenue breakdown by venue',
        viewOrQuery: fromDate || toDate || ctxVenueType ? 'Filtered query (same CTE logic as v_revenue_breakdown_by_venue)' : 'v_revenue_breakdown_by_venue',
        description:
          'Venue totals and top product come from Transaction joined to TransactionItem (line-level quantity × product_price), GiftShop or FoodStand for venue name, and Product for product names. Filters on transaction date and venue type apply here as in the main report.',
      };

      const dateClauses = [];
      const queryParams = [];
      const venuePredicate =
        vtype === 'GiftShop'
          ? 't.gift_shop_id = ? AND gs.gift_shop_id IS NOT NULL'
          : 't.food_stand_id = ? AND fs.food_stand_id IS NOT NULL';
      queryParams.push(vid);
      if (fromDate) {
        dateClauses.push('DATE(t.transaction_time) >= ?');
        queryParams.push(fromDate);
      }
      if (toDate) {
        dateClauses.push('DATE(t.transaction_time) <= ?');
        queryParams.push(toDate);
      }
      const dateWhere = dateClauses.length ? ' AND ' + dateClauses.join(' AND ') : '';
      const venueTypeWhere =
        ctxVenueType === 'GiftShop'
          ? ' AND t.gift_shop_id IS NOT NULL'
          : ctxVenueType === 'FoodStand'
            ? ' AND t.food_stand_id IS NOT NULL'
            : '';

      const productSql = `
        SELECT p.product_id, p.name AS product_name,
               SUM(ti.quantity) AS qty_sold,
               SUM(ti.quantity * ti.product_price) AS product_revenue
        FROM \`Transaction\` t
        JOIN TransactionItem ti ON ti.transaction_id = t.transaction_id
        LEFT JOIN Product p ON p.product_id = ti.product_id
        LEFT JOIN GiftShop gs ON gs.gift_shop_id = t.gift_shop_id AND gs.is_active = 1
        LEFT JOIN FoodStand fs ON fs.food_stand_id = t.food_stand_id AND fs.is_active = 1
        WHERE (t.gift_shop_id IS NOT NULL OR t.food_stand_id IS NOT NULL)
          AND (${venuePredicate})
          ${dateWhere}${venueTypeWhere}
        GROUP BY p.product_id, p.name
        ORDER BY product_revenue DESC
        LIMIT ${REPORT_ROW_DETAILS_LIMIT}
      `;

      const [productRows] = await conn.execute(productSql, queryParams);

      const txParams = [...queryParams];
      const txSql = `
        SELECT t.transaction_id, t.transaction_time, t.total_amount, t.customer_id, t.worker_id
        FROM \`Transaction\` t
        LEFT JOIN GiftShop gs ON gs.gift_shop_id = t.gift_shop_id AND gs.is_active = 1
        LEFT JOIN FoodStand fs ON fs.food_stand_id = t.food_stand_id AND fs.is_active = 1
        WHERE (t.gift_shop_id IS NOT NULL OR t.food_stand_id IS NOT NULL)
          AND (${venuePredicate})
          ${dateWhere}${venueTypeWhere}
        ORDER BY t.transaction_time DESC
        LIMIT ${REPORT_ROW_DETAILS_LIMIT}
      `;
      const [txRows] = await conn.execute(txSql, txParams);

      const txIds = (txRows || []).map((r) => r.transaction_id).filter(Boolean);
      let lineRows = [];
      if (txIds.length > 0) {
        const placeholders = txIds.map(() => '?').join(',');
        const [lines] = await conn.execute(
          `SELECT ti.transaction_id, ti.product_id, p.name AS product_name, ti.quantity, ti.product_price,
                  (ti.quantity * ti.product_price) AS line_revenue
           FROM TransactionItem ti
           JOIN Product p ON p.product_id = ti.product_id
           WHERE ti.transaction_id IN (${placeholders})
           ORDER BY ti.transaction_id ASC, ti.transaction_item_id ASC
           LIMIT ${REPORT_TX_LINE_ITEMS_LIMIT}`,
          txIds,
        );
        lineRows = lines || [];
      }

      sections.push({
        id: 'product_mix',
        title: `Sales by product (Transaction × TransactionItem → Product) — up to ${REPORT_ROW_DETAILS_LIMIT} products`,
        columns: ['product_id', 'product_name', 'qty_sold', 'product_revenue'],
        rows: (productRows || []).map((r) => ({
          ...r,
          qty_sold: r.qty_sold != null ? Number(r.qty_sold) : null,
          product_revenue: r.product_revenue != null ? Number(r.product_revenue) : null,
        })),
        truncated: productRows.length >= REPORT_ROW_DETAILS_LIMIT,
      });
      sections.push({
        id: 'transactions',
        title: `Transactions for this venue (table: Transaction) — up to ${REPORT_ROW_DETAILS_LIMIT} rows`,
        columns: ['transaction_id', 'transaction_time', 'total_amount', 'customer_id', 'worker_id'],
        rows: (txRows || []).map((r) => ({
          ...r,
          transaction_time: fmtDateTimeVal(r.transaction_time),
          total_amount: r.total_amount != null ? Number(r.total_amount) : null,
        })),
        truncated: txRows.length >= REPORT_ROW_DETAILS_LIMIT,
      });
      sections.push({
        id: 'line_items',
        title: `Line items for listed transactions (TransactionItem) — up to ${REPORT_TX_LINE_ITEMS_LIMIT} rows`,
        columns: ['transaction_id', 'product_id', 'product_name', 'quantity', 'product_price', 'line_revenue'],
        rows: lineRows.map((r) => ({
          ...r,
          quantity: r.quantity != null ? Number(r.quantity) : null,
          product_price: r.product_price != null ? Number(r.product_price) : null,
          line_revenue: r.line_revenue != null ? Number(r.line_revenue) : null,
        })),
        truncated: lineRows.length >= REPORT_TX_LINE_ITEMS_LIMIT,
      });
    } else if (reportId === 'worker_workload') {
      const workerId = Number(row.worker_id);
      if (!Number.isFinite(workerId) || workerId <= 0) {
        return { data: { error: 'Invalid worker_id' }, status: 400 };
      }

      provenance = {
        title: 'Worker workload',
        viewOrQuery: 'v_worker_workload',
        description:
          'Counts come from FeedingSchedule and VetRecord grouped by worker_id, and from Event rows linked to the worker’s assigned Enclosure (Worker.enclosure_id = Event.enclosure_id).',
      };

      const [[wrow]] = await conn.execute(
        `SELECT w.worker_id, w.enclosure_id, CONCAT(w.first_name, ' ', w.last_name) AS worker_name, w.role,
                e.name AS enclosure_name
         FROM Worker w
         LEFT JOIN Enclosure e ON e.enclosure_id = w.enclosure_id
         WHERE w.worker_id = ? AND w.is_active = 1`,
        [workerId],
      );

      sections.push({
        id: 'worker_snapshot',
        title: 'Worker (table: Worker; join: Enclosure)',
        columns: ['worker_id', 'worker_name', 'role', 'enclosure_id', 'enclosure_name'],
        rows: wrow ? [wrow] : [],
        truncated: false,
      });

      const [feedRows] = await conn.execute(
        `SELECT fs.feeding_schedule_id, fs.animal_id, a.name AS animal_name, fs.feeding_time, fs.food_type,
                fs.quantity, fs.frequency
         FROM FeedingSchedule fs
         JOIN Animal a ON a.animal_id = fs.animal_id
         WHERE fs.worker_id = ?
         ORDER BY fs.feeding_time ASC, fs.feeding_schedule_id ASC
         LIMIT ${REPORT_ROW_DETAILS_LIMIT}`,
        [workerId],
      );

      const [vetRows] = await conn.execute(
        `SELECT vr.vet_record_id, vr.animal_id, a.name AS animal_name, vr.visit_date, vr.diagnosis, vr.treatment, vr.cost
         FROM VetRecord vr
         JOIN Animal a ON a.animal_id = vr.animal_id
         WHERE vr.worker_id = ?
         ORDER BY vr.visit_date DESC, vr.vet_record_id DESC
         LIMIT ${REPORT_ROW_DETAILS_LIMIT}`,
        [workerId],
      );

      let eventRows = [];
      if (wrow?.enclosure_id != null) {
        const [ev] = await conn.execute(
          `SELECT ev.event_id, ev.name, ev.event_datetime, ev.duration_minutes, ev.enclosure_id
           FROM Event ev
           WHERE ev.enclosure_id = ? AND ev.is_active = 1
           ORDER BY ev.event_datetime DESC
           LIMIT ${REPORT_ROW_DETAILS_LIMIT}`,
          [wrow.enclosure_id],
        );
        eventRows = ev || [];
      }

      sections.push({
        id: 'feeding_schedules',
        title: `Feeding schedules (table: FeedingSchedule) — up to ${REPORT_ROW_DETAILS_LIMIT} rows`,
        columns: ['feeding_schedule_id', 'animal_id', 'animal_name', 'feeding_time', 'food_type', 'quantity', 'frequency'],
        rows: (feedRows || []).map((r) => ({
          ...r,
          quantity: r.quantity != null ? Number(r.quantity) : null,
        })),
        truncated: feedRows.length >= REPORT_ROW_DETAILS_LIMIT,
      });
      sections.push({
        id: 'vet_by_worker',
        title: `Vet records filed by this worker (table: VetRecord) — up to ${REPORT_ROW_DETAILS_LIMIT} rows`,
        columns: ['vet_record_id', 'animal_id', 'animal_name', 'visit_date', 'diagnosis', 'treatment', 'cost'],
        rows: (vetRows || []).map((r) => ({
          ...r,
          visit_date: fmtDate(r.visit_date),
          cost: r.cost != null ? Number(r.cost) : null,
        })),
        truncated: vetRows.length >= REPORT_ROW_DETAILS_LIMIT,
      });
      sections.push({
        id: 'events_at_enclosure',
        title: `Events at assigned enclosure (table: Event) — up to ${REPORT_ROW_DETAILS_LIMIT} rows`,
        columns: ['event_id', 'name', 'event_datetime', 'duration_minutes', 'enclosure_id'],
        rows: eventRows.map((r) => ({
          ...r,
          event_datetime: fmtDateTimeVal(r.event_datetime),
        })),
        truncated: eventRows.length >= REPORT_ROW_DETAILS_LIMIT,
      });
    } else if (reportId === 'financial_summary') {
      const category = String(row.category ?? '').trim();
      const sourceType = String(row.source_type ?? '').trim();
      const srcNorm = sourceType.replace(/\s+/g, '');
      const rcNum = Number(row.record_count);
      const financialDetailLimit =
        Number.isFinite(rcNum) && rcNum > 0
          ? Math.min(5000, Math.max(rcNum, REPORT_ROW_DETAILS_LIMIT))
          : REPORT_ROW_DETAILS_LIMIT;
      const lineItemsCap = Math.min(15000, Math.max(REPORT_TX_LINE_ITEMS_LIMIT, financialDetailLimit * 40));

      provenance = {
        title: 'Financial summary',
        viewOrQuery: 'adminGetReport financial_summary UNION (Transaction, CustomerMembership, Ticket, VetRecord)',
        description:
          'Earned revenue rows aggregate Transaction (store sales by venue type), CustomerMembership (membership sales), and Ticket (admission). Expense rows aggregate VetRecord costs. Date filters apply to transactions (transaction_time), memberships (start_date), and vet visits (visit_date); ticket sales are not filtered by date in the summary query.',
      };

      const txDate = [];
      const memDate = [];
      const vetDate = [];
      const ticketDate = [];
      const txParams = [];
      const memParams = [];
      const vetParams = [];
      const ticketParams = [];

      if (fromDate) {
        txDate.push('DATE(t.transaction_time) >= ?');
        txParams.push(fromDate);
        memDate.push('cm.start_date >= ?');
        memParams.push(fromDate);
        vetDate.push('vr.visit_date >= ?');
        vetParams.push(fromDate);
        ticketDate.push('tk.date_bought >= ?');
        ticketParams.push(fromDate);
      }
      if (toDate) {
        txDate.push('DATE(t.transaction_time) <= ?');
        txParams.push(toDate);
        memDate.push('cm.start_date <= ?');
        memParams.push(toDate);
        vetDate.push('vr.visit_date <= ?');
        vetParams.push(toDate);
        ticketDate.push('tk.date_bought <= ?');
        ticketParams.push(toDate);
      }
      const txWhere = txDate.length ? ' AND ' + txDate.join(' AND ') : '';
      const memWhere = memDate.length ? ' AND ' + memDate.join(' AND ') : '';
      const vetWhere = vetDate.length ? ' AND ' + vetDate.join(' AND ') : '';
      const ticketWhere = ticketDate.length ? ' AND ' + ticketDate.join(' AND ') : '';

      const isGiftShopSource = sourceType === 'GiftShop' || srcNorm.toLowerCase() === 'giftshop';
      const isFoodStandSource = sourceType === 'FoodStand' || srcNorm.toLowerCase() === 'foodstand';
      const isStoreSalesRow =
        (category.toLowerCase() === 'store sales' && (isGiftShopSource || isFoodStandSource)) ||
        (isGiftShopSource || isFoodStandSource);

      if (isStoreSalesRow) {
        const isGift = isGiftShopSource;
        const venueCond = isGift ? 't.gift_shop_id IS NOT NULL' : 't.food_stand_id IS NOT NULL';
        const venueLabel = isGift ? 'GiftShop' : 'FoodStand';
        const storeBaseWhere = `(t.gift_shop_id IS NOT NULL OR t.food_stand_id IS NOT NULL) AND ${venueCond}${txWhere}`;

        const [productMixRows] = await conn.execute(
          `SELECT p.product_id, p.name AS product_name, p.category AS product_category,
                  SUM(ti.quantity) AS qty_sold,
                  SUM(ti.quantity * ti.product_price) AS product_revenue
           FROM \`Transaction\` t
           JOIN TransactionItem ti ON ti.transaction_id = t.transaction_id
           LEFT JOIN Product p ON p.product_id = ti.product_id
           WHERE ${storeBaseWhere}
           GROUP BY p.product_id, p.name, p.category
           ORDER BY qty_sold DESC, product_revenue DESC
           LIMIT 500`,
          txParams,
        );

        const [txList] = await conn.execute(
          `SELECT t.transaction_id, t.transaction_time, t.total_amount, t.customer_id, t.worker_id,
                  t.gift_shop_id, t.food_stand_id
           FROM \`Transaction\` t
           WHERE ${storeBaseWhere}
           ORDER BY t.transaction_time DESC
           LIMIT ${financialDetailLimit}`,
          txParams,
        );

        const ids = (txList || []).map((r) => r.transaction_id);
        let lineRows = [];
        if (ids.length > 0) {
          const ph = ids.map(() => '?').join(',');
          const [lines] = await conn.execute(
            `SELECT ti.transaction_id, ti.product_id, p.name AS product_name, ti.quantity, ti.product_price,
                    (ti.quantity * ti.product_price) AS line_revenue
             FROM TransactionItem ti
             JOIN Product p ON p.product_id = ti.product_id
             WHERE ti.transaction_id IN (${ph})
             ORDER BY ti.transaction_id ASC, ti.transaction_item_id ASC
             LIMIT ${lineItemsCap}`,
            ids,
          );
          lineRows = lines || [];
        }

        sections.push({
          id: 'product_mix',
          title: isGift
            ? 'Everything sold at gift shops — rolled up by product (what was purchased and how much)'
            : 'Everything sold at food stands — rolled up by product (food & drinks: quantities and revenue)',
          columns: ['product_id', 'product_name', 'product_category', 'qty_sold', 'product_revenue'],
          rows: (productMixRows || []).map((r) => ({
            ...r,
            qty_sold: r.qty_sold != null ? Number(r.qty_sold) : null,
            product_revenue: r.product_revenue != null ? Number(r.product_revenue) : null,
          })),
          truncated: (productMixRows || []).length >= 500,
        });

        sections.push({
          id: 'transactions',
          title: `Store transactions (${venueLabel}) — each row is one transaction_id counted in the summary`,
          columns: [
            'transaction_id',
            'transaction_time',
            'total_amount',
            'customer_id',
            'worker_id',
            'gift_shop_id',
            'food_stand_id',
          ],
          rows: (txList || []).map((r) => ({
            ...r,
            transaction_time: fmtDateTimeVal(r.transaction_time),
            total_amount: r.total_amount != null ? Number(r.total_amount) : null,
          })),
          truncated: txList.length >= financialDetailLimit,
          expectedCount: Number.isFinite(rcNum) ? rcNum : null,
          actualCount: txList.length,
        });
        sections.push({
          id: 'line_items',
          title: 'Line items (TransactionItem × Product) — every line that rolls into the totals above',
          columns: ['transaction_id', 'product_id', 'product_name', 'quantity', 'product_price', 'line_revenue'],
          rows: lineRows.map((r) => ({
            ...r,
            quantity: r.quantity != null ? Number(r.quantity) : null,
            product_price: r.product_price != null ? Number(r.product_price) : null,
            line_revenue: r.line_revenue != null ? Number(r.line_revenue) : null,
          })),
          truncated: lineRows.length >= lineItemsCap,
        });
      } else if (category.toLowerCase() === 'membership sales' && (sourceType === 'Memberships' || srcNorm.toLowerCase() === 'memberships')) {
        const [memRows] = await conn.execute(
          `SELECT cm.membership_id, cm.customer_id, cm.age, cm.price, cm.membership_tier, cm.start_date, cm.benefits
           FROM CustomerMembership cm
           WHERE 1=1${memWhere}
           ORDER BY cm.start_date DESC, cm.membership_id DESC
           LIMIT ${financialDetailLimit}`,
          memParams,
        );
        sections.push({
          id: 'memberships',
          title: 'Membership purchases — one row per membership in the summary count',
          columns: ['membership_id', 'customer_id', 'age', 'price', 'membership_tier', 'start_date', 'benefits'],
          rows: (memRows || []).map((r) => ({
            ...r,
            start_date: fmtDate(r.start_date),
            price: r.price != null ? Number(r.price) : null,
          })),
          truncated: memRows.length >= financialDetailLimit,
          expectedCount: Number.isFinite(rcNum) ? rcNum : null,
          actualCount: memRows.length,
        });
      } else if (
        category.toLowerCase() === 'admission tickets' &&
        (sourceType === 'Tickets' || srcNorm.toLowerCase() === 'tickets')
      ) {
        const [ticRows] = await conn.execute(
          `SELECT tk.ticket_id, tk.customer_id, tk.age, tk.price, tk.valid_days, tk.visit_date, tk.date_bought, tk.date_expired
           FROM Ticket tk
           WHERE 1=1${ticketWhere}
           ORDER BY tk.date_bought DESC, tk.ticket_id DESC
           LIMIT ${financialDetailLimit}`,
          ticketParams,
        );
        sections.push({
          id: 'tickets',
          title:
            'Ticket records — one row per ticket; when a date range is set, it filters by date_bought to match drill-down',
          columns: ['ticket_id', 'customer_id', 'age', 'price', 'valid_days', 'visit_date', 'date_bought', 'date_expired'],
          rows: (ticRows || []).map((r) => ({
            ...r,
            visit_date: fmtDate(r.visit_date),
            date_bought: fmtDate(r.date_bought),
            date_expired: fmtDate(r.date_expired),
            price: r.price != null ? Number(r.price) : null,
          })),
          truncated: ticRows.length >= financialDetailLimit,
          expectedCount: Number.isFinite(rcNum) ? rcNum : null,
          actualCount: ticRows.length,
        });
      } else if (
        category.toLowerCase() === 'veterinary care' &&
        (sourceType === 'VetCosts' || srcNorm.toLowerCase() === 'vetcosts')
      ) {
        const [vrRows] = await conn.execute(
          `SELECT vr.vet_record_id, vr.animal_id, vr.worker_id, vr.visit_date, vr.diagnosis, vr.treatment, vr.cost,
                  a.name AS animal_name
           FROM VetRecord vr
           JOIN Animal a ON a.animal_id = vr.animal_id
           WHERE 1=1${vetWhere}
           ORDER BY vr.visit_date DESC, vr.vet_record_id DESC
           LIMIT ${financialDetailLimit}`,
          vetParams,
        );
        sections.push({
          id: 'vet_expenses',
          title: 'Vet visits — one row per vet record in the summary count',
          columns: [
            'vet_record_id',
            'animal_id',
            'animal_name',
            'worker_id',
            'visit_date',
            'diagnosis',
            'treatment',
            'cost',
          ],
          rows: (vrRows || []).map((r) => ({
            ...r,
            visit_date: fmtDate(r.visit_date),
            cost: r.cost != null ? Number(r.cost) : null,
          })),
          truncated: vrRows.length >= financialDetailLimit,
          expectedCount: Number.isFinite(rcNum) ? rcNum : null,
          actualCount: vrRows.length,
        });
      } else {
        return { data: { error: 'Unsupported financial summary row' }, status: 400 };
      }
    } else {
      return { data: { error: 'Unknown report' }, status: 404 };
    }

    return {
      data: {
        report: { id: def.id, label: def.label },
        provenance,
        sections,
      },
      status: 200,
    };
  } catch (err) {
    console.error('adminGetReportRowDetails:', err);
    return { data: { error: 'Failed to load row details' }, status: 500 };
  } finally {
    conn?.release();
  }
}

function isFkConstraintError(err) {
  return err?.code === 'ER_ROW_IS_REFERENCED_2' || err?.code === 'ER_NO_REFERENCED_ROW_2';
}

async function readJsonBody(req) {
  try {
    return await readBody(req);
  } catch {
    return null;
  }
}

function requirePositiveId(id, label) {
  if (!Number.isFinite(id) || id <= 0) {
    return { data: { error: `Invalid ${label} id` }, status: 400 };
  }
  return null;
}

async function adminUpdateSpecies(req, speciesId) {
  const bad = requirePositiveId(speciesId, 'species');
  if (bad) return bad;

  const body = await readJsonBody(req);
  if (!body) return { data: { error: 'Invalid JSON' }, status: 400 };

  const { common_name, scientific_name, conservation_status, diet_type } = body || {};
  if (!common_name || !scientific_name) {
    return { data: { error: 'Missing common_name or scientific_name' }, status: 400 };
  }

  const conn = await pool.getConnection();
  try {
    const [existing] = await conn.execute('SELECT species_id FROM species WHERE species_id = ? AND is_active = 1', [speciesId]);
    if (!Array.isArray(existing) || existing.length === 0) {
      return { data: { error: 'Species not found' }, status: 404 };
    }
    await conn.execute(
      `UPDATE species
       SET common_name = ?, scientific_name = ?, conservation_status = ?, diet_type = ?
       WHERE species_id = ?`,
      [
        String(common_name).trim(),
        String(scientific_name).trim(),
        conservation_status != null ? String(conservation_status).trim() : null,
        diet_type != null ? String(diet_type).trim() : null,
        speciesId,
      ],
    );
    return { data: { success: true }, status: 200 };
  } catch (err) {
    console.error('adminUpdateSpecies:', err);
    return { data: { error: 'Failed to update species' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminUpdateEnclosure(req, enclosureId) {
  const bad = requirePositiveId(enclosureId, 'enclosure');
  if (bad) return bad;

  const body = await readJsonBody(req);
  if (!body) return { data: { error: 'Invalid JSON' }, status: 400 };

  const { name, enclosure_type, capacity, current_occupancy, location_zone, maintenance_cost } = body || {};
  if (!name || !enclosure_type || capacity == null || !location_zone || maintenance_cost == null) {
    return {
      data: { error: 'Missing required fields: name, enclosure_type, capacity, location_zone, maintenance_cost' },
      status: 400,
    };
  }

  const conn = await pool.getConnection();
  try {
    const [existing] = await conn.execute('SELECT enclosure_id FROM Enclosure WHERE enclosure_id = ? AND is_active = 1', [enclosureId]);
    if (!Array.isArray(existing) || existing.length === 0) {
      return { data: { error: 'Enclosure not found' }, status: 404 };
    }
    await conn.execute(
      `UPDATE Enclosure
       SET name = ?, enclosure_type = ?, capacity = ?, current_occupancy = ?, location_zone = ?, maintenance_cost = ?
       WHERE enclosure_id = ?`,
      [
        String(name).trim(),
        String(enclosure_type).trim(),
        Number(capacity),
        current_occupancy != null ? Number(current_occupancy) : 0,
        String(location_zone).trim(),
        Number(maintenance_cost),
        enclosureId,
      ],
    );
    return { data: { success: true }, status: 200 };
  } catch (err) {
    console.error('adminUpdateEnclosure:', err);
    return { data: { error: 'Failed to update enclosure' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminUpdateTicketType(req, ticketTypeId) {
  const bad = requirePositiveId(ticketTypeId, 'ticket type');
  if (bad) return bad;

  const body = await readJsonBody(req);
  if (!body) return { data: { error: 'Invalid JSON' }, status: 400 };

  const { name, price, valid_days, description } = body || {};
  if (!name || price == null || valid_days == null) {
    return { data: { error: 'Missing required fields: name, price, valid_days' }, status: 400 };
  }

  const conn = await pool.getConnection();
  try {
    const [existing] = await conn.execute('SELECT ticket_type_id FROM ticket_type WHERE ticket_type_id = ? AND is_active = 1', [ticketTypeId]);
    if (!Array.isArray(existing) || existing.length === 0) {
      return { data: { error: 'Ticket type not found' }, status: 404 };
    }
    await conn.execute(
      `UPDATE ticket_type
       SET name = ?, price = ?, valid_days = ?, description = ?
       WHERE ticket_type_id = ?`,
      [
        String(name).trim(),
        Number(price),
        Number(valid_days),
        description != null ? String(description).trim() : null,
        ticketTypeId,
      ],
    );
    return { data: { success: true }, status: 200 };
  } catch (err) {
    console.error('adminUpdateTicketType:', err);
    return { data: { error: 'Failed to update ticket type' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminUpdateMembershipType(req, membershipTypeId) {
  const bad = requirePositiveId(membershipTypeId, 'membership type');
  if (bad) return bad;

  const body = await readJsonBody(req);
  if (!body) return { data: { error: 'Invalid JSON' }, status: 400 };

  const { name, price, duration_months, benefits } = body || {};
  if (!name || price == null || duration_months == null) {
    return { data: { error: 'Missing required fields: name, price, duration_months' }, status: 400 };
  }

  const conn = await pool.getConnection();
  try {
    const [existing] = await conn.execute('SELECT membership_type_id FROM membership_type WHERE membership_type_id = ? AND is_active = 1', [membershipTypeId]);
    if (!Array.isArray(existing) || existing.length === 0) {
      return { data: { error: 'Membership type not found' }, status: 404 };
    }
    await conn.execute(
      `UPDATE membership_type
       SET name = ?, price = ?, duration_months = ?, benefits = ?
       WHERE membership_type_id = ?`,
      [
        String(name).trim(),
        Number(price),
        Number(duration_months),
        benefits != null ? String(benefits).trim() : null,
        membershipTypeId,
      ],
    );
    return { data: { success: true }, status: 200 };
  } catch (err) {
    console.error('adminUpdateMembershipType:', err);
    return { data: { error: 'Failed to update membership type' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminUpdateAnimal(req, animalId) {
  const bad = requirePositiveId(animalId, 'animal');
  if (bad) return bad;

  const body = await readJsonBody(req);
  if (!body) return { data: { error: 'Invalid JSON' }, status: 400 };

  const { enclosure_id, name, common_name, scientific_name, birth_date, sex, health_status, weight } = body || {};
  if (!enclosure_id || !name) {
    return { data: { error: 'Missing required fields: enclosure_id, name' }, status: 400 };
  }

  const conn = await pool.getConnection();
  try {
    const [existing] = await conn.execute('SELECT animal_id FROM Animal WHERE animal_id = ? AND is_active = 1', [animalId]);
    if (!Array.isArray(existing) || existing.length === 0) {
      return { data: { error: 'Animal not found' }, status: 404 };
    }
    const [enclosureRows] = await conn.execute(
      'SELECT enclosure_id FROM Enclosure WHERE enclosure_id = ? AND is_active = 1',
      [Number(enclosure_id)],
    );
    if (!Array.isArray(enclosureRows) || enclosureRows.length === 0) {
      return { data: { error: 'Enclosure not found' }, status: 404 };
    }
    await conn.execute(
      `UPDATE Animal
       SET enclosure_id = ?, name = ?, common_name = ?, scientific_name = ?, birth_date = ?, sex = ?, health_status = ?, weight = ?
       WHERE animal_id = ?`,
      [
        Number(enclosure_id),
        String(name).trim(),
        common_name != null ? String(common_name).trim() : null,
        scientific_name != null ? String(scientific_name).trim() : null,
        birth_date ? String(birth_date).trim() : null,
        sex != null && String(sex).trim() ? String(sex).trim() : null,
        health_status != null && String(health_status).trim() ? String(health_status).trim() : null,
        weight != null && weight !== '' ? Number(weight) : null,
        animalId,
      ],
    );
    return { data: { success: true }, status: 200 };
  } catch (err) {
    console.error('adminUpdateAnimal:', err);
    return { data: { error: 'Failed to update animal' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminUpdateEvent(req, eventId) {
  const bad = requirePositiveId(eventId, 'event');
  if (bad) return bad;

  const body = await readJsonBody(req);
  if (!body) return { data: { error: 'Invalid JSON' }, status: 400 };

  const { enclosure_id, name, description, event_datetime, duration_minutes } = body || {};
  if (!enclosure_id || !name || !event_datetime || duration_minutes == null) {
    return { data: { error: 'Missing required fields: enclosure_id, name, event_datetime, duration_minutes' }, status: 400 };
  }

  const conn = await pool.getConnection();
  try {
    const [existing] = await conn.execute('SELECT event_id FROM Event WHERE event_id = ? AND is_active = 1', [eventId]);
    if (!Array.isArray(existing) || existing.length === 0) {
      return { data: { error: 'Event not found' }, status: 404 };
    }
    const [enclosureRows] = await conn.execute(
      'SELECT enclosure_id FROM Enclosure WHERE enclosure_id = ? AND is_active = 1',
      [Number(enclosure_id)],
    );
    if (!Array.isArray(enclosureRows) || enclosureRows.length === 0) {
      return { data: { error: 'Enclosure not found' }, status: 404 };
    }
    await conn.execute(
      `UPDATE Event
       SET enclosure_id = ?, name = ?, description = ?, event_datetime = ?, duration_minutes = ?
       WHERE event_id = ?`,
      [
        Number(enclosure_id),
        String(name).trim(),
        description != null ? String(description).trim() : null,
        event_datetime,
        Number(duration_minutes),
        eventId,
      ],
    );
    return { data: { success: true }, status: 200 };
  } catch (err) {
    console.error('adminUpdateEvent:', err);
    return { data: { error: 'Failed to update event' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminUpdateGiftShop(req, giftShopId) {
  const bad = requirePositiveId(giftShopId, 'gift shop');
  if (bad) return bad;

  const body = await readJsonBody(req);
  if (!body) return { data: { error: 'Invalid JSON' }, status: 400 };

  const { name, location, opening_time, closing_time } = body || {};
  if (!name || !location || !opening_time || !closing_time) {
    return { data: { error: 'Missing required fields: name, location, opening_time, closing_time' }, status: 400 };
  }

  const conn = await pool.getConnection();
  try {
    const [existing] = await conn.execute('SELECT gift_shop_id FROM GiftShop WHERE gift_shop_id = ? AND is_active = 1', [giftShopId]);
    if (!Array.isArray(existing) || existing.length === 0) {
      return { data: { error: 'Gift shop not found' }, status: 404 };
    }
    await conn.execute(
      `UPDATE GiftShop
       SET name = ?, location = ?, opening_time = ?, closing_time = ?
       WHERE gift_shop_id = ?`,
      [
        String(name).trim(),
        String(location).trim(),
        opening_time,
        closing_time,
        giftShopId,
      ],
    );
    return { data: { success: true }, status: 200 };
  } catch (err) {
    console.error('adminUpdateGiftShop:', err);
    return { data: { error: 'Failed to update gift shop' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminUpdateFoodStand(req, foodStandId) {
  const bad = requirePositiveId(foodStandId, 'food stand');
  if (bad) return bad;

  const body = await readJsonBody(req);
  if (!body) return { data: { error: 'Invalid JSON' }, status: 400 };

  const { name, location, opening_time, closing_time } = body || {};
  if (!name || !location || !opening_time || !closing_time) {
    return { data: { error: 'Missing required fields: name, location, opening_time, closing_time' }, status: 400 };
  }

  const conn = await pool.getConnection();
  try {
    const [existing] = await conn.execute('SELECT food_stand_id FROM FoodStand WHERE food_stand_id = ? AND is_active = 1', [foodStandId]);
    if (!Array.isArray(existing) || existing.length === 0) {
      return { data: { error: 'Food stand not found' }, status: 404 };
    }
    await conn.execute(
      `UPDATE FoodStand
       SET name = ?, location = ?, opening_time = ?, closing_time = ?
       WHERE food_stand_id = ?`,
      [
        String(name).trim(),
        String(location).trim(),
        opening_time,
        closing_time,
        foodStandId,
      ],
    );
    return { data: { success: true }, status: 200 };
  } catch (err) {
    console.error('adminUpdateFoodStand:', err);
    return { data: { error: 'Failed to update food stand' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminUpdateWorker(req, workerId) {
  const bad = requirePositiveId(workerId, 'worker');
  if (bad) return bad;

  const body = await readJsonBody(req);
  if (!body) return { data: { error: 'Invalid JSON' }, status: 400 };

  const { first_name, last_name, email, role, hire_date, salary } = body || {};
  if (!first_name || !last_name || !email || !hire_date || salary == null) {
    return { data: { error: 'Missing required fields: first_name, last_name, email, hire_date, salary' }, status: 400 };
  }

  const jobRole = role === 'admin' ? 'admin' : role === 'vet' ? 'vet' : 'worker';
  const conn = await pool.getConnection();
  try {
    const [existing] = await conn.execute('SELECT worker_id FROM Worker WHERE worker_id = ? AND is_active = 1', [workerId]);
    if (!Array.isArray(existing) || existing.length === 0) {
      return { data: { error: 'Worker not found' }, status: 404 };
    }

    await conn.beginTransaction();
    await conn.execute(
      `UPDATE Worker
       SET first_name = ?, last_name = ?, role = ?, hire_date = ?, salary = ?
       WHERE worker_id = ?`,
      [
        String(first_name).trim(),
        String(last_name).trim(),
        jobRole,
        (hire_date && String(hire_date).trim()) || null,
        Number(salary),
        workerId,
      ],
    );
    await conn.execute(
      `UPDATE UserAccount
       SET email = ?, role = ?
       WHERE worker_id = ?`,
      [
        String(email).trim().toLowerCase(),
        jobRole,
        workerId,
      ],
    );
    await conn.commit();
    return { data: { success: true }, status: 200 };
  } catch (err) {
    try { await conn.rollback(); } catch {}
    console.error('adminUpdateWorker:', err);
    return { data: { error: 'Failed to update worker' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminDeleteSpecies(speciesId) {
  if (!Number.isFinite(speciesId) || speciesId <= 0) {
    return { data: { error: 'Invalid species id' }, status: 400 };
  }
  const conn = await pool.getConnection();
  try {
    const [existing] = await conn.execute('SELECT species_id FROM species WHERE species_id = ? AND is_active = 1', [speciesId]);
    if (!Array.isArray(existing) || existing.length === 0) {
      return { data: { error: 'Species not found' }, status: 404 };
    }
    await conn.execute('UPDATE species SET is_active = 0 WHERE species_id = ?', [speciesId]);
    return { data: { success: true }, status: 200 };
  } catch (err) {
    console.error('adminDeleteSpecies:', err);
    return { data: { error: 'Failed to deactivate species' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminDeleteEnclosure(enclosureId) {
  if (!Number.isFinite(enclosureId) || enclosureId <= 0) {
    return { data: { error: 'Invalid enclosure id' }, status: 400 };
  }
  const conn = await pool.getConnection();
  try {
    const [existing] = await conn.execute('SELECT enclosure_id FROM Enclosure WHERE enclosure_id = ? AND is_active = 1', [enclosureId]);
    if (!Array.isArray(existing) || existing.length === 0) {
      return { data: { error: 'Enclosure not found' }, status: 404 };
    }
    const [[animalRefs]] = await conn.execute(
      'SELECT COUNT(*) AS cnt FROM Animal WHERE enclosure_id = ? AND is_active = 1',
      [enclosureId],
    );
    const [[eventRefs]] = await conn.execute(
      'SELECT COUNT(*) AS cnt FROM Event WHERE enclosure_id = ? AND is_active = 1',
      [enclosureId],
    );
    const [[workerRefs]] = await conn.execute(
      'SELECT COUNT(*) AS cnt FROM Worker WHERE enclosure_id = ? AND is_active = 1',
      [enclosureId],
    );
    if (animalRefs.cnt > 0 || eventRefs.cnt > 0 || workerRefs.cnt > 0) {
      return { data: { error: 'Cannot deactivate enclosure: it has active animals/workers/events assigned.' }, status: 409 };
    }
    await conn.execute('UPDATE Enclosure SET is_active = 0 WHERE enclosure_id = ?', [enclosureId]);
    return { data: { success: true }, status: 200 };
  } catch (err) {
    console.error('adminDeleteEnclosure:', err);
    return { data: { error: 'Failed to deactivate enclosure' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminListTicketTypes() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      'SELECT ticket_type_id, name, price, valid_days, description FROM ticket_type WHERE is_active = 1 ORDER BY name',
    );
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('adminListTicketTypes:', err);
    return { data: { error: 'Failed to list ticket types' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminDeleteTicketType(ticketTypeId) {
  if (!Number.isFinite(ticketTypeId) || ticketTypeId <= 0) {
    return { data: { error: 'Invalid ticket type id' }, status: 400 };
  }
  const conn = await pool.getConnection();
  try {
    const [existing] = await conn.execute('SELECT ticket_type_id FROM ticket_type WHERE ticket_type_id = ? AND is_active = 1', [ticketTypeId]);
    if (!Array.isArray(existing) || existing.length === 0) {
      return { data: { error: 'Ticket type not found' }, status: 404 };
    }
    await conn.execute('UPDATE ticket_type SET is_active = 0 WHERE ticket_type_id = ?', [ticketTypeId]);
    return { data: { success: true }, status: 200 };
  } catch (err) {
    console.error('adminDeleteTicketType:', err);
    return { data: { error: 'Failed to deactivate ticket type' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminListMembershipTypes() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      'SELECT membership_type_id, name, price, duration_months, benefits FROM membership_type WHERE is_active = 1 ORDER BY name',
    );
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('adminListMembershipTypes:', err);
    return { data: { error: 'Failed to list membership types' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminDeleteMembershipType(membershipTypeId) {
  if (!Number.isFinite(membershipTypeId) || membershipTypeId <= 0) {
    return { data: { error: 'Invalid membership type id' }, status: 400 };
  }
  const conn = await pool.getConnection();
  try {
    const [existing] = await conn.execute('SELECT membership_type_id FROM membership_type WHERE membership_type_id = ? AND is_active = 1', [membershipTypeId]);
    if (!Array.isArray(existing) || existing.length === 0) {
      return { data: { error: 'Membership type not found' }, status: 404 };
    }
    await conn.execute('UPDATE membership_type SET is_active = 0 WHERE membership_type_id = ?', [membershipTypeId]);
    return { data: { success: true }, status: 200 };
  } catch (err) {
    console.error('adminDeleteMembershipType:', err);
    return { data: { error: 'Failed to deactivate membership type' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminListEvents() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT ev.event_id, ev.name, ev.description, ev.event_datetime, ev.duration_minutes, ev.enclosure_id, e.name AS enclosure_name
       FROM Event ev
       JOIN Enclosure e ON e.enclosure_id = ev.enclosure_id
       WHERE ev.is_active = 1 AND e.is_active = 1
       ORDER BY ev.event_datetime DESC, ev.event_id DESC`,
    );
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('adminListEvents:', err);
    return { data: { error: 'Failed to list events' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminDeleteEvent(eventId) {
  if (!Number.isFinite(eventId) || eventId <= 0) {
    return { data: { error: 'Invalid event id' }, status: 400 };
  }
  const conn = await pool.getConnection();
  try {
    const [existing] = await conn.execute('SELECT event_id FROM Event WHERE event_id = ? AND is_active = 1', [eventId]);
    if (!Array.isArray(existing) || existing.length === 0) {
      return { data: { error: 'Event not found' }, status: 404 };
    }
    await conn.execute('UPDATE Event SET is_active = 0 WHERE event_id = ?', [eventId]);
    return { data: { success: true }, status: 200 };
  } catch (err) {
    console.error('adminDeleteEvent:', err);
    return { data: { error: 'Failed to deactivate event' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminListGiftShops() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      'SELECT gift_shop_id, name, location, opening_time, closing_time FROM GiftShop WHERE is_active = 1 ORDER BY name',
    );
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('adminListGiftShops:', err);
    return { data: { error: 'Failed to list gift shops' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminDeleteGiftShop(giftShopId) {
  if (!Number.isFinite(giftShopId) || giftShopId <= 0) {
    return { data: { error: 'Invalid gift shop id' }, status: 400 };
  }
  const conn = await pool.getConnection();
  try {
    const [existing] = await conn.execute('SELECT gift_shop_id FROM GiftShop WHERE gift_shop_id = ? AND is_active = 1', [giftShopId]);
    if (!Array.isArray(existing) || existing.length === 0) {
      return { data: { error: 'Gift shop not found' }, status: 404 };
    }
    await conn.execute('UPDATE GiftShop SET is_active = 0 WHERE gift_shop_id = ?', [giftShopId]);
    return { data: { success: true }, status: 200 };
  } catch (err) {
    console.error('adminDeleteGiftShop:', err);
    return { data: { error: 'Failed to deactivate gift shop' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminListFoodStands() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      'SELECT food_stand_id, name, location, opening_time, closing_time FROM FoodStand WHERE is_active = 1 ORDER BY name',
    );
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('adminListFoodStands:', err);
    return { data: { error: 'Failed to list food stands' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminDeleteFoodStand(foodStandId) {
  if (!Number.isFinite(foodStandId) || foodStandId <= 0) {
    return { data: { error: 'Invalid food stand id' }, status: 400 };
  }
  const conn = await pool.getConnection();
  try {
    const [existing] = await conn.execute('SELECT food_stand_id FROM FoodStand WHERE food_stand_id = ? AND is_active = 1', [foodStandId]);
    if (!Array.isArray(existing) || existing.length === 0) {
      return { data: { error: 'Food stand not found' }, status: 404 };
    }
    await conn.execute('UPDATE FoodStand SET is_active = 0 WHERE food_stand_id = ?', [foodStandId]);
    return { data: { success: true }, status: 200 };
  } catch (err) {
    console.error('adminDeleteFoodStand:', err);
    return { data: { error: 'Failed to deactivate food stand' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminListWorkers() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT w.worker_id, w.first_name, w.last_name, w.role, w.hire_date, w.salary,
              ua.email, ua.username
       FROM Worker w
       LEFT JOIN UserAccount ua ON ua.worker_id = w.worker_id AND ua.is_active = 1
       WHERE w.is_active = 1
       ORDER BY w.last_name, w.first_name`,
    );
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('adminListWorkers:', err);
    return { data: { error: 'Failed to list workers' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminDeleteWorker(workerId) {
  if (!Number.isFinite(workerId) || workerId <= 0) {
    return { data: { error: 'Invalid worker id' }, status: 400 };
  }
  const conn = await pool.getConnection();
  try {
    const [existing] = await conn.execute('SELECT worker_id FROM Worker WHERE worker_id = ? AND is_active = 1', [workerId]);
    if (!Array.isArray(existing) || existing.length === 0) {
      return { data: { error: 'Worker not found' }, status: 404 };
    }
    await conn.beginTransaction();
    await conn.execute('UPDATE Worker SET is_active = 0 WHERE worker_id = ?', [workerId]);
    await conn.execute('UPDATE UserAccount SET is_active = 0 WHERE worker_id = ?', [workerId]);
    await conn.commit();
    for (const [sid, s] of sessions.entries()) {
      if (s?.worker_id === workerId) sessions.delete(sid);
    }
    return { data: { success: true }, status: 200 };
  } catch (err) {
    try { await conn.rollback(); } catch {}
    console.error('adminDeleteWorker:', err);
    return { data: { error: 'Failed to deactivate worker' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminListAnimals() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT a.animal_id, a.name, a.common_name, a.scientific_name, a.birth_date, a.sex, a.health_status, a.weight,
              a.enclosure_id, e.name AS enclosure_name
       FROM Animal a
       JOIN Enclosure e ON e.enclosure_id = a.enclosure_id
       WHERE a.is_active = 1 AND e.is_active = 1
       ORDER BY a.name`,
    );
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('adminListAnimals:', err);
    return { data: { error: 'Failed to list animals' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminDeleteAnimal(animalId) {
  if (!Number.isFinite(animalId) || animalId <= 0) {
    return { data: { error: 'Invalid animal id' }, status: 400 };
  }
  const conn = await pool.getConnection();
  try {
    const [existing] = await conn.execute(
      'SELECT animal_id, enclosure_id FROM Animal WHERE animal_id = ? AND is_active = 1',
      [animalId],
    );
    if (!Array.isArray(existing) || existing.length === 0) {
      return { data: { error: 'Animal not found' }, status: 404 };
    }
    await conn.beginTransaction();
    await conn.execute('UPDATE Animal SET is_active = 0 WHERE animal_id = ?', [animalId]);
    await conn.execute(
      'UPDATE Enclosure SET current_occupancy = GREATEST(current_occupancy - 1, 0) WHERE enclosure_id = ?',
      [existing[0].enclosure_id],
    );
    await conn.commit();
    return { data: { success: true }, status: 200 };
  } catch (err) {
    try { await conn.rollback(); } catch {}
    console.error('adminDeleteAnimal:', err);
    return { data: { error: 'Failed to deactivate animal' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function adminListSpecies() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      'SELECT species_id, common_name, scientific_name, conservation_status, diet_type FROM species WHERE is_active = 1 ORDER BY common_name',
    );
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('adminListSpecies:', err);
    return {
      data: { error: 'Could not load species (check database / species table).' },
      status: 500,
    };
  } finally {
    conn?.release();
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
    conn?.release();
  }
}

async function adminListEnclosures() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      'SELECT enclosure_id, name, enclosure_type, capacity, current_occupancy, location_zone, maintenance_cost FROM Enclosure WHERE is_active = 1 ORDER BY name',
    );
    return { data: rows, status: 200 };
  } finally {
    conn?.release();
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
    conn?.release();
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
    const [enclosureRows] = await conn.execute(
      'SELECT enclosure_id FROM Enclosure WHERE enclosure_id = ? AND is_active = 1',
      [Number(enclosure_id)],
    );
    if (!Array.isArray(enclosureRows) || enclosureRows.length === 0) {
      return { data: { error: 'Enclosure not found' }, status: 404 };
    }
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
    conn?.release();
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
    const [enclosureRows] = await conn.execute(
      'SELECT enclosure_id FROM Enclosure WHERE enclosure_id = ? AND is_active = 1',
      [Number(enclosure_id)],
    );
    if (!Array.isArray(enclosureRows) || enclosureRows.length === 0) {
      return { data: { error: 'Enclosure not found' }, status: 404 };
    }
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
    conn?.release();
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
    conn?.release();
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
    conn?.release();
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
    conn?.release();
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
    conn?.release();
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
  const jobRole = role === 'admin' ? 'admin' : role === 'vet' ? 'vet' : 'worker';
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
    conn?.release();
  }
}

// ── Vet routes ──────────────────────────────────────────────────────────────

async function handleVet(req, url) {
  const forbidden = await requireVet(req);
  if (forbidden) return forbidden;

  const session = getSession(req);
  const path = url.pathname;
  const method = req.method;

  const animalRecordsMatch = path.match(/^\/api\/vet\/animals\/(\d+)\/records$/);
  const animalHealthMatch = path.match(/^\/api\/vet\/animals\/(\d+)\/health$/);
  const vetRecordIdMatch = path.match(/^\/api\/vet\/records\/(\d+)$/);
  const feedingScheduleIdMatch = path.match(/^\/api\/vet\/feeding-schedules\/(\d+)$/);

  if (path === '/api/vet/animals' && method === 'GET')
    return vetListAnimals();
  if (animalRecordsMatch && method === 'GET')
    return vetGetAnimalRecords(Number(animalRecordsMatch[1]));
  if (animalRecordsMatch && method === 'POST')
    return vetCreateRecord(req, Number(animalRecordsMatch[1]), session.worker_id);
  if (animalHealthMatch && method === 'PUT')
    return vetUpdateAnimalHealth(req, Number(animalHealthMatch[1]));
  if (vetRecordIdMatch && method === 'PUT')
    return vetUpdateRecord(req, Number(vetRecordIdMatch[1]));
  if (vetRecordIdMatch && method === 'DELETE')
    return vetDeleteRecord(Number(vetRecordIdMatch[1]));
  if (path === '/api/vet/feeding-schedules' && method === 'GET')
    return vetListFeedingSchedules();
  if (path === '/api/vet/feeding-schedules' && method === 'POST')
    return vetCreateFeedingSchedule(req, session.worker_id);
  if (feedingScheduleIdMatch && method === 'DELETE')
    return vetDeleteFeedingSchedule(Number(feedingScheduleIdMatch[1]));
  if (path === '/api/vet/sick-reports' && method === 'GET')
    return vetListSickReports();

  return { data: { error: 'Not found' }, status: 404 };
}

async function vetListSickReports() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT sr.sick_report_id, sr.animal_id, sr.worker_id, sr.reported_at,
              sr.notes, sr.status,
              a.name AS animal_name, a.common_name AS species_name, a.health_status,
              w.first_name AS reporter_first_name, w.last_name AS reporter_last_name
       FROM SickReport sr
       JOIN Animal a ON sr.animal_id = a.animal_id
       JOIN Worker w ON sr.worker_id = w.worker_id
       WHERE sr.status = 'pending'
       ORDER BY sr.reported_at DESC`,
    );
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('vetListSickReports:', err);
    return { data: { error: 'Failed to list sick reports' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function vetListAnimals() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT a.animal_id, a.name, a.common_name AS species_name, a.scientific_name,
              a.health_status, a.birth_date, a.sex, a.weight,
              e.name AS enclosure_name, e.location_zone,
              (SELECT COUNT(*) FROM VetRecord vr WHERE vr.animal_id = a.animal_id) AS vet_record_count,
              (SELECT MAX(vr2.visit_date) FROM VetRecord vr2 WHERE vr2.animal_id = a.animal_id) AS last_vet_visit
       FROM Animal a
       JOIN Enclosure e ON a.enclosure_id = e.enclosure_id
       WHERE a.is_active = 1 AND e.is_active = 1
       ORDER BY a.common_name, a.name`,
    );
    return {
      data: rows.map(r => ({
        ...r,
        birth_date: fmtDate(r.birth_date),
        last_vet_visit: fmtDate(r.last_vet_visit),
      })),
      status: 200,
    };
  } catch (err) {
    console.error('vetListAnimals:', err);
    return { data: { error: 'Failed to list animals' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function vetGetAnimalRecords(animalId) {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT vr.vet_record_id, vr.visit_date, vr.diagnosis, vr.treatment, vr.notes, vr.cost,
              w.first_name, w.last_name
       FROM VetRecord vr
       LEFT JOIN Worker w ON vr.worker_id = w.worker_id AND w.is_active = 1
       JOIN Animal a ON a.animal_id = vr.animal_id
       WHERE vr.animal_id = ?
         AND a.is_active = 1
       ORDER BY vr.visit_date DESC`,
      [animalId],
    );
    return {
      data: rows.map(r => ({ ...r, visit_date: fmtDate(r.visit_date) })),
      status: 200,
    };
  } catch (err) {
    console.error('vetGetAnimalRecords:', err);
    return { data: { error: 'Failed to load vet records' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function vetCreateRecord(req, animalId, workerId) {
  let body;
  try {
    body = await readBody(req);
  } catch {
    return { data: { error: 'Invalid JSON' }, status: 400 };
  }
  const { visit_date, diagnosis, treatment, notes, cost, isUnderTreatment } = body || {};
  if (!visit_date || !diagnosis) {
    return { data: { error: 'Missing required fields: visit_date, diagnosis' }, status: 400 };
  }
  const conn = await pool.getConnection();
  try {
    const [animals] = await conn.execute(
      'SELECT animal_id FROM Animal WHERE animal_id = ? AND is_active = 1',
      [animalId],
    );
    if (!Array.isArray(animals) || animals.length === 0) {
      return { data: { error: 'Animal not found' }, status: 404 };
    }
    const [r] = await conn.execute(
      `INSERT INTO VetRecord (animal_id, worker_id, visit_date, diagnosis, treatment, notes, cost, isUnderTreatment)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        animalId,
        workerId || null,
        visit_date,
        String(diagnosis).trim(),
        treatment ? String(treatment).trim() : null,
        notes ? String(notes).trim() : null,
        cost != null && cost !== '' ? Number(cost) : null,
        isUnderTreatment ? 1 : 0,
      ],
    );
    // If starting active treatment, move status from Sick → Under observation
    if (isUnderTreatment) {
      await conn.execute(
        `UPDATE Animal SET health_status = 'Under observation'
         WHERE animal_id = ? AND is_active = 1 AND health_status = 'Sick'`,
        [animalId],
      );
    }
    return { data: { success: true, vet_record_id: r.insertId }, status: 201 };
  } catch (err) {
    console.error('vetCreateRecord:', err);
    return { data: { error: 'Failed to create vet record' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function vetUpdateRecord(req, recordId) {
  let body;
  try {
    body = await readBody(req);
  } catch {
    return { data: { error: 'Invalid JSON' }, status: 400 };
  }
  const { visit_date, diagnosis, treatment, notes, cost } = body || {};
  if (!visit_date || !diagnosis) {
    return { data: { error: 'Missing required fields: visit_date, diagnosis' }, status: 400 };
  }
  const conn = await pool.getConnection();
  try {
    const [r] = await conn.execute(
      `UPDATE VetRecord SET visit_date=?, diagnosis=?, treatment=?, notes=?, cost=? WHERE vet_record_id=?`,
      [
        visit_date,
        String(diagnosis).trim(),
        treatment ? String(treatment).trim() : null,
        notes ? String(notes).trim() : null,
        cost != null && cost !== '' ? Number(cost) : null,
        recordId,
      ],
    );
    if (r.affectedRows === 0) return { data: { error: 'Record not found' }, status: 404 };
    return { data: { success: true }, status: 200 };
  } catch (err) {
    console.error('vetUpdateRecord:', err);
    return { data: { error: 'Failed to update vet record' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function vetDeleteRecord(recordId) {
  const conn = await pool.getConnection();
  try {
    await conn.execute('DELETE FROM VetRecord WHERE vet_record_id = ?', [recordId]);
    return { data: { success: true }, status: 200 };
  } catch (err) {
    console.error('vetDeleteRecord:', err);
    return { data: { error: 'Failed to delete vet record' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function vetUpdateAnimalHealth(req, animalId) {
  let body;
  try {
    body = await readBody(req);
  } catch {
    return { data: { error: 'Invalid JSON' }, status: 400 };
  }
  const { health_status } = body || {};
  if (!health_status) {
    return { data: { error: 'Missing required field: health_status' }, status: 400 };
  }
  const conn = await pool.getConnection();
  try {
    const [r] = await conn.execute(
      'UPDATE Animal SET health_status = ? WHERE animal_id = ? AND is_active = 1',
      [String(health_status).trim(), animalId],
    );
    if (r.affectedRows === 0) return { data: { error: 'Animal not found' }, status: 404 };
    return { data: { success: true }, status: 200 };
  } catch (err) {
    console.error('vetUpdateAnimalHealth:', err);
    return { data: { error: 'Failed to update health status' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function vetListFeedingSchedules() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT fs.feeding_schedule_id, fs.feeding_time, fs.food_type, fs.quantity, fs.frequency,
              a.name AS animal_name, a.common_name AS species_name, a.animal_id,
              w.first_name, w.last_name
       FROM FeedingSchedule fs
       JOIN Animal a ON fs.animal_id = a.animal_id
       LEFT JOIN Worker w ON fs.worker_id = w.worker_id AND w.is_active = 1
       WHERE a.is_active = 1
       ORDER BY a.name, fs.feeding_time`,
    );
    return { data: rows, status: 200 };
  } catch (err) {
    console.error('vetListFeedingSchedules:', err);
    return { data: { error: 'Failed to list feeding schedules' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function vetCreateFeedingSchedule(req, workerId) {
  let body;
  try {
    body = await readBody(req);
  } catch {
    return { data: { error: 'Invalid JSON' }, status: 400 };
  }
  const { animal_id, feeding_time, food_type, quantity, frequency } = body || {};
  if (!animal_id || !feeding_time || !food_type || !frequency) {
    return {
      data: { error: 'Missing required fields: animal_id, feeding_time, food_type, frequency' },
      status: 400,
    };
  }
  const conn = await pool.getConnection();
  try {
    const [animals] = await conn.execute(
      'SELECT animal_id FROM Animal WHERE animal_id = ? AND is_active = 1',
      [Number(animal_id)],
    );
    if (!Array.isArray(animals) || animals.length === 0) {
      return { data: { error: 'Animal not found' }, status: 404 };
    }
    const [r] = await conn.execute(
      `INSERT INTO FeedingSchedule (animal_id, worker_id, feeding_time, food_type, quantity, frequency)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        Number(animal_id),
        workerId || null,
        feeding_time,
        String(food_type).trim(),
        quantity != null && quantity !== '' ? Number(quantity) : null,
        String(frequency).trim(),
      ],
    );
    return { data: { success: true, feeding_schedule_id: r.insertId }, status: 201 };
  } catch (err) {
    console.error('vetCreateFeedingSchedule:', err);
    return { data: { error: 'Failed to create feeding schedule' }, status: 500 };
  } finally {
    conn?.release();
  }
}

async function vetDeleteFeedingSchedule(scheduleId) {
  const conn = await pool.getConnection();
  try {
    await conn.execute('DELETE FROM FeedingSchedule WHERE feeding_schedule_id = ?', [scheduleId]);
    return { data: { success: true }, status: 200 };
  } catch (err) {
    console.error('vetDeleteFeedingSchedule:', err);
    return { data: { error: 'Failed to delete feeding schedule' }, status: 500 };
  } finally {
    conn?.release();
  }
}
