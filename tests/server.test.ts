import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";

import { handler } from "../server.ts";

test("health and summary endpoints are served", async (context) => {
  const server = createServer(handler);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  context.after(() => server.close());
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const origin = `http://127.0.0.1:${address.port}`;

  const health = await fetch(`${origin}/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: "ok" });

  const summary = await fetch(`${origin}/api/summary`);
  assert.equal(summary.status, 200);
  assert.ok((await summary.json()).shots > 0);
});

