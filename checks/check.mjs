// Checks the algorithm in the published worker.js against the worked example, using fixed "random" bytes.
//   node check.mjs           checks everything against v.json
//   node check.mjs write     writes v.json again (takes about a minute: it also solves a stamp)
// The worked example always uses the real salt, whether the pages are in test mode or not.
import { readFileSync, writeFileSync } from 'fs';
const at = f => new URL(f, import.meta.url), dir = process.env.UI || '../register/';
const hex = b => Buffer.from(b).toString('hex'), bytes = h => Uint8Array.from(Buffer.from(h, 'hex'));
const counter = n => Uint8Array.from({ length: n }, (_, i) => i);
let fixed = false; // when true, every request for random bytes gets 00 01 02 ...
const real = globalThis.crypto, fake = { getRandomValues: a => fixed ? (a.set(counter(a.length)), a) : real.getRandomValues(a) };
const src = f => readFileSync(at(dir + f), 'utf8') + '\n';
const load = salt => { const self = {}; const w = new Function('self', 'postMessage', 'crypto', 'globalThis', src('lib.js') + src('mode.js') + (salt ? `self.SALT = ${JSON.stringify(salt)};\n` : '') + src('arweave.js') + src('stamp.js') + src('worker.js') + 'return { tidy, bake, keys, lock, open, solve, solved, slow, fast, stamped, codes, seal, unseal, jobs, sha256: lib.sha256 };')(self, () => {}, fake, Object.create(globalThis, { crypto: { value: fake } })); return { ...w, SALT: self.SALT } };
const w = load('OpenWillRegister');
const creator = ['19600131', 'Harcourt', 'Mill', 'Quigley'];
const opener = ['19850314', 'Bluebird', 'Patrick', "O'Keane"];
const card = { v: '0.1', for: 'opener', date: '2026-12-28T15:30Z', first: "O'Connell's Solicitors, Cork", ref: '1234567', signed: '2019', second: '12 Harbour Road, Cork, grey filing cabinet, top drawer' };
let bad = 0; const ok = (name, x) => { console.log(x ? 'pass ' : 'FAIL ', name); if (!x) bad++ };

const baked = await w.bake(opener), k = w.keys(baked);
fixed = true; const entry = w.lock(k.publicKey, card); fixed = false;
const got = { opener, tidied: opener.map(w.tidy), card: JSON.stringify(card), baked: hex(baked), padlock: hex(k.publicKey), entry: hex(entry) };
const codes = w.codes(baked), code = codes[0]; fixed = true; const reply = w.seal(code, k.publicKey); fixed = false;
got.invite = Buffer.from(code).toString('base64url'); got.reply = hex(reply);
if (process.argv[2] === 'write') {
  got.stamp = hex(Buffer.concat([...Array(8).keys()].map(part => w.solve({ type: 'opener', body: entry, part }))));
  got.replyStamp = hex(Buffer.concat([...Array(8).keys()].map(part => w.solve({ type: 'reply', body: reply, part }))));
  writeFileSync(at('v.json'), JSON.stringify(got, null, 1) + '\n'); console.log('wrote v.json');
}
const v = JSON.parse(readFileSync(at('v.json'), 'utf8'));
for (const x of Object.keys(got)) ok(x, JSON.stringify(got[x]) === JSON.stringify(v[x]));
console.log('baked', got.baked, '\nSHA-256 padlock', hex(w.sha256(k.publicKey)), '\nSHA-256 entry  ', hex(w.sha256(entry)), '\nsize', entry.length, '\nfirst invitation code', got.invite, '\nSHA-256 reply', hex(w.sha256(reply)), '\nsize', reply.length);
ok('stamp on the reply', w.stamped({ type: 'reply', body: reply, stamp: bytes(v.replyStamp) }));
const broken = reply.slice(); broken[99] ^= 1;
ok('an invitation code opens only its own reply', w.unseal(code, [broken, reply]).length === 1 && hex(w.unseal(code, [reply])[0]) === got.padlock && w.unseal(codes[1], [reply]).length === 0);
ok('every invitation code is different', new Set(codes.map(hex)).size === 24);
ok('stamp', w.stamped({ type: 'opener', body: entry, stamp: bytes(v.stamp) }));
ok('the fast code and the published library agree on every try', w.fast && [...Array(3000).keys()].every(i => { const h = counter(32), n = new Uint8Array(8); n[0] = i; n[5] = i >> 8; return w.solved(h, i % 8, n) === w.slow(h, i % 8, n) }));
ok('a stamp does not fit another mark', !w.stamped({ type: 'card', body: entry, stamp: bytes(v.stamp) }));
const other = entry.slice(); other[1500] ^= 1;
ok('a stamp does not fit another entry', !w.stamped({ type: 'opener', body: other, stamp: bytes(v.stamp) }));
ok('a changed entry does not open', w.open(k.secretKey, other) === null);

// The whole journey
const mine = (await w.jobs.creator(creator)).padlock, e = body => ({ body });
const chain = [e(w.lock(mine, { ...card, for: 'creator' })), e(entry)];
const find = async (a, x = w) => (await x.jobs.find({ answers: a, entries: chain })).cards.map(c => c.card.first), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const seen = (await w.jobs.find({ answers: creator, entries: chain })).cards;
ok('the creator opens only their own copy', seen.length === 1 && seen[0].i === 0 && seen[0].card.for === 'creator');
chain.unshift(e(w.lock(k.publicKey, { ...card, date: '2031-05-02T09:00Z', first: 'Byrne & Co, Galway' })));
const retyped = ['1985-03-14', 'BLUEBIRD ', ' patrick', 'OKEANE'];
ok('both cards open, newest first by the date inside, wherever they sit on the chain', same(await find(retyped), ['Byrne & Co, Galway', card.first]) && same((chain.reverse(), await find(retyped)), ['Byrne & Co, Galway', card.first]));
ok('one wrong answer opens nothing', (await find([...opener.slice(0, 2), "Saint Patrick's", ...opener.slice(3)])).length === 0);
const page = load(); console.log('salt used by the pages:', page.SALT);
if (page.SALT !== w.SALT) ok('test mode and the real salt never open each other\u2019s cards', (await find(opener, page)).length === 0);
console.log(["Ελληνική Οδός","Straße","Москва","東京都","İstanbul","हिन्दी","ＡＢＣ１２"].map(w.tidy).join('|'));
console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
