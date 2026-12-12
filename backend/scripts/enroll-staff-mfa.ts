import { open, unlink } from "node:fs/promises";
import pg from "pg";
import { normalizeEmail, validEmail } from "../src/modules/auth/service.ts";
import { createStaffMfa, readMfaKey } from "../src/modules/auth/totp.ts";

async function enroll() {
  const [account, exportPath] = process.argv.slice(2);
  const email = normalizeEmail(account ?? "");
  const connectionString = process.env.STAFF_PROVISION_DATABASE_URL;
  if (!connectionString || !validEmail(email) || !exportPath) {
    throw new Error("Supply the provisioning database URL, staff email and a new private file path");
  }

  const mfa = createStaffMfa(readMfaKey(process.env.STAFF_MFA_KEY));
  const pool = new pg.Pool({ connectionString, max: 1, connectionTimeoutMillis: 5_000 });
  try {
    const { rows } = await pool.query<{ id: string }>(
      "SELECT id FROM staff_users WHERE email = $1 AND is_active",
      [email],
    );
    if (!rows[0]) throw new Error("An active account is required");

    const { id } = rows[0];
    const { sealed, uri } = mfa.enroll(id, email);
    const handle = await open(exportPath, "wx", 0o600);
    try {
      await handle.writeFile(`${uri}\n`);
      await handle.sync();
    } catch {
      await handle.close();
      await unlink(exportPath);
      throw new Error("Could not save the private enrollment file");
    }
    await handle.close();

    const result = await pool.query(`
      WITH enrolled AS (
        UPDATE staff_users
        SET mfa_seed = $2, mfa_last_step = NULL, mfa_version = mfa_version + 1
        WHERE id = $1 AND is_active
        RETURNING id
      ), revoked AS (
        DELETE FROM staff_sessions WHERE staff_id IN (SELECT id FROM enrolled)
      )
      SELECT id FROM enrolled
    `, [id, sealed]);

    if (result.rowCount !== 1) {
      await unlink(exportPath);
      throw new Error("Enrollment could not be confirmed");
    }
    console.info("MFA enrollment saved. The provisioning URI is in the private file.");
  } finally {
    await pool.end();
  }
}

try {
  await enroll();
} catch {
  console.error("MFA enrollment could not be confirmed. Check the account, database, and private file path before retrying.");
  process.exitCode = 1;
}
