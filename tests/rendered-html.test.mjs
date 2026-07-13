import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

test("defines the anatomy viewer surface", async () => {
  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

  assert.match(page, /AnatomyRenderer/);
  assert.match(page, /OBJLoader/);
  assert.match(page, /BodyParts3D/);
  assert.match(page, /Pectoralis major/);
  assert.match(page, /Calcaneal tendon/);
  assert.match(page, /Long plantar ligament/);
  assert.match(page, /layerLabel/);
  assert.match(page, /Raycaster/);
  assert.match(page, /adjustZoom/);
  assert.match(css, /\.anatomy-app/);
  assert.match(css, /\.part-list/);
  assert.match(css, /\.detail-card/);
  assert.match(css, /\.viewer-actions/);
});

test("ships the generated social card asset", async () => {
  await access(new URL("../public/og.png", import.meta.url));
});

test("ships BodyParts3D OBJ anatomy assets", async () => {
  await access(new URL("../public/models/bodyparts3d/FJ1442.obj", import.meta.url));
  await access(new URL("../public/models/bodyparts3d/FJ1405.obj", import.meta.url));
  await access(new URL("../public/models/bodyparts3d/FJ3365.obj", import.meta.url));
});
