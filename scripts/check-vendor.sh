#!/bin/sh
# The Java engine is vendored from npm (@live-codes/java-wasm 0.1.0, Apache-2.0).
# CI downloads the published tarball, checks npm's integrity hash, and checks that
# every vendored file is byte-for-byte the published one.
set -eu
URL=https://registry.npmjs.org/@live-codes/java-wasm/-/java-wasm-0.1.0.tgz
SRI=sha512-9eTN3tTKz368xMgHSeT7PcaXxw8APmi3yLq2QYdAI8QDdc2dK0a8gkk9F6bMK7Cv+T/hNmJnrcp5Hi362/iPqw==
T=$(mktemp -d)
curl -fsSL "$URL" -o "$T/p.tgz"
GOT="sha512-$(openssl dgst -sha512 -binary "$T/p.tgz" | base64 -w0)"
[ "$GOT" = "$SRI" ] || { echo "tarball integrity mismatch"; exit 1; }
tar -xzf "$T/p.tgz" -C "$T"
cmp "$T/package/dist/worker-java.js" vendor/worker-java.js
for f in compiler.wasm compiler.wasm-deobfuscator.wasm runtime-classlib-teavm.bin compile-classlib-teavm.bin; do
  cmp "$T/package/dist/teavm/$f" "public/teavm/$f"
done
cmp "$T/package/LICENSE" vendor/LICENSE-java-wasm
echo "vendored engine matches @live-codes/java-wasm 0.1.0"
