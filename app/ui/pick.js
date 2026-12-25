const el = (id) => document.getElementById(id);
let from = null;
picker.image().then((b) => { el("img").src = URL.createObjectURL(new Blob([b], { type: "image/png" })); el("img").onload = () => picker.ready(); });
const rect = (e) => ({ x: Math.min(from[0], e.clientX), y: Math.min(from[1], e.clientY), w: Math.abs(e.clientX - from[0]), h: Math.abs(e.clientY - from[1]) });
addEventListener("pointerdown", (e) => { if (e.button) return picker.done(null); from = [e.clientX, e.clientY]; document.body.setPointerCapture(e.pointerId); el("tip").hidden = true; el("dim").className = "on"; });
addEventListener("pointermove", (e) => { if (!from) return; const r = rect(e), s = el("sel").style; s.display = "block"; s.left = `${r.x}px`; s.top = `${r.y}px`; s.width = `${r.w}px`; s.height = `${r.h}px`; });
addEventListener("pointerup", (e) => {
  if (!from) return;
  const r = rect(e);
  from = null;
  if (r.w < 6 || r.h < 6) { el("sel").style.display = "none"; el("dim").className = ""; el("tip").hidden = false; return; }
  picker.done({ x: r.x / innerWidth, y: r.y / innerHeight, w: r.w / innerWidth, h: r.h / innerHeight });
});
addEventListener("keydown", (e) => { if (e.key === "Escape") picker.done(null); if (e.key === "Enter") picker.done({ x: 0, y: 0, w: 1, h: 1 }); });
