# Postmortem: /api/animals 500 Error in Production

## Summary

The production deployment at `zoo-topia-three.vercel.app` returned HTTP 500 on all public API endpoints (`/api/animals`, `/api/enclosures`, etc.). The root cause was a missing database column that was added to the schema after the production database had already been initialized.

---

## Root Cause

The `is_active` soft-delete column was added to multiple tables in `mysql-init/01_new_schema.sql` after the production MySQL database was first created. Because Docker only runs the init scripts in `mysql-init/` on a **fresh volume** (i.e. first-time setup), the existing production DB never received these columns.

Every query that filtered on `is_active` — including the very first public endpoint `GET /api/animals` — failed with:

```
ER_BAD_FIELD_ERROR: Unknown column 'a.is_active' in 'where clause'
```

The catch block in each handler returned HTTP 500, which Vercel's rewrite proxy forwarded to the browser.

---

## Why It Was Hard to Spot Initially

The error was swallowed silently in the original code. `pool.getConnection()` was called **outside** the `try/catch` block in every DB function:

```js
// Before fix — getConnection() outside try block
async function listAnimals() {
  const conn = await pool.getConnection(); // if this throws, nothing is logged
  try {
    ...
  } catch (err) {
    console.error('listAnimals:', err); // never reached for connection-level errors
  } finally {
    conn.release(); // throws ReferenceError if conn is undefined
  }
}
```

Additionally, there were no `process.on('unhandledRejection')` or `process.on('uncaughtException')` handlers, so any error that escaped a route handler produced no log output.

After deploying updated code with proper error handlers, `docker logs` immediately revealed the exact SQL error.

---

## Fix Applied

### 1. Production DB migration (one-time, manual)

Ran the following against the production MySQL to add the missing columns:

```sql
ALTER TABLE Animal        ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;
ALTER TABLE Enclosure     ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;
ALTER TABLE Worker        ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;
ALTER TABLE GiftShop      ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;
ALTER TABLE FoodStand     ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;
ALTER TABLE species       ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;
ALTER TABLE Event         ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;
ALTER TABLE ticket_type   ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;
ALTER TABLE membership_type ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;
```

> Note: MySQL 8.0 does **not** support `ADD COLUMN IF NOT EXISTS` (that is a MariaDB feature). Use errno 1060 (`ER_DUP_FIELDNAME`) to skip already-existing columns.

### 2. Code hardening (`server/index.js`)

Three defensive changes were made to prevent silent failures in the future:

**a) Optional chaining on `conn.release()`** — all 64 `finally` blocks changed from `conn.release()` to `conn?.release()`. Prevents a secondary `TypeError` if `pool.getConnection()` fails before `conn` is assigned.

**b) Top-level try/catch in the HTTP handler** — wraps the entire request dispatch so any unhandled error sends a 500 response instead of leaving the connection hanging.

```js
const server = http.createServer(async (req, res) => {
  try {
    // all route logic
  } catch (err) {
    console.error('Unhandled request error:', err);
    if (!res.headersSent) {
      jsonResponse(req, res, { error: 'Internal server error' }, 500);
    }
  }
});
```

**c) Process-level error handlers** — added before `server.listen()` so crashes are always logged:

```js
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});
process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
  process.exit(1);
});
```

---

## Future Prevention

If schema changes add new columns to existing tables, **add an explicit migration step** to the deployment runbook. The commented-out ALTER statements at the bottom of `mysql-init/01_new_schema.sql` must be run manually on any database that was initialized before those columns existed — Docker will not re-run init scripts on an existing volume.
