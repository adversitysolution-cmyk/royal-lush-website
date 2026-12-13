import { createService } from "./service.ts";

const port = Number(process.env.PORT ?? 4000);
if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error("PORT must be a valid TCP port");
}

const service = createService();
const { app } = service;

try {
  await service.ping();
  await app.listen({ host: "127.0.0.1", port });
  console.info(`Royal Lush API listening on 127.0.0.1:${port}`);
} catch {
  console.error("The API could not start. Check the database connection and port.");
  await app.close();
  process.exitCode = 1;
}

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    void app.close().then(service.close).catch(() => {
      console.error("The API could not shut down cleanly.");
      process.exitCode = 1;
    });
  });
}
