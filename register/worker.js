// The algorithm from Part 2 of the spec, version 1.0. It runs off the main page so the page stays responsive.
// Answers and keys stay in this file's memory. Nothing here saves or sends anything.
if (typeof lib === 'undefined') importScripts('lib.js', 'mode.js', 'arweave.js', 'stamp.js');
const te = new TextEncoder(), td = new TextDecoder(), none = new Uint8Array(0);
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length } return o };
const NAME = 'OpenWillRegister 1.0';

// Step 1: tidy
const tidy = s => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '');

// Step 2: bake the four answers into 32 bytes. WebAssembly when the browser allows it, plain JavaScript when it doesn't.
async function bake(answers) {
  const pw = te.encode(answers.map(tidy).join('\n'));
  try { return await lib.argon2wasm({ password: pw, salt: te.encode(self.SALT), iterations: 20, parallelism: 1, memorySize: 262144, hashLength: 32, outputType: 'binary' }) }
  catch (e) { return lib.argon2js(pw, te.encode(self.SALT), { t: 20, m: 262144, p: 1, dkLen: 32 }) }
}

// Step 3: make the key pair. The public key is the padlock: it can lock a card but can't open one.
const keys = baked => lib.kem.keygen(lib.expand(lib.sha256, baked, te.encode(`${NAME} opener`), 32));

// Step 4: lock a copy of the card with one person's padlock. HPKE base mode, KEM 0x647a, KDF 0x0001, AEAD 0x0003.
const SUITE = cat(te.encode('HPKE'), Uint8Array.of(0x64, 0x7a, 0, 1, 0, 3)), V = te.encode('HPKE-v1');
const lx = (salt, label, ikm) => lib.extract(lib.sha256, cat(V, SUITE, te.encode(label), ikm), salt);
const le = (prk, label, info, n) => lib.expand(lib.sha256, prk, cat(Uint8Array.of(n >> 8, n & 255), V, SUITE, te.encode(label), info), n);
const context = cat(Uint8Array.of(0), lx(none, 'psk_id_hash', none), lx(none, 'info_hash', te.encode(NAME)));
const cipher = shared => { const s = lx(shared, 'secret', none); return lib.chacha(le(s, 'key', context, 32), le(s, 'base_nonce', context, 12)) };
const SIZE = 1648; // 1,120 bytes of encapsulated key, 512 of padded card, 16 of tag
function lock(padlock, card) {
  const m = te.encode(JSON.stringify(card)); if (m.length > 512) throw Error('That’s too long to lock. Shorten the locations.');
  const padded = new Uint8Array(512).fill(32); padded.set(m);
  const { cipherText, sharedSecret } = lib.kem.encapsulate(padlock);
  return cat(cipherText, cipher(sharedSecret).encrypt(padded));
}
function open(secret, body) {
  if (body.length !== SIZE) return null;
  try { return JSON.parse(td.decode(cipher(lib.kem.decapsulate(body.subarray(0, 1120), secret)).decrypt(body.subarray(1120)))) } catch (e) { return null }
}

// Step 5: the effort stamp. Eight small puzzles, each slow to solve and quick to check.
const stampHash = (type, body) => lib.sha256(cat(te.encode(`${NAME} stamp ${type}\n`), body));
// stamp.js is the same puzzle as fast code, because some browsers run ordinary JavaScript very slowly. Without WebAssembly, the library does it all.
const fast = (() => { try { const w = new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(self.STAMP), c => c.charCodeAt(0)))).exports, at = w.input();
  return { w, load: (hash, part, nonce) => { const m = new Uint8Array(w.memory.buffer, at, 41); m.set(hash); m[32] = part; m.set(nonce, 33) }, nonce: () => new Uint8Array(w.memory.buffer, at + 33, 8).slice() } } catch (e) { return null } })();
const slow = (hash, part, nonce) => { const h = lib.argon2js(cat(hash, Uint8Array.of(part)), nonce, { t: 1, m: 64, p: 1, dkLen: 32 }); return h[0] === 0 && h[1] < 16 };
const solved = (hash, part, nonce) => { if (!fast) return slow(hash, part, nonce); fast.load(hash, part, nonce); return fast.w.check() === 1 };
function solve({ type, body, part }) {
  const hash = stampHash(type, body), nonce = crypto.getRandomValues(new Uint8Array(8)), v = new DataView(nonce.buffer);
  if (fast) { fast.load(hash, part, nonce); if (fast.w.solve(0xffffffff) && slow(hash, part, fast.nonce())) return fast.nonce() } // the published library checks every answer
  for (let i = 0; ; i++) { v.setUint32(4, i); if (solved(hash, part, nonce)) return nonce }
}
function stamped({ type, body, stamp }) {
  if (stamp.length !== 64) return false;
  const hash = stampHash(type, body);
  for (let i = 0; i < 8; i++) if (!solved(hash, i, stamp.subarray(i * 8, i * 8 + 8))) return false;
  return true;
}

// Step 7: invitations and replies. The creator's own answers make the codes, so any device can make them again.
// A code goes to one opener in their link. It can't open a card. It seals their reply, which is only their padlock.
const codes = baked => Array.from({ length: 24 }, (_, i) => lib.expand(lib.sha256, baked, te.encode(`${NAME} invite ${i + 1}`), 16));
const sealer = (code, nonce) => lib.chacha(lib.sha256(cat(te.encode(`${NAME} reply\n`), code)), nonce);
const seal = (code, padlock) => { const nonce = crypto.getRandomValues(new Uint8Array(12)); return cat(nonce, sealer(code, nonce).encrypt(padlock)) };
const unseal = (code, bodies) => bodies.flatMap(b => { try { return [sealer(code, b.subarray(0, 12)).decrypt(b.subarray(12))] } catch (e) { return [] } });

// Step 6: find. Every card that opens, newest first by the date inside the card.
const find = (secret, entries) => entries.flatMap((e, i) => { const card = open(secret, e.body); return card && typeof card.first === 'string' ? [{ i, card }] : [] })
  .sort((a, b) => String(b.card.date).localeCompare(String(a.card.date)));

const jobs = {
  lock: ({ padlock, card }) => lock(padlock, card),
  creator: async answers => { const b = await bake(answers); return { padlock: keys(b).publicKey, codes: codes(b) } },
  reply: async ({ answers, code }) => seal(code, keys(await bake(answers)).publicKey),
  replies: ({ codes, bodies }) => codes.map(c => unseal(c, bodies)),
  solve,
  stamped: entries => entries.map(stamped),
  find: async ({ answers, entries }) => { const b = await bake(answers); return { cards: find(keys(b).secretKey, entries), codes: codes(b) } },
  // Wraps a locked entry for Arweave, signed with a key made for this entry alone.
  item: ({ data, tags }) => Arweave.item(data, tags),
};
self.onmessage = async ({ data: { id, job, arg } }) => {
  try { postMessage({ id, ok: await jobs[job](arg) }) } catch (e) { postMessage({ id, error: e.message || String(e) }) }
};
postMessage({ ready: true });
