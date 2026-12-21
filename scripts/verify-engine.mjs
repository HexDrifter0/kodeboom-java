// Checks the vendored Java engine (from @live-codes/java-wasm 0.1.0) against vendor/engine.sha256.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
let bad = 0;
for (const line of readFileSync('vendor/engine.sha256', 'utf8').trim().split('\n')) {
  const [want, file] = line.split(/\s+/);
  const got = createHash('sha256').update(readFileSync(file)).digest('hex');
  if (got !== want) { console.error(`${file} does not match vendor/engine.sha256`); bad = 1; }
}
process.exit(bad);
