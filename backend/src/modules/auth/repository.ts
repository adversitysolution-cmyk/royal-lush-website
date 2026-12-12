import type { Pool } from "pg";
import { SESSION_SECONDS, type AuthStore, type StaffAccount, type StaffUser } from "./service.ts";

export function createStaffStore(db: Pool): AuthStore {
  return {
    async findAccount(email) {
      const { rows } = await db.query<StaffAccount>(`
        SELECT id, name, email, role, password_hash, is_active
        FROM staff_users
        WHERE email = $1
      `, [email]);
      return rows[0] ?? null;
    },
    async createSession(digest, staffId, previous) {
      const result = await db.query(`
        WITH revoked AS (
          DELETE FROM staff_sessions WHERE token_hash = $3::bytea
        )
        INSERT INTO staff_sessions (token_hash, staff_id, expires_at)
        SELECT $1, id, CURRENT_TIMESTAMP + ($2::integer * INTERVAL '1 second')
        FROM staff_users
        WHERE id = $4 AND is_active
      `, [digest, SESSION_SECONDS, previous, staffId]);
      return result.rowCount === 1;
    },
    async findSession(digest) {
      const { rows } = await db.query<StaffUser>(`
        SELECT u.id, u.name, u.email, u.role
        FROM staff_sessions s
        JOIN staff_users u ON u.id = s.staff_id
        WHERE s.token_hash = $1 AND s.expires_at > CURRENT_TIMESTAMP AND u.is_active
      `, [digest]);
      return rows[0] ?? null;
    },
    async deleteSession(digest) {
      await db.query("DELETE FROM staff_sessions WHERE token_hash = $1", [digest]);
    },
  };
}

export function createRoomUnitReader(db: Pool) {
  return async () => {
    const { rows } = await db.query(`
      SELECT u.code, u.floor, u.status, r.slug AS "roomType", r.name AS "roomTypeName"
      FROM room_units u JOIN room_types r ON r.id = u.room_type_id
      WHERE u.status <> 'retired'
      ORDER BY r.sort_order, u.code
    `);
    return rows;
  };
}
