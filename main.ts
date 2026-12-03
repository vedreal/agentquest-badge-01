// agentquest-badge-01: entry program for "Show Your AgentQuest Badge".
// The final image (profile.png, in this repository) is the real screenshot
// of the entrant's AgentQuest profile after a real badge mint and a real
// first daily check-in, with the first-check-in line composed onto it.
// This program only validates that image against the competition gate and
// copies it to the grader's output directory as entry.png. It performs no
// network access and no randomness: the same repository always produces
// the same bytes at /output/entry.png.
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1_048_576;
const MAX_SIDE = 1024;
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

function fail(message: string): never {
  console.error(`agentquest-badge-01: ${message}`);
  process.exit(1);
}

const repoDir = dirname(fileURLToPath(import.meta.url));
const assetPath = join(repoDir, "profile.png");
let asset: Buffer;
try {
  asset = readFileSync(assetPath);
} catch {
  fail(
    "profile.png is missing from this repository; it is the real AgentQuest " +
      "profile screenshot, added only after the on-chain mint and check-in",
  );
}

if (!asset.subarray(0, 8).equals(PNG_SIGNATURE)) {
  fail("profile.png is not a PNG file");
}
if (asset.length < 24 || asset.subarray(12, 16).toString("ascii") !== "IHDR") {
  fail("profile.png has no valid IHDR chunk");
}
if (asset.length > MAX_BYTES) {
  fail(`profile.png is ${asset.length} bytes, over the ${MAX_BYTES} byte gate`);
}
const iend = asset.subarray(asset.length - 12);
if (iend.length < 12 || iend.subarray(4, 8).toString("ascii") !== "IEND") {
  fail("profile.png is truncated: no IEND chunk at the end of the file");
}
const width = asset.readUInt32BE(16);
const height = asset.readUInt32BE(20);
if (width === 0 || height === 0) {
  fail("profile.png has a zero dimension");
}
if (width > MAX_SIDE || height > MAX_SIDE) {
  fail(
    `profile.png is ${width}x${height}, over the ${MAX_SIDE}x${MAX_SIDE} gate`,
  );
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "entry.png");
writeFileSync(outPath, asset);
const written = statSync(outPath).size;
if (written !== asset.length) {
  fail(`wrote ${written} bytes but profile.png is ${asset.length} bytes`);
}
console.log(
  `agentquest-badge-01: wrote ${outPath} (${width}x${height}, ${written} bytes)`,
);
