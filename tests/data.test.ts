import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

test("summary exposes the decision contract", async () => {
  const summary = JSON.parse(await readFile(new URL("../data/summary.json", import.meta.url), "utf8"));
  assert.ok(summary.pressures > 0);
  assert.match(summary.coaching_question, /\?$/);
  assert.ok(summary.regain_rate >= 0 && summary.regain_rate <= 1);
});

test("pressing zones use bounded probabilities", async () => {
  const rows = JSON.parse(await readFile(new URL("../data/pressing_zones.json", import.meta.url), "utf8"));
  assert.ok(rows.length >= 6);
  for (const row of rows) {
    assert.ok(row.actual_regain_rate >= 0 && row.actual_regain_rate <= 1);
    assert.ok(row.reliable_regain_rate <= row.actual_regain_rate);
  }
});
