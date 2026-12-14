import { randomUUID } from "node:crypto";
import type { Pool } from "pg";

export type EnquiryInput = {
  kind: "contact" | "pool" | "banquet";
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message?: string;
  details?: Record<string, unknown>;
};

export function createEnquiryStore(db: Pool) {
  return {
    async save(input: EnquiryInput) {
      const id = randomUUID();
      await db.query(
        `INSERT INTO enquiries (id, kind, name, email, phone, subject, message, details)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [id, input.kind, input.name.trim(), input.email.trim().toLowerCase(), input.phone?.trim() || null,
          input.subject?.trim() ?? "", input.message?.trim() ?? "", JSON.stringify(input.details ?? {})],
      );
      return { id };
    },
    async setHandled(id: string, handled: boolean) {
      const { rows } = await db.query<{ id: string }>("UPDATE enquiries SET handled = $2 WHERE id = $1 RETURNING id", [id, handled]);
      return rows[0] ? { id: rows[0].id, handled } : null;
    },
    async latest(limit: number) {
      const { rows } = await db.query(
        `SELECT id, kind, name, email, phone, subject, message, details, handled, created_at
         FROM enquiries ORDER BY created_at DESC LIMIT $1`,
        [limit],
      );
      return rows.map((r) => ({
        id: r.id, kind: r.kind, name: r.name, email: r.email, phone: r.phone, subject: r.subject,
        message: r.message, details: r.details, handled: r.handled, createdAt: r.created_at.toISOString(),
      }));
    },
  };
}

export type EnquiryStore = ReturnType<typeof createEnquiryStore>;
