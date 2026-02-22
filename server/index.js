import mysql from 'mysql2/promise'

const port = Number(process.env.API_PORT) || 3001
const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || 'localhost',
  port: Number(process.env.MYSQL_PORT) || 3306,
  user: process.env.MYSQL_USER || 'zootopia_user',
  password: process.env.MYSQL_PASSWORD || 'zootopia_password',
  database: process.env.MYSQL_DATABASE || 'zootopia_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
})

async function hashPassword(password) {
  return Bun.password.hash(password, { algorithm: 'bcrypt', cost: 10 })
}

Bun.serve({
  port,
  fetch(request) {
    const url = new URL(request.url)
    if (url.pathname === '/api/signup' && request.method === 'POST') {
      return handleSignup(request)
    }
    if (url.pathname === '/api/signin' && request.method === 'POST') {
      return handleSignin(request)
    }
    return new Response(JSON.stringify({ error: 'Not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    })
  },
})

console.log(`API server running at http://localhost:${port}`)

async function handleSignup(request) {
  let body
  try {
    body = await request.json()
  } catch {
    return jsonResponse({ error: 'Invalid JSON' }, 400)
  }

  const {
    first_name,
    last_name,
    email,
    phone,
    date_of_birth,
    username,
    password,
  } = body

  if (
    !first_name ||
    !last_name ||
    !email ||
    !date_of_birth ||
    !username ||
    !password
  ) {
    return jsonResponse(
      { error: 'Missing required fields: first_name, last_name, email, date_of_birth, username, password' },
      400
    )
  }

  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()

    const [existingEmail] = await conn.execute(
      'SELECT customer_id FROM customer WHERE email = ?',
      [email.trim()]
    )
    if (existingEmail.length > 0) {
      await conn.rollback()
      return jsonResponse({ error: 'An account with this email already exists.' }, 409)
    }

    const [existingUsername] = await conn.execute(
      'SELECT user_account_id FROM user_account WHERE username = ?',
      [username.trim()]
    )
    if (existingUsername.length > 0) {
      await conn.rollback()
      return jsonResponse({ error: 'This username is already taken.' }, 409)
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
      ]
    )
    const customerId = customerResult.insertId

    const passwordHash = await hashPassword(password)

    await conn.execute(
      `INSERT INTO user_account (worker_id, customer_id, username, password_hash, role, is_active)
       VALUES (NULL, ?, ?, ?, 'customer', 1)`,
      [customerId, username.trim(), passwordHash]
    )

    await conn.commit()
    return jsonResponse({ success: true, customer_id: customerId }, 201)
  } catch (err) {
    await conn.rollback()
    console.error('Signup error:', err)
    return jsonResponse(
      { error: err.code === 'ER_NO_REFERENCED_ROW_2' ? 'Database constraint error.' : 'Registration failed. Please try again.' },
      500
    )
  } finally {
    conn.release()
  }
}

async function handleSignin(request) {
  let body
  try {
    body = await request.json()
  } catch {
    return jsonResponse({ error: 'Invalid JSON' }, 400)
  }

  const { username, password, userType } = body
  if (!username || !password || !userType) {
    return jsonResponse(
      { error: 'Missing required fields: username, password, userType' },
      400
    )
  }
  if (userType !== 'customer' && userType !== 'worker') {
    return jsonResponse({ error: 'userType must be "customer" or "worker"' }, 400)
  }

  const conn = await pool.getConnection()
  try {
    const [rows] = await conn.execute(
      `SELECT user_account_id, password_hash, customer_id, worker_id, role, is_active
       FROM user_account WHERE username = ?`,
      [username.trim()]
    )
    if (rows.length === 0) {
      return jsonResponse(
        { error: 'not_found', userType },
        404
      )
    }

    const user = rows[0]
    if (!user.is_active) {
      return jsonResponse({ error: 'Account is inactive.' }, 403)
    }

    const valid = await Bun.password.verify(password, user.password_hash, 'bcrypt')
    if (!valid) {
      return jsonResponse({ error: 'Invalid username or password.' }, 401)
    }

    const isCustomer = user.customer_id != null
    const isWorker = user.worker_id != null

    if (userType === 'customer') {
      if (!isCustomer) {
        return jsonResponse(
          { error: 'not_found', userType: 'customer' },
          404
        )
      }
      return jsonResponse({
        success: true,
        username: username.trim(),
        role: user.role,
        customer_id: user.customer_id,
      })
    }

    if (userType === 'worker') {
      if (!isWorker) {
        return jsonResponse(
          { error: 'not_found', userType: 'worker' },
          404
        )
      }
      return jsonResponse({
        success: true,
        username: username.trim(),
        role: user.role,
        worker_id: user.worker_id,
      })
    }
  } catch (err) {
    console.error('Signin error:', err)
    return jsonResponse({ error: 'Sign in failed. Please try again.' }, 500)
  } finally {
    conn.release()
  }
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}
