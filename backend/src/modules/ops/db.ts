import { randomInt, randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { OpsError, referenceFrom, type Role } from "./rules.ts";

export type Actor = { id: string; role: Role; name: string };
export type Money = { amount: number; currency: "INR"; formatted: string };

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export const money = (paise: number): Money => ({ amount: paise, currency: "INR", formatted: inr.format(paise / 100) });

export async function withTransaction<T>(pool: Pool, work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

/** The venue's and the pool's day counts follow Indian time, not UTC. */
export async function todayInIndia(client: PoolClient | Pool): Promise<string> {
  const { rows } = await client.query<{ today: string }>("SELECT to_char((now() AT TIME ZONE 'Asia/Kolkata')::date, 'YYYY-MM-DD') AS today");
  return rows[0].today;
}

export async function audit(client: PoolClient, actor: Actor, action: string, entity: string, detail: Record<string, unknown> = {}) {
  await client.query(
    "INSERT INTO staff_audit_log (actor_id, action, entity, detail) VALUES ($1, $2, $3, $4)",
    [actor.id, action, entity, JSON.stringify(detail)],
  );
}

/** Draws a fresh reference such as PP-7K3Q9X, retrying in the unlikely event one already exists. */
export async function newReference(client: PoolClient, table: "pool_reservations" | "events", prefix: "PP" | "EV"): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const reference = referenceFrom(() => randomInt(0, 1_000_000) / 1_000_000, prefix);
    const { rowCount } = await client.query(`SELECT 1 FROM ${table} WHERE reference = $1`, [reference]);
    if (!rowCount) return reference;
  }
  throw new OpsError(500, "Could not create a reference");
}

export const newId = () => randomUUID();
