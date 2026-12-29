# Checks v.json with different libraries from the JavaScript version.  pip install argon2-cffi cryptography kyber-py
import base64, hashlib, hmac, json, os, sys, unicodedata as u
from argon2.low_level import hash_secret_raw, Type
from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey, X25519PublicKey
from cryptography.hazmat.primitives.ciphers.aead import ChaCha20Poly1305
from kyber_py.ml_kem import ML_KEM_768
v = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'v.json')))
NAME = b'OpenWillRegister 1.0'; bad = 0
def ok(name, x):
    global bad; print('pass ' if x else 'FAIL ', name); bad += not x
def tidy(s):
    s = u.normalize('NFKD', s); s = ''.join(c for c in s if u.category(c)[0] != 'M').lower(); s = u.normalize('NFKD', s)
    return ''.join(c for c in s if u.category(c)[0] in 'LN')
def bake(a): return hash_secret_raw('\n'.join(map(tidy, a)).encode(), b'OpenWillRegister', 20, 262144, 1, 32, Type.ID)
H = lambda k, m: hmac.new(k or bytes(32), m, 'sha256').digest()
def expand(prk, info, n):
    out = t = b''; i = 1
    while len(out) < n: t = H(prk, t + info + bytes([i])); out += t; i += 1
    return out[:n]
ok('tidy', [tidy(a) for a in v['opener']] == v['tidied'])
baked = bake(v['opener']); ok('baked', baked.hex() == v['baked'])
# the key pair and the locked copy (X-Wing and HPKE written out by hand)
x = hashlib.shake_256(expand(baked, NAME + b' opener', 32)).digest(96); ek, dk = ML_KEM_768._keygen_internal(x[:32], x[32:64])
sx = X25519PrivateKey.from_private_bytes(x[64:]); px = sx.public_key().public_bytes_raw(); ok('padlock', (ek + px).hex() == v['padlock'])
e = bytes.fromhex(v['entry']); ctm, ctx, box = e[:1088], e[1088:1120], e[1120:]
ss = hashlib.sha3_256(ML_KEM_768.decaps(dk, ctm) + sx.exchange(X25519PublicKey.from_public_bytes(ctx)) + ctx + px + b'\\.//^\\').digest()
suite = b'HPKE' + bytes([0x64, 0x7a, 0, 1, 0, 3])
LE = lambda s, l, i: H(s, b'HPKE-v1' + suite + l + i)
LX = lambda p, l, i, n: expand(p, n.to_bytes(2, 'big') + b'HPKE-v1' + suite + l + i, n)
c = b'\0' + LE(b'', b'psk_id_hash', b'') + LE(b'', b'info_hash', NAME); s = LE(ss, b'secret', b'')
p = ChaCha20Poly1305(LX(s, b'key', c, 32)).decrypt(LX(s, b'base_nonce', c, 12), box, None)
ok('the card opens', len(e) == 1648 and len(p) == 512 and p.decode().rstrip(' ') == v['card'])
def stamped(t, b, st):
    h = hashlib.sha256(NAME + b' stamp ' + t + b'\n' + b).digest()
    for i in range(8):
        a = hash_secret_raw(h + bytes([i]), st[i*8:i*8+8], 1, 64, 1, 32, Type.ID)
        if a[0] or a[1] >= 16: return False
    return len(st) == 64
ok('stamp', stamped(b'opener', e, bytes.fromhex(v['stamp'])))
# an invitation code and the reply sealed with it
code = expand(baked, NAME + b' invite 1', 16); r = bytes.fromhex(v['reply'])
ok('invitation code', base64.urlsafe_b64encode(code).decode().rstrip('=') == v['invite'])
ok('the reply holds the padlock', len(r) == 1244 and ChaCha20Poly1305(hashlib.sha256(NAME + b' reply\n' + code).digest()).decrypt(r[:12], r[12:], None) == ek + px)
ok('stamp on the reply', stamped(b'reply', r, bytes.fromhex(v['replyStamp'])))
print('|'.join(map(tidy, ["Ελληνική Οδός","Straße","Москва","東京都","İstanbul","हिन्दी","ＡＢＣ１２"])))
print(f'{bad} FAILED' if bad else 'all passed'); sys.exit(bool(bad))
