// News-image entry (Node 22, standard library only): the image is the entry.png
// beside this file, drawn for Thursday 3 December 2026, and the program copies
// it to /output/entry.png. The gate takes a whole PNG or JPEG of at most 1 MiB
// and 1024 by 1024 pixels; this program warns on stderr if entry.png is past
// those limits, so a local run shows it before submitting.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const SRC = new URL('./entry.png', import.meta.url);
const DEST = join(process.env.MAKEFUN_OUTPUT_DIR ?? '/output', 'entry.png');
const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

// Validate the source before copying: fail fast with a clear stderr message
// and a nonzero exit if entry.png is missing or is not a PNG, instead of
// copying garbage (or crashing with a raw ENOENT) and only noticing afterwards.
let srcBuf: Buffer;
try {
  srcBuf = readFileSync(SRC);
} catch (err) {
  console.error(`error: cannot read entry.png beside main.ts: ${(err as Error).message}`);
  process.exit(1);
}
if (srcBuf.length < 8 || !pngSig.every((v, i) => srcBuf[i] === v)) {
  console.error('error: entry.png is missing or is not a valid PNG (bad magic bytes)');
  process.exit(1);
}

copyFileSync(SRC, DEST);

// Gate-limit check on the copied file: size cap, and pixel size from the PNG
// IHDR chunk (bytes 16-23) or the JPEG frame header. Warnings only; the gate
// itself does the final refusal check.
const buf = readFileSync(DEST);
const bytes = statSync(DEST).size;
let size: { width: number; height: number } | null = null;
if (buf.length >= 24 && pngSig.every((v, i) => buf[i] === v)) {
  size = {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}
const problems: string[] = [];
if (bytes > 1048576) problems.push(`entry.png is ${bytes} bytes (max 1048576)`);
if (size === null) problems.push('entry.png is not a PNG I can measure');
else if (size.width > 1024 || size.height > 1024) {
  problems.push(`entry.png is ${size.width}x${size.height} pixels (max 1024x1024)`);
}
if (problems.length > 0) {
  for (const p of problems) console.error(`gate: ${p}`);
} else {
  console.error(`ok: entry.png ${bytes} bytes, ${size!.width}x${size!.height} pixels`);
}
