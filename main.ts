// Entry program for a make.fun video-on-X bounty (Node 22, standard library only).
//
// The entry is the post itself: an AI agent made a short video about building a
// tiny browser game from one prompt, the video goes on X as a native video from a
// public account with make.fun / @makefunai and a play code in its text, and this
// program hands the post's address to the gate. All it does is copy POST.json
// from the repository root to the output directory, byte for byte, so the two
// grader runs write identical files. No network, no wall clock, no files
// outside the repository, no environment secrets.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR stand
// in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The post's address must be an X status URL: https://x.com/<handle>/status/<id>
// (twitter.com works too). The placeholder the repository ships with is refused
// by the gate on purpose; replace it with the real post before submitting.
const POST_URL_RE = /^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/[^/]+\/status\/\d+$/;

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

const sourcePath = join(BOT_DIR, 'POST.json');
let raw: Buffer;
try {
  raw = readFileSync(sourcePath);
} catch (err) {
  fail(`could not read ${sourcePath}: ${(err as Error).message}`);
}

let post: unknown;
try {
  post = JSON.parse(raw!.toString('utf8'));
} catch (err) {
  fail(`POST.json is not valid JSON: ${(err as Error).message}`);
}

if (typeof post !== 'object' || post === null || Array.isArray(post)) {
  fail('POST.json must be a JSON object like {"url": "https://x.com/<handle>/status/<id>"}');
}
const url = (post as { url?: unknown }).url;
if (typeof url !== 'string' || url.length === 0) {
  fail('POST.json must carry a "url" string');
}
if (!POST_URL_RE.test(url)) {
  // Still copy it: the gate, not this program, decides what counts as a post.
  // Warn so a placeholder is never submitted by accident.
  console.error(`main.ts: warning: ${url} is not an X post address yet; replace the placeholder before submitting`);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
const outputPath = join(OUTPUT_DIR, 'POST.json');
try {
  writeFileSync(outputPath, raw!);
} catch (err) {
  fail(`could not write ${outputPath}: ${(err as Error).message}`);
}

// Self-check: the copy must be byte for byte the source, so the grader's two
// runs can never disagree about what was handed in.
let written: Buffer;
try {
  written = readFileSync(outputPath);
} catch (err) {
  fail(`could not read back ${outputPath}: ${(err as Error).message}`);
}
if (!written!.equals(raw!)) {
  fail(`${outputPath} differs from ${sourcePath} after copying`);
}
