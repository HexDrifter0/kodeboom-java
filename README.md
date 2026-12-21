# Kodeboom Java

**Aprende Java rompiéndolo.** 13 niveles + una tienda como proyecto final. Java de verdad (javac de OpenJDK, el de Minecraft, Android y clase de programación) en tu navegador, con los errores explicados de colega a colega. Gratis, sin cuentas.

Live: https://kodeboom-java.pages.dev · Roadmap: https://kodeboom.pages.dev

Every level has two steps:

1. **Rómpelo 💥:** you get working code and a challenge to break it in a specific way. The real Java error (a javac compile error, or an uncaught exception like `NullPointerException`) is caught and explained "de colega a colega", with the raw message next to it.
2. **Arréglalo 🔧:** you fix it and hit a goal that is checked automatically (a hidden Java expression runs after your `main` and can call your methods and classes).

Levels: `System.out.println`, typed variables and the famous `;`, int vs double, String methods, if/else, loops, arrays, static methods, exceptions with try/catch, `ArrayList`, `HashMap`, classes with `private`, and the final project **the hero's shop**.

## How it works

[`@live-codes/java-wasm`](https://www.npmjs.com/package/@live-codes/java-wasm) 0.1.0 (Apache-2.0): OpenJDK's `javac` plus the [TeaVM](https://teavm.org) compiler, both in WebAssembly, run in a Web Worker. Your code is compiled by real javac, turned into WasmGC by TeaVM and run in the same worker. A hidden runner class catches uncaught exceptions, caps output and runs the level check. After the toolchain loads, the worker's network, storage and script-loading APIs are removed. Endless loops are stopped by killing the worker. Nothing is sent to a server. Details in [ARCHITECTURE.md](ARCHITECTURE.md).

## Run it

```bash
bun install
bun run dev
bun run check            # typecheck + tests (real engine) + build
bun run verify-engine    # vendored engine matches vendor/engine.sha256
sh scripts/check-vendor.sh  # ...and is byte-for-byte the published npm package
```

The engine files are vendored (`vendor/worker-java.js`, `public/teavm/`, ~8 MB) so the site never loads code from a CDN.

## UI polish checklist (also the prompt for any AI touching the UI)

Keep every change inside these rules:

- No layout shift: reserve space for async content (console, status, fonts).
- Touch targets at least 44×44 px.
- Tabular numbers for counters, XP and line numbers.
- Line length around 65ch for reading text.
- No widows: `text-wrap: balance` on headings, `pretty` on paragraphs.
- Motion: ease-out, small stagger, interruptible (CSS transitions, no JS-locked animations), and off with `prefers-reduced-motion`.
- Clear affordance: buttons look pressable, visible focus ring.
- Skeleton/loading states instead of blank areas while the engine loads.
- Good empty and completed states (empty console, level done, course done).
- Progressive disclosure: hints and raw errors after the friendly line, not before.
- Safe area insets on notched phones.
- Tinted neutrals (no pure grey), themes written in OKLCH.
- Colour 60-30-10: 60% neutral paper, 30% ink/surfaces, 10% accent.
- One accent per language site (Java: Duke blue, `--accent`), used in at most 3 places: the main CTA (Run), progress, and the active level. Neutrals are tinted toward it.
- Blur test: blur the screenshot; the CTA and the active level must still be the first things you see.

AI helpers: answer tersely, send minimal diffs, and don't change behaviour you weren't asked to change.

## Languages

Español, English, Português (BR), Français, Deutsch, Italiano. Add `?lang=en` (or pt, fr, de, it) to force one.

## License

MIT for this code. The vendored engine: @live-codes/java-wasm and TeaVM are Apache-2.0; the bundled javac is OpenJDK, GPLv2 with the Classpath Exception (see `vendor/THIRD-PARTY-NOTICES.md`). Part of Kodeboom by HexDrifter.
