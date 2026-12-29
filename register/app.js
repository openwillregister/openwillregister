{
const $ = id => document.getElementById(id), all = (q, el = document) => [...el.querySelectorAll(q)], esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const Q = [
  ['Your date of birth', ''],
  ['Who first paid you to work?', 'Any job counts, such as a paper round. First word of their name'],
  ['What street did you live on when you left school?', 'Just the name: “Patrick”, not “Patrick Street”. No house number'],
  ['Your closest friend’s surname when you left school', 'If they’ve changed it since, the one they had then']];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const CREATOR = ['19600131', 'Harcourt', 'Mill', 'Quigley'];
const PEOPLE = [
  { n: 'Niamh', a: ['19850314', 'Bluebird', 'Patrick', 'Keane'] },
  { n: 'Tomasz', a: ['19791102', 'Marlowe', 'Lipowa', 'Nowak'] },
  { n: 'Grace', a: ['19910728', 'Fenwick', 'Station', 'Bello'] }];
const EXAMPLE = { first: 'O’Connell’s Solicitors, Cork', ref: '1234567', signed: '2019', second: '12 Harbour Road, Cork, grey filing cabinet, top drawer' };
const F = ['first', 'ref', 'signed', 'second'], MAX = 32, MORE = 3, LIMIT = 4, TEST = self.TEST;
/* the test version only: a notice, made-up people to fill in, and a box to tick. The live page has none of this. */
if (TEST) { const tick = id => `<label class="check"><input type="checkbox" id="${id}"><span>Everything I’ve typed is made up.</span></label>`, people = id => `<details class="demo"><summary>Use made-up answers</summary><div class="row" id="${id}"></div></details>`, mini = (id, t) => `<button class="mini" id="${id}">${t}</button>`;
  for (const [id, html] of [['beta', '<div class="who" id="testnote"><p><b>This is a test on the real Arweave blockchain. Use made-up details only.</b> Nothing written here can ever be deleted.</p><button class="mini" id="reset">Forget everything on this device</button><p class="note" id="timing" role="status" hidden></p></div>'],
    ['first', mini('fillme', 'Fill this in with a made-up person')], ['lock', tick('fake')], ['chk', mini('fillcheck', 'Use the made-up answers')], ['padq', mini('fillpad', 'Use the made-up answers')], ['you', people('fillask')], ['sendmine', tick('fakepad')], ['six', people('fills')]]) { const x = $(id); (id === 'first' ? x.closest('.two') : id === 'lock' || id === 'sendmine' ? x.parentElement : x).insertAdjacentHTML('beforebegin', html) }
  $('beta').remove() }
const madeUp = id => TEST && !$(id).checked ? [id, 'This is a test that can’t be undone. Tick the box if everything is made up.'] : null, untick = id => { if (TEST) $(id).checked = false };
const HINT = '<p class="note">This is a hint, not a will or a legal record. Finding nothing doesn’t mean there is no will.</p>';

/* wording. messages.js holds the words a site may change. A line that's missing there uses the words here. */
const MSG = {}; for (const l of (self.MESSAGES || '').split('\n')) { const m = /^\s*([a-z][a-z0-9-]*)\s*:\s*(.*\S)\s*$/.exec(l); if (m) MSG[m[1]] = m[2] }
const T = (key, text, v = {}) => (MSG[key] || text).replace(/\{(\w+)\}/g, (m, k) => k in v ? v[k] : m), H = (...x) => esc(T(...x));
// The off switch, in messages.js. When new cards are off, only Unlock and Numbers work.
const OFF = /^(off|no|stop)/i.test(MSG['new-cards'] || '');
for (const e of all('[data-t]')) if (MSG[e.dataset.t]) e.innerHTML = esc(MSG[e.dataset.t]).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

/* settings */
const S = self.SETTINGS || {}, C = S.colours || {}, root = document.documentElement.style;
if (S.title) $('title').textContent = S.title; if (S.intro) $('intro').textContent = S.intro;
if (S.privacy) $('privacy').href = S.privacy; if (S.feedback) { $('mail').textContent = S.feedback; $('feedback').hidden = false }
if (S.siteLink) $('home').href = S.siteLink; if (S.siteName) $('home').textContent = S.siteName;
if (S.logo) { const g = new Image(); g.src = S.logo; g.alt = S.siteName || ''; $('home').replaceChildren(g) }
for (const [k, v] of [['--wall', C.background], ['--door', C.main], ['--brass', C.accent]]) if (v) root.setProperty(k, v);

/* bytes and text */
const b64 = b => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s) }, un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const url64 = b => b64(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), unurl = s => un64(s.replace(/-/g, '+').replace(/_/g, '/'));
const day = ms => new Date(ms).toLocaleDateString('en-IE', { day: 'numeric', month: 'long', year: 'numeric' });
// An invitation's code is 16 bytes, written as 22 characters.
const readCode = s => { try { return /^[\w-]{22}$/.test(s) ? unurl(s) : null } catch (e) { return null } };

/* workers: one for keys, and a few more while a stamp is being made */
function start() { return new Promise((ok, no) => { const w = new Worker('worker.js'), jobs = {}; let next = 0;
  w.onerror = e => no(Error(e.message || 'The locking code could not start.'));
  w.onmessage = ({ data: d }) => { if (d.ready) return ok({ run: (job, arg) => new Promise((ok, no) => { jobs[++next] = { ok, no }; w.postMessage({ id: next, job, arg }) }), end: () => w.terminate() });
    const j = jobs[d.id]; delete jobs[d.id]; d.error ? j.no(Error(d.error)) : j.ok(d.ok) } }) }
const SLOW = { creator: 'making the key', reply: 'making the key', find: 'making the key and trying every box', stamped: 'checking stamps' };
const main = start(), run = async (job, arg) => { const r = async () => (await main).run(job, arg); return SLOW[job] && busyNow ? timed(SLOW[job], r) : r() };
async function stamp(type, body, tick) {
  const parts = [...Array(8).keys()], out = new Uint8Array(64); let done = 0;
  await Promise.all(Array.from({ length: Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)) }, async () => { const w = await start();
    try { while (parts.length) { const part = parts.shift(); out.set(await w.run('solve', { type, body, part }), part * 8); tick(++done) } } finally { w.end() } }));
  return out;
}

/* What this device remembers: names you type, the invitation codes, who has answered, and which entries it wrote. Never an answer, a key or an unlocked card. */
const KEEP = 'willcards-1.0-' + self.LABEL, load = none => { try { return JSON.parse(localStorage.getItem(KEEP)) || none } catch (e) { return none } };
let chain = [], replies = [], missed = 0, offline = false, mine = load({ wrote: [], creators: {} }), me = null, rec = null, queue = null;
const saveMine = () => { try { localStorage.setItem(KEEP, JSON.stringify(mine)) } catch (e) {} }, idOf = body => b64(body.slice(0, 24)), mineNow = () => mine.creators[me], openers = () => mineNow()?.openers || [];
// me is the creator who is using the page now, and rec is their open card. Both are gone when the page closes. Two people can share a device.
const creator = cs => { if (!mine.creators[cs[0]]) { mine.creators[cs[0]] = { codes: cs, next: 0, openers: [], card: null }; saveMine() } return cs[0] };
// Another tab may have changed the list since this one read it, so its changes are taken in before anything here is saved over them.
function takeIn(s = load()) { if (!s) return; mine.wrote = [...new Set([...s.wrote, ...mine.wrote])];
  for (const [id, c] of Object.entries(s.creators)) { const m = mine.creators[id]; if (!m) { mine.creators[id] = c; continue }
    const had = new Map(m.openers.map(p => [p.code, p])); Object.assign(m, c, { openers: c.openers.map(p => { const o = had.get(p.code); if (!o) return p; for (const k of Object.keys(o)) if (!(k in p)) delete o[k]; return Object.assign(o, p) }) }) } }
addEventListener('storage', e => { if (e.key !== KEEP && e.key !== null) return; if (e.newValue) takeIn(); else { mine = { wrote: [], creators: {} }; me = rec = queue = null } if (!busyNow) { badge(); if (!$('invite').hidden) drawInvite() } });
const plain = () => chain.map(({ body }) => ({ body })), names = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);

/* the real blockchain. Every entry is read, and any without a valid stamp is ignored. */
let reading = null; const refresh = () => reading ||= readAll().finally(() => reading = null);
async function readAll() {
  const got = await CHAIN.list(), known = new Map([...chain, ...replies].map(e => [e.id, e])), fresh = []; missed = got.missed; offline = got.missed === got.of;
  for (const e of got.entries) { e.id = idOf(e.body); const k = known.get(e.id); if (k) k.date ??= e.date; else fresh.push(e) }
  const ok = fresh.length ? await run('stamped', fresh) : []; for (const e of fresh.filter((_, i) => ok[i])) (e.type === 'reply' ? replies : chain).push(e); paint(); count(); numbers(); await answered();
}
async function arrived(id) { for (let i = 0; i < 12; i++) { busy('Reading it back from the blockchain…'); await refresh(); if (chain.some(e => e.id === id)) return true; await CHAIN.wait(3000) } return false }
// Everything is locked and stamped before anything is sent. If sending stops halfway, pressing the button again carries on with what's left.
const wrap = async (type, body, note) => { stamping(0, note); const data = Uint8Array.from([...await timed('stamping', () => stamp(type, body, n => stamping(n, note))), ...body]); return (await run('item', { data, tags: CHAIN.tags({ type, data }) })).bytes };
async function make(type, padlock, card, note, done) { const body = await run('lock', { padlock, card }); return { id: idOf(body), bytes: await wrap(type, body, note), done } }
// The free writing has a limit for each internet connection. When it runs out, say so, and what to do next.
async function send(bytes, some) { try { return await CHAIN.send(bytes) } catch (e) { if (e.full) throw Error(`Free writing to the blockchain has run out on this internet connection, so ${some ? 'not everything was written' : 'nothing was written'}. Keep this page open, switch to another connection, such as mobile data instead of wifi, and press the button again.${S.feedback ? ` If that doesn’t work, please write to ${S.feedback}.` : ''}`); throw e } }
async function sendAll() { while (queue.items.length) { const it = queue.items[0]; busy(`Writing to the blockchain${queue.items.length > 1 ? `: ${queue.items.length} to go` : ''}…`); await timed('writing', () => send(it.bytes, queue.sent)); queue.sent = true; mine.wrote.push(it.id); it.done(it.id); saveMine(); queue.items.shift() } queue = null }

/* wall. Boxes are shown in an order that has nothing to do with when they were written. */
const say = t => $('say').textContent = t, spot = e => (e.body[20] << 8 | e.body[21]);
function paint(opened = [], tried = false) {
  $('wall').innerHTML = chain.map((e, i) => ({ e, i })).sort((a, b) => spot(a.e) - spot(b.e)).map(({ e, i }) => `<i class="${opened.includes(i) ? 'open' : tried ? 'tried' : mine.wrote.includes(e.id) ? 'new' : ''}"></i>`).join('') }
const count = () => { const n = chain.filter(e => mine.wrote.includes(e.id)).length;
  say(offline ? 'We couldn’t reach the blockchain. Check your connection.' : (chain.length === 1 ? 'One locked box' : `${chain.length || 'No'} locked boxes`) + ` on Arweave${TEST ? ', in the test area' : ''}.` + (chain.length === 1 ? ' Nothing on it says who it belongs to.' : chain.length ? ' Nothing on them says who they belong to.' : '') + (n ? ` The ${n > 1 ? n + ' ' : 'one '}outlined came from this device, and only this device knows that.` : '')) };

/* the card and its checks */
const typed = () => { const o = {}; for (const f of F) { const x = $(f).value.trim().replace(/\s+/g, ' '); if (x) o[f] = x } return o };
const words = o => `${o.first || '…'}. Ref ${o.ref || '…'}. Signed ${o.signed || '…'}.` + (o.second ? ` Second location: ${o.second}.` : '');
const made = c => { const t = Date.parse(c.date); return t ? day(t) : 'on an unknown date' };
const preview = () => { const o = typed(); $('slip').hidden = !Object.keys(o).length; $('preview').textContent = words(o) };
const THIS = new Date().getFullYear();
function badCard(o) {
  if (!o.first) return ['first', 'Say where the will is.']; if (!o.ref) return ['ref', 'Add the reference.'];
  if (!/\p{N}/u.test(o.ref)) return ['ref', 'That looks like a name. What number is on the file or envelope? If there isn’t one, write a number on the envelope and use that.'];
  if (/\s/.test(o.ref) || o.ref.length > 20) return ['ref', 'Give just the reference, up to 20 characters with no spaces, such as AB/2019/45.'];
  if (!/^\d{4}$/.test(o.signed || '')) return ['signed', 'Give the year the will was signed, as four digits.'];
  if (+o.signed < 1900 || +o.signed > THIS) return ['signed', +o.signed > THIS ? 'That year hasn’t happened yet.' : 'Check the year. That’s too long ago.'];
  for (const f of ['first', 'second']) if (/^(at )?(my )?(home|house|with me)\.?$/i.test(o[f] || '')) return [f, 'Nobody will know where that is in 20 years. Give the address and where to look.'];
}
/* four questions. The date is always asked for as day, month by name, year, and always used as year, month, day. */
const dateBox = id => `<span class="date"><input id="${id}d" inputmode="numeric" maxlength="2" placeholder="Day" aria-label="Day of birth" autocomplete="off"><select id="${id}m" aria-label="Month of birth"><option value="">Month</option>${MONTHS.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('')}</select><input id="${id}y" inputmode="numeric" maxlength="4" placeholder="Year" aria-label="Year of birth" autocomplete="off"></span>`;
const dateAt = id => { const [d, m, y] = ['d', 'm', 'y'].map(x => $(id + x).value.trim()); return d || m || y ? `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}` : '' };
const putDate = (id, v) => { $(id + 'd').value = v ? +v.slice(6) : ''; $(id + 'm').value = v ? +v.slice(4, 6) : ''; $(id + 'y').value = v.slice(0, 4) };
function badDate(v) {
  const [y, m, d] = v.split('-').map(Number), now = new Date();
  if (!v || !d || !m || !y) return [!d ? 'd' : !m ? 'm' : 'y', 'Give the day, month and year you were born.'];
  if (!/^\d{4}$/.test(v.split('-')[0])) return ['y', 'Give the year you were born as four digits, such as 1985.'];
  const last = new Date(y, m, 0).getDate(); if (!(d >= 1 && d <= last)) return ['d', `${MONTHS[m - 1]} ${y} has ${last} days. Check the day.`];
  const age = now.getFullYear() - y - (new Date(now.getFullYear(), m - 1, d) > now); if (age < 0) return ['y', 'That date hasn’t happened yet. Check the year.'];
  if (age < 16) return ['y', `That would make you ${age}. Check the year.`]; if (age > 120) return ['y', `That would make you ${age}. Check the year.`];
}
const box = (p, i) => i === 0 ? `<div class="q"><b>${Q[0][0]}</b>${dateBox(p + 0)}</div>` : `<label>${Q[i][0]}<input id="${p}${i}" autocomplete="off" maxlength="80">${Q[i][1] ? `<small>${Q[i][1]}</small>` : ''}</label>`;
function badAnswer(v, i, id) {
  if (i === 0) { const e = badDate(v); return e && [id + e[0], e[1]] }
  if (!/[\p{L}\p{N}]/u.test(v)) return [id, `Answer “${Q[i][0]}”.`];
  if (!/\p{L}/u.test(v)) return [id, i === 2 ? 'Give the street’s name, not the house number.' : `Give a name for “${Q[i][0]}”.`];
}
const at = (p, i) => i === 0 ? dateAt(p + 0) : $(p + i).value, vals = p => Q.map((_, i) => at(p, i)), bad = p => { for (let i = 0; i < Q.length; i++) { const e = badAnswer(at(p, i), i, p + i); if (e) return e } };
const put = (p, a) => a.forEach((v, i) => i === 0 ? putDate(p + 0, v) : $(p + i).value = v) || (p === 'a' || p === 'p') && tidied[p](), clear = p => put(p, Q.map(() => ''));
for (const [el, p] of [['me', 'a'], ['chk', 'c'], ['padq', 'o'], ['you', 'p']]) $(el).innerHTML = Q.map((_, i) => box(p, i)).join('');
$('six').innerHTML = Q.map((_, i) => `<div>${box('r', i)}<div id="x${i}"></div><button class="mini" data-more="${i}">${H('another-button', 'Add another possible answer')}</button></div>`).join('');
if (TEST) $('fillask').innerHTML = PEOPLE.map((p, k) => `<button class="alt" data-k="${k}">${p.n}</button>`).join('');
if (TEST) $('fills').innerHTML = ['The creator', ...PEOPLE.map(p => p.n)].map((n, k) => `<button class="alt" data-k="${k}">${n}</button>`).join('') + '<button class="alt" id="spoil">Get one wrong</button>';

// Shows exactly what the key is made from, tidied as in step 1 of the algorithm.
const tidy = s => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '');
const longDate = v => { const [y, m, d] = v.split('-'); return v && !badDate(v) ? `${+d} ${MONTHS[m - 1]} ${y}` : '' };
function showTidy(el, answers, heading = H('tidy-heading', 'Your key will be made from exactly this:')) { const parts = answers.map((vs, i) => [...new Set(vs.map(v => i ? tidy(v) : longDate(v)).filter(Boolean))].join(' or ')); el.hidden = !parts.some(Boolean);
  el.innerHTML = `<b>${heading}</b><span>${parts.map(p => esc(p || '…')).join(' · ')}</span><small>${H('tidy-note', 'Capitals, spaces and punctuation don’t matter. Every letter does.')}</small>` }
const tidied = { a: () => showTidy($('tidya'), vals('a').map(v => [v])), p: () => showTidy($('tidyp'), vals('p').map(v => [v])), r: () => showTidy($('tidyr'), options().map(vs => vs.map(x => x.v)), H('unlock-tidy-heading', 'We’ll try what you typed:')) };
for (const [el, p] of [['me', 'a'], ['you', 'p']]) for (const e of ['input', 'change']) $(el).addEventListener(e, tidied[p]);

/* views */
const TABS = ['create', 'invite', 'unlock'], UNDER = { check: 'create', works: 'create', asked: 'invite' }, VIEWS = [...TABS, 'check', 'works', 'asked', 'numbers', 'paused'];
const step = (el, n) => all('li', el).forEach((l, i) => { l.className = i < n ? 'done' : ''; i === n ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current') });
const settle = () => { const o = all('.out').find(x => x.getClientRects().length || x.parentElement.getClientRects().length); if (o) o.append($('work'), $('err')) };
// "Help make this better" sits at the foot of the page, and moves up when somebody has just finished something.
const ask = el => { $('mailnote').textContent = ''; el ? el.append($('feedback')) : document.querySelector('footer .in').prepend($('feedback')) };
function show(v) { let tab = UNDER[v] || v; if (OFF && v !== 'unlock' && v !== 'numbers') v = 'paused';
  for (const x of VIEWS) $(x).hidden = x !== v;
  for (const t of TABS) { const on = t === tab, b = $('t-' + t); b.setAttribute('aria-selected', on); b.tabIndex = on || (t === 'create' && !TABS.includes(tab)) ? 0 : -1 }
  document.body.classList.toggle('focus', v === 'asked');
  if (v === 'create') step($('steps1'), 0); if (v === 'check') step($('check').querySelector('ol'), 1); if (v === 'works') step($('works').querySelector('ol'), 2); if (v === 'invite') { step($('steps3'), 2); drawInvite() }
  ask(v === 'works' ? $('works') : null); fail(); settle() }
const top_ = () => document.querySelector('main').scrollIntoView({ block: 'start' }), go = v => { show(v); top_() };
const hash = h => { try { history.replaceState(null, '', location.pathname + location.search + h) } catch (e) {} };
TABS.forEach((t, i) => { $('t-' + t).onclick = () => { if (t === 'create') cardForm(); show(t); hash('#' + t) };
  $('t-' + t).onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: 2 }[e.key]; if (d) { const n = $('t-' + TABS[(i + d) % 3]); n.click(); n.focus() } } });
const fail = e => { $('err').textContent = e ? e[1] : ''; if (e && $(e[0])) $(e[0]).focus(); return !!e };
const lockUI = b => { for (const x of all('button:not(#stop)')) x.disabled = b };
const busy = (t, max) => { $('work').hidden = !t; $('workt').textContent = t || ''; if (max) { $('bar').max = max; $('bar').value = 0 } else $('bar').removeAttribute('value') };
const stamping = (n, note = '') => { $('work').hidden = false; $('bar').max = 8; $('bar').value = n; $('workt').textContent = `${note}Stamping it: ${n} of 8. The stamp is work for your device, so that filling the blockchain with junk is slow.` };
const BAKING = 'Making your key. It’s slow on purpose, so that guessing is slow too.';
let busyNow = false, awake = null;
// A phone that turns its screen off also pauses the page, so the screen stays on while there's work to do.
const stayAwake = async () => { try { if (busyNow && !document.hidden) { const l = await navigator.wakeLock.request('screen'); if (busyNow) awake = l; else l.release() } } catch (e) {} };
document.addEventListener('visibilitychange', stayAwake);
async function guard(f) { fail(); lockUI(true); busyNow = true; took = {}; stayAwake(); settle(); try { await f() } catch (x) { fail(['', x.message]) } finally { busyNow = false; awake?.release().catch(() => {}); awake = null; busy(''); lockUI(false); timings() } }
// The test page shows how long each part took on this device.
let took = {}; const timed = async (what, f) => { const t = performance.now(); try { return await f() } finally { took[what] = (took[what] || 0) + performance.now() - t } };
const timings = () => { const s = Object.entries(took).map(([k, v]) => `${k} ${(v / 1000).toFixed(1)} s`); if (TEST && s.length) { $('timing').hidden = false; $('timing').textContent = `Time taken on this device: ${s.join(', ')}.` } };
let codes = [];
const find = async answers => { const f = await run('find', { answers, entries: plain() }); codes = f.codes.map(url64); return f.cards.map(c => ({ ...c, id: chain[c.i].id })) }, own = r => r.filter(c => c.card.for === 'creator');

/* A message to copy. Nothing here opens another app, so nobody loses their place. */
const here_ = () => location.href.split('#')[0];
function copyBox(el, text, link = '', { extra = '', copied = false, onCopy = () => {} } = {}) {
  const both = link ? text + '\n\n' + link : text;
  el.innerHTML = `<div class="in tight"><p class="msg">${esc(text)}${link ? `<span>${esc(link)}</span>` : ''}</p><div class="row"><button data-c>${H('copy-button', 'Copy this text')}</button></div><p class="note" role="status" data-n></p>${extra}</div>`;
  const c = el.querySelector('[data-c]'), n = el.querySelector('[data-n]'), done = () => { c.textContent = T('copied-button', 'Copied'); n.textContent = T('copied-note', 'Paste it into a message to them, then come back here.') };
  if (copied) done();
  c.onclick = async () => { try { await navigator.clipboard.writeText(both); done(); onCopy() } catch (e) { const r = document.createRange(); r.selectNodeContents(el.querySelector('.msg')); const q = getSelection(); q.removeAllRanges(); q.addRange(r); n.textContent = 'Your browser didn’t allow that. The text is selected, so copy it yourself.' } };
}
// No message ever holds an answer, a private key, or anything that opens a card. The invitation holds a code for that one opener. It only seals their reply.
const ASK = T('copy-invitation', 'I’ve made a locked card that says where my will is. Would you be one of the people who can open it? Press the link and answer four questions about yourself. I won’t see your answers.');
const ANSWERED = T('copy-answered', 'I’ve answered my four questions for your Will Card. Please sign in and approve me.');
const TRY = T('copy-approved', 'You’re approved. Please test my Will Card once by answering the same four questions.');
const TESTED = T('copy-tested', 'I’ve tested your Will Card and it opened. We’re both finished.');
/* Create a Will Card. The will moving means making a new one: openers whose padlocks are on this device get a copy too. */
function cardForm() { const who = openers().filter(p => p.pads.length).map(p => p.name); $('also').hidden = !who.length; $('also').textContent = who.length ? `It will also be locked for ${names(who)}, so they don’t have to answer again.` : ''; preview() }
if (TEST) $('fillme').onclick = () => { for (const f of F) $(f).value = EXAMPLE[f]; put('a', CREATOR); preview(); fail() };
for (const f of F) $(f).addEventListener('input', preview);
$('lock').onclick = () => { const o = typed(); if (fail(badCard(o) || bad('a') || madeUp('fake'))) return;
  guard(async () => { const key = JSON.stringify([o, vals('a')]);
    if (queue?.key !== key) { queue = null; busy(BAKING); const { padlock: pad, codes: cs } = await run('creator', vals('a')), date = new Date().toISOString().slice(0, 16) + 'Z', id = creator(cs.map(url64)), who = mine.creators[id].openers.flatMap(p => p.pads), items = [], n = i => who.length ? `Copy ${i} of ${who.length + 1}. ` : '';
      items.push(await make('card', pad, { v: '1.0', for: 'creator', date, ...o }, n(1), entry => { me = id; mineNow().card = entry }));
      for (const [i, p] of who.entries()) items.push(await make('opener', un64(p), { v: '1.0', for: 'opener', date, ...o }, n(i + 2), () => {}));
      queue = { key, items } }
    await sendAll(); clear('a'); untick('fake'); rec = null; go('check') }) };

/* Check it opens */
if (TEST) $('fillcheck').onclick = () => { put('c', CREATOR); fail() };
$('checkback').onclick = () => { clear('c'); cardForm(); go('create') };
$('checkit').onclick = () => { if (fail(bad('c'))) return; guard(async () => { const here = await arrived(mineNow().card);
  if (offline) throw Error('We couldn’t reach the blockchain to check. Your card may still be there. Try again when you’re connected.'); if (!here) throw Error('Your card was sent, but it isn’t showing on the blockchain yet. Wait a few minutes and try again.');
  busy(BAKING); const c = own(await find(vals('c'))).find(c => c.id === mineNow().card); paint(c ? [c.i] : [], true);
  if (!c) throw Error('It didn’t open. At least one answer is different from the ones you locked it with. Try again, or go back and make the card again.');
  clear('c'); rec = c.card; for (const f of F) $(f).value = ''; $('workst').textContent = words(rec); $('workswhen').textContent = `Your Will Card, made ${made(rec)}`; $('goinvite').textContent = openers().length ? T('go-openers-button', 'Go to your openers') : T('invite-openers-button', 'Manage openers'); go('works') }) };
$('goinvite').onclick = () => { hash('#invite'); go('invite') };

/* Manage openers */
$('gocreate').onclick = () => { $('t-create').click(); top_() };
const saw = p => p.fresh.length ? 'answered' : p.pads.length ? 'approved' : 'waiting';
// Looks for replies to all of a creator's invitations, including any sent from another device. The blockchain's services aren't told which entries matched.
// Names stay on the device where they were typed, so somebody invited from another one gets a number until the creator types a name.
const heard = {}; // for each creator: how many replies have been tried, and what each code opened
async function answered() {
  for (const [id, m] of Object.entries(mine.creators)) { const h = heard[id] ||= { n: 0, got: m.codes.map(() => []) }, from = h.n, some = replies.slice(from); if (!some.length) continue; h.n = replies.length;
    (await run('replies', { codes: m.codes.map(unurl), bodies: some.map(e => e.body) })).forEach((r, i) => h.got[i].push(...r.map(b64))) }
  takeIn(); for (const [id, m] of Object.entries(mine.creators)) m.codes.forEach((code, i) => { const pads = [...new Set(heard[id]?.got[i])]; let p = m.openers.find(p => p.code === code);
    if (!p && pads.length && !m.dropped?.includes(code)) { if (!m.next && !m.openers.some(p => !p.found)) m.down = true; let k = m.openers.length + 1; while (m.openers.some(p => p.name === `Opener ${k}`)) k++; m.openers.push(p = { name: `Opener ${k}`, code, sent: true, pads: [], fresh: [], found: true }) }
    if (p) p.fresh = pads.filter(x => !p.pads.includes(x) && !p.ignored?.includes(x)) });
  saveMine(); badge(); if (!$('invite').hidden && !busyNow && drawn !== JSON.stringify(openers())) drawInvite() }
// Two devices can hand out invitations for the same card. The one that made the card starts from the first code and any other from the last, so that two people don't get the same one.
function nextCode(m) { const free = i => !m.openers.some(p => p.code === m.codes[i]) && !m.dropped?.includes(m.codes[i]) && !heard[me]?.got[i].length, all = m.codes.map((_, i) => i);
  const i = m.down ? all.reverse().find(free) : all.find(i => i >= m.next && free(i)) ?? all.find(free); if (i === undefined) return; if (!m.down) m.next = Math.max(m.next, i + 1); return m.codes[i] }
const badge = () => { const n = (rec ? openers() : Object.values(mine.creators).flatMap(c => c.openers)).filter(p => saw(p) === 'answered').length; $('t-invite').innerHTML = 'Manage openers' + (n ? ` <span class="count">${n} to approve</span>` : '') };
// Signing in: the creator's four answers open their newest card and make their invitation codes again. Nothing is checked by a server.
async function signIn(card, entry) { const known = !!mine.creators[codes[0]]; me = creator(codes); rec = card; const m = mineNow(); m.card = entry; if (!known) m.down = true; saveMine(); await answered() }
$('signin').onclick = () => { if (fail(bad('o'))) return; guard(async () => { busy('Reading the blockchain…'); await refresh(); if (offline) throw Error('We couldn’t reach the blockchain. Try again when you’re connected.');
  busy(BAKING); const c = own(await find(vals('o')))[0]; if (!c) throw Error('Those answers don’t open a Will Card. Check each one. If you made your card in the last few minutes, wait a little and try again.');
  await signIn(c.card, c.id); clear('o') }).then(() => rec && go('invite')) };
$('signout').onclick = () => { rec = me = null; badge(); go('invite') };
const TURN = { waiting: ['them', 'Waiting for them'], answered: ['you', 'Waiting for you'], approved: ['done', 'Approved'] };
function next(p) { const name = p.name, s = saw(p);
  if (s === 'approved') return T('status-approved', '{name} can open your Will Card. Thank you, your part is done. Please let them know:', { name });
  if (s === 'waiting') return p.sent ? T('status-waiting', '{name} hasn’t answered the four questions yet.', { name }) : T('status-not-sent', 'Copy this and send it to {name}, by text, WhatsApp or email.', { name });
  if (p.pads.length) return `${name}’s link has been answered again, with different answers. Approve only if that was ${name}.`;
  if (isFull()) return `You already have four openers, so you can’t approve ${name}.`;
  if (p.found) return T('status-found', '{name} was invited from another device, and has answered the four questions. If you’ve approved them there, there’s nothing more to do. If not, approve them to finish. Once approved, they can always open your card, and you can’t replace them.', { name });
  return p.fresh.length > 1 ? `${name}’s link has been answered more than once, with different answers. Approve only if that was ${name}.` : `${name} has answered the four questions. Approve them to finish. Once approved, they can always open your card, and you can’t replace them.` }
let copied = null, drawn = ''; // the opener whose message was copied last, and the list as it was last shown
const isFull = () => openers().filter(p => p.pads.length).length >= LIMIT;
function drawInvite() { const half = all('[data-name]', $('people')).map(x => ({ code: x.dataset.name, v: x.value, on: x === document.activeElement })); drawn = JSON.stringify(openers());
  $('gate').hidden = !!rec; $('list').hidden = !rec; if (!rec) return settle();
  $('steps3').hidden = openers().some(p => p.sent); $('mycardwhen').textContent = `Your Will Card, made ${made(rec)}`; $('mycard').textContent = words(rec);
  const ps = openers(), n = ps.filter(p => p.pads.length).length, full = ps.length >= LIMIT;
  $('status').textContent = n === 0 ? 'Only you can open your Will Card so far. It needs at least one opener.' : `You and ${n === 1 ? 'one other person' : n + ' other people'} can open your Will Card.`;
  $('people').innerHTML = ps.map((p, i) => { const b = (what, t, c = 'mini') => `<button class="${c}" data-do="${what}" data-i="${i}">${esc(t)}</button>`, s = saw(p);
    return `<div class="who"><div class="row head"><h3>${esc(p.name)}</h3><b class="tag ${TURN[s][0]}">${p.sent || s !== 'waiting' ? TURN[s][1] : 'Not sent yet'}</b></div>` + (p.stop ? `<p>${p.found ? `This takes ${esc(p.name)} off your list. If you’ve approved them on another device, they can still open your card.` : `${esc(p.name)}’s link will stop working.`}</p><div class="row"><button data-do="drop" data-i="${i}">${p.found ? 'Take them off' : 'Cancel the invitation'}</button>${b('keep', 'Keep it')}</div>`
      : `<p>${esc(next(p))}</p>${p.found && !p.named ? `<label>${H('name-label', 'Who is this?')}<input data-name="${p.code}" maxlength="30" autocomplete="off" placeholder="What you call them"></label><div class="row">${b('name', T('name-button', 'Save the name'))}</div>` : ''}<div id="sh${i}"></div>` + `<div class="row">${s === 'answered' && (p.pads.length || !isFull()) ? b('approve', T('approve-button', 'Approve {name}', { name: p.name }), '') : ''}${s === 'answered' && p.pads.length ? b('ignore', 'That wasn’t them') : ''}${p.sent && s === 'waiting' ? b('link', p.open ? T('hide-message-button', 'Hide the message') : T('show-message-button', 'Show the message again')) : ''}${p.pads.length ? '' : b('stop', p.found ? 'Take them off this list' : T('cancel-button', 'Cancel this invitation'))}</div>`) + '</div>' }).join('');
  ps.forEach((p, i) => { const s = saw(p); if (p.stop || s === 'answered' || (s === 'waiting' && p.sent && !p.open)) return;
    copyBox($('sh' + i), s === 'waiting' ? ASK : TRY, here_() + (s === 'waiting' ? '#ask=' + p.code : '#unlock'), { copied: copied === p.code + s, extra: s === 'waiting' ? `<p class="note">This link is only for ${esc(p.name)}. It can’t open your card.</p>` : '',
      onCopy: () => { copied = p.code + s; if (s === 'waiting' && !p.sent) { p.sent = p.open = true; redraw(); $('sh' + i).querySelector('[data-c]')?.focus() } } }) });
  $('askrow').hidden = full; $('full').hidden = !full; $('full').textContent = ps.every(p => p.pads.length) ? 'You have four openers, which is the most a Will Card can have.' : 'That’s all four spaces used. To invite someone else, cancel an invitation you haven’t approved.'; settle();
  for (const x of all('[data-name]', $('people'))) { const h = half.find(h => h.code === x.dataset.name); if (h) { x.value = h.v; if (h.on) x.focus() } } // keeps a half-typed name
}
const redraw = () => { saveMine(); badge(); drawInvite() }, shut = () => openers().forEach(p => { p.open = p.stop = false });
$('ask').onclick = () => { const name = $('who').value.trim(); if (openers().length >= LIMIT || fail(name ? null : ['who', 'Say who you’d like to invite.'])) return;
  const code = nextCode(mineNow()); if (!code) return fail(['', 'You’ve used every invitation for this Will Card.']);
  shut(); openers().push({ name, code, pads: [], fresh: [] }); $('who').value = ''; redraw(); $('people').lastElementChild.scrollIntoView({ block: 'nearest' }) };
$('again').onclick = () => guard(async () => { busy('Looking for answers…'); await refresh(); if (offline) throw Error('We couldn’t reach the blockchain. Try again when you’re connected.') }).then(() => drawInvite());
setInterval(() => { if (rec && !document.hidden && !$('invite').hidden && !busyNow ) refresh().catch(() => {}) }, 20000);
$('people').onclick = e => { const { do: what, i } = e.target.dataset, p = openers()[i]; if (!what || !p) return; fail();
  if (what === 'approve') return approve(p);
  if (what === 'link') { const o = p.open; shut(); p.open = !o } if (what === 'stop' && !p.pads.length) { shut(); p.stop = true } if (what === 'keep') p.stop = false;
  if (what === 'name') { const v = all('[data-name]', $('people')).find(x => x.dataset.name === p.code).value.trim(); if (!v) return fail(['', 'Type what you call them.']); p.name = v; p.named = true } if (what === 'ignore') { p.ignored = [...p.ignored || [], ...p.fresh]; p.fresh = [] }
  if (what === 'drop' && !p.pads.length) { (mineNow().dropped ||= []).push(p.code); openers().splice(i, 1) } redraw(); if (what === 'drop' && !$('askrow').hidden) $('who').focus() };
if (TEST) $('fillpad').onclick = () => { put('o', CREATOR); fail() };
// Approving locks a copy of the card for that opener. The creator has signed in, so their card is already open.
const approve = p => guard(async () => { const key = JSON.stringify(p.fresh);
  if (queue?.key !== key) { queue = null; const items = []; for (const pad of JSON.parse(key)) items.push(await make('opener', un64(pad), { ...rec, for: 'opener' }, '', () => { p.pads.push(pad); p.fresh = p.fresh.filter(x => x !== pad); delete p.found })); queue = { key, items } }
  await sendAll() }).then(() => { badge(); drawInvite(); refresh().catch(() => {}) });
$('moved').onclick = () => { $('t-create').click(); top_() };

/* the invited person's own screen. Their reply is sealed with the code from their link and written to the blockchain. */
let invited = null, reply = null;
function openAsk(code) { invited = code; clear('p'); untick('fakepad'); for (const [x, on] of [['askform', !!code], ['asknone', !code], ['thanks', false], ['already', false]]) $(x).hidden = !on; show('asked'); if (code) isAnswered(code).catch(() => {}) }
async function isAnswered(code) { if (OFF) return; if (!replies.length) await refresh(); if ((await run('replies', { codes: [code], bodies: replies.map(e => e.body) }))[0].length && invited === code && !$('askform').hidden && !busyNow) { $('askform').hidden = true; $('already').hidden = false } }
$('answeragain').onclick = () => { $('already').hidden = true; $('askform').hidden = false };
if (TEST) $('fillask').onclick = e => { const k = e.target.dataset.k; if (k !== undefined) { put('p', PEOPLE[k].a); fail() } };
$('sendmine').onclick = () => { if (fail(bad('p') || madeUp('fakepad'))) return;
  guard(async () => { const key = JSON.stringify(vals('p'));
    if (reply?.key !== key) { reply = null; busy(BAKING); reply = { key, bytes: await wrap('reply', await run('reply', { answers: vals('p'), code: invited })) } }
    busy('Writing to the blockchain…'); await timed('writing', () => send(reply.bytes)); reply = null; clear('p'); $('askform').hidden = true; $('thanks').hidden = false; copyBox($('tell'), ANSWERED, here_() + '#invite'); ask($('thanks')); top_() }) };

/* Unlock a Will Card */
let stopped = false, perTry = 0;
const fill = a => { put('r', a); Q.forEach((_, i) => { $('x' + i).innerHTML = ''; $('six').querySelector(`[data-more="${i}"]`).hidden = false }); combos() };
if (TEST) $('fills').onclick = e => { const k = e.target.dataset.k; if (e.target.id === 'spoil') { if (!$('r1').value) fill(CREATOR); $('r3').value = 'Wrong'; $('x3').innerHTML = ''; combos() } else if (k !== undefined) fill(+k ? PEOPLE[k - 1].a : CREATOR); fail() };
let extra = 0;
$('six').onclick = e => { const i = e.target.dataset.more; if (i === undefined) return; const id = 'z' + ++extra, d = document.createElement('div'); d.className = 'more'; d.dataset.id = id;
  d.innerHTML = +i === 0 ? dateBox(id) : `<input id="${id}" autocomplete="off" maxlength="80" aria-label="Another possible answer: ${Q[i][0]}">`; $('x' + i).append(d); e.target.hidden = all('.more', $('x' + i)).length >= MORE; d.querySelector('input').focus() };
for (const e of ['input', 'change']) $('six').addEventListener(e, () => combos());
const options = () => Q.map((_, i) => [{ id: 'r' + i, v: at('r', i) }, ...all('.more', $('x' + i)).map(d => ({ id: d.dataset.id, v: i === 0 ? dateAt(d.dataset.id) : $(d.dataset.id).value })).filter(x => x.v.trim())]);
const product = o => o.reduce((some, vs) => some.flatMap(a => vs.map(x => [...a, x.v])), [[]]);
const secs = s => s < 90 ? `${Math.max(1, Math.round(s))} seconds` : `${Math.round(s / 60)} minutes`;
function combos() { tidied.r(); const n = options().reduce((a, v) => a * v.length, 1); $('combos').textContent = n > 1 ? `${n} combinations` + (perTry ? `, up to about ${secs(n * perTry)}` : '') : '' }
$('stop').onclick = () => { stopped = true; $('workt').textContent = 'Stopping after this one…' };
$('find').onclick = () => {
  const o = options(); let e; o.forEach((vs, i) => vs.forEach(x => e ||= badAnswer(x.v, i, x.id))); if (fail(e)) return;
  const tries = product(o); if (tries.length > MAX) return fail(['', `That’s ${tries.length} combinations. This page tries up to ${MAX}, so remove a few.`]);
  stopped = false; ask(); $('found').innerHTML = ''; $('stop').hidden = tries.length < 2; paint();
  guard(async () => { let hits = [], n = 0; busy('Reading the blockchain…'); await refresh(); if (offline && !chain.length) throw Error('We couldn’t reach the blockchain, so nothing was checked. Try again when you’re connected.');
    const gap = () => missed ? '<p><b>We couldn’t check one of the places.</b> Try again later in case there’s more.</p>' : ''; busy(BAKING, tries.length > 1 ? tries.length : 0);
    for (const a of tries) { if (stopped) break; if (tries.length > 1) { $('bar').value = n; $('workt').textContent = `Making the key from combination ${n + 1} of ${tries.length}, then trying it on every box.` }
      const t = performance.now(); hits = await find(a); perTry = (performance.now() - t) / 1000; n++; if (hits.length) break }
    paint(hits.map(x => x.i), true); const boxes = chain.length === 1 ? 'One box' : `${chain.length} boxes`;
    if (hits.length) { say(`${boxes} tried. ${hits.length > 1 ? hits.length + ' Will Cards' : 'One Will Card'} opened.`); fill(Q.map(() => '')); const first = own(hits)[0];
      $('found').innerHTML = (hits.length > 1 ? `<h2>${hits.length} Will Cards opened</h2><p>The newest is first. They may be for different people, so ask at each place.</p>` : '<h2>It opened</h2>') + hits.map(c => `<div class="slip"><b>${c.card.for === 'creator' ? 'Your own Will Card' : 'Will Card'}, made ${made(c.card)}</b>${esc(words(c.card))}</div>` + (c === first && !OFF ? `<div class="row"><button data-own>${H('see-openers-button', 'See your openers')}</button></div>` : '')).join('') + (hits.some(c => c.card.for !== 'creator') ? `<div class="who"><p>${H('tested-thanks', 'Is this a test for the person who asked you? Thank you, your part is done. Please let them know:')}</p><div id="tested"></div></div>` : '') + HINT; if ($('tested')) copyBox($('tested'), TESTED); ask($('found'));
      const b = $('found').querySelector('[data-own]'); if (b) b.onclick = () => guard(async () => { await signIn(first.card, first.id); ask(); $('found').innerHTML = '' }).then(() => { hash('#invite'); go('invite') }) }
    else { say(`${boxes} tried. None opened.`);
      $('found').innerHTML = `<h2>${stopped ? 'Stopped' : 'Nothing opened'}</h2>` + gap() + `<p>${stopped ? 'Not every combination was tried.' : 'At least one answer is different from the first time, or nobody has locked a card for these answers. It can’t tell you which. Try another spelling, or ask anyone else who might be an opener.'}</p>` + HINT }
  }).finally(() => { $('stop').hidden = true; combos(); $('found').scrollIntoView({ block: 'nearest' }) }) };

/* numbers */
function numbers() { const of = t => chain.filter(e => e.type === t).length, r = of('card'), o = of('opener');
  $('totals').innerHTML = [[r, 'Will Cards'], [o, 'copies for openers'], [r ? (o / r).toFixed(1) : 0, 'openers for each card']].map(([n, t]) => `<div><dt>${t}</dt><dd>${n}</dd></div>`).join('');
  const m = {}; for (const e of chain) { const k = new Date(e.date || Date.now()).toISOString().slice(0, 7); (m[k] ||= { card: 0, opener: 0 })[e.type]++ }
  $('months').innerHTML = Object.keys(m).sort().reverse().map(k => `<tr><td>${new Date(k + '-15').toLocaleDateString('en-IE', { month: 'long', year: 'numeric' })}</td><td>${m[k].card}</td><td>${m[k].opener}</td></tr>`).join('') }

/* links people arrive by */
async function arrive() { const [k, v] = location.hash.slice(1).split('=');
  if (k === 'ask') return openAsk(readCode(v || ''));
  if (k === 'numbers') return go(k);
  if (k !== 'invite' && k !== 'unlock') cardForm(); show(TABS.includes(k) ? k : OFF ? 'unlock' : 'create') }
addEventListener('hashchange', arrive);
$('gounlock').onclick = () => { $('t-unlock').click(); top_() };
$('mailcopy').onclick = async () => { try { await navigator.clipboard.writeText(S.feedback); $('mailnote').textContent = T('feedback-copied', 'Copied. Paste it into a new email.') } catch (e) { getSelection().selectAllChildren($('mail')); $('mailnote').textContent = 'Your browser didn’t allow that. The address is selected, so copy it yourself.' } };
if (TEST) $('reset').onclick = () => { try { localStorage.removeItem(KEEP) } catch (e) {} location.replace(here_()); if (location.href === here_()) location.reload() };

lockUI(true); cardForm(); show(OFF ? 'unlock' : 'create');
(async () => { try { await main; lockUI(false); await arrive() } catch (x) { return say('This browser couldn’t start the locking code: ' + x.message) }
  say('Reading the blockchain…'); await refresh().catch(() => { offline = true; count() }) })();
}
