// The blockchain: writes locked entries to Arweave and reads every entry back. Answers, keys and unlocked cards never come here.
// "write" is a service that puts entries on Arweave without a wallet. "read" lists services that index Arweave. Any of them can be swapped.
self.CHAIN = (() => {
  const WRITE = 'https://upload.ardrive.io/v1/tx/solana', READ = ['https://turbo-gateway.com/graphql', 'https://ardrive.net/graphql'];
  const VERSION = '1.0', SIZES = { card: 2283, opener: 2283, reply: 1744 }, wait = ms => new Promise(r => setTimeout(r, ms));
  const url64 = b => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') };
  const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const ask = (url, o, ms) => fetch(url, { method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(ms), ...o });

  // An entry is its stamp followed by its locked copy or sealed reply. It's also written as a tag, so that one request can read a hundred entries.
  const tags = e => [['App-Name', self.LABEL], ['App-Version', VERSION], ['Mark', e.type], ['Entry', url64(e.data)]];
  async function send(bytes) {
    for (let i = 0; ; i++) {
      try { const r = await ask(WRITE, { headers: { 'content-type': 'application/octet-stream' }, body: bytes }, 30000);
        if (r.ok) return (await r.json()).id;
        if (r.status === 402) throw Object.assign(Error('Free writing has run out.'), { stop: true, full: true });
        if (r.status === 429) throw Object.assign(Error('The blockchain service is busy, so not everything was written. Keep this page open, wait a few minutes and press the button again.'), { stop: true });
        throw Error() } catch (e) { if (e.stop) throw e; if (i === 2) throw Error('The blockchain didn’t answer, so not everything was written. Check your connection and press the button again to carry on.') }
      await wait(1500 * (i + 1));
    }
  }
  async function page(url, after) {
    const query = `query($after:String,$label:[String!]!){transactions(first:100,after:$after,tags:[{name:"App-Name",values:$label},{name:"App-Version",values:["${VERSION}"]}]){pageInfo{hasNextPage}edges{cursor node{block{timestamp}tags{name value}}}}}`;
    const r = await ask(url, { headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables: { after, label: [self.LABEL] } }) }, 20000);
    const t = r.ok && (await r.json()).data?.transactions; if (!t) throw Error(); return t;
  }
  async function all(url) { const out = [];
    for (let after = null; ;) { const t = await page(url, after); for (const { node } of t.edges) out.push(node); if (!t.pageInfo.hasNextPage || !t.edges.length) return out; after = t.edges.at(-1).cursor } }
  // Reads from every service and puts the answers together. "missed" is how many of them didn't answer.
  async function list() {
    const got = await Promise.allSettled(READ.map(all)), seen = new Map();
    for (const g of got) if (g.status === 'fulfilled') for (const { block, tags } of g.value) {
      const v = n => tags.find(t => t.name === n)?.value || '', type = v('Mark'), text = v('Entry'); if (!Object.hasOwn(SIZES, type) || text.length !== SIZES[type]) continue;
      try { const d = un64(text), date = block ? block.timestamp * 1000 : null, was = seen.get(text); if (was) was.date ??= date; else seen.set(text, { type, date, stamp: d.slice(0, 64), body: d.slice(64) }) } catch (e) {} }
    return { entries: [...seen.values()], missed: got.filter(g => g.status !== 'fulfilled').length, of: READ.length };
  }
  return { tags, send, list, wait };
})();
