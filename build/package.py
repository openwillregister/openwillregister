"""Makes the will-card folder that goes on a website, from register/. Run it from the top of the repository:

    python3 build/package.py         the live version, which writes to the real register
    python3 build/package.py test    the test version, with its own salt and label

The result is out/will-card, and the live version also makes out/will-card.zip, the file on the Releases page.
Each file's address gets a short fingerprint, so browsers fetch a file again when it changes.
Built from the published version, the files match the fingerprints at https://openwillregister.org/code/#compare
"""
import hashlib, shutil, sys, zipfile
from pathlib import Path

SOURCE, OUT = Path('register'), Path('out/will-card')
POINTS = [  # In this order, because each file's fingerprint depends on the files it names.
    ('worker.js', ['lib.js', 'mode.js', 'arweave.js', 'stamp.js']),
    ('app.js', ['worker.js']),
    ('start.js', ['app.js']),
    ('index.html', ['style.css', 'look.js', 'mode.js', 'chain.js', 'start.js']),
    ('paper/index.html', ['../style.css', '../look.js', 'paper.css', 'paper.js']),
]

test = sys.argv[1:] == ['test']
if sys.argv[1:] and not test:
    raise SystemExit('Use "test", or nothing.')
shutil.rmtree('out', ignore_errors=True)
shutil.copytree(SOURCE, OUT)
shutil.copyfile('LICENSE', OUT / 'LICENSE.txt')
if test:
    mode = (OUT / 'mode.js').read_text(encoding='utf-8')
    if mode.count('self.TEST = false;') != 1:
        raise SystemExit('mode.js should hold self.TEST = false; exactly once')
    (OUT / 'mode.js').write_text(mode.replace('self.TEST = false;', 'self.TEST = true;'), encoding='utf-8')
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
if test:
    print('Test version ready:', OUT)
else:
    with zipfile.ZipFile('out/will-card.zip', 'w', zipfile.ZIP_DEFLATED) as z:
        for file in sorted(OUT.rglob('*')):
            if file.is_file():  # a fixed date, so the same files always make the same zip
                entry = zipfile.ZipInfo(file.relative_to('out').as_posix(), (2026, 12, 30, 0, 0, 0))
                entry.compress_type, entry.external_attr = zipfile.ZIP_DEFLATED, 0o644 << 16
                z.writestr(entry, file.read_bytes())
    print('Live version, ready to upload:', OUT, 'and out/will-card.zip')
