// Runs learner code on the same engine as the worker (vendor javac + TeaVM, public/teavm/), so tests see real Java errors.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { JavaEngine } from '../src/java-engine';
import type { RunResult } from '../src/java-core';
import type { Level } from '../src/levels';

const TEAVM = fileURLToPath(new URL('../public/teavm/', import.meta.url));
let engine: Promise<JavaEngine> | null = null;

export const getEngine = () =>
  (engine ??= (async () => {
    (globalThis as { self?: unknown }).self = globalThis;
    const real = globalThis.fetch;
    // the vendor engine reads its assets with fs in Node, but fetches the two classlib archives
    globalThis.fetch = (async (u: string | URL | Request, init?: RequestInit) =>
      typeof u === 'string' && u.startsWith('/') ? new Response(readFileSync(u)) : real(u, init)) as typeof fetch;
    await import('../vendor/worker-java.js');
    const { JavaEngine } = await import('../src/java-engine');
    return JavaEngine.boot(TEAVM);
  })());

export async function runJava(code: string, check?: string, input?: string): Promise<RunResult> {
  const e = await getEngine();
  const r = await e.exec(code, { check, input });
  if (e.broken) await e.reboot();
  return r;
}

export async function runLevel(level: Level, code: string, stage: 'break' | 'fix'): Promise<RunResult> {
  const st = stage === 'break' ? level.breakIt : level.fixIt;
  return runJava(code, st.check);
}
