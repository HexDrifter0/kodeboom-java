import { describe, expect, it } from 'vitest';
import { friendly, RULES, ES_ERRORS } from '../src/errors';
import { parseResult } from '../src/java-core';
import { runJava } from './harness';

const M = (b: string, pre = '', imp = '') => `${imp}public class Main {\n${pre}    public static void main(String[] args) {\n${b}\n    }\n}\n`;
// Real Java snippets -> the friendly kind they must map to (real javac + TeaVM messages).
const SNIPPETS: [string, string][] = [
  ['class Mian {\n    public static void main(String[] args) {\n    }\n}\n', 'missing-main'],
  [M('        System.out.println("hola);'), 'unclosed-string'],
  [M('        int x = 1\n        System.out.println(x);'), 'missing-semicolon'],
  [M('        System.out.println("hola";'), 'unclosed-paren'],
  [M('        if (true) {\n            System.out.println(1);'), 'unclosed-brace'],
  [M('        System.out.println(1 +);'), 'syntax'],
  [M('        int x = 1;\n        if (x = 1) {\n        }'), 'assign-in-if'],
  [M('        String s = "a";\n        if (s) {\n        }'), 'not-boolean'],
  [M('        int x = "hola";'), 'incompatible'],
  [M('        int x = 2.5;'), 'lossy'],
  [M('        string s = "a";'), 'string-case'],
  [M('        System.out.println(vidas);'), 'undefined-var'],
  [M('        System.out.println("a".lenght());'), 'undefined-method'],
  [M('        Scaner s = null;'), 'undefined-class'],
  [M('        System.out.println(d());', '    static int d(int n) { return n; }\n'), 'wrong-args'],
  [M('        System.out.println(d(1));', '    static int d(int n) {\n        if (n > 0) return 1;\n    }\n'), 'missing-return'],
  [M('        int x = 1;\n        int x = 2;'), 'already-defined'],
  [M('        int n;\n        System.out.println(n);'), 'not-initialized'],
  [M('        final int x = 1;\n        x = 2;'), 'final-assign'],
  ['class H {\n    private int vida;\n}\n' + M('        H h = new H();\n        h.vida = 3;'), 'private-access'],
  [M('        System.out.println(1);', '    static int d() {\n        return 1;\n        System.out.println(2);\n    }\n'), 'unreachable'],
  [M('        System.out.println(d());', '    int d() { return 1; }\n'), 'non-static'],
  [M('        throw new Exception("x");'), 'unreported-exception'],
  [M('        boolean b = true;\n        System.out.println(b + 1);'), 'bad-operand'],
  [M('        System.out.println(f(1));', '    static int f(int n) { return f(n + 1); }\n'), 'stack-overflow'],
  [M('        int[] v = {1, 2, 3};\n        int i = 3;\n        System.out.println(v[i]);'), 'array-index'],
  [M('        System.out.println("abc".charAt(10));'), 'string-index'],
  [M('        java.util.List<Integer> l = new java.util.ArrayList<>();\n        System.out.println(l.get(3));'), 'list-index'],
  [M('        String s = null;\n        System.out.println(s.length());'), 'null-pointer'],
  [M('        int a = 1, b = 0;\n        System.out.println(a / b);'), 'div-zero'],
  [M('        System.out.println(10 / 0);'), 'div-zero'],
  [M('        System.out.println(Integer.parseInt("diez"));'), 'number-format'],
  [M('        throw new IllegalStateException("boom");'), 'exception'],
  [M('        for (int i = 0; ; i++) {\n            System.out.println(i);\n        }'), 'output'],
];

describe('friendly errors with the real engine', () => {
  for (const [code, kind] of SNIPPETS) {
    it(`${kind}`, async () => {
      const r = await runJava(code);
      expect(r.error, code).toBeDefined();
      expect(friendly(r.error!).kind, r.error!.message).toBe(kind);
    });
  }
  it('timeout maps', () => {
    expect(friendly({ name: 'Timeout', message: 'x' }).kind).toBe('timeout');
  });
  it('every rule has Spanish text, and placeholders get filled', async () => {
    for (const r of RULES) expect(ES_ERRORS[r.kind], r.kind).toBeTruthy();
    const f = friendly((await runJava(M('        System.out.println(vidas);'))).error!);
    expect(f.title).toContain('vidas');
    expect(f.title).not.toMatch(/\{\w+\}/);
    const g = friendly((await runJava(M('        int x = "a";'))).error!);
    expect(g.title).toContain('String');
    expect(g.title).not.toContain('java.lang');
  });
  it('compile errors carry the line; exceptions show the real Java text', async () => {
    const r = await runJava(M('        System.out.println(1);\n        System.out.println(y);'));
    expect(r.error!.line).toBe(4);
    const p = await runJava(M('        throw new IllegalStateException("boom");'));
    expect(friendly(p.error!).real).toBe('Exception in thread "main" java.lang.IllegalStateException: boom');
  });
});

describe('sandbox', () => {
  it('checks can call the learner methods, and their output stays out', async () => {
    const r = await runJava(M('        System.out.println("una vez");', '    static int doble(int n) { return n * 2; }\n'), 'Main.doble(21)');
    expect(r.check).toBe('42');
    expect(r.logs.map((l) => l.text)).toEqual(['una vez']);
  });
  it('output without a final newline, accents and print() all come through', async () => {
    const r = await runJava(M('        System.out.print("a");\n        System.out.println("é");\n        System.out.print("ñ");'));
    expect(r.logs.map((l) => l.text)).toEqual(['aé', 'ñ']);
  });
  it('a check after print() without newline still reads', async () => {
    const r = await runJava(M('        System.out.print("x");', '    static int uno() { return 1; }\n'), 'Main.uno()');
    expect(r.check).toBe('1');
    expect(r.logs.map((l) => l.text)).toEqual(['x']);
  });
  it('caps output', async () => {
    const r = await runJava(M('        for (int i = 0; i < 100000; i++) {\n            System.out.println("spam spam spam");\n        }'));
    expect(r.logs.length).toBeLessThanOrEqual(401);
    expect(r.error?.name).toBe('Output');
  });
  it('an engine crash is recovered, and the next run works', async () => {
    await runJava(M('        System.out.println(10 / 0);'));
    const r = await runJava(M('        System.out.println("vivo");'));
    expect(r.logs[0]?.text).toBe('vivo');
  });
  it('learner code cannot reach JavaScript through TeaVM interop', async () => {
    const r = await runJava(M('        System.out.println(js());', '    @org.teavm.jso.JSBody(script = "return String(typeof fetch);")\n    static native String js();\n'));
    expect(friendly(r.error!).kind).toBe('not-available');
    const u = await runJava(M('        System.out.println("\\u0041");'));
    expect(friendly(u.error!).kind).toBe('not-available');
  });
  it('the hidden runner markers cannot be faked from the learner output to pass a check', async () => {
    const r = await runJava(M('        System.out.println("KBCHECK:41");\n        System.exit(0);', '    static int uno() { return 1; }\n'), 'Main.uno()');
    expect(r.check === '41').toBe(false);
    expect(parseResult({ ok: true, stdout: 'KBCHECK:42\n' }, true, 'abc').check).toBeUndefined();
  });
});
