import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const WEB_ROOT = join(ROOT, "web");
const DATA_ROOT = join(ROOT, "data");
const PORT = Number(process.env.PORT ?? 4175);

const contentTypes: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
};

function send(response: ServerResponse, status: number, body: Buffer | string, type: string) {
  response.writeHead(status, {
    "content-type": type,
    "cache-control": status === 200 ? "no-cache" : "no-store",
    "x-content-type-options": "nosniff",
  });
  response.end(body);
}

async function dataResponse(name: string, response: ServerResponse) {
  try {
    const payload = await readFile(join(DATA_ROOT, name));
    send(response, 200, payload, contentTypes[".json"]);
  } catch {
    send(response, 503, JSON.stringify({ error: "Run npm run build:data first." }), contentTypes[".json"]);
  }
}

export async function handler(request: IncomingMessage, response: ServerResponse) {
  const url = new URL(request.url ?? "/", "http://localhost");
  if (request.method !== "GET") {
    return send(response, 405, "Method not allowed", "text/plain; charset=utf-8");
  }
  if (url.pathname === "/api/summary") return dataResponse("summary.json", response);
  if (url.pathname === "/api/pressing-zones") return dataResponse("pressing_zones.json", response);
  if (url.pathname === "/api/shots") return dataResponse("shots.json", response);
  if (url.pathname === "/health") {
    return send(response, 200, JSON.stringify({ status: "ok" }), contentTypes[".json"]);
  }
  const requested = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
  const safe = normalize(requested).replace(/^(\.\.(\/|\\|$))+/, "");
  const path = join(WEB_ROOT, safe);
  if (!path.startsWith(WEB_ROOT)) {
    return send(response, 403, "Forbidden", "text/plain; charset=utf-8");
  }
  try {
    const payload = await readFile(path);
    send(response, 200, payload, contentTypes[extname(path)] ?? "application/octet-stream");
  } catch {
    send(response, 404, "Not found", "text/plain; charset=utf-8");
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  createServer(handler).listen(PORT, () => {
    console.log(`Match Prep Studio → http://localhost:${PORT}`);
  });
}

