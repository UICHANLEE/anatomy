import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

test("defines the Anatomy Load Lab interactive surface", async () => {
  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

  assert.match(page, /ANATOMY/);
  assert.match(page, /LOAD LAB/);
  assert.match(page, /Barbell squat/);
  assert.match(page, /Vastus lateralis/);
  assert.match(page, /Gluteus maximus/);
  assert.match(page, /activationAt/);
  assert.match(page, /TrendChart/);
  assert.match(page, /BodyModel/);
  assert.match(page, /ActualAnatomyViewer/);
  assert.match(page, /import\("three"\)/);
  assert.match(page, /CapsuleGeometry/);
  assert.match(page, /Raycaster/);
  assert.match(page, /predictActivationWithOnnx/);
  assert.match(page, /quantizedActivationAt/);
  assert.match(css, /\.stage/);
  assert.match(css, /\.anatomy-live/);
  assert.match(css, /\.anatomy-canvas/);
  assert.match(css, /\.muscle/);
  assert.match(css, /\.trend-canvas/);
});

test("ships the generated social card asset", async () => {
  await access(new URL("../public/og.png", import.meta.url));
});

test("keeps optimization tooling wired", async () => {
  const packageJson = await readFile(new URL("../package.json", import.meta.url), "utf8");
  const optimizer = await readFile(new URL("../scripts/optimize-glb.mjs", import.meta.url), "utf8");
  const runtime = await readFile(new URL("../app/activation-runtime.ts", import.meta.url), "utf8");

  assert.match(packageJson, /"onnxruntime-web"/);
  assert.match(packageJson, /"optimize:glb:realtime"/);
  assert.match(optimizer, /--compress/);
  assert.match(optimizer, /meshopt/);
  assert.match(optimizer, /quantize/);
  assert.match(runtime, /anatomy-load-int8\.onnx/);
  assert.match(runtime, /graphOptimizationLevel/);
});
