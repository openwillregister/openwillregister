import { build } from 'esbuild';
await build({ entryPoints: ['lib-src.mjs'], bundle: true, format: 'iife', globalName: 'lib', outfile: '../register/lib.js',
  banner: { js: '/* Published libraries, bundled unchanged: @noble/post-quantum 0.8.1, @noble/curves 2.5.2, @noble/hashes 2.5.1, @noble/ciphers 2.5.0, hash-wasm 4.13.0 (MIT licences). Our own code is in worker.js. */' } });
