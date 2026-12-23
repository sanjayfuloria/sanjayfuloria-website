/* The people in the 3D room: Indian women and men, modelled and painted here in code. No photographs and no real person's likeness.
   People3D.make(THREE, i, look, weave) returns {g, arm}. look is 'w', 'm' or nothing; the same i always gives the same person. */
const People3D = (() => {
  const SKIN = ['#d29a6e', '#b57a50', '#e2b08a', '#98623f', '#c58a5f', '#a8704a'], HAIR = [0x15100e, 0x1d1411, 0x0f0c0c, 0x241812];
  const SARI = [0xb3123f, 0x0b6b6f, 0xe39a12, 0x5a1f63, 0x1d4e9e, 0xd94f2b, 0x2f7d4a, 0xc2417a, 0x8f1d1d, 0x34508a];
  const KURTA = [0xe9dfc9, 0x6f93b8, 0x8c3b34, 0xd8c08a, 0x4d6b57, 0x59627f], SHIRT = [0xe4ebf3, 0xf5f1e8, 0x9fbadb, 0xc4d6c8], SUIT = [0x2b3444, 0x4a4038, 0x26463f, 0x5a2f35];
  const cache = new Map(), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, bump = (v, c, s) => Math.exp(-((v - c) ** 2) / (2 * s * s));
  const SIZE = 1.08;   // heads are slightly large, so that faces can be read across the room
  let T;

  /* ---- shapes ---- */
  /* rings: [height, half-width, half-depth, x, z], bottom to top */
  function loft(rings, seg = 14, ripple) {
    const p = [], uv = [], ix = [], lo = rings[0][0], hi = rings.at(-1)[0];
    rings.forEach(([y, rx, rz, cx = 0, cz = 0]) => { for (let j = 0; j <= seg; j++) { const a = j / seg * 6.28319, k = ripple ? ripple(a, (y - lo) / (hi - lo)) : 1; p.push(cx + Math.sin(a) * rx * k, y, cz + Math.cos(a) * rz * k); uv.push(j / seg * 3, (y - lo) / (hi - lo)); } });
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    const n = g.attributes.normal; for (let i = 0; i < rings.length; i++) { const a = i * (seg + 1), b = a + seg, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
    return g;
  }
  const ball = (rx, ry, rz, x, y, z, a = 8, b = 6) => new T.SphereGeometry(1, a, b).scale(rx, ry, rz).translate(x, y, z);
  /* joins coloured shapes into one, so that each person costs only a few draw calls */
  function join(parts) {
    const p = [], n = [], c = [], ix = []; let at = 0;
    for (const [g, hex] of parts) { const col = new T.Color(hex), k = g.attributes.position.count; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); for (let i = 0; i < k; i++) c.push(col.r, col.g, col.b); for (const i of g.index.array) ix.push(i + at); at += k; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g;
  }

  /* ---- head: x, y, z run from -1 to 1; the result is in metres ---- */
  function skull(f, x, y, z, grow = 0) {
    const low = Math.max(0, -y), front = Math.max(0, z);
    let X = x * 0.077 * f.wide * (1 - f.jaw * low ** 1.8), Y = y * 0.115, Z = z * (z > 0 ? 0.088 : 0.1);
    if (z > 0) Z *= 1 - 0.1 * smooth(0.1, 0.9, Math.abs(x)) * smooth(0.5, -0.3, y);
    if (y > 0) { const k = 1 + 0.09 * bump(y, 0.68, 0.24); X *= k; Z *= k; Y *= 1 - 0.05 * y; }
    if (z <= 0) Z *= 1 - 0.45 * smooth(-0.2, -0.9, y);
    if (!grow && z > 0) {
      const ax = Math.abs(x);
      Z += front * (0.0125 * f.nose * bump(x, 0, 0.085) * smooth(0.14, -0.26, y) * smooth(-0.36, -0.27, y) + 0.0075 * bump(x, 0, 0.13 * f.nostril) * bump(y, -0.27, 0.055) + 0.004 * bump(ax, 0.13 * f.nostril, 0.04) * bump(y, -0.3, 0.04));
      Z -= front * 0.0075 * bump(ax, 0.4, 0.16) * bump(y, 0.05, 0.1);
      Z += front * (0.0035 * bump(y, 0.21, 0.07) * smooth(0.75, 0.3, ax) + 0.0055 * bump(ax, 0.52, 0.17) * bump(y, -0.16, 0.14) + 0.0055 * bump(x, 0, 0.24) * bump(y, -0.5, 0.05) + 0.007 * bump(x, 0, 0.22) * bump(y, -0.84, 0.12) - 0.002 * bump(x, 0, 0.2) * bump(y, -0.65, 0.05));
    }
    const k = 1 + grow; return [X * k * SIZE, Y * k * SIZE, Z * k * SIZE];
  }
  function headShape(f) {
    const A = 36, B = 32, p = [], uv = [], ix = [];
    for (let i = 0; i <= B; i++) for (let j = 0; j <= A; j++) {   // columns are closer together around the nose
      const d = j / A * 2 - 1, a = Math.sign(d) * Math.PI * Math.abs(d) ** 1.6, t = i / B * Math.PI, s = Math.sin(t), x = Math.abs(d) === 1 ? 0 : Math.sin(a) * s, y = Math.cos(t), z = Math.cos(a) * s;
      p.push(...skull(f, x, y, z)); uv.push(z >= 0 ? Math.abs(x) * 0.8 : 1 - Math.abs(x) * 0.2, (y + 1) / 2);
    }
    for (let i = 0; i < B; i++) for (let j = 0; j < A; j++) { const a = i * (A + 1) + j, b = a + A + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  /* A shell around the head that sinks under the skin at the hairline. */
  function hairShape(f, woman) {
    const g = new T.SphereGeometry(1, 28, 20), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), line = mix(woman ? -0.75 : -0.42, (woman ? 0.6 : 0.56) - 0.12 * x * x + (woman ? 0.05 * bump(x, 0, 0.12) : 0.07 * bump(Math.abs(x), 0.45, 0.14)), smooth(-0.15, 0.5, z)), t = smooth(-0.1, 0.22, y - line);
      const top = woman ? 0.1 - 0.035 * bump(x, 0, 0.05) * smooth(-0.6, 0.2, z) : 0.09 + 0.045 * smooth(0.5, 1, y) * (1 + 0.5 * x * f.part), side = woman ? 0.1 : 0.05;
      p.setXYZ(i, ...skull(f, x, y, z, mix(-0.09, mix(side, top, smooth(0.1, 0.8, y)), t) + (t > 0.5 ? 0.008 * Math.sin(x * 46 + z * 23) * smooth(-0.2, 0.6, y) : 0)));
    }
    g.computeVertexNormals(); return g;
  }

  /* ---- face paint: one half, mirrored. Drawn in centimetres from the middle of the head ---- */
  function face(f) {
    const k = document.createElement('canvas'); k.width = 256; k.height = 576; const g = k.getContext('2d');
    g.fillStyle = f.skin; g.fillRect(0, 0, 256, 576);
    const X = 26.2, Y = 25; g.setTransform(X, 0, 0, -Y, 0, 288);
    const glow = (x, y, r, col, a, sy = 1) => { g.save(); g.translate(x, y); g.scale(1, sy); const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, col); q.addColorStop(1, col + '00'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); };
    const path = (pts, col, a = 1, w) => { g.globalAlpha = a; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 4) g.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]); if (w) { g.lineWidth = w; g.lineCap = 'round'; g.strokeStyle = col; g.stroke(); } else { g.fillStyle = col; g.fill(); } g.globalAlpha = 1; };
    const dark = '#3a1a0e', ex = f.eyes, ey = 0.5, w = 1.5, h = f.open;
    glow(4.4, -2.6, 2.8, f.woman ? '#c2402f' : '#8a3a20', f.woman ? 0.24 : 0.14); glow(0, 5, 5, '#ffe0b8', 0.14); glow(0, -1.6, 0.9, '#ffe6c8', 0.28, 3); glow(1.5, -1, 1.1, dark, 0.2, 2.6); glow(7.4, -4, 3.4, dark, 0.28, 2);
    glow(ex, ey - 0.2, 2.3, dark, 0.34, 0.75); glow(ex - 0.2, ey - 1.5, 1.4, dark, 0.2, 0.5); glow(1, -3.95, 1.1, dark, 0.5, 0.5); path([0.45, -3.72, 0.85, -3.3, 1.2, -3.75, 0.8, -3.95, 0.45, -3.72], '#2a0f08', 0.8); path([1.75, -3.7, 2.1, -3.1, 1.6, -2.6], dark, 0.35, 0.14);
    if (f.age) { path([1.9, -3.7, 3.1, -4.6, 3.2, -6], dark, 0.32, 0.14); path([1, 5.2, 2.5, 5.5, 4, 5], dark, 0.2, 0.1); path([0.6, 4, 2.4, 4.3, 4, 3.8], dark, 0.2, 0.1); }
    // eye
    const eye = [ex - w, ey - 0.12, ex - 0.5, ey + h, ex + 0.35, ey + h * 0.62, ex + 1.1, ey + h * 0.45, ex + w, ey + 0.12, ex + 0.4, ey - h * 0.85, ex - w, ey - 0.12];
    path(eye, '#e9dfd6'); g.save(); path(eye, '#e9dfd6'); g.clip(); glow(ex, ey + 0.75, 1.6, '#4a2a20', 0.6, 0.5);
    g.fillStyle = f.iris; g.beginPath(); g.ellipse(ex, ey + 0.1, 0.62, 0.65, 0, 0, 7); g.fill(); g.fillStyle = '#0b0605'; g.beginPath(); g.arc(ex, ey + 0.1, 0.3, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + 0.18, ey + 0.3, 0.13, 0, 7); g.fill(); g.restore();
    path([ex - w, ey - 0.12, ex - 0.5, ey + h, ex + 0.35, ey + h * 0.64, ex + 1.1, ey + h * 0.5, ex + w + (f.woman ? 0.3 : 0.05), ey + (f.woman ? 0.32 : 0.12)], '#120806', 1, f.woman ? 0.24 : 0.15);
    path([ex - w * 0.9, ey - 0.16, ex + 0.3, ey - h * 0.95, ex + w, ey + 0.1], '#1a0c08', f.woman ? 0.75 : 0.35, f.woman ? 0.13 : 0.08); path([ex - w * 0.8, ey + 0.75, ex, ey + h + 0.6, ex + w, ey + 0.55], dark, 0.5, 0.1);
    // brow, in short hairs
    const by = ey + 1.75, thick = f.woman ? 0.3 : 0.52; for (let i = 0; i < 46; i++) { const t = i / 45, x = ex - 1.8 + t * 3.8, y = by + Math.sin(t * 2.5) * (f.woman ? 0.55 : 0.3) - t * 0.25, s = thick * (1 - 0.6 * t * t); path([x, y - s / 2, x + 0.1, y, x + 0.32, y + s / 2], f.hairCss, 0.8, 0.13); }
    // mouth
    const m = -5.7, lw = f.woman ? 2.2 : 2.35, fat = f.lips; path([0, m + 0.42 * fat, 0.45, m + 0.75 * fat, 0.9, m + 0.45 * fat, 1.6, m + 0.28, lw, m + 0.2, 1.2, m - 0.1, 0, m - 0.05], f.lip[0]); path([0, m - 0.05, 1.2, m - 0.1, lw, m + 0.2, 1.3, m - 1.05 * fat, 0, m - 0.98 * fat], f.lip[1]);
    path([0, m - 0.05, 1.2, m - 0.12, lw + 0.15, m + 0.3], '#3b120e', 0.9, 0.11); glow(0.3, m - 0.5 * fat, 0.7, '#ffd9c8', 0.3, 0.4); glow(0, m - 1.6, 1.4, dark, 0.28, 0.4); glow(lw + 0.2, m, 0.6, dark, 0.35);
    // beard and moustache
    const hairs = (n, inside, a, len) => { let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const x = r() * 7.8, y = -11.4 + r() * 11, q = inside(x, y); if (q > r()) path([x, y, x + 0.05, y - len / 2, x + (r() - 0.3) * 0.2, y - len], f.hairCss, a, 0.09); } };
    const lipGap = (x, y) => Math.abs(y - m) < 1.05 && x < lw + 0.1, tash = (x, y) => x < 2.9 && y > m + 0.55 - x * 0.12 && y < m + 1.5 - x * 0.28 ? 1 : 0, beard = (x, y) => { if (lipGap(x, y)) return 0; const top = x > 6 ? 0.5 : mix(-6.9, -2.2, smooth(1.5, 6, x)); return smooth(0.7, -0.4, y - top); };
    if (f.beard === 'full') { hairs(5200, beard, 0.75, 0.55); hairs(5000, tash, 0.85, 0.45); } else if (f.beard === 'stubble') { hairs(2600, beard, 0.3, 0.2); hairs(2600, tash, 0.4, 0.22); } else if (f.beard === 'tash') { hairs(9000, tash, 0.9, 0.5); hairs(900, beard, 0.16, 0.12); } else if (!f.woman) hairs(1500, beard, 0.12, 0.12);
    if (f.bindi) { g.fillStyle = f.bindi; g.beginPath(); g.arc(0, 3.1, 0.38, 0, 7); g.fill(); }
    const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }

  /* ---- clothes ---- */
  const torso = (y, w) => { const R = w ? [[0.92, 0.155, 0.115], [1.04, 0.125, 0.095], [1.2, 0.143, 0.118], [1.31, 0.152, 0.1], [1.365, 0.128, 0.078], [1.4, 0.085, 0.06], [1.425, 0.05, 0.05]] : [[0.88, 0.152, 0.112], [1.02, 0.146, 0.11], [1.2, 0.166, 0.122], [1.325, 0.178, 0.106], [1.385, 0.15, 0.084], [1.42, 0.1, 0.068], [1.45, 0.06, 0.058]]; let i = 0; while (i < R.length - 2 && y > R[i + 1][0]) i++; const t = Math.min(1, Math.max(0, (y - R[i][0]) / (R[i + 1][0] - R[i][0]))); return [mix(R[i][1], R[i + 1][1], t), mix(R[i][2], R[i + 1][2], t)]; };
  const trunk = (w, from, to, extra = 0, seg = 18) => { const r = []; for (let i = 0; i <= 12; i++) { const y = mix(from, to, i / 12), [a, b] = torso(y, w); r.push([y, a + extra, b + extra]); } return loft(r, seg); };
  /* a piece of cloth on the front of the body. rows: [height, left edge, right edge] */
  function panel(w, rows, out) {
    const p = [], ix = [], M = 4, D = 4; rows = rows.flatMap((r, i) => i ? Array.from({ length: D }, (_, k) => r.map((v, q) => mix(rows[i - 1][q], v, (k + 1) / D))) : [r]); rows.forEach(([y, l, q]) => { const [a, b] = torso(y, w); for (let j = 0; j <= M; j++) { const x = mix(l, q, j / M); p.push(x, y, b * Math.sqrt(Math.max(0, 1 - (x / a) ** 2)) + out); } });
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  function pallu() {   // from the right waist, across the chest, over the left shoulder and down the back
    const p = [], uv = [], ix = [], N = 30, M = 6, C = new T.CatmullRomCurve3([[-0.16, 0.86, 0.9], [-0.08, 1.05, 1], [0.02, 1.2, 1], [0.095, 1.335, 1], [0.118, 1.432, 0], [0.105, 1.33, -1], [0.09, 1.1, -1.05], [0.08, 0.62, -1.3]].map(v => new T.Vector3(...v)));
    for (let i = 0; i <= N; i++) { const t = i / N, c = C.getPoint(t), turn = smooth(0.3, 0.55, t), wx = mix(0.8, 1, turn), wy = mix(-0.6, 0, turn), half = mix(0.105, 0.075, turn) + 0.03 * smooth(0.6, 1, t);
      for (let j = 0; j <= M; j++) { const s = j / M * 2 - 1, x = Math.max(-0.158, c.x + wx * s * half), y = c.y + wy * s * half - smooth(1.33, 1.42, c.y) * Math.max(0, x - 0.05) * 0.36, [a, b] = torso(Math.min(1.38, y), true), z = c.z * (b * Math.sqrt(Math.max(0.12, 1 - (x / (a + 0.02)) ** 2)) + 0.02 + 0.004 * Math.sin(j * 2.6)); p.push(x, y, z); uv.push(t * 5, j / M); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  /* An arm hangs from its shoulder at the origin, so that it can be raised. */
  function arm(side, w, sleeve, skin, long, bangle) {
    const s = side, r = w ? 0.036 : 0.044, end = long ? -0.5 : -0.2, at = y => [y, mix(r * 0.62, r, smooth(-0.55, 0, y)), mix(r * 0.62, r, smooth(-0.55, 0, y)), s * (0.028 * smooth(0, -0.25, y) + 0.022 * smooth(-0.25, -0.5, y)), 0.05 * smooth(-0.25, -0.55, y)], parts = [];
    const cut = (a, b, grow) => loft([0, 1, 2, 3, 4].map(i => { const q = at(mix(a, b, i / 4)); return [q[0], q[1] + grow, q[2] + grow, q[3], q[4]]; }), 9);
    parts.push([cut(-0.54, -0.02, 0), skin], [cut(end, 0.0, 0.008), sleeve], [ball(r + 0.01, r + 0.004, r + 0.01, 0, -0.004, 0), sleeve]);
    const hx = s * 0.05, hz = 0.055; parts.push([ball(0.021, 0.055, 0.034, hx, -0.578, hz - 0.004), skin], [ball(0.015, 0.042, 0.027, hx * 0.95, -0.632, hz + 0.004), skin], [ball(0.01, 0.034, 0.011, hx, -0.58, hz + 0.034, 8, 6), skin]);
    if (bangle) for (const y of [-0.5, -0.515]) parts.push([loft([[y, 0.03, 0.03, s * 0.05, 0.047], [y + 0.008, 0.031, 0.031, s * 0.05, 0.047]], 14), 0xd9a520]);
    return join(parts);
  }

  function design(i, look) {
    const w = look === 'w', n = i % 12, skin = SKIN[(n * 5 + (w ? 0 : 1)) % 6], old = n % 6 === 4, hair = old ? (w ? 0x4b4643 : 0x77726e) : HAIR[n % 4];
    const f = { woman: w, skin, hairCss: '#' + (old ? 0x4a4441 : hair).toString(16).padStart(6, '0'), wide: [1, 0.95, 1.05, 0.98, 1.03][n % 5] * (w ? 0.97 : 1.03), jaw: (w ? 0.36 : 0.24) + [0, 0.05, -0.04, 0.03][n % 4], nose: [1, 1.2, 0.9, 1.1, 1.3][(n + 2) % 5] * (w ? 0.9 : 1.08), nostril: [1, 1.12, 0.92][n % 3] * (w ? 0.92 : 1.1), eyes: [3.1, 3.2, 3.0][n % 3], open: (w ? 1.05 : 0.88) + [0, 0.12, -0.06][(n + 1) % 3], iris: ['#3b1f12', '#2a150c', '#4b2a16'][n % 3], lips: (w ? 1.05 : 0.85) + [0, 0.15, -0.05][n % 3], lip: w ? [['#8e2f35', '#b04a4c'], ['#7d3a34', '#a45a50'], ['#97283f', '#bb4660']][n % 3] : [['#74402f', '#94594a'], ['#6a3829', '#8a5140']][n % 2], bindi: w && n % 3 !== 2 ? ['#b3123f', '#6d0f22'][n % 2] : null, beard: w ? null : ['tash', 'none', 'full', 'stubble', 'tash', 'none'][n % 6], age: old, part: n % 2 ? 1 : -1 };
    const parts = [], skinPart = (g) => parts.push([g, skin]), metal = 0xd9a520; let cloth = null;
    const H = 1.562, hs = headShape(f), hh = hairShape(f, w).translate(0, H, 0); hs.translate(0, H, 0);
    skinPart(loft([[1.36, 0.062, 0.058, 0, -0.012], [1.42, w ? 0.045 : 0.056, w ? 0.047 : 0.057, 0, -0.012], [1.5, w ? 0.044 : 0.056, w ? 0.047 : 0.057, 0, -0.008]], 14));
    for (const s of [-1, 1]) { skinPart(ball(0.011, 0.03, 0.018, s * 0.084 * f.wide, H - 0.004, -0.008)); if (w) parts.push([ball(0.008, 0.012, 0.008, s * 0.087 * f.wide, H - 0.044, 0, 8, 6), metal]); }
    parts.push([hh, hair]);
    if (w) {
      const style = n % 3; if (style === 0) parts.push([ball(0.05, 0.05, 0.04, 0, H - 0.015, -0.125), hair]);
      else if (style === 1) for (let k = 0; k < 9; k++) parts.push([ball(0.027 - k * 0.0012, 0.034, 0.024, (k % 2 ? 0.006 : -0.006), H - 0.08 - k * 0.048, -0.108 - 0.028 * smooth(0, 3, k)), hair]);
      else parts.push([loft([[1.17, 0.06, 0.012, 0, -0.135], [1.24, 0.095, 0.028, 0, -0.13], [1.38, 0.098, 0.04, 0, -0.1], [1.5, 0.088, 0.06, 0, -0.06], [1.58, 0.075, 0.05, 0, -0.05]], 18), hair]);
    }
    if (n % 4 === (w ? 3 : 1)) { for (const s of [-1, 1]) parts.push([new T.TorusGeometry(0.021, 0.0022, 6, 20).scale(1.12, 0.9, 1).translate(s * 0.034, H + 0.006, 0.098), 0x1b1b1f], [new T.BoxGeometry(0.003, 0.004, 0.085).translate(s * 0.074, H + 0.008, 0.05), 0x1b1b1f]); parts.push([new T.BoxGeometry(0.02, 0.003, 0.003).translate(0, H + 0.008, 0.104), 0x1b1b1f]); }
    let sleeve, long = true;
    if (w && n % 4 !== 1) {   // sari
      const c = SARI[(n * 3 + 1) % 10], b = SARI[(n * 3 + 5) % 10]; sleeve = b; long = false; parts.push([trunk(true, 1.1, 1.41, 0.004), b]); skinPart(trunk(true, 0.95, 1.12));
      const skirt = loft([[0.02, 0.235, 0.215], [0.2, 0.21, 0.19], [0.5, 0.19, 0.165], [0.78, 0.178, 0.14], [0.92, 0.158, 0.12], [1.0, 0.136, 0.104]], 40, (a, h) => 1 + (0.045 * (1 - h) + 0.008) * Math.sin(a * 13) * (Math.cos(a) > 0.2 ? 1 : 0.35)); cloth = { c, shapes: [skirt, pallu()] };
    } else if (w) {   // kurta and dupatta
      const c = SARI[(n * 3 + 2) % 10]; sleeve = c; parts.push([trunk(true, 0.92, 1.41, 0.008), c], [loft([[0.46, 0.215, 0.17], [0.7, 0.19, 0.145], [0.94, 0.163, 0.123]], 24, (a, h) => 1 + 0.03 * (1 - h) * Math.sin(a * 7)), c]);
      for (const s of [-1, 1]) parts.push([loft([[0.07, 0.045, 0.05, s * 0.075], [0.3, 0.062, 0.066, s * 0.078], [0.6, 0.08, 0.085, s * 0.075]], 12), 0xf0e6d2]);
      const d = SARI[(n * 3 + 6) % 10]; for (const s of [-1, 1]) parts.push([panel(true, [[0.8, s * 0.045, s * 0.105], [0.95, s * 0.045, s * 0.1], [1.1, s * 0.042, s * 0.095], [1.25, s * 0.045, s * 0.1], [1.35, s * 0.042, s * 0.095], [1.41, s * 0.042, s * 0.08]], 0.018), d]); parts.push([loft([[1.385, 0.098, 0.078, 0, -0.004], [1.425, 0.082, 0.07, 0, -0.01], [1.45, 0.066, 0.064, 0, -0.012]], 20), d]);
    } else {
      const kind = n % 4, pant = kind === 0 ? 0xece4d4 : [0x2a2f3a, 0x4b4238, 0x343a45][n % 3];
      for (const s of [-1, 1]) parts.push([loft([[0.07, 0.05, 0.058, s * 0.085], [0.4, 0.064, 0.07, s * 0.088], [0.72, 0.08, 0.09, s * 0.082], [0.92, 0.07, 0.092, s * 0.072]], 14), pant]);
      if (kind === 0) { const c = KURTA[(n / 4 + 1 | 0) % 6 + (n > 7 ? 2 : 0)]; sleeve = c; parts.push([trunk(false, 0.88, 1.42, 0.012), c], [loft([[0.5, 0.205, 0.165], [0.7, 0.19, 0.145], [0.9, 0.172, 0.127]], 24, (a, h) => 1 + 0.025 * (1 - h) * Math.sin(a * 6)), c], [panel(false, [[1.12, -0.012, 0.012], [1.25, -0.012, 0.012], [1.35, -0.012, 0.012], [1.42, -0.012, 0.012]], 0.017), 0xcaa65a]); }
      else { const c = SHIRT[(n * 3) % 4]; sleeve = c; parts.push([trunk(false, 0.86, 1.43, 0.012), c]);
        if (kind > 1) { const j = SUIT[(n * 3 + kind) % 4]; parts.push([trunk(false, 0.76, 1.42, 0.022), j]); if (kind === 3) { sleeve = j; parts.push([panel(false, [[1.08, -0.002, 0.002], [1.2, -0.022, 0.022], [1.33, -0.045, 0.045], [1.43, -0.052, 0.052]], 0.0275), c], [panel(false, [[1.1, -0.001, 0.001], [1.14, -0.016, 0.016], [1.3, -0.011, 0.011], [1.4, -0.009, 0.009], [1.43, -0.014, 0.014]], 0.032), [0x8f1d1d, 0x1d4e9e][n >> 2 & 1]]); for (const q of [-1, 1]) parts.push([panel(false, [[1.06, q * 0.003, q * 0.006], [1.2, q * 0.022, q * 0.05], [1.31, q * 0.042, q * 0.085], [1.42, q * 0.05, q * 0.07]], 0.03), new T.Color(j).multiplyScalar(1.5).getHex()]); } else for (let k = 0; k < 4; k++) parts.push([ball(0.007, 0.007, 0.004, 0, 1.0 + k * 0.1, torso(1.0 + k * 0.1, false)[1] + 0.023, 8, 6), 0xd8c9a0]); }
        else { parts.push([panel(false, [[0.95, -0.009, 0.009], [1.1, -0.009, 0.009], [1.25, -0.009, 0.009], [1.41, -0.009, 0.009]], 0.0155), new T.Color(c).multiplyScalar(0.82).getHex()], [loft([[0.9, 0.166, 0.126], [0.935, 0.166, 0.126]], 24), 0x2a1a12], [panel(false, [[0.898, -0.02, 0.02], [0.937, -0.02, 0.02]], 0.017), 0xb9b3a4]); for (let k = 0; k < 5; k++) parts.push([ball(0.0045, 0.0045, 0.003, 0, 0.99 + k * 0.085, torso(0.99 + k * 0.085, false)[1] + 0.014, 6, 5), 0xffffff]); long = n % 8 !== 1; } }
      const col = kind === 0 ? sleeve : kind === 2 ? SUIT[(n * 3 + 2) % 4] : SHIRT[(n * 3) % 4]; parts.push([loft([[1.41, 0.088, 0.074, 0, -0.006], [1.435, 0.068, 0.067, 0, -0.008], [1.462, 0.064, 0.066, 0, -0.01]], 18), col]);
    }
    for (const s of [-1, 1]) parts.push([ball(0.042, 0.032, 0.095, s * 0.085, 0.035, 0.045), w ? 0x6b3f24 : 0x1d1613]);
    const sx = w ? 0.142 : 0.172, sy = w ? 1.325 : 1.345;
    const left = arm(1, w, sleeve, skin, long, w); left.translate(sx, sy, 0);
    return { f, head: hs, body: join(parts), left, right: arm(-1, w, sleeve, skin, long, w), at: [-sx, sy], cloth, scale: (w ? 0.955 : 1.01) + (n % 5 - 2) * 0.012 };
  }
  function make(three, i, look, weave) {
    T = three; const l = look === 'w' || look === 'm' ? look : i % 2 ? 'm' : 'w', id = l + i % 12; let d = cache.get(id);
    if (!d) {
      d = design(look ? i : i >> 1, l); const plain = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
      d.meshes = [[d.head, (m => new T.MeshLambertMaterial({ map: m, emissive: 0xffffff, emissiveMap: m, emissiveIntensity: 0.1 }))(face(d.f))], [d.body, plain], [d.left, plain]]; d.plain = plain;
      if (d.cloth) { const map = weave(d.cloth.c, d.cloth.c === 0xe39a12 ? 0xb3123f : 0xf0c24b); map.wrapS = map.wrapT = T.RepeatWrapping; const m = new T.MeshLambertMaterial({ map, side: T.DoubleSide }); d.cloth.shapes.forEach(s => d.meshes.push([s, m])); }
      cache.set(id, d);
    }
    const g = new T.Group(); for (const [geo, m] of d.meshes) g.add(new T.Mesh(geo, m)); const a = new T.Mesh(d.right, d.plain); a.position.set(d.at[0], d.at[1], 0); g.add(a);
    g.children.forEach(m => m.userData.shared = true); g.scale.setScalar(d.scale); return { g, arm: a };
  }
  return { make };
})();
