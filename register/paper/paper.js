{
const $ = id => document.getElementById(id), S = self.SETTINGS || {}, C = S.colours || {};
if (S.siteLink) $('home').href = S.siteLink; if (S.siteName) $('home').textContent = S.siteName;
if (S.logo) { const g = new Image(); g.src = new URL(S.logo, new URL('../', location.href)); g.alt = S.siteName || ''; $('home').replaceChildren(g) }
for (const [k, v] of [['--wall', C.background], ['--door', C.main], ['--brass', C.accent]]) if (v) document.documentElement.style.setProperty(k, v);
const el = (tag, text, ...kids) => { const e = document.createElement(tag); if (text) e.textContent = text; e.append(...kids); return e };
const LINES = ['My name', 'Also known as', 'Signed original', 'Town and phone', 'Copies', 'Date on the will', 'Executors'], fields = [...$('fields').querySelectorAll('input')];
const site = new URL($('home').href).hostname.replace(/^www\./, '');
const cards = ['Keep at home', 'Give to your executor', 'Give to someone you trust'].map(who => {
  const lines = LINES.map(() => el('dd')), head = el('div', '', el('b', 'Where my will is'), el('span', who)), card = el('article', '', head, el('dl', '', ...LINES.flatMap((t, i) => [el('dt', t), lines[i]])),
    el('p', `This card isn’t a will. Probate normally needs the signed original, so leave its staples in and attach nothing to it. New will? Replace every card. ${site}`));
  $('cards').append(card); return lines });
// Long answers print smaller, so that three cards always fit on one sheet.
const draw = () => { let extra = 0; fields.forEach((f, i) => { const t = f.value.trim(); extra += Math.max(0, Math.ceil(t.length / 50) - 1); for (const c of cards) c[i].textContent = t }); $('cards').className = extra > 3 ? 'long' : extra > 1 ? 'mid' : '' };
$('fields').addEventListener('input', draw);
$('print').onclick = () => print();
$('clear').onclick = () => { for (const f of fields) f.value = ''; draw(); fields[0].focus() };
draw();
}
