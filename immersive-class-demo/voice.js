/* The teacher's voice: 16 kHz, 8-bit mu-law, sent through our own server in quarter-second pieces. No outside service. */
const Voice = (() => {
  const RATE = 16000, SIZE = 4000;
  const enc = v => { const s = v < 0 ? 0x80 : 0; let x = Math.min(32635, Math.abs(v) * 32767 | 0) + 132, e = 7; for (let m = 0x4000; !(x & m) && e > 0; m >>= 1) e--; return ~(s | e << 4 | (x >> e + 3) & 15) & 255; };
  const dec = b => { b = ~b & 255; const e = b >> 4 & 7, x = ((b & 15) << 3) + 132 << e; return (b & 128 ? 132 - x : x - 132) / 32768; };
  const encode = f => Uint8Array.from(f, enc), decode = u => Float32Array.from(u, dec);
  const WORKLET = `registerProcessor('mic', class extends AudioWorkletProcessor { constructor() { super(); this.b = new Float32Array(${SIZE}); this.n = 0; this.p = 0; this.s = 0; this.c = 0; }
    process(i) { const x = i[0][0]; if (x) for (const v of x) { this.s += v; this.c++; this.p += ${RATE} / sampleRate; if (this.p >= 1) { this.p -= 1; this.b[this.n++] = this.s / this.c; this.s = this.c = 0; if (this.n === ${SIZE}) { this.port.postMessage(this.b.slice()); this.n = 0; } } } return true; } });`;
  let out, next = 0, mic;
  /* Call from a click, so that the browser allows sound. */
  function listen() { try { out = out || new (window.AudioContext || window.webkitAudioContext)(); out.resume(); } catch { /* no audio here */ } }
  function play(b64) {
    if (!out || out.state !== 'running') return false;
    const f = decode(Uint8Array.from(atob(b64), c => c.charCodeAt(0))); if (!f.length) return true;
    const now = out.currentTime; if (next < now + 0.03) next = now + 0.25; if (next > now + 1.5) return true; // too far behind: skip to catch up
    const buf = out.createBuffer(1, f.length, RATE); buf.copyToChannel(f, 0); const s = out.createBufferSource(); s.buffer = buf; s.connect(out.destination); s.start(next); next += buf.duration; return true;
  }
  /* onPiece gets the bytes to send. Long silences are not sent. */
  async function start(onPiece) {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    const ac = new (window.AudioContext || window.webkitAudioContext)(), url = URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }));
    mic = { stream, ac }; await ac.audioWorklet.addModule(url); URL.revokeObjectURL(url);
    const node = new AudioWorkletNode(ac, 'mic'), mute = ac.createGain(); mute.gain.value = 0; let quiet = 0;
    node.port.onmessage = e => { let p = 0; for (const v of e.data) p += v * v; quiet = Math.sqrt(p / e.data.length) < 0.004 ? quiet + 1 : 0; if (quiet < 4) onPiece(encode(e.data)); };
    ac.createMediaStreamSource(stream).connect(node).connect(mute).connect(ac.destination);
  }
  function stop() { if (mic) { mic.stream.getTracks().forEach(t => t.stop()); mic.ac.close(); mic = null; } }
  return { listen, play, start, stop, encode, decode, info: () => out && { state: out.state, next, now: out.currentTime } };
})();
if (typeof module !== 'undefined') module.exports = Voice;
