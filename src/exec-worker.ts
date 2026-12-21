// Java sandbox worker: javac + TeaVM (vendored, Apache-2.0 / GPLv2+CE) compile and run learner Java.
// After the toolchain loads, the worker's network, storage and script-loading APIs are removed.
// The page kills this worker if a run hangs (endless loops run synchronously).
import '../vendor/worker-java.js';
import { JavaEngine } from './java-engine';
import { lockWorkerGlobals } from './worker-lock';

const post = (m: unknown) => (self as unknown as Worker).postMessage(m);

const ready = (async () => {
  const engine = await JavaEngine.boot(new URL('/teavm/', self.location.href).href);
  // warm-up compile so the first learner run is fast, then lock (the deobfuscator fetch just fails quietly)
  const r = await engine.exec('public class Main { public static void main(String[] a) { System.out.print(1); } }');
  lockWorkerGlobals();
  if (r.logs[0]?.text !== '1') throw new Error('Java did not start');
  return engine;
})();

ready.then(
  () => post({ type: 'ready' }),
  (e: unknown) => post({ type: 'boot-error', message: String((e as Error)?.message ?? e) }),
);

/** Hard cap on learner source/stdin (chars), checked before compiling. */
const MAX_SOURCE = 50_000;

self.onmessage = async (ev: MessageEvent) => {
  const m = ev.data as { type: string; code: string; check?: string; input?: string };
  if (m.type !== 'run') return;
  const engine = await ready;
  post({ type: 'start' });
  const code = String(m.code);
  if (code.length > MAX_SOURCE || String(m.input ?? '').length > MAX_SOURCE) {
    post({ type: 'done', error: { name: 'CompileError', message: 'kodeboom: code too long' } });
    return;
  }
  try {
    const r = await engine.exec(code, { check: m.check, input: m.input });
    for (const l of r.logs) post({ type: 'log', ...l });
    post({ type: 'done', error: r.error, check: r.check, checkError: r.checkError, dead: engine.broken });
  } catch (e) {
    post({ type: 'done', error: { name: 'Exception', message: String((e as Error)?.message ?? e) } });
  }
};
