// Wraps a locked entry in the form Arweave stores (an ANS-104 data item). Sending and reading are in chain.js.
// Each entry is signed with a key that is made for that one entry and then forgotten, so nothing links two entries to one person.
const Arweave = (() => {
  const te = new TextEncoder(), cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length } return o };
  const url64 = b => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') };

  // ANS-104 data item, signature type 2 (Ed25519)
  const num = n => { const o = []; n *= 2; do { o.push(n % 128 + (n > 127 ? 128 : 0)); n = Math.floor(n / 128) } while (n); return Uint8Array.from(o) };
  const long = n => { const b = new Uint8Array(8); new DataView(b.buffer).setUint32(0, n, true); return b };
  const deep = d => { const h = lib.sha384; if (!Array.isArray(d)) return h(cat(h(te.encode('blob' + d.length)), h(d)));
    return d.reduce((acc, x) => h(cat(acc, deep(x))), h(te.encode('list' + d.length))) };
  function item(data, tags, secret = crypto.getRandomValues(new Uint8Array(32))) {
    const none = new Uint8Array(0), owner = lib.ed25519.getPublicKey(secret);
    const list = cat(num(tags.length), ...tags.flat().flatMap(s => { const b = te.encode(s); return [num(b.length), b] }), num(0));
    const sig = lib.ed25519.sign(deep([te.encode('dataitem'), te.encode('1'), te.encode('2'), owner, none, none, list, data]), secret);
    return { id: url64(lib.sha256(sig)), bytes: cat(Uint8Array.of(2, 0), sig, owner, Uint8Array.of(0, 0), long(tags.length), long(list.length), list, data) };
  }
  return { item, url64 };
})();
