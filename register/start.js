// Loads the words in messages.js, then the page. messages.js gets a new address every time, so a change to it shows at once.
// If it's missing or has a mistake in it, the page uses its own built-in words. look.js does the same for settings.js.
{
  const load = src => new Promise(done => { const s = document.createElement('script'); s.src = src; s.onload = s.onerror = done; document.head.append(s) });
  Promise.all([self.LOOK, Promise.race([load('messages.js?t=' + Date.now()), new Promise(done => setTimeout(done, 5000))])]).then(() => load('app.js'));
}
