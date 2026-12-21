# Architecture

## Files

- `vendor/worker-java.js` + `public/teavm/*`: the engine, vendored unchanged from `@live-codes/java-wasm` 0.1.0 (Apache-2.0). It bundles OpenJDK `javac` and the TeaVM compiler as WebAssembly (`compiler.wasm`), the javac SDK (`compile-classlib-teavm.bin`) and TeaVM's class library (`runtime-classlib-teavm.bin`). `scripts/check-vendor.sh` downloads the npm tarball, checks npm's sha512 integrity and compares every vendored file byte for byte; `vendor/engine.sha256` + `bun run verify-engine` pin the hashes. Both run in CI.
- `src/java-core.ts`: `wrap` appends a hidden `KbRun` class after the learner code. It swaps `System.out` for a capped buffer (100 000 bytes; going over throws an `Error`), calls `Main.main`, catches any `Throwable` and prints it after a per-run random marker, then prints the level check after another marker. `parseResult` turns the engine result into console lines and one error (`CompileError` with line from javac diagnostics, `Exception`, `Output`). TeaVM on WasmGC turns a few JVM checks into wasm traps (null reference, array bounds, stack overflow); those are mapped back to the Java exception names. Lines stay aligned because the runner comes after the learner code.
- `src/java-engine.ts`: drives the vendor worker script in the current global scope (it installs `self.onmessage`; we take it over and call it directly). If the engine itself throws (javac's constant folder crashes on `10 / 0`), it is marked broken: the worker is replaced, the tests reboot it.
- `src/exec-worker.ts`: built separately (`vite.worker.config.ts`) to `dist/exec-worker.js`. Boots the toolchain, runs one warm-up compile, then calls `lockWorkerGlobals` before any learner code runs.
- `src/runner.ts`: one warm worker, 8 s timeout (TeaVM generation takes ~0.7 s per run). A tight loop cannot be interrupted, so the page terminates the worker and starts a fresh one.
- `src/levels.ts`: the 13 levels. `src/errors.ts`: real javac / JVM error -> friendly text.
- `src/progress.ts`, `src/theme.*`, `public/theme-boot.js`, `src/main.ts`: same as the other Kodeboom courses.

## Security model

| Layer | What it does |
| --- | --- |
| Source filter | Code mentioning `org.teavm` (TeaVM's JS interop, e.g. `@JSBody`) or any `\u` escape (which javac decodes before parsing and could spell it) is refused before compiling. Soft barrier, tested. |
| Class library | TeaVM's subset of java.lang / java.util / java.io: no sockets, no processes, no real file system (an in-memory one, wiped every run). |
| Worker | `lockWorkerGlobals` removes fetch, XHR, WebSocket, importScripts, IndexedDB, caches, navigator and friends before learner code runs. No DOM, cookies or page storage. Worker CSP: `script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval'`, `connect-src 'self'`. `unsafe-eval` is required: TeaVM's JS glue builds its interop functions with `new Function` (verified: without it the engine does not start). It only applies inside the locked worker; even code that got past the source filter would run in a worker with no network, storage, DOM or script loading. |
| Page | Learner output is rendered as text. Page CSP: `default-src 'none'`, no `unsafe-*`, `frame-ancestors 'none'`. |
| Limits | 100 KB / 400 lines of output, 20k chars of code, hard worker timeout. |

`test/headers.test.ts` fails CI if either CSP loosens past this; `test/errors.test.ts` checks the source filter, the crash recovery, the output cap and that faked markers can't pass a check.

## Simplify pass

- **Reviewer:** ChatGPT (free tier), different from the builder (Claude). Input: `reviews/simplify-java.md` (java-core, java-engine, exec-worker, runner).
- **Result (2026-12-21):** "No changes recommended." 0 diffs. It flagged output limiting, trap translation, nonce parsing, worker lifecycle and engine reboot as places where cutting would risk behaviour.
- Tests stay green (no code changed).

## Pre-release security review

- **Reviewer:** ChatGPT (free tier), 2026-12-21, from `reviews/review-java.md`. 10 PASS, 2 FAIL, both fixed:
  - **7 Debug off:** production build has `sourcemap: false`, no `console.*` or `debugger` in `src/`, no debug flags. Confirmed by grep; now PASS.
  - **9 Input validation:** the worker now refuses source or stdin over 50 000 chars (`MAX_SOURCE`) before compiling. Now PASS.
- PASS: secrets, headers/CSP, CORS, rate limits (8 s timeout + worker kill), upload limits (200 KB import), deps (lockfile, audit, pinned actions, vendor sha512), private files, XSS (textContent only), storage (localStorage only), CI security.
