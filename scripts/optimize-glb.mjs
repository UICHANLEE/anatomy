import { mkdir } from "node:fs/promises";
import { basename, dirname, extname, resolve } from "node:path";
import { spawn } from "node:child_process";

const [, , maybeProfile, maybeInput, maybeOutput] = process.argv;
const knownProfiles = new Set(["realtime", "small"]);
const profile = knownProfiles.has(maybeProfile) ? maybeProfile : "realtime";
const input = knownProfiles.has(maybeProfile) ? maybeInput : maybeProfile;
const output = knownProfiles.has(maybeProfile) ? maybeOutput : maybeInput;

if (!input) {
  console.error("Usage: npm run optimize:glb[:realtime|:small] -- <input.glb> [output.glb]");
  process.exit(1);
}

const inputPath = resolve(input);
const extension = extname(inputPath);
const outputPath =
  output
    ? resolve(output)
    : resolve(
        "public/models",
        `${basename(inputPath, extension)}.${profile}.glb`,
      );

const profiles = {
  realtime: [
    "optimize",
    inputPath,
    outputPath,
    "--compress",
    "meshopt",
    "--meshopt-level",
    "high",
    "--simplify",
    "true",
    "--simplify-ratio",
    "0.65",
    "--simplify-error",
    "0.00008",
    "--texture-compress",
    "webp",
    "--texture-size",
    "1024",
    "--instance",
    "true",
    "--join",
    "true",
    "--weld",
    "true",
  ],
  small: [
    "optimize",
    inputPath,
    outputPath,
    "--compress",
    "quantize",
    "--simplify",
    "true",
    "--simplify-ratio",
    "0.45",
    "--simplify-error",
    "0.0002",
    "--texture-compress",
    "webp",
    "--texture-size",
    "768",
    "--instance",
    "true",
    "--join",
    "true",
    "--weld",
    "true",
  ],
};

await mkdir(dirname(outputPath), { recursive: true });

const child = spawn("npx", ["gltf-transform", ...profiles[profile]], {
  stdio: "inherit",
});

child.on("exit", (code) => {
  if (code === 0) {
    console.log(`Optimized ${profile} GLB written to ${outputPath}`);
  }
  process.exit(code ?? 1);
});
