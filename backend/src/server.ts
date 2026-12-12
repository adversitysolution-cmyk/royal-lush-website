import pg from "pg";
import { buildApp } from "./app.ts";
import { createCatalogue } from "./modules/rooms/catalogue.ts";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required");

const port = Number(process.env.PORT ?? 4000);
if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error("PORT must be a valid TCP port");
}

const pool = new pg.Pool({
  connectionString,
  max: 5,
  connectionTimeoutMillis: 5_000,
  statement_timeout: 5_000,
});
pool.on("error", () => console.error("An idle database connection failed"));

const app = buildApp(createCatalogue(pool));
app.addHook("onClose", async () => pool.end());

try {
  await pool.query("SELECT 1");
  await app.listen({ host: "127.0.0.1", port });
  console.info(`Catalogue API listening on 127.0.0.1:${port}`);
} catch {
  console.error("The API could not start. Check the database connection and port.");
  await app.close();
  process.exitCode = 1;
}

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    void app.close().catch(() => {
      console.error("The API could not shut down cleanly.");
      process.exitCode = 1;
    });
  });
}
