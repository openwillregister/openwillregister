#!/bin/sh
# Makes register/stamp.js from stamp.c. Run it in this folder. Needs clang and wasm-ld.
OUT=stamp.js; [ -d ../register ] && OUT=../register/stamp.js
clang --target=wasm32 -O3 -nostdlib -Wl,--no-entry -Wl,--strip-all -Wl,-z,stack-size=16384 -o /tmp/stamp.wasm stamp.c &&
printf "// Made from stamp.c by build-stamp.sh. Don't edit.\nself.STAMP = '%s';\n" "$(base64 -w0 /tmp/stamp.wasm)" > $OUT && wc -c $OUT
