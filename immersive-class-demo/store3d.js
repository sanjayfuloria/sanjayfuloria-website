/* The handloom shop in 3D, used by the solo case (app.js) and the live class (class.js). Works with mouse, touch and keyboard, and in a headset through WebXR.
   Usage: Shop.start(canvas, {steps, onPick}); Shop.set(picks, step); Shop.pause(bool) */
const Shop = (() => {
  const T = window.THREE;
  const SARI = [0xb3123f, 0x0b6b6f, 0xe39a12, 0x5a1f63, 0x1d4e9e, 0xd94f2b, 0x2f7d4a, 0xe25d8f, 0x8f1d1d, 0xf0c24b];
  let R, S, cam, rig, cv, opt, lamps = {}, layouts = [], offers = [], people = [], board, btns = [], floor, state = { picks: [], step: 0 };
  let strip, tv, wide, avatars = new Map(), marker, boardCam = false, pointing = false;
  let yaw = 0, pitch = -0.06, paused = false, last = 0, keys = {}, need = true, notes = [];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mat = (c, o) => new T.MeshLambertMaterial({ color: c, ...o });
  const box = (w, h, d, c, x, y, z, p) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), c.isMaterial ? c : mat(c)); m.position.set(x, y, z); (p || S).add(m); return m; };

  function weave(c, border) {
    const k = document.createElement('canvas'); k.width = 64; k.height = 128;
    const g = k.getContext('2d'), hex = n => '#' + n.toString(16).padStart(6, '0');
    g.fillStyle = hex(c); g.fillRect(0, 0, 64, 128);
    g.fillStyle = hex(border); g.fillRect(0, 0, 64, 7); g.fillRect(0, 98, 64, 5); g.fillRect(0, 108, 64, 20);
    for (let y = 18; y < 92; y += 18) for (let x = 8; x < 64; x += 16) { g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x + 4, y); g.lineTo(x, y + 4); g.lineTo(x - 4, y); g.fill(); }
    g.fillStyle = hex(c); for (let x = 2; x < 64; x += 8) { g.beginPath(); g.moveTo(x, 126); g.lineTo(x + 4, 112); g.lineTo(x + 8, 126); g.fill(); }
    const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; return t;
  }
  function drape(c, x, y, z, w, h, ry, p) {
    const g = new T.PlaneGeometry(w, h, 18, 1), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) / w * 22) * 0.045);
    g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshLambertMaterial({ map: weave(c, c === 0xe39a12 || c === 0xf0c24b ? 0xb3123f : 0xf0c24b), side: T.DoubleSide }));
    m.position.set(x, y, z); m.rotation.y = ry; (p || S).add(m); return m;
  }
  function person(i) {
    const g = new T.Group(), c = SARI[(i * 3 + 1) % SARI.length], skin = [0x8d5a3b, 0xa9714b, 0x6f4429][i % 3];
    const add = (geo, col, y, x = 0, z = 0) => { const m = new T.Mesh(geo, mat(col)); m.position.set(x, y, z); g.add(m); return m; };
    add(new T.CylinderGeometry(0.15, 0.27, 0.95, 14), c, 0.48);
    add(new T.CylinderGeometry(0.17, 0.16, 0.45, 14), i % 2 ? c : 0xf4efe6, 1.15);
    add(new T.SphereGeometry(0.125, 16, 12), skin, 1.53);
    add(new T.SphereGeometry(0.135, 16, 12, 0, 6.3, 0, 1.75), 0x17110f, 1.55, 0, -0.02);
    for (const x of [-0.045, 0.045]) add(new T.SphereGeometry(0.016, 8, 6), 0x17110f, 1.53, x, 0.118);
    if (!(i % 2)) { const s = add(new T.BoxGeometry(0.12, 0.62, 0.36), c, 1.12); s.rotation.z = 0.5; }
    g.scale.setScalar(0.96 + (i % 4) * 0.03); S.add(g);
    return { g, at: i * 1.7, wait: 0, to: null };
  }

  function build() {
    S = new T.Scene(); S.background = new T.Color(0x0a3f46);
    cam = new T.PerspectiveCamera(62, 1, 0.05, 60); cam.position.y = 1.6;
    rig = new T.Group(); rig.position.set(0, 0, 4.6); rig.add(cam); S.add(rig);
    floor = box(12, 0.1, 12, 0xa65a3a, 0, -0.05, 0);
    const line = mat(0x8a452b); for (let i = -5; i < 6; i++) { box(12, 0.004, 0.02, line, 0, 0.003, i); box(0.02, 0.004, 12, line, i, 0.003, 0); }
    const wall = mat(0xf3ead9);
    box(12, 3.6, 0.1, wall, 0, 1.8, -6); box(0.1, 3.6, 12, wall, -6, 1.8, 0); box(0.1, 3.6, 12, wall, 6, 1.8, 0); box(12, 3.6, 0.1, wall, 0, 1.8, 6);
    box(12, 0.08, 12, mat(0xd9cdb8, { emissive: 0x4a4338 }), 0, 3.6, 0);
    box(11.9, 0.7, 0.04, 0x0b5a60, 0, 0.35, -5.93); box(0.04, 0.7, 11.9, 0x0b5a60, -5.93, 0.35, 0); box(0.04, 0.7, 11.9, 0x0b5a60, 5.93, 0.35, 0);
    // shelves of folded saris on both side walls
    const wood = mat(0x6b3a1f), fold = new T.BoxGeometry(0.44, 0.075, 0.5);
    const cols = SARI.map(c => mat(c)); let n = 0;
    for (const sx of [-1, 1]) {
      for (let y = 0; y < 4; y++) box(0.6, 0.05, 7, wood, sx * 5.62, 0.75 + y * 0.62, -1.6);
      for (let z = 0; z < 8; z++) box(0.6, 2.5, 0.05, wood, sx * 5.62, 1.6, -5.1 + z);
      for (let y = 0; y < 4; y++) for (let z = 0; z < 7; z++) for (let k = 0; k < 5; k++) { const m = new T.Mesh(fold, cols[(n++ * 7 + z + y) % 10]); m.position.set(sx * 5.6, 0.815 + y * 0.62 + k * 0.08, -4.6 + z); m.scale.z = 1.4; S.add(m); }
    }
    // hanging saris either side of the decision board
    [-4.7, -3.75, 3.75, 4.7].forEach((x, i) => drape(SARI[[0, 2, 1, 7][i]], x, 1.95, -5.7, 0.85, 2.5, 0));
    for (const x of [-4.22, 4.22]) box(2, 0.05, 0.05, wood, x, 3.24, -5.7);
    // counter
    box(4.6, 0.95, 0.8, 0x7a4424, 0, 0.475, -3.5); box(4.8, 0.06, 0.95, 0xd8a66a, 0, 0.98, -3.5);
    [-1.5, -0.7, 1.3].forEach((x, i) => { for (let k = 0; k < 3 + i; k++) box(0.55, 0.07, 0.4, cols[(k * 3 + i) % 10], x, 1.05 + k * 0.075, -3.5); });
    // three layouts
    const L = [new T.Group(), new T.Group(), new T.Group()];
    box(0.05, 0.05, 5, 0xc9a24b, -2.6, 0.95, -0.6, L[0]); box(0.05, 0.05, 5, 0xc9a24b, 2.6, 0.95, -0.6, L[0]);
    for (const sx of [-2.6, 2.6]) for (const z of [-3, -0.6, 1.8]) box(0.07, 0.95, 0.07, 0xc9a24b, sx, 0.475, z, L[0]);
    for (const x of [-2.7, 2.7]) for (const z of [-1.2, 1.3]) {
      box(1.7, 0.07, 1, 0xd8a66a, x, 0.82, z, L[1]); for (const a of [-0.75, 0.75]) for (const b of [-0.4, 0.4]) box(0.07, 0.8, 0.07, wood, x + a, 0.4, z + b, L[1]);
      for (let k = 0; k < 6; k++) { const f = box(0.46, 0.05, 0.62, cols[(k * 3 + (x > 0 ? 2 : 0) + (z > 0 ? 1 : 0)) % 10], x - 0.5 + (k % 3) * 0.5, 0.89 + (k > 2 ? 0.055 : 0), z, L[1]); f.rotation.y = (k % 3 - 1) * 0.12; }
    }
    [-1.7, 1.7].forEach((x, i) => [-1.4, 0.9].forEach((z, j) => {
      const c = SARI[i * 2 + j]; const c1 = new T.Mesh(new T.CylinderGeometry(0.16, 0.3, 1.05, 16), new T.MeshLambertMaterial({ map: weave(c, 0xf0c24b) })); c1.position.set(x, 0.62, z); L[2].add(c1);
      const c2 = new T.Mesh(new T.CylinderGeometry(0.18, 0.16, 0.5, 16), mat(c)); c2.position.set(x, 1.38, z); L[2].add(c2);
      const h = new T.Mesh(new T.SphereGeometry(0.12, 16, 12), mat(0xe9dcc6)); h.position.set(x, 1.8, z); L[2].add(h);
      box(0.6, 0.08, 0.6, 0x3a2416, x, 0.05, z, L[2]);
    }));
    layouts = L; L.forEach(g => S.add(g));
    // offers: sale banners, or weaver cards with a small loom
    const sale = new T.Group(), story = new T.Group();
    [-3.9, 3.9].forEach(x => { const m = sign('30% OFF', 'EVERYTHING', '#c4122f', '#ffffff', 1.7, 0.75); m.position.set(x, 2.75, -2.4); sale.add(m); });
    [[-3.2, 'Woven by Padma', '14 days on the loom'], [3.2, 'Woven by Ravi', '9 days on the loom']].forEach(([x, a, b]) => { const m = sign(a, b, '#fff6df', '#5a1f63', 1.4, 0.7); m.position.set(x, 1.65, -3.5); m.rotation.y = x > 0 ? -0.35 : 0.35; story.add(m); box(0.05, 1.3, 0.05, wood, x, 0.65, -3.5, story); });
    offers = [sale, story, new T.Group()]; offers.forEach(g => S.add(g));
    // light
    lamps.hemi = new T.HemisphereLight(0xffffff, 0x9a7a5a, 1.6); S.add(lamps.hemi);
    lamps.dir = new T.DirectionalLight(0xffffff, 0.9); lamps.dir.position.set(2, 5, 5); S.add(lamps.dir);
    lamps.spots = [-2.7, 2.7].flatMap(x => [-1.3, 1.6].map(z => { const p = new T.PointLight(0xffb45e, 0, 7, 1.6); p.position.set(x, 2.9, z); S.add(p); return p; }));
    const wallLamp = new T.PointLight(0xffc67a, 0, 9, 1.4); wallLamp.position.set(0, 3, -3.6); S.add(wallLamp); lamps.spots.push(wallLamp);
    lamps.tubes = [-2.5, 0, 2.5].map(x => box(0.12, 0.06, 5, new T.MeshBasicMaterial({ color: 0xffffff }), x, 3.5, -0.5));
    lamps.bulbs = lamps.spots.map(p => { const m = new T.Mesh(new T.SphereGeometry(0.09, 12, 8), new T.MeshBasicMaterial({ color: 0xffdf9e })); m.position.copy(p.position); S.add(m); return m; });
    for (let i = 0; i < 12; i++) people.push(person(i));
    // decision board, usable by mouse and by VR controller
    board = new T.Group(); board.position.set(0, 2.24, -5.85); S.add(board);
    for (let i = 0; i < 4; i++) { const m = new T.Mesh(new T.PlaneGeometry(5.4, i ? 0.52 : 0.6), new T.MeshBasicMaterial({ transparent: true })); m.position.set(0, i ? 0.72 - i * 0.57 : 0.78, 0.02); m.userData.i = i - 1; board.add(m); btns.push(m); }
    box(5.8, 2.5, 0.04, 0x083d43, 0, 0, -0.02, board);
    wide = new T.Mesh(new T.PlaneGeometry(5.6, 2.36), new T.MeshBasicMaterial()); wide.position.z = 0.04; wide.visible = false; board.add(wide);
    // the teacher's camera, on the wall beside the board
    tv = new T.Group(); tv.position.set(4.3, 2.15, -5.2); tv.rotation.y = -0.25; tv.visible = false; S.add(tv); box(2.32, 1.77, 0.05, 0x12282b, 0, 0, -0.04, tv);
    const face = new T.Mesh(new T.PlaneGeometry(2.2, 1.65), new T.MeshBasicMaterial()); tv.add(face); tv.userData.face = face;
    strip = new T.Mesh(new T.PlaneGeometry(4.4, 0.66), new T.MeshBasicMaterial()); strip.position.set(0, 0.55, -3.07); strip.visible = false; S.add(strip);
    marker = new T.Mesh(new T.SphereGeometry(0.07, 16, 12), new T.MeshBasicMaterial({ color: 0xff2d6f })); marker.visible = false; S.add(marker);
  }
  function paint(m, lines, bg, fg, w, h, size) {
    const k = document.createElement('canvas'); k.width = 1024; k.height = Math.round(1024 * h / w); const g = k.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, k.width, k.height); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((t, i) => { let s = size[i]; do g.font = `700 ${s}px Mukta, sans-serif`; while (g.measureText(t).width > 980 && (s -= 2) > 12); g.fillText(t, 512, k.height * (i + 1) / (lines.length + 1) + s * 0.06); });
    if (m.material.map) m.material.map.dispose(); const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; m.material.map = t; m.material.needsUpdate = true;
  }
  function sign(a, b, bg, fg, w, h) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ side: T.DoubleSide })); paint(m, [a, b], bg, fg, w, h, [130, 84]); return m; }

  function set(picks, step) {
    state = { picks: [...picks], step }; if (!S) return;
    const [li, so, la, of] = picks, warm = li === 1, dim = li === 2;
    lamps.hemi.intensity = warm ? 1.05 : dim ? 0.5 : 1.9; lamps.hemi.color.set(warm ? 0xffe9cc : dim ? 0xffc9a0 : 0xf2f8ff);
    lamps.dir.intensity = warm ? 0.6 : dim ? 0.15 : 1;
    lamps.spots.forEach(p => p.intensity = warm ? 9 : dim ? 3.2 : 0);
    lamps.tubes.forEach(t => t.visible = !warm && !dim); lamps.bulbs.forEach(b => b.visible = warm || dim);
    layouts.forEach((g, i) => g.visible = i === (la ?? (opt.live ? -1 : 0))); offers.forEach((g, i) => g.visible = i === of);
    const crowd = Math.round(Math.min(12, 4 + (so === 1 ? 1 : so === 0 ? -1 : 0) + (la === 1 ? 3 : la === 2 ? 1 : 0) + (of === 0 ? 4 : of === 1 ? 2 : 0) + (warm ? 1 : dim ? -1 : 0)));
    people.forEach((p, i) => p.g.visible = !opt.live && i < crowd); need = true; if (opt.live) return;
    const s = opt.steps[step];
    paint(btns[0], [s ? s.q : 'Your shop is ready. See the results beside the scene.'], '#083d43', '#ffffff', 5.4, 0.6, [58]);
    btns.slice(1).forEach((m, i) => { m.visible = !!s; if (s) paint(m, [s.opts[i].t], picks[step] === i ? '#f2a900' : '#ffffff', '#12282b', 5.4, 0.52, [50]); });
  }

  /* ---- live class: a shared board, other people, a pointer ---- */
  function texture(m, k) { if (m.material.map) m.material.map.dispose(); const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; m.material.map = t; m.material.needsUpdate = true; need = true; }
  function blank(w, h) { const k = document.createElement('canvas'); k.width = w; k.height = h; return [k, k.getContext('2d')]; }
  function wrap(g, text, width) { const out = []; let line = ''; for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (line && g.measureText(t).width > width) { out.push(line); line = w; } else line = t; } return [...out, line]; }
  /* b: {k:'text', title, lines} | {k:'poll', q, opts, counts, mine} | {k:'img', img: a loaded Image} */
  function show(b) {
    if (!S) return;
    const poll = b.k === 'poll'; wide.visible = !poll; btns.forEach(m => m.visible = poll);
    if (poll) {
      const sum = b.counts.reduce((x, y) => x + y, 0) || 1; paint(btns[0], [b.q], '#083d43', '#ffffff', 5.4, 0.6, [58]);
      btns.slice(1).forEach((m, i) => {
        const [k, g] = blank(1024, 99); g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 99); g.fillStyle = b.mine === i ? '#f2a900' : '#a9dcd8'; g.fillRect(0, 0, 1024 * b.counts[i] / sum, 99);
        g.fillStyle = '#12282b'; g.textBaseline = 'middle'; g.font = '700 48px Mukta, sans-serif'; g.fillText(b.opts[i], 24, 53, 850); g.textAlign = 'right'; g.fillText(b.counts[i], 1000, 53); texture(m, k);
      }); return;
    }
    const [k, g] = blank(1400, 590); g.fillStyle = b.k === 'img' ? '#000' : '#083d43'; g.fillRect(0, 0, 1400, 590);
    if (b.k === 'img') { const z = Math.min(1400 / b.img.width, 590 / b.img.height); g.drawImage(b.img, (1400 - b.img.width * z) / 2, (590 - b.img.height * z) / 2, b.img.width * z, b.img.height * z); }
    else {
      let size = 60, rows; do { g.font = `400 ${size}px Mukta, sans-serif`; rows = b.lines.flatMap(l => wrap(g, l, 1260)); } while (rows.length * size * 1.25 > 420 && (size -= 4) > 20);
      g.fillStyle = '#f2a900'; g.font = '800 76px Mukta, sans-serif'; g.fillText(b.title, 70, 110, 1260);
      g.fillStyle = '#fff'; g.font = `400 ${size}px Mukta, sans-serif`; rows.forEach((l, i) => g.fillText(l, 70, 190 + i * size * 1.25));
    }
    texture(wide, k);
  }
  function label(text, bg, fg, h) {
    const [k, g] = blank(512, 96); g.font = '700 50px Mukta, sans-serif, "Noto Color Emoji"'; const w = Math.min(500, g.measureText(text).width + 44);
    g.fillStyle = bg; g.beginPath(); g.roundRect(256 - w / 2, 8, w, 80, 40); g.fill(); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 52, 470);
    const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true })); s.scale.set(h * 5.33, h, 1); return s;
  }
  const drop = o => o.traverse(m => { m.geometry && !m.isSprite && m.geometry.dispose(); if (m.material) { m.material.map && m.material.map.dispose(); m.material.dispose(); } });
  /* list: [{id, name, teacher, hand, x, z, yaw}] without yourself */
  function crowd(list) {
    if (!S) return; const seen = new Set();
    for (const u of list) {
      seen.add(u.id); let a = avatars.get(u.id);
      if (!a) {
        const { g } = person(u.id); g.position.set(u.x, 0, u.z); if (u.name) { const tag = label(u.name, u.teacher ? '#f2a900' : '#083d43', u.teacher ? '#12282b' : '#ffffff', u.teacher ? 0.26 : 0.2); tag.position.y = 1.96; g.add(tag); }
        const hand = new T.Mesh(new T.SphereGeometry(0.075, 12, 8), mat(0xf2a900)), arm = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.6, 8), mat(0xf4efe6)); hand.position.set(0.24, 1.86, 0); arm.position.set(0.22, 1.5, 0); g.add(hand, arm);
        a = { g, hand, arm, pops: [] }; avatars.set(u.id, a);
      }
      a.x = u.x; a.z = u.z; a.yaw = u.yaw; a.hand.visible = a.arm.visible = !!u.hand;
    }
    for (const [id, a] of avatars) if (!seen.has(id)) { S.remove(a.g); drop(a.g); avatars.delete(id); }
    need = true;
  }
  function react(id, text) {
    const a = avatars.get(id); if (!a || a.pops.length > 2) return;
    const s = label(text, 'rgba(0,0,0,0)', '#ffffff', 0.3); s.position.y = 2.05; a.g.add(s); a.pops.push({ s, t: 0 });
  }
  const eye = () => new T.Vector3();
  function liveFrame(dt) {
    strip.visible = R.xr.isPresenting && !!strip.userData.on; const here = cam.getWorldPosition(eye()), k = Math.min(1, dt * 7);
    for (const a of avatars.values()) {
      const p = a.g.position; p.x += (a.x - p.x) * k; p.z += (a.z - p.z) * k;
      const d = Math.atan2(Math.sin(a.yaw - a.g.rotation.y), Math.cos(a.yaw - a.g.rotation.y)); a.g.rotation.y += d * k;
      a.g.visible = Math.hypot(p.x - here.x, p.z - here.z) > 0.7;
      a.pops = a.pops.filter(q => { q.t += dt; q.s.position.y = 2.05 + q.t * 0.35; if (q.t < 2.2) return true; a.g.remove(q.s); drop(q.s); return false; });
    }
  }
  /* canvas: where the camera's pictures are drawn, or null to take the screen away. Call cameraFrame after each picture. */
  function camera(canvas) { if (!tv) return; tv.visible = !!canvas; if (canvas) texture(tv.userData.face, canvas); need = true; }
  function cameraFrame() { const m = tv && tv.visible && tv.userData.face.material.map; if (m) { m.needsUpdate = true; need = true; } }
  /* Words for someone in a headset, on the front of the counter. */
  function caption(text) {
    if (!strip) return; strip.userData.on = !!text; if (!text) return; const [k, g] = blank(1400, 210); g.fillStyle = '#083d43'; g.fillRect(0, 0, 1400, 210); g.fillStyle = '#fff';
    let size = 60, rows; do { g.font = `600 ${size}px Mukta, sans-serif`; rows = wrap(g, text, 1320); } while (rows.length * size * 1.2 > 190 && (size -= 4) > 20);
    rows.forEach((l, i) => g.fillText(l, 40, size + 8 + i * size * 1.2)); texture(strip, k);
  }
  function pose() { const p = cam.getWorldPosition(eye()), d = cam.getWorldDirection(eye()); return boardCam && !R.xr.isPresenting ? { x: rig.position.x, z: rig.position.z, yaw: yaw + Math.PI } : { x: p.x, z: p.z, yaw: Math.atan2(d.x, d.z) }; }
  function goTo(x, z, face) { if (!rig) return; rig.position.set(x, 0, z); if (!R.xr.isPresenting) { yaw = face; pitch = -0.02; } clampRoom(rig.position); need = true; }
  function mark(p) { if (marker) { marker.visible = !!p; if (p) marker.position.set(...p); need = true; } }

  /* Soft, generated sound, only after the person turns it on. */
  let ac, timer;
  function sound(on) {
    clearInterval(timer); if (!on) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { return; }
    let n = 0; const soft = [220, 247.5, 275, 330, 366.7, 440], loud = [110, 110, 165, 110, 147, 196];
    const tick = () => {
      const m = state.picks[1]; if (m !== 0 && m !== 1 || paused) return; if (m === 1 && n++ % 2) return;
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = m ? 'triangle' : 'square';
      o.frequency.value = (m ? soft : loud)[m ? Math.floor(Math.random() * 6) : n++ % 6]; g.gain.setValueAtTime(m ? 0.09 : 0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (m ? 1.6 : 0.2));
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 1.7);
    };
    timer = setInterval(tick, 240);
  }

  const clampRoom = p => { p.x = Math.max(-4.9, Math.min(4.9, p.x)); p.z = Math.max(-2.5, Math.min(5.3, p.z)); };
  const ray = () => new T.Raycaster();
  function hit(rc) {
    if (pointing) { const h = rc.intersectObjects([board, floor, ...S.children.filter(o => o.isMesh && o !== marker)], true).find(q => q.object.visible); if (h) opt.onPoint(h.point.toArray().map(v => +v.toFixed(2))); return; }
    const h = rc.intersectObjects([...btns.filter(b => b.visible), floor], false)[0]; if (!h) return;
    if (h.object === floor) { rig.position.x = h.point.x; rig.position.z = h.point.z; clampRoom(rig.position); need = true; }
    else if (h.object.userData.i >= 0) opt.onPick(h.object.userData.i);
  }
  function inputs() {
    let d = null, moved = 0;
    cv.addEventListener('pointerdown', e => { d = [e.clientX, e.clientY]; moved = 0; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (!d) return; const dx = e.clientX - d[0], dy = e.clientY - d[1]; moved += Math.abs(dx) + Math.abs(dy); yaw += dx * 0.004; pitch = Math.max(-0.9, Math.min(0.7, pitch + dy * 0.003)); d = [e.clientX, e.clientY]; need = true; });
    cv.addEventListener('pointerup', e => { if (d && moved < 6) { const b = cv.getBoundingClientRect(), rc = ray(); rc.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1), cam); hit(rc); } d = null; });
    cv.addEventListener('pointercancel', () => d = null);
    const K = { ArrowUp: 'f', w: 'f', ArrowDown: 'b', s: 'b', ArrowLeft: 'l', a: 'sl', ArrowRight: 'r', d: 'sr' };
    cv.addEventListener('keydown', e => { const k = K[e.key]; if (k && !e.ctrlKey && !e.metaKey) { keys[k] = 1; e.preventDefault(); } });
    addEventListener('keyup', e => { const k = K[e.key]; if (k) keys[k] = 0; }); cv.addEventListener('blur', () => keys = {});
    for (let i = 0; i < 2; i++) {
      const c = R.xr.getController(i); rig.add(c);
      const g = new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(0, 0, -6)]); c.add(new T.Line(g, new T.LineBasicMaterial({ color: 0xf2a900 })));
      c.addEventListener('select', () => { c.updateMatrixWorld(true); const rc = ray(); rc.ray.origin.setFromMatrixPosition(c.matrixWorld); rc.ray.direction.set(0, 0, -1).transformDirection(c.matrixWorld); hit(rc); });
    }
  }
  function walk(p, i, dt) {
    if (!p.to) { p.g.position.set(((i * 2.3) % 7) - 3.5, 0, ((i * 1.9) % 5) - 2.3); p.g.rotation.y = i; p.to = p.g.position.clone(); p.wait = 1 + i % 5; }
    if (calm) return;
    if ((p.wait -= dt) > 0) return;
    const v = p.to.clone().sub(p.g.position); v.y = 0; const l = v.length();
    if (l < 0.08) { p.wait = 2 + Math.random() * 5; const lane = Math.random() < 0.5 ? (Math.random() - 0.5) * 1.2 : (Math.random() < 0.5 ? -4.2 : 4.2); p.to.set(lane, 0, -2.4 + Math.random() * 5); return; }
    v.multiplyScalar(Math.min(1, dt * 0.7 / l)); p.g.position.add(v); p.g.rotation.y = Math.atan2(v.x, v.z);
  }
  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; if (paused && !R.xr.isPresenting) return;
    if (!R.xr.isPresenting) {
      const w = cv.clientWidth, h = cv.clientHeight; if (w && h && (cv.width !== Math.floor(w * R.getPixelRatio()) || cv.height !== Math.floor(h * R.getPixelRatio()))) { R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h * 1.1 ? 74 : 58; cam.updateProjectionMatrix(); need = true; }
      const f = (keys.f || 0) - (keys.b || 0), s = (keys.sr || 0) - (keys.sl || 0), r = (keys.l || 0) - (keys.r || 0);
      if (f || s || r) { yaw += r * dt * 1.4; rig.position.x += (-Math.sin(yaw) * f + Math.cos(yaw) * s) * dt * 2.4; rig.position.z += (-Math.cos(yaw) * f - Math.sin(yaw) * s) * dt * 2.4; clampRoom(rig.position); need = true; }
      rig.rotation.y = yaw; cam.rotation.set(pitch, 0, 0); cam.position.set(0, 1.6, 0);
      if (boardCam) { const far = Math.min(8.5, Math.max(3.4, 3.05 / (Math.tan(cam.fov * Math.PI / 360) * cam.aspect))); rig.updateMatrixWorld(); cam.position.copy(rig.worldToLocal(new T.Vector3(0, 2.2, -5.8 + far))); cam.rotation.set(0, -yaw, 0); }
    }
    if (opt.live) liveFrame(dt);
    people.forEach((p, i) => p.g.visible && walk(p, i, dt));
    if (!calm || need || opt.live || R.xr.isPresenting) { R.render(S, cam); need = false; }
  }
  function start(canvas, o) {
    opt = o; cv = canvas;
    if (!T) return false;
    try { R = new T.WebGLRenderer({ canvas, antialias: true }); } catch { return false; }
    R.setPixelRatio(Math.min(2, devicePixelRatio)); R.xr.enabled = true; build(); inputs(); set([], 0);
    if (document.fonts) document.fonts.ready.then(() => set(state.picks, state.step));
    R.setAnimationLoop(frame); return true;
  }
  async function vrReady() { try { return !!R && !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr'); } catch { return false; } }
  async function enterVR() { const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] }); rig.rotation.y = 0; if (!opt.live) rig.position.set(0, 0, 1.5); boardCam = false; await R.xr.setSession(s); return s; }
  const home = () => { yaw = 0; pitch = -0.06; if (rig) rig.position.set(0, 0, 4.6); need = true; };
  return { show, camera, cameraFrame, caption, crowd, react, pose, goTo, mark, boardView: v => { boardCam = v; }, point: v => { pointing = v; if (cv) cv.style.cursor = v ? 'crosshair' : ''; },
    start, set, sound, vrReady, enterVR, home, press: (k, v) => { keys[k] = v; }, pause: v => { paused = v; need = true; }, info: () => ({ xr: !!R && R.xr.isPresenting, pos: rig && rig.position.toArray() }) };
})();
