import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

test("defines the anatomy viewer surface", async () => {
  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

  assert.match(page, /AnatomyRenderer/);
  assert.match(page, /Pectoralis major/);
  assert.match(page, /Patellar ligament/);
  assert.match(page, /Achilles tendon/);
  assert.match(page, /Collateral ligament/);
  assert.match(page, /layerLabel/);
  assert.match(page, /Raycaster/);
  assert.match(css, /\.anatomy-app/);
  assert.match(css, /\.part-list/);
  assert.match(css, /\.detail-card/);
});

test("ships the generated social card asset", async () => {
  await access(new URL("../public/og.png", import.meta.url));
});
