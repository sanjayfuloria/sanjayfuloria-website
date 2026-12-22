/* The teacher's camera: small JPEG pictures, about eight a second, passed on by our own server. No outside service, nothing saved.
   Each participant asks for the next picture only after getting the last one, so a slow phone sees fewer pictures instead of falling behind. */
const Camera = (() => {
  const W = 320, H = 240, EVERY = 125;
  let sending = null, watching = 0, abort = null;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  /* screen: the canvas to draw your own picture on. onPicture(blob) sends one and returns a promise. onEnd: the camera was unplugged or taken back. */
  async function start(screen, onPicture, onFrame, onEnd) {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 15 } } });
    const video = Object.assign(document.createElement('video'), { srcObject: stream, muted: true, playsInline: true }), g = screen.getContext('2d');
    try { await video.play(); } catch (e) { stream.getTracks().forEach(t => t.stop()); throw e; }
    // a worker's clock keeps its pace when the teacher switches to another tab
    const url = URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${EVERY})`], { type: 'application/javascript' })), clock = new Worker(url); URL.revokeObjectURL(url);
    const me = sending = { stream, clock, video }; let busy = false;
    stream.getVideoTracks()[0].onended = () => { if (sending === me) { stop(); onEnd(); } };
    clock.onmessage = async () => {
      if (busy || !video.videoWidth) return; busy = true;
      const w = video.videoWidth, h = video.videoHeight, z = Math.min(w / W, h / H); g.drawImage(video, (w - W * z) / 2, (h - H * z) / 2, W * z, H * z, 0, 0, W, H); onFrame();
      try { const b = await new Promise(r => screen.toBlob(r, 'image/jpeg', 0.6)); if (b && sending === me) await onPicture(b); } catch { await wait(500); } busy = false;
    };
  }
  function stop() { if (!sending) return; sending.clock.terminate(); sending.stream.getTracks().forEach(t => t.stop()); sending.video.srcObject = null; sending = null; }
  /* next(after, signal) fetches the picture that follows number `after`. */
  async function watch(screen, next, onFrame) {
    unwatch(); const mine = ++watching, g = screen.getContext('2d'); let n = 0; abort = new AbortController(); const { signal } = abort;
    while (mine === watching) {
      try {
        const r = await next(n, signal); if (r.status === 410) return; if (r.status !== 200) { await wait(500); continue; }
        n = Number(r.headers.get('X-Picture')) || 0; const img = await createImageBitmap(await r.blob()); if (mine !== watching) return; g.drawImage(img, 0, 0, W, H); img.close(); onFrame();
      } catch { if (mine === watching) await wait(1000); }
    }
  }
  function unwatch() { watching++; if (abort) abort.abort(); abort = null; }
  return { start, stop, watch, unwatch, on: () => !!sending };
})();
