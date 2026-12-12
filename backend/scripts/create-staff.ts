import { randomUUID } from "node:crypto";
import pg from "pg";
import { hashPassword, normalizeEmail, STAFF_ROLES, validEmail, type StaffRole } from "../src/modules/auth/service.ts";

async function main() {
  const [inputEmail, name, role] = process.argv.slice(2);
  const connectionString = process.env.STAFF_PROVISION_DATABASE_URL;
  const email = normalizeEmail(inputEmail ?? "");
  if (!connectionString || !validEmail(email) || !name?.trim() || name.trim().length > 120
      || !STAFF_ROLES.includes(role as StaffRole) || process.stdin.isTTY) {
    console.error("Provide STAFF_PROVISION_DATABASE_URL, email, name, role and a password via redirected standard input.");
    process.exitCode = 1;
    return;
  }

  let input = Buffer.alloc(0);
  for await (const chunk of process.stdin) {
    if (input.length + chunk.length > 258) {
      throw new Error("Input exceeds the password length limit");
    }
    input = Buffer.concat([input, chunk]);
  }

  const passwordHash = await hashPassword(input.toString("utf8").replace(/\r?\n$/, ""));
  const pool = new pg.Pool({ connectionString, max: 1, connectionTimeoutMillis: 5_000 });
  try {
    const result = await pool.query(`
      INSERT INTO staff_users (id, email, name, role, password_hash)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (email) DO NOTHING
    `, [randomUUID(), email, name.trim(), role, passwordHash]);
    if (result.rowCount === 1) console.info("Staff account created.");
    else {
      console.error("A staff account with that email already exists.");
      process.exitCode = 1;
    }
  } finally {
    await pool.end();
  }
}

try {
  await main();
} catch {
  console.error("Could not create staff account. Check the database configuration and password length.");
  process.exitCode = 1;
}
