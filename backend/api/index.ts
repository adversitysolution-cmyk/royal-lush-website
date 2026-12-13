import type { IncomingMessage, ServerResponse } from "node:http";
import { createService } from "../src/service.ts";

type Service = ReturnType<typeof createService>;
let service: Service | undefined;

// One function serves every /api/* request; vercel.json rewrites them here.
// Routes keep their /api/v1 prefix. Database pools are built once per warm instance.
export default async function handler(req: IncomingMessage, res: ServerResponse) {
  service ??= createService(process.env);
  await service.app.ready();
  service.app.server.emit("request", req, res);
}
