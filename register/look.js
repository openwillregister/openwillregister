// The look of the page: loads settings.js, then puts the site's own name, logo, colours and fonts in place.
// settings.js gets a new address every time, so a change to it shows at once. If it's missing or has a mistake in it, the page keeps its own look.
{
const here = document.currentScript.src, page = document.documentElement, set = (k, v) => page.style.setProperty(k, v);
const HEX = /^#[0-9a-f]{6}$/i, rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, part) => { const y = rgb(b); return '#' + rgb(a).map((x, i) => Math.round(x * part + y[i] * (1 - part)).toString(16).padStart(2, '0')).join('') };
const light = c => { const [r, g, b] = rgb(c).map(x => (x /= 255) <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b };
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) };
const on = c => contrast(c, '#ffffff') >= contrast(c, '#1a1a1a') ? '#ffffff' : '#1a1a1a'; // the words on a colour
const readable = (c, back, towards) => { let x = c; for (let part = 1; contrast(x, back) < 4.6 && part > 0; part -= .05) x = mix(c, towards, part); return x }; // a colour for words and buttons, moved until it's easy to read
function colours({ background: b, main: m, accent: a }) {
  if (![b, m, a].every(c => HEX.test(c || ''))) return; // all three, or the page keeps its own
  const dark = mix(b, '#121212', .16), tint = mix(m, '#ffffff', .08), night = mix(b, '#232323', .2), act = readable(m, tint, '#000000'), glow = readable(a, night, '#ffffff'), both = (k, day, dim) => set(k, `light-dark(${day},${dim})`);
  set('--wall', b); set('--onwall', on(b)); set('--door', m); set('--edge', mix(m, on(b), .7)); set('--brass', a); set('--onbrass', on(a));
  both('--act', act, glow); both('--onact', on(act), on(glow)); both('--bg', '#ffffff', dark); both('--tint', tint, night); both('--field', '#ffffff', mix(b, '#1e1e1e', .16));
  both('--ink', mix(m, '#151515', .1), '#f4f4f4'); both('--soft', mix(m, '#4a4a4a', .15), '#c6c6c6'); both('--line', mix(m, '#d4d4d4', .1), mix(m, '#555555', .2));
}
// A font is a file on this website (.woff2, .woff, .ttf or .otf) or the name of one that most devices already have, such as Georgia.
function font(name, file, weight, base) { const url = new URL(file, base); if (url.origin !== location.origin) return;
  const f = new FontFace(name, `url("${url.href}")`, { weight, display: 'swap' }); document.fonts.add(f); f.load().catch(() => {}) }
function fonts({ text, bold, headings }, base) { const file = f => /\.(woff2?|ttf|otf)$/i.test(f), named = f => JSON.stringify(f.replace(/[^\w -]/g, ''));
  if (text) { if (file(text)) { font('Site text', text, '400', base); if (bold && file(bold)) font('Site text', bold, '700', base) } set('--text', `${file(text) ? '"Site text"' : named(text)},system-ui,sans-serif`) }
  if (headings) { if (file(headings)) font('Site headings', headings, '400', base); set('--head', `${file(headings) ? '"Site headings"' : named(headings)},Georgia,serif`) }
}
const ready = () => new Promise(done => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', done, { once: true }) : done());
page.classList.add('wait'); // nothing shows until the look is known, for two seconds at most
setTimeout(() => page.classList.remove('wait'), 2000);
self.LOOK = (async () => {
  await new Promise(done => { const s = document.createElement('script'); s.src = new URL('settings.js?t=' + Date.now(), here); s.onload = s.onerror = done; document.head.append(s); setTimeout(done, 5000) });
  await ready();
  try { const S = self.SETTINGS || {}, home = document.getElementById('home'); // the site's name leads back to it. With no name, it's the website's address.
    home.href = S.siteLink || '/'; home.textContent = S.siteName || location.hostname.replace(/^www\./, '');
    if (S.logo) { const g = new Image(); g.src = new URL(S.logo, here); g.alt = home.textContent; g.onerror = () => g.replaceWith(g.alt); home.replaceChildren(g) }
    colours(S.colours || {}); fonts(S.fonts || {}, here);
  } finally { page.classList.remove('wait') } })();
}
