"""Makes the folder that goes on a website, from register/. Run it from the top of the repository:

    python3 build/package.py         the live version, which writes to the real register
    python3 build/package.py test    the test version, with its own salt and label

The result is in out/register. Each file's address gets a short fingerprint, so browsers fetch a file again when it changes.
Built from the published version, the files match the fingerprints at https://openwillregister.org/code/#compare
"""
import hashlib, shutil, sys
from pathlib import Path

SOURCE, OUT = Path('register'), Path('out/register')
POINTS = [  # In this order, because each file's fingerprint depends on the files it names.
    ('worker.js', ['lib.js', 'mode.js', 'arweave.js', 'stamp.js']),
    ('app.js', ['worker.js']),
    ('start.js', ['app.js']),
    ('index.html', ['style.css', 'settings.js', 'mode.js', 'chain.js', 'start.js']),
    ('paper/index.html', ['../style.css', '../settings.js', 'paper.css', 'paper.js']),
]

shutil.rmtree(OUT, ignore_errors=True)
shutil.copytree(SOURCE, OUT)
if sys.argv[1:] == ['test']:
    mode = (OUT / 'mode.js').read_text(encoding='utf-8')
    if mode.count('self.TEST = false;') != 1:
        raise SystemExit('mode.js should hold self.TEST = false; exactly once')
    (OUT / 'mode.js').write_text(mode.replace('self.TEST = false;', 'self.TEST = true;'), encoding='utf-8')
elif sys.argv[1:]:
    raise SystemExit('Use "test", or nothing.')
for name, used in POINTS:
    file = OUT / name
    text = file.read_text(encoding='utf-8')
    for u in used:
        quote = [q for q in '\'"' if text.count(q + u + q) == 1]
        if len(quote) != 1:
            raise SystemExit(f'{name} should name {u} exactly once')
        q = quote[0]
        mark = hashlib.sha256((file.parent / u).read_bytes()).hexdigest()[:8]
        text = text.replace(q + u + q, f'{q}{u}?v={mark}{q}')
    file.write_text(text, encoding='utf-8')
print('Test version ready:' if sys.argv[1:] else 'Live version, ready to upload:', OUT)
