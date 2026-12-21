// Drives the vendored javac + TeaVM engine in the current global scope (a Worker, or the tests).
// The vendor script installs self.onmessage and answers with self.postMessage; we call it directly.
import { BLOCKED, wrap, parseResult, type EngineResult, type RunResult } from './java-core';

const nonce = () => Array.from(crypto.getRandomValues(new Uint32Array(2)), (n) => n.toString(36)).join('');

type Msg = { type: string; [k: string]: unknown };
type G = { onmessage: ((ev: { data: unknown }) => Promise<void>) | null; postMessage: (m: Msg) => void };

export class JavaEngine {
  private constructor(
    private readonly call: (data: unknown) => Promise<Msg>,
    private readonly base: string,
  ) {}

  /** Import the vendor script first (it sets self.onmessage), then boot with the teavm/ asset dir. */
  broken = false;

  /** Boot the toolchain again after a crash (needs fetch, so only before the worker is locked). */
  async reboot(): Promise<void> {
    await this.call({ cmd: 'init', baseUrl: this.base, persistFiles: false });
    this.broken = false;
  }

  static async boot(teavmBaseUrl: string): Promise<JavaEngine> {
    const g = globalThis as unknown as G;
    const vendor = g.onmessage;
    if (!vendor) throw new Error('java engine not loaded');
    g.onmessage = null;
    let pending: ((m: Msg) => void) | null = null;
    const realPost = g.postMessage;
    g.postMessage = (m: Msg) => {
      if (m?.type === 'progress') return;
      if (pending && (m.type === 'result' || m.type === 'initialized' || m.type === 'init-error')) pending(m);
      else realPost?.call(globalThis, m);
    };
    const call = async (data: unknown) => {
      const p = new Promise<Msg>((res) => (pending = res));
      await vendor({ data });
      const m = await p;
      pending = null;
      return m;
    };
    const init = await call({ cmd: 'init', baseUrl: teavmBaseUrl, persistFiles: false });
    if (init.type !== 'initialized') throw new Error(String(init.error ?? 'Java did not start'));
    return new JavaEngine(call, teavmBaseUrl);
  }

  async exec(code: string, opts: { check?: string; input?: string } = {}): Promise<RunResult> {
    const m = BLOCKED.exec(code);
    if (m) {
      const line = code.slice(0, m.index).split('\n').length;
      return { logs: [{ level: 'error', text: `Main.java:${line}: error: not available in Kodeboom` }], error: { name: 'CompileError', message: 'kodeboom: not available', line } };
    }
    const n = nonce();
    const r = (await this.call({ cmd: 'run', source: wrap(code, opts.check, n), mainClass: 'KbRun', input: opts.input ?? '' })) as EngineResult;
    // the engine itself threw (e.g. javac folding 10 / 0): its state is broken until it boots again
    if (r.error) this.broken = true;
    return parseResult(r, !!opts.check, n);
  }
}
