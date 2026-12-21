// Shared by the worker and the tests: wraps learner Java for the javac + TeaVM engine
// (vendor/worker-java.js, assets in public/teavm/) and turns its result into structured errors.
import type { RawError } from './errors';

export interface LogLine {
  level: 'log' | 'error';
  text: string;
}
export interface RunResult {
  logs: LogLine[];
  error?: RawError;
  check?: unknown;
  checkError?: string;
}
/** What the vendor engine returns for one run. */
export interface EngineResult {
  ok?: boolean;
  stdout?: string;
  stderr?: string;
  error?: string;
  diagnostics?: { severity?: string | null; lineNumber?: number | string | null; message?: string | null }[];
}

export const MAX_LINES = 400;
export const MAX_CODE = 20000;
export const MAX_CHARS = 100000;
const TOO_MUCH = 'kodeboom: too much output';
/** Lines of learner code, so errors in the hidden runner (after it) can be told apart. */
export const codeLines = (code: string) => code.slice(0, MAX_CODE).split('\n').length;

/** Learner code + a hidden runner class: catches uncaught exceptions with their class name, then runs the check. */
/** Soft barrier (the locked worker is the real one): no TeaVM JS interop, and no \\u escapes that could spell it. */
export const BLOCKED = /org\s*\.\s*teavm|\\u/;

export function wrap(code: string, check?: string, nonce = ''): string {
  const EXC = `KBEXC${nonce}:`;
  const CHK = `KBCHECK${nonce}:`;
  const chk2 = check ? ` if (kbEnd.isEmpty()) kbOut.println("${CHK}" + (${check}));` : '';
  return `${code.slice(0, MAX_CODE)}
class KbRun { public static void main(String[] kbArgs) { final java.io.PrintStream kbOut = System.out; final java.io.ByteArrayOutputStream kbBuf = new java.io.ByteArrayOutputStream() { public void write(int b) { if (count >= ${MAX_CHARS}) throw new Error("${TOO_MUCH}"); super.write(b); } public void write(byte[] b, int o, int n) { for (int i = 0; i < n; i++) write(b[o + i]); } }; System.setOut(new java.io.PrintStream(kbBuf, true)); String kbEnd; try { Main.main(kbArgs); kbEnd = ""; } catch (Throwable kbT) { kbEnd = "\\n${EXC}" + kbT.getClass().getName() + ": " + kbT.getMessage(); } System.setOut(kbOut); kbOut.print(new String(kbBuf.toByteArray(), java.nio.charset.StandardCharsets.UTF_8) + kbEnd + "\\n");${chk2} } }
`;
}

// TeaVM runs on WasmGC: a few JVM checks surface as wasm traps. Give back the JVM's exception.
const TRAPS: [RegExp, string][] = [
  [/null reference|null pointer|null is not an object|Cannot read propert/i, 'java.lang.NullPointerException'],
  [/out of bounds array|array element access out of bounds|array index out of bounds/i, 'java.lang.ArrayIndexOutOfBoundsException'],
  [/Maximum call stack|too much recursion|call stack exhausted/i, 'java.lang.StackOverflowError'],
  [/divide by zero|integer divide|Division by zero/i, 'java.lang.ArithmeticException: / by zero'],
];

export function parseResult(r: EngineResult, hasCheck: boolean, nonce = ''): RunResult {
  const EXC = `KBEXC${nonce}:`;
  const CHK = `KBCHECK${nonce}:`;
  const res: RunResult = { logs: [] };
  const emit = (l: LogLine) => {
    if (res.logs.length < MAX_LINES) res.logs.push(l);
    else if (res.logs.length === MAX_LINES) res.logs.push({ level: 'error', text: '… (too many lines, stopping here)' });
  };
  const diag = (r.diagnostics ?? []).find((d) => d.severity === 'error');
  if (diag) {
    const line = Number(diag.lineNumber) || undefined;
    res.error = { name: 'CompileError', message: String(diag.message ?? ''), line };
    emit({ level: 'error', text: `Main.java:${line ?? '?'}: error: ${res.error.message}` });
    return res;
  }
  const lines = (r.stdout ?? '').split('\n');
  if (lines.at(-1) === '') lines.pop();
  for (const raw of lines) {
    let t = raw;
    const c = t.indexOf(CHK);
    if (c >= 0) {
      if (hasCheck) res.check = t.slice(c + CHK.length);
      t = t.slice(0, c);
    }
    const x = t.indexOf(EXC);
    if (x >= 0) {
      const m = t.slice(x + EXC.length).replace(/: null$/, '');
      res.error = m === `java.lang.Error: ${TOO_MUCH}` ? { name: 'Output', message: 'too much output' } : { name: 'Exception', message: m };
      t = t.slice(0, x);
    }
    if (t || (c < 0 && x < 0)) emit({ level: 'log', text: t });
  }
  while (res.logs.at(-1)?.text === '' && res.logs.at(-1)?.level === 'log') res.logs.pop();
  for (const t of (r.stderr ?? '').split('\n').filter(Boolean)) if (r.ok !== false) emit({ level: 'error', text: t });
  if (!res.error && r.ok === false) {
    const raw = (r.stderr || r.error || 'crash').split('\n')[0];
    const hit = TRAPS.find(([re]) => re.test(raw));
    res.error = { name: 'Exception', message: hit ? hit[1] : raw };
  }
  if (res.error) emit({ level: 'error', text: res.error.name === 'Output' ? '… (too much output, stopping here)' : `Exception in thread "main" ${res.error.message}` });
  if (hasCheck && !res.error && res.check === undefined) res.checkError = 'no check output';
  return res;
}
