// Çəkmə lövhəsi: eskizlər və şəkillərin üstündəki işarələr. Cizgilər vektor kimi saxlanılır, ona görə sonradan silmək olur.
const NS = "http://www.w3.org/2000/svg";
const INKS = ["#2A2438", "#B3324E", "#5B5BD6", "#2F7F73", "#C9771E", "#E3C93C"];
const fileUrl = (name) => `miyo://files/${name}`;
function s(tag, attrs, ...kids) { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) n.setAttribute(k, v); n.append(...kids.filter(Boolean)); return n; }

function curve(p) {
  if (p.length < 6) return `M${p[0]} ${p[1]}L${p[p.length - 2] + 0.01} ${p[p.length - 1]}`;
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i < p.length - 2; i += 2) d += `Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`;
  return `${d}L${p[p.length - 2]} ${p[p.length - 1]}`;
}
function strokeEl(k) {
  const p = Array.isArray(k.p) ? k.p.map(Number) : [], c = INKS.includes(k.c) ? k.c : INKS[0], w = Number(k.w) || 5;
  if (p.length < 2) return null;
  const line = { fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" };
  const [x, y] = p, X = p[p.length - 2], Y = p[p.length - 1];
  if (k.k === "mark") return s("path", { ...line, d: curve(p), "stroke-width": w * 5, "stroke-opacity": 0.38 });
  if (k.k === "arrow") {
    const a = Math.atan2(Y - y, X - x), len = 12 + w * 3, tip = (t) => `${X - len * Math.cos(a + t)} ${Y - len * Math.sin(a + t)}`;
    return s("path", { ...line, d: `M${x} ${y}L${X} ${Y}M${tip(0.5)}L${X} ${Y}L${tip(-0.5)}` });
  }
  if (k.k === "box") return s("rect", { ...line, x: Math.min(x, X), y: Math.min(y, Y), width: Math.abs(X - x), height: Math.abs(Y - y), rx: 8 });
  if (k.k === "num") { const r = 14 + w * 1.6; return s("g", {}, s("circle", { cx: x, cy: y, r, fill: c }), (() => { const t = s("text", { x, y: y + r * 0.36, "font-size": r * 1.1, "font-weight": 700, "font-family": "Onest, sans-serif", "text-anchor": "middle", fill: c === "#E3C93C" ? "#2A2438" : "#fff" }); t.textContent = Number(k.n) || 1; return t; })()); }
  return s("path", { ...line, d: curve(p) });
}
const near = (k, x, y, r) => {
  const p = k.p;
  if (k.k === "box") { const [a, b, c, d] = [Math.min(p[0], p[2]), Math.min(p[1], p[3]), Math.max(p[0], p[2]), Math.max(p[1], p[3])]; return x > a - r && x < c + r && y > b - r && y < d + r && !(x > a + r && x < c - r && y > b + r && y < d - r); }
  if (p.length < 4) return Math.hypot(p[0] - x, p[1] - y) < r + 14;
  for (let i = 0; i < p.length - 2; i += 2) {
    const [ax, ay, bx, by] = [p[i], p[i + 1], p[i + 2], p[i + 3]], len = (bx - ax) ** 2 + (by - ay) ** 2;
    const t = len ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / len)) : 0;
    if (Math.hypot(ax + t * (bx - ax) - x, ay + t * (by - ay) - y) < r) return true;
  }
  return false;
};
const sizeOf = (b) => [Number(b.w) || 1200, Number(b.h) || 720];

function drawView(b) {
  const [w, hh] = sizeOf(b);
  return s("svg", { class: "ink", viewBox: `0 0 ${w} ${hh}`, role: "img", "aria-label": b.cap || "Çəkilmiş şəkil" }, b.file && s("image", { href: fileUrl(b.file), width: w, height: hh }), ...(b.strokes || []).map(strokeEl));
}

let pen = { k: "pen", c: INKS[1], w: 5 };
function drawPad(b, saved, tools) {
  b.strokes ||= [];
  const [w, hh] = sizeOf(b), unit = w / 1200, layer = s("g", {}), past = [];
  const svg = s("svg", { class: "ink pad", viewBox: `0 0 ${w} ${hh}`, tabindex: 0, "aria-label": "Çəkmə lövhəsi" }, b.file && s("image", { href: fileUrl(b.file), width: w, height: hh }), layer);
  const paint = () => layer.replaceChildren(...b.strokes.map(strokeEl).filter(Boolean));
  const keep = () => { past.push(JSON.stringify(b.strokes)); if (past.length > 60) past.shift(); };
  const undo = () => { if (past.length) { b.strokes = JSON.parse(past.pop()); paint(); saved(); } };
  const at = (e) => { const r = svg.getBoundingClientRect(); return [Math.round(((e.clientX - r.left) / r.width) * w), Math.round(((e.clientY - r.top) / r.height) * hh)]; };
  let live = null, node = null;
  const erase = (e) => { const [x, y] = at(e), left = b.strokes.filter((k) => !near(k, x, y, 14 * unit)); if (left.length !== b.strokes.length) { b.strokes = left; paint(); } };
  svg.onpointerdown = (e) => {
    if (e.button) return;
    svg.setPointerCapture(e.pointerId); keep();
    if (pen.k === "erase") { live = "erase"; return erase(e); }
    const [x, y] = at(e);
    live = { k: pen.k, c: pen.c, w: Math.max(1, Math.round(pen.w * unit)), p: [x, y] };
    if (pen.k === "num") live.n = Math.max(0, ...b.strokes.filter((k) => k.k === "num").map((k) => k.n)) + 1;
    b.strokes.push(live); node = strokeEl(live); if (node) layer.append(node);
  };
  svg.onpointermove = (e) => {
    if (!live) return;
    if (live === "erase") return erase(e);
    for (const m of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
      const [x, y] = at(m), p = live.p;
      if (live.k === "num") live.p = [x, y];
      else if (live.k === "arrow" || live.k === "box") live.p = [p[0], p[1], x, y];
      else if (Math.hypot(p[p.length - 2] - x, p[p.length - 1] - y) > 2 * unit) p.push(x, y);
    }
    const fresh = strokeEl(live);
    if (fresh) { if (node) node.replaceWith(fresh); else layer.append(fresh); node = fresh; }
  };
  svg.onpointerup = svg.onpointercancel = () => {
    if (!live) return;
    // Təsadüfi klik boş ox və ya çərçivə yaratmasın.
    if (live !== "erase" && (live.k === "arrow" || live.k === "box") && (live.p.length < 4 || Math.hypot(live.p[2] - live.p[0], live.p[3] - live.p[1]) < 8 * unit)) { b.strokes.pop(); past.pop(); paint(); }
    live = node = null; saved();
  };
  const bar = h("div.pens");
  const paintBar = () => bar.replaceChildren(
    ...[["pen", "Qələm", "pen-line"], ["mark", "Marker", "highlighter"], ["arrow", "Ox", "move-up-right"], ["box", "Çərçivə", "square"], ["num", "Nömrə", "hash"], ["erase", "Pozan", "eraser"]].map(([k, n, ic]) => { const x = iconBtn(n, ic, () => { pen.k = k; paintBar(); }); x.setAttribute("aria-pressed", String(pen.k === k)); return x; }),
    h("span.sep"), ...INKS.map((c) => h("button.dot", { type: "button", "aria-label": `Rəng ${c}`, "aria-pressed": String(pen.c === c), style: `--dc:${c}`, onclick: () => { pen.c = c; if (pen.k === "erase") pen.k = "pen"; paintBar(); } })),
    h("span.sep"), ...[3, 5, 10].map((n) => h("button.dot.sz", { type: "button", "aria-label": `Qalınlıq ${n}`, "aria-pressed": String(pen.w === n), style: `--dz:${n + 3}px`, onclick: () => { pen.w = n; paintBar(); } })),
    h("span.sep"), iconBtn("Geri al (Ctrl+Z)", "undo-2", undo), iconBtn("Hamısını sil", "trash-2", () => { if (b.strokes.length) { keep(); b.strokes = []; paint(); saved(); } }), ...(tools || []));
  svg.onkeydown = (e) => { if ((e.ctrlKey || e.metaKey) && e.code === "KeyZ") { e.preventDefault(); e.stopPropagation(); undo(); } };
  paint(); paintBar();
  return h("div.board", {}, bar, svg);
}

const bytesOf = async (blob) => new Uint8Array(await blob.arrayBuffer());
const blobOf = (canvas, type, q) => new Promise((ok, no) => canvas.toBlob((x) => (x ? ok(x) : no(new Error("şəkil"))), type, q));
const dataUrl = (blob) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });

// Yapışdırılan şəkil kiçildilib Miyo-nun öz qovluğuna yazılır.
async function importImage(blob) {
  const bmp = await createImageBitmap(blob), k = Math.min(1, 2200 / Math.max(bmp.width, bmp.height));
  const c = h("canvas", { width: Math.max(1, Math.round(bmp.width * k)), height: Math.max(1, Math.round(bmp.height * k)) });
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return { file: await native.saveFile(await bytesOf(await blobOf(c, "image/webp", 0.92)), "webp"), w: c.width, h: c.height };
}
// Şəkil və üstündəki işarələr bir PNG olur.
async function flatten(b) {
  const [w, hh] = sizeOf(b), node = drawView(b);
  node.setAttribute("xmlns", NS); node.setAttribute("width", w); node.setAttribute("height", hh);
  if (b.file) node.querySelector("image").setAttribute("href", await dataUrl(await (await fetch(fileUrl(b.file))).blob()));
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(node.outerHTML)}`;
  await img.decode();
  const c = h("canvas", { width: w, height: hh }), g = c.getContext("2d");
  g.fillStyle = "#FBFAFD"; g.fillRect(0, 0, w, hh); g.drawImage(img, 0, 0);
  return blobOf(c, "image/png");
}
function pickFiles(accept, many) {
  return new Promise((ok) => { const f = h("input", { type: "file", accept, multiple: !!many }); f.onchange = () => ok([...f.files]); f.oncancel = () => ok([]); f.click(); });
}
