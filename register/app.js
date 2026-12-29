{
const $ = id => document.getElementById(id), all = (q, el = document) => [...el.querySelectorAll(q)], esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const Q = [
  ['Your date of birth', ''], ['Your mother’s surname at birth', ''], ['The last school you attended', 'Name only'],
  ['Who first paid you to work?', 'Any job counts, such as a paper round. First word of their name'],
  ['What street did you live on when you left school?', 'The street’s name, without the house number'],
  ['Your closest friend’s surname when you left school', 'If they’ve changed it since, the one they had then']];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const CREATOR = ['19600131', 'Nic Gearailt', 'St. Brigid’s', 'Harcourt', 'Mill', 'Quigley'];
const PEOPLE = [
  { n: 'Niamh', a: ['19850314', 'Ní Dhomhnaill', 'St. Mary’s', 'Bluebird', 'Patrick', 'Keane'] },
  { n: 'Tomasz', a: ['19791102', 'Wójcik', 'Kopernik', 'Marlowe', 'Lipowa', 'Nowak'] },
  { n: 'Grace', a: ['19910728', 'Okafor', 'Hillcrest', 'Fenwick', 'Station', 'Bello'] }];
const EXAMPLE = { first: 'O’Connell’s Solicitors, Cork', ref: '1234567', signed: '2019', second: '12 Harbour Road, Cork, grey filing cabinet, top drawer' };
const F = ['first', 'ref', 'signed', 'second'], MAX = 32, LIMIT = 3, TEST = self.TEST;
document.body.classList.toggle('live', !TEST);
const HINT = '<p class="note">This is a hint, not a will or a legal record. Finding nothing doesn’t mean there is no will.</p>';

/* settings */
const S = self.SETTINGS || {}, C = S.colours || {}, root = document.documentElement.style;
if (S.title) $('title').textContent = S.title; if (S.intro) $('intro').textContent = S.intro;
if (S.siteLink) $('home').href = S.siteLink; if (S.siteName) $('home').textContent = S.siteName;
if (S.logo) { const g = new Image(); g.src = S.logo; g.alt = S.siteName || ''; $('home').replaceChildren(g) }
for (const [k, v] of [['--wall', C.background], ['--door', C.main], ['--brass', C.accent]]) if (v) root.setProperty(k, v);

/* bytes and text */
const b64 = b => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s) }, un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const url64 = b => b64(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), unurl = s => un64(s.replace(/-/g, '+').replace(/_/g, '/'));
const day = ms => new Date(ms).toLocaleDateString('en-IE', { day: 'numeric', month: 'long', year: 'numeric' });
// Links end with a short checksum, so a link that was cut off on the way is noticed.
const sum = b => { let a = 1, c = 0; for (const x of b) { a = (a + x) % 65521; c = (c + a) % 65521 } return [c >> 8, c & 255, a >> 8, a & 255] };
const pack = b => url64(Uint8Array.from([...b, ...sum(b)]));
const unpack = s => { try { const b = unurl(s), n = b.length - 4, d = b.slice(0, n); return n > 0 && sum(d).every((x, i) => x === b[n + i]) ? d : null } catch (e) { return null } };

/* workers: one for keys, and a few more while a stamp is being made */
function start() { return new Promise((ok, no) => { const w = new Worker('worker.js'), jobs = {}; let next = 0;
  w.onerror = e => no(Error(e.message || 'The locking code could not start.'));
  w.onmessage = ({ data: d }) => { if (d.ready) return ok({ run: (job, arg) => new Promise((ok, no) => { jobs[++next] = { ok, no }; w.postMessage({ id: next, job, arg }) }), end: () => w.terminate() });
    const j = jobs[d.id]; delete jobs[d.id]; d.error ? j.no(Error(d.error)) : j.ok(d.ok) } }) }
const main = start(), run = async (job, arg) => (await main).run(job, arg);
async function stamp(type, body, tick) {
  const parts = [...Array(8).keys()], out = new Uint8Array(64); let done = 0;
  await Promise.all(Array.from({ length: Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)) }, async () => { const w = await start();
    try { while (parts.length) { const part = parts.shift(); out.set(await w.run('solve', { type, body, part }), part * 8); tick(++done) } } finally { w.end() } }));
  return out;
}

/* What this device remembers: names you type, padlocks, who has tested, and which entries it wrote. Never an answer, a key or an unlocked card. */
const KEEP = 'will-' + self.LABEL, load = none => { try { return JSON.parse(localStorage.getItem(KEEP)) || none } catch (e) { return none } };
let chain = [], missed = 0, offline = false, mine = load({ card: null, openers: [], wrote: [] }), rec = null, pending = null, queue = null;
const saveMine = () => { try { localStorage.setItem(KEEP, JSON.stringify(mine)) } catch (e) {} }, idOf = body => b64(body.slice(0, 24)), openers = () => mine.openers;
const plain = () => chain.map(({ body }) => ({ body })), names = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);

/* the real blockchain. Every entry is read, and any without a valid stamp is ignored. */
async function refresh() {
  const got = await CHAIN.list(), known = new Map(chain.map(e => [e.id, e])), fresh = []; missed = got.missed; offline = got.missed === got.of;
  for (const e of got.entries) { e.id = idOf(e.body); const k = known.get(e.id); if (k) k.date ??= e.date; else fresh.push(e) }
  const ok = fresh.length ? await run('stamped', fresh) : []; chain.push(...fresh.filter((_, i) => ok[i])); paint(); count(); numbers();
}
async function arrived(id) { for (let i = 0; i < 12; i++) { busy('Reading it back from the blockchain…'); await refresh(); if (chain.some(e => e.id === id)) return true; await CHAIN.wait(3000) } return false }
// Everything is locked and stamped before anything is sent. If sending stops halfway, pressing the button again carries on with what's left.
async function make(type, padlock, card, note, done) { const body = await run('lock', { padlock, card }), stamp_ = await stamp(type, body, n => stamping(n, note)), data = Uint8Array.from([...stamp_, ...body]);
  return { id: idOf(body), bytes: (await run('item', { data, tags: CHAIN.tags({ type, data }) })).bytes, done } }
async function sendAll() { while (queue.items.length) { const it = queue.items[0]; busy(`Writing to the blockchain${queue.items.length > 1 ? `: ${queue.items.length} to go` : ''}…`); await CHAIN.send(it.bytes); mine.wrote.push(it.id); it.done(it.id); saveMine(); queue.items.shift() } queue = null }

/* wall. Boxes are shown in an order that has nothing to do with when they were written. */
const say = t => $('say').textContent = t, spot = e => (e.body[20] << 8 | e.body[21]);
function paint(opened = [], tried = false) {
  $('wall').innerHTML = chain.map((e, i) => ({ e, i })).sort((a, b) => spot(a.e) - spot(b.e)).map(({ e, i }) => `<i class="${opened.includes(i) ? 'open' : tried ? 'tried' : mine.wrote.includes(e.id) ? 'new' : ''}"></i>`).join('') }
const count = () => { const n = chain.filter(e => mine.wrote.includes(e.id)).length;
  say(offline ? 'We couldn’t reach the blockchain. Check your connection.' : (chain.length === 1 ? 'One locked box' : `${chain.length || 'No'} locked boxes`) + ` on Arweave${TEST ? ', in the test area' : ''}.` + (chain.length ? ' Nothing on them says who they belong to.' : '') + (n ? ` The ${n > 1 ? n + ' ' : 'one '}outlined came from this device, and only this device knows that.` : '')) };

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
/* six questions. The date is always asked for as day, month by name, year, and always used as year, month, day. */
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
  if (!/\p{L}/u.test(v)) return [id, i === 4 ? 'Give the street’s name, not the house number.' : `Give a name for “${Q[i][0]}”.`];
}
const at = (p, i) => i === 0 ? dateAt(p + 0) : $(p + i).value, vals = p => Q.map((_, i) => at(p, i)), bad = p => { for (let i = 0; i < 6; i++) { const e = badAnswer(at(p, i), i, p + i); if (e) return e } };
const put = (p, a) => a.forEach((v, i) => i === 0 ? putDate(p + 0, v) : $(p + i).value = v), clear = p => put(p, Array(6).fill(''));
for (const [el, p] of [['me', 'a'], ['chk', 'c'], ['padq', 'o'], ['you', 'p'], ['mine', 'm']]) $(el).innerHTML = Q.map((_, i) => box(p, i)).join('');
$('six').innerHTML = Q.map((_, i) => `<div>${box('r', i)}<div id="x${i}"></div><button class="mini" data-more="${i}">Add another possible answer</button></div>`).join('');
$('fillask').innerHTML = PEOPLE.map((p, k) => `<button class="alt" data-k="${k}">${p.n}</button>`).join('');
$('fills').innerHTML = ['The creator', ...PEOPLE.map(p => p.n)].map((n, k) => `<button class="alt" data-k="${k}">${n}</button>`).join('') + '<button class="alt" id="spoil">Get one wrong</button>';

/* views */
const TABS = ['create', 'invite', 'unlock'], UNDER = { check: 'create', works: 'create', asked: 'invite' }, VIEWS = [...TABS, 'check', 'works', 'asked', 'memory', 'numbers'];
const step = (el, n) => all('li', el).forEach((l, i) => { l.className = i < n ? 'done' : ''; i === n ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current') });
const settle = () => { const o = all('.out').find(x => x.getClientRects().length || x.parentElement.getClientRects().length); if (o) o.append($('work'), $('err')) };
function show(v) {
  for (const x of VIEWS) $(x).hidden = x !== v;
  for (const t of TABS) { const on = t === (UNDER[v] || v), b = $('t-' + t); b.setAttribute('aria-selected', on); b.tabIndex = on || (t === 'create' && !TABS.includes(UNDER[v] || v)) ? 0 : -1 }
  document.body.classList.toggle('focus', v === 'asked');
  if (v === 'create') step($('steps1'), 0); if (v === 'check') step($('check').querySelector('ol'), 1); if (v === 'works') step($('works').querySelector('ol'), 2); if (v === 'invite') { step($('steps3'), 2); drawInvite() }
  fail(); settle() }
const top_ = () => document.querySelector('main').scrollIntoView({ block: 'start' }), go = v => { show(v); top_() };
const hash = h => { try { history.replaceState(null, '', location.pathname + location.search + h) } catch (e) {} };
TABS.forEach((t, i) => { $('t-' + t).onclick = () => { if (t === 'create') cardForm(); show(t); hash('#' + t) };
  $('t-' + t).onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: 2 }[e.key]; if (d) { const n = $('t-' + TABS[(i + d) % 3]); n.click(); n.focus() } } });
const fail = e => { $('err').textContent = e ? e[1] : ''; if (e && $(e[0])) $(e[0]).focus(); return !!e };
const lockUI = b => { for (const x of all('button:not(#stop)')) x.disabled = b };
const busy = (t, max) => { $('work').hidden = !t; $('workt').textContent = t || ''; if (max) { $('bar').max = max; $('bar').value = 0 } else $('bar').removeAttribute('value') };
const stamping = (n, note = '') => { $('work').hidden = false; $('bar').max = 8; $('bar').value = n; $('workt').textContent = `${note}Stamping it: ${n} of 8. The stamp is work for your device, so that filling the blockchain with junk is slow.` };
const BAKING = 'Making your key. It’s slow on purpose, so that guessing is slow too.';
async function guard(f) { fail(); lockUI(true); settle(); try { await f() } catch (x) { fail(['', x.message]) } finally { busy(''); lockUI(false) } }
const find = async answers => (await run('find', { answers, entries: plain() })).map(c => ({ ...c, id: chain[c.i].id })), own = r => r.filter(c => c.card.for === 'creator');

/* sharing a message with a link */
const here_ = () => location.href.split('#')[0];
function share(el, text, link, extra = '') {
  const both = text + '\n\n' + link;
  el.innerHTML = `<div class="in tight"><p class="msg">${esc(text)}<span>${esc(link)}</span></p><div class="row">${navigator.share ? '<button data-s>Share</button>' : ''}<a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(both)}">WhatsApp</a><a class="btn" href="mailto:?subject=${encodeURIComponent('Finding a will')}&body=${encodeURIComponent(both)}">Email</a><button class="alt" data-c>Copy</button></div>${extra}</div>`;
  const s = el.querySelector('[data-s]'), c = el.querySelector('[data-c]');
  if (s) s.onclick = () => navigator.share({ text: both }).catch(() => {});
  c.onclick = async () => { try { await navigator.clipboard.writeText(both); c.textContent = 'Copied' } catch (e) { const r = document.createRange(); r.selectNodeContents(el.querySelector('.msg')); const q = getSelection(); q.removeAllRanges(); q.addRange(r); c.textContent = 'Press copy on your keyboard' } };
}
// No message ever holds an answer, a private key, or anything that opens a card. The invitation is the plain address of the question page.
const ASK = 'I’ve made a locked card that says where my will is. Would you be one of the people who can open it? It’s six questions about you, and I won’t see your answers.';
const BACK = 'Here’s my padlock. You can use it to lock a copy of your Will Card for me. It can’t open anything.';
const TRY = 'Your copy of my Will Card is ready. Please test it once: answer the same six questions again. Then tell me if it opened.';
/* Create a Will Card. The will moving means making a new one: openers whose padlocks are on this device get a copy too. */
function cardForm() { const who = openers().filter(p => p.pad).map(p => p.name); $('also').hidden = !who.length; $('also').textContent = who.length ? `It will also be locked for ${names(who)}, so they don’t have to answer again.` : ''; preview() }
$('fillme').onclick = () => { for (const f of F) $(f).value = EXAMPLE[f]; put('a', CREATOR); preview(); fail() };
for (const f of F) $(f).addEventListener('input', preview);
$('lock').onclick = () => { const o = typed(); if (fail(badCard(o) || bad('a') || (TEST && !$('fake').checked ? ['fake', 'This is a test that can’t be undone. Tick the box if everything is made up.'] : null))) return;
  guard(async () => { const key = JSON.stringify([o, vals('a')]);
    if (queue?.key !== key) { queue = null; busy(BAKING); const pad = await run('padlock', vals('a')), date = new Date().toISOString().slice(0, 16) + 'Z', who = openers().filter(p => p.pad), items = [], n = i => who.length ? `Copy ${i} of ${who.length + 1}. ` : '';
      items.push(await make('card', pad, { v: '0.1', for: 'creator', date, ...o }, n(1), id => { mine.card = id }));
      for (const [i, p] of who.entries()) items.push(await make('opener', un64(p.pad), { v: '0.1', for: 'opener', date, ...o }, n(i + 2), () => { p.state = 'locked'; p.open = false }));
      queue = { key, items } }
    await sendAll(); clear('a'); $('fake').checked = false; rec = null; go('check') }) };

/* Check it opens */
$('fillcheck').onclick = () => { put('c', CREATOR); fail() };
$('checkback').onclick = () => { clear('c'); cardForm(); go('create') };
$('checkit').onclick = () => { if (fail(bad('c'))) return; guard(async () => { const here = await arrived(mine.card);
  if (offline) throw Error('We couldn’t reach the blockchain to check. Your card may still be there. Try again when you’re connected.'); if (!here) throw Error('Your card was sent, but it isn’t showing on the blockchain yet. Wait a few minutes and try again.');
  busy(BAKING); const c = own(await find(vals('c'))).find(c => c.id === mine.card); paint(c ? [c.i] : [], true);
  if (!c) throw Error('It didn’t open. At least one answer is different from the ones you locked it with. Try again, or go back and make the card again.');
  clear('c'); rec = c.card; for (const f of F) $(f).value = ''; $('workst').textContent = words(rec); $('workswhen').textContent = `Your Will Card, made ${made(rec)}`; $('goinvite').textContent = openers().some(p => p.state !== 'waiting') ? 'Go to your openers' : 'Invite openers'; go('works') }) };
$('goinvite').onclick = () => { hash('#invite'); go('invite') };

/* Invite openers */
$('gocreate').onclick = () => { $('t-create').click(); top_() }; $('gounlock').onclick = () => { $('t-unlock').click(); top_() };
const STATE = { waiting: ['Waiting', 'No reply yet.'], locked: ['Locked', 'Their copy is written. Ask them to test it.'], tested: ['Tested', 'They’ve opened it.'] };
function drawInvite() {
  $('nocard').hidden = !!mine.card; $('padbox').hidden = !pending || !mine.card; $('list').hidden = !mine.card || !!pending; $('steps3').hidden = !!pending;
  if (!mine.card) { if (pending) { $('nocard').querySelector('h2').textContent = 'A padlock has arrived'; $('nocard').querySelector('p').textContent = 'This device doesn’t know your Will Card yet. If you made one on another device, open it here first, then press the link again.' } return }
  const ps = openers(), n = ps.filter(p => p.pad).length, full = ps.length >= LIMIT;
  $('status').textContent = n === 0 ? 'Only you can open it so far.' : n === 1 ? 'You and one other person can open it. Another one makes it safer.' : `You and ${n} other people can open it.`;
  $('people').innerHTML = ps.map((p, i) => { const b = (what, t) => `<button class="mini" data-do="${what}" data-i="${i}">${t}</button>`;
    return `<div class="who"><div class="row head"><h3>${esc(p.name)}</h3><b class="tag ${p.state}">${STATE[p.state][0]}</b><span class="note">${STATE[p.state][1]}</span></div>` + (p.swap ? `<p>${esc(p.name)} can still open the copy they already have. That can’t be cancelled. Cards you make from now on won’t be locked for them.</p><div class="row"><button data-do="drop" data-i="${i}">Replace them</button>${b('keep', 'Keep them')}</div>`
      : `<div class="row">${p.state === 'waiting' ? b('link', p.open ? 'Hide the invitation' : 'Send the invitation') + b('drop', 'Remove') : (p.state === 'locked' ? b('link', p.open ? 'Hide the message' : 'Ask them to test it') + b('ok', 'They’ve opened it') : '') + b('swap', 'Replace this opener')}</div>`) + `<div id="sh${i}"></div></div>` }).join('');
  ps.forEach((p, i) => { if (p.open && !p.swap) p.state === 'waiting' ? share($('sh' + i), ASK, here_() + '#ask', '<p class="note">This link is the same for everyone and there’s nothing secret in it.</p>') : share($('sh' + i), TRY, here_() + '#unlock', '<p class="note">There’s nothing secret in this link either.</p>') });
  $('askrow').hidden = full; $('full').hidden = !full;
  if (pending) { const w = $('padwho'), wait = ps.filter(p => p.state === 'waiting').length; w.innerHTML = (wait > 1 ? '<option value="?">Choose…</option>' : '') + ps.map((p, i) => p.state === 'waiting' ? `<option value="${i}">${esc(p.name)}</option>` : '').join('') + (full ? '' : '<option value="">Someone else</option>'); w.onchange(); $('padsix').hidden = !!rec }
  settle();
}
const redraw = () => { saveMine(); drawInvite() }, shut = () => openers().forEach(p => { p.open = p.swap = false });
$('padwho').onchange = () => $('padnewl').hidden = $('padwho').value !== '';
$('ask').onclick = () => { const name = $('who').value.trim(); if (openers().length >= LIMIT || fail(name ? null : ['who', 'Say who you’d like to invite.'])) return; shut(); openers().push({ name, state: 'waiting', open: true }); $('who').value = ''; redraw(); $('people').lastElementChild.scrollIntoView({ block: 'nearest' }) };
$('people').onclick = e => { const { do: what, i } = e.target.dataset, p = openers()[i]; if (!what || !p) return; fail();
  if (what === 'link') { const o = p.open; shut(); p.open = !o } if (what === 'ok') { p.state = 'tested'; p.open = false } if (what === 'swap') { shut(); p.swap = true } if (what === 'keep') p.swap = false;
  if (what === 'drop') openers().splice(i, 1); redraw(); if (what === 'drop') $('who').focus() };
$('fillpad').onclick = () => { put('o', CREATOR); fail() };
$('padno').onclick = () => { pending = null; clear('o'); go('invite') };
$('padlock').onclick = () => { const i = $('padwho').value, name = $('padnew').value.trim(), pad = pending.pad;
  if (fail(i === '?' ? ['padwho', 'Say who it’s from.'] : i === '' && !name ? ['padnew', 'Say who it’s from.'] : (!rec && bad('o')) || (!$('padsure').checked ? ['padsure', 'Tick the box if you’re sure it came from them.'] : null))) return;
  guard(async () => { const key = b64(pad);
    if (openers().some(p => p.pad === key)) throw Error('A copy is already locked with this padlock.');
    if (!rec) { const there = await arrived(mine.card); if (!there) throw Error(offline ? 'We couldn’t reach the blockchain. Try again when you’re connected.' : 'Your Will Card isn’t showing on the blockchain yet. Wait a few minutes and try again.');
      busy(BAKING); const c = own(await find(vals('o'))).find(c => c.id === mine.card); if (!c) throw Error('Those answers don’t open your Will Card. At least one is different from before.'); rec = c.card; clear('o'); $('padsix').hidden = true }
    if (queue?.key !== key) { queue = null; queue = { key, items: [await make('opener', pad, { ...rec, for: 'opener' }, '', () => { shut(); const p = i === '' ? { name } : openers()[i]; if (i === '') openers().push(p); Object.assign(p, { state: 'locked', pad: key, open: true }) })] } }
    await sendAll(); pending = null; $('padsure').checked = false; $('padnew').value = ''; go('invite'); refresh() }) };
$('moved').onclick = () => { $('t-create').click(); top_() };

/* the invited person's own screen */
function openAsk() { clear('p'); $('askform').hidden = false; $('sendback').hidden = true; show('asked'); step($('steps4'), 0) }
$('fillask').onclick = e => { const k = e.target.dataset.k; if (k !== undefined) { put('p', PEOPLE[k].a); fail() } };
$('makepad').onclick = () => { if (fail(bad('p'))) return; guard(async () => { busy(BAKING); const pad = await run('padlock', vals('p')); clear('p');
  $('askform').hidden = true; $('sendback').hidden = false; step($('steps4'), 1); share($('sendit'), BACK, here_() + '#padlock=' + pack(pad)); top_() }) };

/* Unlock a Will Card */
let stopped = false, perTry = 0;
const fill = a => { put('r', a); Q.forEach((_, i) => $('x' + i).innerHTML = ''); combos() };
$('fills').onclick = e => { const k = e.target.dataset.k; if (e.target.id === 'spoil') { if (!$('r1').value) fill(CREATOR); $('r5').value = 'Wrong'; $('x5').innerHTML = ''; combos() } else if (k !== undefined) fill(+k ? PEOPLE[k - 1].a : CREATOR); fail() };
let extra = 0;
$('six').onclick = e => { const i = e.target.dataset.more; if (i === undefined) return; const id = 'z' + ++extra, d = document.createElement('div'); d.className = 'more'; d.dataset.id = id;
  d.innerHTML = +i === 0 ? dateBox(id) : `<input id="${id}" autocomplete="off" maxlength="80" aria-label="Another possible answer: ${Q[i][0]}">`; $('x' + i).append(d); d.querySelector('input').focus() };
$('six').addEventListener('input', () => combos());
const options = () => Q.map((_, i) => [{ id: 'r' + i, v: at('r', i) }, ...all('.more', $('x' + i)).map(d => ({ id: d.dataset.id, v: i === 0 ? dateAt(d.dataset.id) : $(d.dataset.id).value })).filter(x => x.v.trim())]);
const product = o => o.reduce((some, vs) => some.flatMap(a => vs.map(x => [...a, x.v])), [[]]);
const secs = s => s < 90 ? `${Math.max(1, Math.round(s))} seconds` : `${Math.round(s / 60)} minutes`;
function combos() { const n = options().reduce((a, v) => a * v.length, 1); $('combos').textContent = n > 1 ? `${n} combinations` + (perTry ? `, up to about ${secs(n * perTry)}` : '') : '' }
$('stop').onclick = () => { stopped = true; $('workt').textContent = 'Stopping after this one…' };
$('find').onclick = () => {
  const o = options(); let e; o.forEach((vs, i) => vs.forEach(x => e ||= badAnswer(x.v, i, x.id))); if (fail(e)) return;
  const tries = product(o); if (tries.length > MAX) return fail(['', `That’s ${tries.length} combinations. This page tries up to ${MAX}, so remove a few.`]);
  stopped = false; $('found').innerHTML = ''; $('stop').hidden = tries.length < 2; paint();
  guard(async () => { let hits = [], n = 0; busy('Reading the blockchain…'); await refresh(); if (offline && !chain.length) throw Error('We couldn’t reach the blockchain, so nothing was checked. Try again when you’re connected.');
    const gap = () => missed ? '<p><b>We couldn’t check one of the places.</b> Try again later in case there’s more.</p>' : ''; busy(BAKING, tries.length > 1 ? tries.length : 0);
    for (const a of tries) { if (stopped) break; if (tries.length > 1) { $('bar').value = n; $('workt').textContent = `Making the key from combination ${n + 1} of ${tries.length}, then trying it on every box.` }
      const t = performance.now(); hits = await find(a); perTry = (performance.now() - t) / 1000; n++; if (hits.length) break }
    paint(hits.map(x => x.i), true); const boxes = chain.length === 1 ? 'One box' : `${chain.length} boxes`;
    if (hits.length) { say(`${boxes} tried. ${hits.length > 1 ? hits.length + ' Will Cards' : 'One Will Card'} opened.`); fill(Array(6).fill('')); const first = own(hits)[0];
      $('found').innerHTML = (hits.length > 1 ? `<h2>${hits.length} Will Cards opened</h2><p>The newest is first. They may be for different people, so ask at each place.</p>` : '<h2>It opened</h2>') + hits.map(c => `<div class="slip"><b>${c.card.for === 'creator' ? 'Your own Will Card' : 'Will Card'}, made ${made(c.card)}</b>${esc(words(c.card))}</div>` + (c === first ? '<div class="row"><button data-own>Invite openers</button></div>' : '')).join('') + HINT;
      const b = $('found').querySelector('[data-own]'); if (b) b.onclick = () => { mine.card = first.id; saveMine(); rec = first.card; $('found').innerHTML = ''; go('invite') } }
    else { say(`${boxes} tried. None opened.`);
      $('found').innerHTML = `<h2>${stopped ? 'Stopped' : 'Nothing opened'}</h2>` + gap() + `<p>${stopped ? 'Not every combination was tried.' : 'At least one answer is different from the first time, or nobody has locked a card for these answers. It can’t tell you which. Try another spelling, or ask anyone else who might be an opener.'}</p>` + HINT }
  }).finally(() => { $('stop').hidden = true; combos(); $('found').scrollIntoView({ block: 'nearest' }) }) };

/* memory test: nothing here is ever kept */
$('number').onclick = () => { const last = $('last').value.trim(); $('result').hidden = true;
  if (fail(bad('m') || (last && !/^\d{4}$/.test(last) ? ['last', 'Your number has four digits.'] : null))) return;
  guard(async () => { busy(BAKING); const c = await run('number', vals('m')); clear('m'); $('code').textContent = c; $('result').hidden = false;
    $('verdict').textContent = !last ? 'Write this down with today’s date. Your answers have been cleared.' : last === c ? 'It matches. You gave the same six answers both times.' : `It doesn’t match ${last}. At least one answer was different, or the number was copied wrongly.` }) };

/* numbers */
function numbers() { const of = t => chain.filter(e => e.type === t).length, r = of('card'), o = of('opener');
  $('totals').innerHTML = [[r, 'Will Cards'], [o, 'copies for openers'], [r ? (o / r).toFixed(1) : 0, 'openers for each card']].map(([n, t]) => `<div><dt>${t}</dt><dd>${n}</dd></div>`).join('');
  const m = {}; for (const e of chain) { const k = new Date(e.date || Date.now()).toISOString().slice(0, 7); (m[k] ||= { card: 0, opener: 0 })[e.type]++ }
  $('months').innerHTML = Object.keys(m).sort().reverse().map(k => `<tr><td>${new Date(k + '-15').toLocaleDateString('en-IE', { month: 'long', year: 'numeric' })}</td><td>${m[k].card}</td><td>${m[k].opener}</td></tr>`).join('') }

/* links people arrive by */
const CUT = 'That link was cut short on the way. Ask them to send it again, by WhatsApp or email.';
async function arrive() { const [k, v] = location.hash.slice(1).split('=');
  if (k === 'ask') return openAsk();
  if (k === 'padlock') { const b = unpack(v || ''); hash('#invite'); if (!b || b.length !== 1216) { show('invite'); return fail(['', CUT]) }
    if (openers().length >= LIMIT && !openers().some(p => p.state === 'waiting')) { go('invite'); return fail(['', 'You already have three openers. Replace one first, then press the link again.']) } pending = { pad: b }; return go('invite') }
  if (k === 'memory' || k === 'numbers') return go(k);
  if (k !== 'invite' && k !== 'unlock') cardForm(); show(TABS.includes(k) ? k : 'create') }
addEventListener('hashchange', arrive);
$('reset').onclick = () => { try { localStorage.removeItem(KEEP) } catch (e) {} location.replace(here_()); if (location.href === here_()) location.reload() };

lockUI(true); cardForm(); show('create');
(async () => { try { await main; lockUI(false); await arrive() } catch (x) { return say('This browser couldn’t start the locking code: ' + x.message) }
  say('Reading the blockchain…'); await refresh().catch(() => { offline = true; count() }) })();
}
