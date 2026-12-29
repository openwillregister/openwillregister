// The effort stamp's puzzle, in C so that it runs as fast code on every phone: Argon2id (RFC 9106), version 0x13,
// 1 pass, 64 KiB, 1 lane, 32 bytes out, for a 33-byte password and an 8-byte salt only. It never sees an answer or a key.
// worker.js checks every stamp it makes with the published library before using it. Build with build-stamp.sh.
typedef unsigned char u8; typedef unsigned int u32; typedef unsigned long long u64;
#define EXPORT(n) __attribute__((export_name(n)))
static u8 in[41]; static u64 mem[64][128];
static const u64 IV[8] = {0x6a09e667f3bcc908ULL,0xbb67ae8584caa73bULL,0x3c6ef372fe94f82bULL,0xa54ff53a5f1d36f1ULL,0x510e527fade682d1ULL,0x9b05688c2b3e6c1fULL,0x1f83d9abfb41bd6bULL,0x5be0cd19137e2179ULL};
static const u8 SG[12][16] = {
  {0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15},{14,10,4,8,9,15,13,6,1,12,0,2,11,7,5,3},{11,8,12,0,5,2,15,13,10,14,3,6,7,1,9,4},{7,9,3,1,13,12,11,14,2,6,5,10,4,0,15,8},
  {9,0,5,7,2,4,10,15,14,1,11,12,6,8,3,13},{2,12,6,10,0,11,8,3,4,13,7,5,15,14,1,9},{12,5,1,15,14,13,4,10,0,7,6,3,9,2,8,11},{13,11,7,14,12,1,3,9,5,0,15,4,8,6,2,10},
  {6,15,14,9,11,3,0,8,12,2,13,7,1,4,10,5},{10,2,8,4,7,6,1,5,15,11,9,14,3,12,13,0},{0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15},{14,10,4,8,9,15,13,6,1,12,0,2,11,7,5,3}};
static inline u64 rotr(u64 x, int n) { return x >> n | x << (64 - n); }
void *memcpy(void *d, const void *s, unsigned long n) { u8 *a = d; const u8 *b = s; while (n--) *a++ = *b++; return d; }
void *memset(void *d, int c, unsigned long n) { u8 *a = d; while (n--) *a++ = c; return d; }

// BLAKE2b without a key. The message is at most 1,028 bytes here.
static void blake(u8 *out, u32 outlen, const u8 *m, u32 len) {
  u64 h[8], v[16], w[16]; for (int i = 0; i < 8; i++) h[i] = IV[i]; h[0] ^= 0x01010000 ^ outlen;
  for (u32 at = 0;;) { u32 n = len - at > 128 ? 128 : len - at, last = at + n == len; memset(w, 0, 128); memcpy(w, m + at, n); at += n;
    for (int i = 0; i < 8; i++) v[i] = h[i], v[i + 8] = IV[i]; v[12] ^= at; if (last) v[14] = ~v[14];
#define B(a,b,c,d,x,y) a += b + x; d = rotr(d ^ a, 32); c += d; b = rotr(b ^ c, 24); a += b + y; d = rotr(d ^ a, 16); c += d; b = rotr(b ^ c, 63);
    for (int r = 0; r < 12; r++) { const u8 *s = SG[r];
      B(v[0],v[4],v[8],v[12],w[s[0]],w[s[1]]) B(v[1],v[5],v[9],v[13],w[s[2]],w[s[3]]) B(v[2],v[6],v[10],v[14],w[s[4]],w[s[5]]) B(v[3],v[7],v[11],v[15],w[s[6]],w[s[7]])
      B(v[0],v[5],v[10],v[15],w[s[8]],w[s[9]]) B(v[1],v[6],v[11],v[12],w[s[10]],w[s[11]]) B(v[2],v[7],v[8],v[13],w[s[12]],w[s[13]]) B(v[3],v[4],v[9],v[14],w[s[14]],w[s[15]]) }
    for (int i = 0; i < 8; i++) h[i] ^= v[i] ^ v[i + 8]; if (last) break; }
  memcpy(out, h, outlen);
}
// H' from RFC 9106, for 1,024 bytes out
static void block(u64 *b, const u8 *h0, u32 i) {
  u8 m[76], v[64]; u32 n = 1024, lane = 0; memcpy(m, &n, 4); memcpy(m + 4, h0, 64); memcpy(m + 68, &i, 4); memcpy(m + 72, &lane, 4); blake(v, 64, m, 76);
  u8 *o = (u8 *)b; for (int k = 0; k < 30; k++) { memcpy(o + 32 * k, v, 32); blake(v, 64, v, 64); } memcpy(o + 960, v, 64);
}
#define F(a,b) (a + b + 2 * (u64)(u32)a * (u32)b)
#define A(a,b,c,d) a = F(a,b); d = rotr(d ^ a, 32); c = F(c,d); b = rotr(b ^ c, 24); a = F(a,b); d = rotr(d ^ a, 16); c = F(c,d); b = rotr(b ^ c, 63);
#define P(q,a,b,c,d,e,f,g,h,i,j,k,l,m,n,o,p) { u64 v0=q[a],v1=q[b],v2=q[c],v3=q[d],v4=q[e],v5=q[f],v6=q[g],v7=q[h],v8=q[i],v9=q[j],v10=q[k],v11=q[l],v12=q[m],v13=q[n],v14=q[o],v15=q[p]; \
  A(v0,v4,v8,v12) A(v1,v5,v9,v13) A(v2,v6,v10,v14) A(v3,v7,v11,v15) A(v0,v5,v10,v15) A(v1,v6,v11,v12) A(v2,v7,v8,v13) A(v3,v4,v9,v14) \
  q[a]=v0;q[b]=v1;q[c]=v2;q[d]=v3;q[e]=v4;q[f]=v5;q[g]=v6;q[h]=v7;q[i]=v8;q[j]=v9;q[k]=v10;q[l]=v11;q[m]=v12;q[n]=v13;q[o]=v14;q[p]=v15; }
static void G(u64 *out, const u64 *x, const u64 *y) {
  u64 r[128], q[128]; for (int i = 0; i < 128; i++) q[i] = r[i] = x[i] ^ y[i];
  for (int i = 0; i < 128; i += 16) P(q,i,i+1,i+2,i+3,i+4,i+5,i+6,i+7,i+8,i+9,i+10,i+11,i+12,i+13,i+14,i+15)
  for (int i = 0; i < 16; i += 2) P(q,i,i+1,i+16,i+17,i+32,i+33,i+48,i+49,i+64,i+65,i+80,i+81,i+96,i+97,i+112,i+113)
  for (int i = 0; i < 128; i++) out[i] = q[i] ^ r[i];
}
static u8 last[1028];
static int tried(void) {
  u8 m[81], h0[64]; const u32 head[7] = {1, 32, 64, 1, 0x13, 2, 33}, eight = 8;
  memset(m, 0, 81); memcpy(m, head, 28); memcpy(m + 28, in, 33); memcpy(m + 61, &eight, 4); memcpy(m + 65, in + 33, 8); blake(h0, 64, m, 81);
  block(mem[0], h0, 0); block(mem[1], h0, 1);
  static u64 zero[128], input[128], addr[128];
  for (u32 slice = 0; slice < 4; slice++) {
    if (slice < 2) { memset(input, 0, 1024); input[2] = slice; input[3] = 64; input[4] = 1; input[5] = 2; input[6] = 1; G(addr, zero, input); G(addr, zero, addr); }
    for (u32 i = slice ? 0 : 2; i < 16; i++) { u32 at = slice * 16 + i; u64 j = slice < 2 ? addr[i] : mem[at - 1][0], x = (u32)j; u32 area = at - 1;
      x = x * x >> 32; u32 ref = area - 1 - (u32)(area * x >> 32); G(mem[at], mem[at - 1], mem[ref]); } }
  const u32 n = 32; memcpy(last, &n, 4); memcpy(last + 4, mem[63], 1024); u8 h[32]; blake(h, 32, last, 1028);
  return h[0] == 0 && h[1] < 16;
}
EXPORT("input") u8 *input_(void) { return in; }          // 33 bytes of puzzle, then 8 of nonce
EXPORT("check") int check(void) { return tried(); }
EXPORT("solve") int solve(u32 tries) { while (tries--) { if (tried()) return 1; for (int i = 40; i > 36 && ++in[i] == 0; i--); } return 0; }
