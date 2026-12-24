// Notlar bölməsi: siyahı, metod seçimi, izah pəncərəsi və hər metodun redaktoru.
let noteOpen = null, quiz = false, lastBlock = 0;

// Yazdıqca saxlanılır, amma hər hərfdə disk yorulmur.
let saveTimer = null;
function later() { clearTimeout(saveTimer); saveTimer = setTimeout(flush, 350); }
function flush() { if (!saveTimer) return; clearTimeout(saveTimer); saveTimer = null; persist(); }

const untouched = (i) => !i.title && !i.url && !i.planId && !i.remindAt && JSON.stringify(i.body) === JSON.stringify(BLANK[methodOf(i.method).id]());
// Boş qalan not siyahını doldurmasın.
function leaveNote() {
  if (rec) rec.stop();
  const i = byId(noteOpen);
  noteOpen = null; quiz = false; lastBlock = 0;
  if (i && !rec && untouched(i)) { state.items = state.items.filter((x) => x !== i); persist(); }
}
function newNote(method, extra = {}) {
  const item = addItem(state, { type: "note", method, title: "", edited: Date.now(), body: BLANK[method](), ...extra });
  persist();
  openNote(item.id);
  document.querySelector(extra.title ? "#ed textarea, #ed input" : "input.title")?.focus();
  return item;
}
function openNote(id) {
  if (noteOpen && noteOpen !== id) leaveNote();
  if (planOpen) planOpen = null;
  view = "notes"; toolOpen = null; noteOpen = id; picked.clear(); closeDrawer(); render(); $("main").scrollTop = 0;
}

// ---- Metod seçimi və şəkilli izah
const methodCard = (m, fn) => h("button.method", { type: "button", onclick: () => fn(m.id) }, scene(m.id), h("strong", {}, m.name), h("span", {}, m.tag));
function pickMethod(done, title = "Necə yazmaq istəyirsən?") {
  const close = modal("wide", h("div.row", { style: "margin-bottom:16px" }, h("h1.grow", {}, title), iconBtn("Bağla", "x", () => close())), h("div.methods", {}, METHODS.map((m) => methodCard(m, (id) => { close(); done(id); }))));
}
function guide(id, start) {
  const m = methodOf(id), n = METHODS.indexOf(m), turn = (d) => guide(METHODS[(n + d + METHODS.length) % METHODS.length].id, start);
  const go1 = start && btn("Bu metodla yaz", m.icon, () => { close(); start(id); }, "go");
  const close = modal("wide guide", h("div.row", {}, h("h1.grow", {}, m.name), iconBtn("Əvvəlki metod", "chevron-left", () => turn(-1)), iconBtn("Növbəti metod", "arrow-right", () => turn(1)), iconBtn("Bağla", "x", () => close())),
    h("p", { style: "margin:4px 0 20px;max-width:62ch" }, h("strong", {}, "Nə vaxt? "), m.when),
    h("ol.how", {}, m.steps.map((t, k) => h("li", {}, scene(id, k + 1), h("p", {}, h("b", {}, k + 1), t)))),
    h("div.row", { style: "justify-content:flex-end;margin-top:20px" }, go1 || btn("Aydındır", "check", () => close(), "go")));
  if (go1) go1.focus();
}

// ---- Siyahı
function notePeek(i) {
  const b = fix(i.method, i.body);
  if (i.method === "sketch" && (b.strokes.length || b.file)) return drawView(b);
  const img = i.method === "free" ? b.blocks.find((x) => x.k === "img") : i.method === "steps" ? b.cards.find((c) => c.file) : null;
  if (img) return drawView(img);
  if (i.method === "video" && videoId(i.url)) return h("div.vid", {}, thumb(i));
  return null;
}
function noteCard(i) {
  const m = methodOf(i.method), b = fix(i.method, i.body), name = i.title || nameFrom(i.method, b), words = plain(i.method, b).slice(0, 190);
  return h("button.note", { ...drags(i), class: i.done ? "done" : "", onclick: () => openNote(i.id) }, notePeek(i), h("strong", {}, name || "Adsız not"), words && words !== name && h("p", {}, words),
    h("div.row", {}, h("span.tag", {}, ico(m.icon), m.name), i.planId && h("span.tag", {}, ico("package"), planOf(i.planId)?.name), i.remindAt && h("span.tag", {}, ico("bell"), stamp(i.remindAt)), h("span.tag", { style: "margin-left:auto" }, ago(i.edited || i.created))));
}
const notesSorted = () => ofType("note").sort((a, b) => (b.edited || b.created) - (a.edited || a.created));
pages.notes = () => {
  const cur = byId(noteOpen);
  if (cur) return notePage(cur);
  const [open, done] = split(notesSorted());
  return [head("Notlar", "Hər düşüncənin öz forması var. Metodu seç, Miyo necə yazacağını göstərsin.", doneToggle(done.length), btn("Yeni not", "plus", () => pickMethod(newNote), "go")),
    open.length || (showDone && done.length) ? h("div.notes", {}, [...open, ...(showDone ? done : [])].map(noteCard)) : null,
    part("Not alma metodları", null, h("div.methods", {}, METHODS.map((m) => methodCard(m, (id) => guide(id, newNote)))))];
};

// ---- Not səhifəsi
function notePage(i) {
  const m = methodOf(i.method);
  i.body = fix(i.method, i.body);
  const saved = () => { i.edited = Date.now(); later(); };
  const ed = h("div", { id: "ed", class: `ed-${m.id}` });
  const redraw = (focus) => { ed.replaceChildren(...[EDITORS[m.id](i.body, saved, redraw, i)].flat(9).filter(Boolean)); if (focus) { const n = ed.querySelector(focus); n?.focus(); if (n?.setSelectionRange && n.type !== "number") n.setSelectionRange(n.value.length, n.value.length); } };
  redraw();
  const text = () => `${i.title ? `# ${i.title}\n\n` : ""}${toMarkdown(i.method, i.body)}${i.url ? `\n\n${i.url}` : ""}`;
  return [h("div.notebar", {}, btn("Notlar", "chevron-left", () => go("notes")), h("span.grow"),
    btn("Necə işləyir?", "circle-question-mark", () => guide(m.id)), miniOn ? btn("Böyüt", "maximize-2", () => setMini(false), "go") : btn("Yanımda saxla", "picture-in-picture-2", () => setMini(true)),
    m.id !== "cornell" && iconBtn("Bu notdan imtahan sualları hazırla", "graduation-cap", () => { const t = toMarkdown(i.method, i.body); if (!plain(i.method, i.body)) return toast("Not hələ boşdur"); makeCards(newNote("cornell", { title: `${label(i)}: imtahan`, planId: i.planId }).id, t); }),
    iconBtn("Markdown kimi kopyala", "copy", () => { native.clipCopy(text()); toast("Not kopyalandı. GitHub, Notion və ya mesaja yapışdır."); }),
    iconBtn("PDF kimi saxla", "printer", async () => { flush(); document.body.classList.add("printing"); try { if (await native.printNote(i.title || "Miyo notu")) toast("PDF saxlanıldı"); } catch { toast("PDF yazılmadı. Fayl başqa proqramda açıqdırsa, bağla."); } document.body.classList.remove("printing"); }),
    iconBtn("Plan, xatırlatma və linklər", "settings", () => openItem(i.id, true)),
    iconBtn("Notu sil", "trash-2", () => { const id = i.id; noteOpen = null; removeItems([id]); })),
    h("input.title", { value: i.title, placeholder: `${m.name}: başlıq`, "aria-label": "Notun başlığı", oninput: (e) => { i.title = e.target.value; saved(); }, onkeydown: (e) => { if (e.key === "Enter") { e.preventDefault(); ed.querySelector("textarea,input:not([type=checkbox])")?.focus(); } } }),
    (i.planId || (i.url && m.id !== "video") || i.links.length > 0) && h("div.row.wrap.from", {}, i.planId && h("button.tag", { onclick: () => go("plans", i.planId) }, ico("package"), planOf(i.planId)?.name), allLinks(i).filter((_l, n) => n || m.id !== "video").map((l) => h("button.tag", { title: l.url, onclick: () => native.open([l.url]) }, ico("link"), h("span.cut", {}, label(l))))),
    ed];
}
let miniOn = false;
function setMini(on) { miniOn = on; document.body.classList.toggle("mini", on); native.mini(on); closeDrawer(); render(); }

const area = (o, key, saved, props = {}) => h("textarea", { ...props, value: o[key] || "", oninput: (e) => { o[key] = e.target.value; saved(); props.typed?.(); } });

// Enter yeni sətir açır, boş sətirdə Backspace onu silir, çox sətirli mətn yapışdırılanda bölünür.
function rows(list, saved, redraw, { id = "r", hint = "", make = (t) => ({ t, done: false }), check = true } = {}) {
  const focus = (n) => redraw(`[data-${id}="${n}"]`);
  return list.map((r, n) => h("div.step", { class: r.done ? "done" : "" },
    check && h("input", { type: "checkbox", checked: !!r.done, "aria-label": r.t || "İş", onchange: (e) => { r.done = e.target.checked; saved(); redraw(); } }),
    h("input", { type: "text", value: r.t || "", placeholder: n ? "" : hint, "aria-label": `Sətir ${n + 1}`, [`data-${id}`]: String(n), oninput: (e) => { r.t = e.target.value; saved(); },
      onpaste: (e) => { const t = e.clipboardData.getData("text/plain").split(/\r?\n/).map((x) => x.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim()).filter(Boolean); if (t.length < 2) return; e.preventDefault(); if (!r.t) list.splice(n, 1, ...t.map(make)); else list.splice(n + 1, 0, ...t.map(make)); saved(); focus(n + t.length - (r.t ? 0 : 1)); },
      onkeydown: (e) => {
        if (e.key === "Enter") { e.preventDefault(); list.splice(n + 1, 0, make("")); saved(); focus(n + 1); }
        if (e.key === "Backspace" && !r.t && list.length > 1) { e.preventDefault(); list.splice(n, 1); saved(); focus(Math.max(0, n - 1)); }
        if (e.key === "ArrowDown" && n < list.length - 1) { e.preventDefault(); focus(n + 1); }
        if (e.key === "ArrowUp" && n) { e.preventDefault(); focus(n - 1); }
      } }),
    iconBtn("Sətri sil", "x", () => { list.splice(n, 1); if (!list.length) list.push(make("")); saved(); redraw(); })));
}

// Şəkil, üstündəki işarələr və altındakı söz.
function picture(p, saved, redraw, remove, caption = true) {
  return h("figure.pic", {}, drawView(p), h("div.over", {}, btn("Üstündə çək", "pen-line", () => drawOver(p, saved, redraw)), remove && iconBtn("Şəkli sil", "trash-2", remove)),
    caption && h("figcaption", {}, h("input", { value: p.cap || "", placeholder: "Şəkildə nə var?", "aria-label": "Şəklin izahı", oninput: (e) => { p.cap = e.target.value; saved(); } })));
}
function drawOver(p, saved, redraw) {
  const close = modal("wide", h("div.row", { style: "margin-bottom:12px" }, h("h2.grow", {}, "Vacib yeri göstər"), btn("Hazırdır", "check", () => close(), "go")), drawPad(p, saved));
  $("modal").addEventListener("close", () => redraw(), { once: true });
}
async function addImages(files, put) {
  for (const f of files) { try { put(await importImage(f)); } catch { toast("Bu fayl şəkil kimi açılmadı."); } }
}
const FROM_CLIP = "Ekran şəkli üçün Win+Shift+S bas, sonra burada Ctrl+V.";

const EDITORS = {
  free(b, saved, redraw) {
    return [b.blocks.map((x, n) => x.k === "img"
      ? picture(x, saved, redraw, () => { b.blocks.splice(n, 1); saved(); redraw(); })
      : area(x, "v", saved, { class: "prose", "data-b": String(n), placeholder: n ? "Davam et" : "Yazmağa başla", "aria-label": "Mətn", onfocus: () => { lastBlock = n; }, onkeydown: (e) => { if (e.key === "Backspace" && !x.v && b.blocks.filter((y) => y.k === "text").length > 1) { e.preventDefault(); b.blocks.splice(n, 1); saved(); redraw(`[data-b="${Math.max(0, n - 1)}"]`); } } })),
      h("div.row.wrap.foot", {}, btn("Şəkil əlavə et", "image-plus", async () => paste(await pickFiles("image/*", true))), h("span.soft.small", {}, FROM_CLIP))];
  },
  list(b, saved, redraw) {
    const real = b.rows.filter((r) => r.t || r.done), done = real.filter((r) => r.done).length;
    return [h("div.list", {}, rows(b.rows, saved, redraw, { hint: "İlk iş" })), h("div.meter", { style: "margin-top:16px" }, h("div.bar", {}, h("i", { style: `width:${real.length ? (done / real.length) * 100 : 0}%` })), h("span.soft.small", {}, real.length ? done === real.length ? "Hamısı bitdi" : `${done}/${real.length} bitdi` : "Enter növbəti sətri açır"))];
  },
  cornell(b, saved, redraw, i) {
    if (quiz) return quizPage(b, saved, redraw, i);
    return [h("div.row.wrap", { style: "margin-bottom:12px" }, h("p.soft.grow", {}, "Sağda qeyd, solda onun cavab verdiyi sual."),
        btn("AI ilə hazırla", "graduation-cap", () => makeCards(i.id)), halves(b).length > 0 && btn("Boşları doldur", "pencil", () => fillCards(i.id, b)), btn("Özünü yoxla", "eye-off", () => { quiz = true; resetQuiz(); redraw(); }, "go")),
      h("div.cornell", {}, b.rows.map((r, n) => h("div.pair", {},
        area(r, "q", saved, { class: "q", placeholder: "Sual", "aria-label": `Sual ${n + 1}`, "data-q": String(n) }),
        area(r, "a", saved, { placeholder: "Qeyd", "aria-label": `Qeyd ${n + 1}`, "data-a": String(n) }),
        iconBtn("Sətri sil", "x", () => { b.rows.splice(n, 1); if (!b.rows.length) b.rows.push({ q: "", a: "" }); saved(); redraw(); }))),
        h("button.more", { type: "button", onclick: () => { b.rows.push({ q: "", a: "" }); saved(); redraw(`[data-a="${b.rows.length - 1}"]`); } }, ico("plus"), "Növbəti qeyd"),
        h("label.sum", {}, h("strong", {}, "Xülasə"), area(b, "sum", saved, { placeholder: "Bütün dərs iki cümlə ilə" })))];
  },
  map: mapEditor,
  steps(b, saved, redraw) {
    const move = (n, d) => { const [c] = b.cards.splice(n, 1); b.cards.splice(n + d, 0, c); saved(); redraw(); };
    return [b.cards.length ? h("ol.story", {}, b.cards.map((c, n) => h("li", {}, h("b", {}, n + 1),
      c.file ? picture(c, saved, redraw, () => { c.file = ""; c.strokes = []; saved(); redraw(); }, false) : h("button.drop", { type: "button", onclick: async () => addImages((await pickFiles("image/*")).slice(0, 1), (img) => { Object.assign(c, img); saved(); redraw(); }) }, ico("image-plus"), "Şəkil seç"),
      h("div.say2", {}, area(c, "cap", saved, { placeholder: "Bu addımda nə edirsən?", "aria-label": `Addım ${n + 1}`, "data-c": String(n) }), h("div.row", {}, n > 0 && iconBtn("Yuxarı", "arrow-up", () => move(n, -1)), n < b.cards.length - 1 && iconBtn("Aşağı", "arrow-down", () => move(n, 1)), iconBtn("Addımı sil", "trash-2", () => { b.cards.splice(n, 1); saved(); redraw(); })))))) : null,
      h("div.empty", { style: b.cards.length ? "margin-top:18px;padding:18px" : "" }, !b.cards.length && h("strong", {}, "İlk addımın şəklini yapışdır"), FROM_CLIP, h("div.row.wrap", { style: "justify-content:center;margin-top:12px" }, btn("Şəkil seç", "image-plus", async () => paste(await pickFiles("image/*", true))), btn("Şəkilsiz addım", "plus", () => { b.cards.push({ file: "", cap: "", strokes: [] }); saved(); redraw(`[data-c="${b.cards.length - 1}"]`); })))];
  },
  sketch(b, saved, redraw, i) {
    return drawPad(b, saved, [h("span.sep"), iconBtn("Arxa fona şəkil qoy", "image-plus", async () => addImages((await pickFiles("image/*")).slice(0, 1), (img) => { Object.assign(b, img); saved(); redraw(); })), iconBtn("PNG kimi saxla", "download", async () => { if (await native.saveAs(`${i.title || "Eskiz"}.png`, await bytesOf(await flatten(b)))) toast("Şəkil saxlanıldı"); })]);
  },
  video: videoEditor,
  voice: voiceEditor,
  feynman: (b, saved) => h("ol.feyn", {}, FEYN.map(([t, hint], n) => h("li", {}, h("b", {}, n + 1), h("label", {}, h("strong", {}, t), h("span.soft.small", {}, hint), area(b.a, n, saved, { "aria-label": t }))))),
  five: (b, saved) => h("div.five", {}, FIVE.map(([t, hint], n) => h("label", {}, h("strong", {}, t), area(b.a, n, saved, { placeholder: hint })))),
  matrix(b, saved, redraw) {
    const move = (from, n, to) => { const [x] = b.q[from].splice(n, 1); b.q[to].push(x); saved(); redraw(); };
    return h("div.quads", {}, QUADS.map(([t, hint], k) => h("section", { class: `quad q${k}`,
      ondragover: (e) => { if (e.dataTransfer.types.includes("miyo/quad")) { e.preventDefault(); e.stopPropagation(); } },
      ondrop: (e) => { const d = e.dataTransfer.getData("miyo/quad"); if (!d) return; e.preventDefault(); e.stopPropagation(); const [f, n] = d.split(",").map(Number); if (f !== k && b.q[f]?.[n]) move(f, n, k); } },
      h("header", {}, h("strong", {}, t), h("span.small", {}, hint)),
      b.q[k].map((x, n) => h("div.chip", { draggable: true, class: x.done ? "done" : "", ondragstart: (e) => { e.dataTransfer.setData("miyo/quad", `${k},${n}`); e.dataTransfer.effectAllowed = "move"; } },
        h("input", { type: "checkbox", checked: !!x.done, "aria-label": x.t, onchange: (e) => { x.done = e.target.checked; saved(); redraw(); } }), h("span.grow", {}, x.t), iconBtn("Növbəti xanaya keçir", "arrow-right", () => move(k, n, (k + 1) % 4)), iconBtn("Sil", "x", () => { b.q[k].splice(n, 1); saved(); redraw(); }))),
      h("input", { placeholder: "İş əlavə et", "aria-label": `${t}: iş əlavə et`, "data-k": String(k), onkeydown: (e) => { const v = e.target.value.trim(); if (e.key !== "Enter" || !v) return; b.q[k].push({ t: v, done: false }); saved(); redraw(`[data-k="${k}"]`); } }))));
  },
  compare(b, saved, redraw) {
    const sums = b.cols.map((_c, n) => total(b, n)), top = Math.max(...sums), best = sums.filter((x) => x === top).length === 1 && top > 0 ? sums.indexOf(top) : -1;
    const cut = (n) => { b.cols.splice(n, 1); b.rows.forEach((r) => r.cells.splice(n, 1)); saved(); redraw(); };
    return [h("div.scroll", {}, h("table.compare", {},
      h("thead", {}, h("tr", {}, h("td"), b.cols.map((c, n) => h("th", { class: n === best ? "best" : "" }, h("div.row", {}, h("input", { value: c, placeholder: `Seçim ${n + 1}`, "aria-label": `Seçim ${n + 1}`, oninput: (e) => { b.cols[n] = e.target.value; saved(); } }), b.cols.length > 2 && iconBtn("Seçimi sil", "x", () => cut(n))))), h("td", {}, b.cols.length < 5 && iconBtn("Seçim əlavə et", "plus", () => { b.cols.push(""); b.rows.forEach((r) => r.cells.push({ t: "", s: 0 })); saved(); redraw(); })))),
      h("tbody", {}, b.rows.map((r, n) => h("tr", {}, h("th", {}, h("input", { value: r.t, placeholder: n ? "Meyar" : "Məsələn: qiymət", "aria-label": `Meyar ${n + 1}`, "data-m": String(n), oninput: (e) => { r.t = e.target.value; saved(); } })),
        r.cells.map((c, k) => h("td", { class: k === best ? "best" : "" }, area(c, "t", saved, { placeholder: "Qeyd", "aria-label": `${b.cols[k] || `Seçim ${k + 1}`}, ${r.t || "meyar"}` }), h("div.stars", { role: "group", "aria-label": "Bal" }, [1, 2, 3, 4, 5].map((v) => h("button", { type: "button", "aria-label": `${v} bal`, "aria-pressed": String(c.s >= v), onclick: () => { c.s = c.s === v ? 0 : v; saved(); redraw(); } }))))),
        h("td", {}, b.rows.length > 1 && iconBtn("Meyarı sil", "x", () => { b.rows.splice(n, 1); saved(); redraw(); }))))),
      h("tfoot", {}, h("tr", {}, h("th", {}, "Cəmi"), sums.map((x, n) => h("td", { class: n === best ? "best" : "" }, `${x} bal`)), h("td"))))),
      h("div.row.wrap.foot", {}, btn("Meyar əlavə et", "plus", () => { b.rows.push({ t: "", cells: b.cols.map(() => ({ t: "", s: 0 })) }); saved(); redraw(`[data-m="${b.rows.length - 1}"]`); }), h("strong.grow", {}, best >= 0 ? `Hələlik qabaqda: ${b.cols[best] || `Seçim ${best + 1}`}` : top > 0 ? "Ballar bərabərdir. Sənə ən vacib olan meyarı əlavə et." : "Hər xanaya bal ver, Miyo toplasın."))];
  },
};

// ---- Fikir xəritəsi
let ruler;
function widthOf(t, root) { ruler ||= document.createElement("canvas").getContext("2d"); ruler.font = root ? "500 15px Unbounded" : "500 14px Onest"; return Math.min(300, Math.max(root ? 130 : 92, Math.ceil(ruler.measureText(t || "Yeni fikir").width) + 32)); }
function mapEditor(b, saved, redraw) {
  const H = 38, GAP = 10, STEP = 54, box = h("div.map"), wires = s("svg", { "aria-hidden": "true" }), els = new Map(), parents = new Map();
  const walk = (n, fn, p = null, d = 0, side = 1, c = 0) => { n.kids ||= []; fn(n, p, d, side, c); n.kids.forEach((k, i) => walk(k, fn, n, d + 1, d ? side : i % 2 ? -1 : 1, d ? c : i % HUES.length)); };
  const tall = (n) => (n.kids.length ? Math.max(H, n.kids.reduce((a, k) => a + tall(k) + GAP, -GAP)) : H);
  const place = () => {
    const at = new Map(), put = (n, x, y, side) => { // x: budağın valideynə baxan kənarı
      const w = widthOf(n.t, n === b.root); at.set(n, { x: side > 0 ? x : x - w, y, w });
      let top = y - (n.kids.reduce((a, k) => a + tall(k) + GAP, -GAP)) / 2;
      for (const k of n.kids) { const t = tall(k); put(k, side > 0 ? x + w + STEP : x - w - STEP, top + t / 2, side); top += t + GAP; }
    };
    const rw = widthOf(b.root.t, true); at.set(b.root, { x: -rw / 2, y: 0, w: rw });
    for (const side of [1, -1]) {
      const kids = b.root.kids.filter((_k, i) => (i % 2 ? -1 : 1) === side);
      let top = -(kids.reduce((a, k) => a + tall(k) + GAP, -GAP)) / 2;
      for (const k of kids) { const t = tall(k); put(k, side * (rw / 2 + STEP), top + t / 2, side); top += t + GAP; }
    }
    const v = [...at.values()], x0 = Math.min(...v.map((p) => p.x)) - 34, y0 = Math.min(...v.map((p) => p.y)) - 40, x1 = Math.max(...v.map((p) => p.x + p.w)) + 34, y1 = Math.max(...v.map((p) => p.y)) + 40;
    const W = x1 - x0, Hh = Math.max(300, y1 - y0), dy = -y0 + (Hh - (y1 - y0)) / 2;
    box.style.width = `${W}px`; box.style.height = `${Hh}px`; wires.setAttribute("viewBox", `0 0 ${W} ${Hh}`);
    wires.replaceChildren();
    for (const [n, p] of at) {
      const e = els.get(n); e.style.left = `${p.x - x0}px`; e.style.top = `${p.y + dy - H / 2}px`; e.style.width = `${p.w}px`;
      const up = parents.get(n);
      if (up) { const q = at.get(up), right = p.x > q.x, ax = (right ? q.x + q.w : q.x) - x0, bx = (right ? p.x : p.x + p.w) - x0, m = (ax + bx) / 2; wires.append(s("path", { d: `M${ax} ${q.y + dy}C${m} ${q.y + dy} ${m} ${p.y + dy} ${bx} ${p.y + dy}`, fill: "none", stroke: e.style.getPropertyValue("--nc"), "stroke-width": 2.5, "stroke-linecap": "round" })); }
    }
  };
  let ids = 0;
  const focusOn = (n) => { let k = 0, hit = 0; walk(b.root, (x) => { if (x === n) hit = k; k++; }); saved(); redraw(`[data-n="${hit}"]`); };
  walk(b.root, (n, p, d, _side, c) => {
    parents.set(n, p);
    const child = () => { const k = { t: "", kids: [] }; n.kids.push(k); focusOn(k); };
    const input = h("input", { value: n.t, placeholder: d ? "Yeni fikir" : "Əsas fikir", "aria-label": d ? "Budaq" : "Əsas fikir", "data-n": String(ids++), oninput: (e) => { n.t = e.target.value; saved(); place(); },
      onkeydown: (e) => {
        if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); child(); }
        if (e.key === "Enter") { e.preventDefault(); if (!p) return child(); const k = { t: "", kids: [] }; p.kids.splice(p.kids.indexOf(n) + 1, 0, k); focusOn(k); }
        if (e.key === "Backspace" && !n.t && p && !n.kids.length) { e.preventDefault(); p.kids.splice(p.kids.indexOf(n), 1); focusOn(p); }
      } });
    const e = h("div.node", { class: d ? d === 1 ? "main" : "" : "root", style: `--nc:${d ? HUES[c] : "#2A2438"}` }, input, iconBtn("Budaq əlavə et", "plus", child), p && iconBtn("Budağı sil", "x", () => { p.kids.splice(p.kids.indexOf(n), 1); focusOn(p); }));
    els.set(n, e);
  });
  box.append(wires, ...els.values());
  place();
  document.fonts.ready.then(place);
  return [h("div.scroll.canvas", {}, box), h("p.soft.small.foot", {}, "Enter: yanına budaq. Tab: içinə budaq. Boş budaqda Backspace: sil.")];
}

// ---- Video notu: saat videonla birlikdə gedir, yazanda vaxt özü qoyulur
const watch = { id: null, base: 0, from: 0 };
const watchNow = () => watch.base + (watch.from ? (Date.now() - watch.from) / 1000 : 0);
function videoAt(url, sec) { const id = videoId(url); native.open([id ? `https://www.youtube.com/watch?v=${id}&t=${Math.floor(sec)}s` : url]); }
const readClock = (t) => { const p = t.trim().split(":").map(Number); return p.length <= 3 && p.every((x) => Number.isFinite(x) && x >= 0) ? p.reduce((a, x) => a * 60 + x, 0) : null; };
function videoEditor(b, saved, redraw, i) {
  if (watch.id !== i.id) Object.assign(watch, { id: i.id, base: 0, from: 0 });
  if (!i.url) {
    const link = h("input", { placeholder: "Videonun linkini yapışdır", "aria-label": "Video linki" });
    return h("form.row", { onsubmit: async (e) => { e.preventDefault(); if (!isWeb(link.value.trim())) return toast("Link https:// ilə başlamalıdır."); i.url = link.value.trim(); saved(); render(); const t = await native.title(i.url); if (t) { i.linkTitle = t; if (!i.title) i.title = t; saved(); if (noteOpen === i.id && !typing()) render(); } } }, link, h("button.btn.go", {}, "Bağla"));
  }
  const set = (sec, run = !!watch.from) => { watch.base = Math.max(0, sec); watch.from = run ? Date.now() : 0; redraw(); };
  let started = null;
  const input = h("input", { id: "vt", placeholder: "Gördüyünü yaz, Enter bas", "aria-label": "Qeyd", oninput: () => { started ??= watchNow(); }, onkeydown: (e) => { const v = e.target.value.trim(); if (e.key !== "Enter" || !v) return; b.rows.push({ at: started ?? watchNow(), t: v }); b.rows.sort((x, y) => x.at - y.at); saved(); redraw("#vt"); } });
  return [h("div.player", {}, h("button.thumb", { type: "button", "aria-label": "Videonu bu yerdən aç", onclick: () => { videoAt(i.url, watchNow()); set(watchNow(), true); } }, thumb(i), h("span.playb", {}, ico("play"))),
    h("div", {}, h("strong", {}, i.linkTitle || hostOf(i.url)), h("div.row.wrap", { style: "margin-top:10px" },
      h("input.time", { value: clock(watchNow()), "data-watch": watch.from ? "1" : null, "aria-label": "Videonun vaxtı", onfocus: (e) => e.target.removeAttribute("data-watch"), onchange: (e) => { const t = readClock(e.target.value); if (t === null) toast("Vaxtı 2:15 kimi yaz."); set(t ?? watchNow()); } }),
      btn(watch.from ? "Saatı dayandır" : "Saatı başlat", watch.from ? "pause" : "play", () => set(watchNow(), !watch.from)), btn("−5 san", null, () => set(watchNow() - 5)), btn("+5 san", null, () => set(watchNow() + 5))),
      h("p.soft.small", { style: "margin-top:9px" }, "Videonu açanda saat da başlayır. Videonu dayandırsan, saatı da dayandır."))),
    b.rows.length > 0 && h("div.list", {}, b.rows.map((r, n) => h("div.step", {}, h("button.at", { type: "button", title: "Videonu bu yerdən aç", onclick: () => { videoAt(i.url, r.at); set(r.at, true); } }, clock(r.at)), h("input", { type: "text", value: r.t, "aria-label": `Qeyd, ${clock(r.at)}`, oninput: (e) => { r.t = e.target.value; saved(); } }), iconBtn("Sil", "x", () => { b.rows.splice(n, 1); saved(); redraw(); })))),
    h("div.addline", {}, input)];
}

// ---- Səsli not
let rec = null;
async function record(i, saved) {
  let stream;
  try { if (!await native.mic()) throw 0; stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
  catch { return toast("Mikrofon açılmadı. Windows ayarlarında Məxfilik > Mikrofon bölməsinə bax."); }
  const m = new MediaRecorder(stream, { mimeType: "audio/webm;codecs=opus" }), parts = [], from = Date.now(), ctx = new AudioContext(), an = ctx.createAnalyser();
  an.fftSize = 64; ctx.createMediaStreamSource(stream).connect(an);
  m.ondataavailable = (e) => e.data.size && parts.push(e.data);
  m.onstop = async () => {
    stream.getTracks().forEach((t) => t.stop()); ctx.close(); rec = null;
    try {
      const file = await native.saveFile(await bytesOf(new Blob(parts)), "webm"), now = byId(i.id);
      if (now) { now.body.clips.push({ file, dur: (Date.now() - from) / 1000, name: "", made: Date.now() }); now.edited = Date.now(); persist(); }
    } catch { toast("Səs yazılmadı. Yenidən yoxla."); }
    if (noteOpen === i.id) render();
  };
  rec = { id: i.id, from, stop: () => m.state !== "inactive" && m.stop(), levels: () => { const a = new Uint8Array(an.frequencyBinCount); an.getByteFrequencyData(a); return a; } };
  m.start(1000); render();
  const wave = () => { if (!rec) return; const a = rec.levels(); document.querySelectorAll(".wave i").forEach((x, n) => { x.style.height = `${8 + (a[n + 1] / 255) * 52}px`; }); requestAnimationFrame(wave); };
  wave();
}
function voiceEditor(b, saved, redraw, i) {
  const on = rec?.id === i.id;
  return [h("div.voice", { class: on ? "on" : "" }, h("button.mic", { type: "button", "aria-label": on ? "Yazmanı dayandır" : "Səs yaz", onclick: () => (on ? rec.stop() : record(i, saved)) }, ico(on ? "square" : "mic")),
    on ? [h("div.wave", { "aria-hidden": "true" }, Array.from({ length: 18 }, () => h("i"))), h("strong", { "data-rec": "1" }, clock((Date.now() - rec.from) / 1000))] : h("p.soft", {}, b.clips.length ? "Yenisini yazmaq üçün mikrofona bas." : "Mikrofona bas və danış. Səs yalnız bu kompüterdə qalır.")),
    b.clips.map((c, n) => h("div.clip", {}, h("input", { value: c.name || "", placeholder: `Səs ${n + 1}`, "aria-label": `Səs ${n + 1} adı`, oninput: (e) => { c.name = e.target.value; saved(); } }), h("audio", { controls: true, preload: "metadata", src: fileUrl(c.file) }), h("span.soft.small", {}, clock(c.dur)), iconBtn("Səsi sil", "trash-2", () => { b.clips.splice(n, 1); saved(); redraw(); }))),
    area(b, "text", saved, { class: "prose", placeholder: "Səsdə nə dediyini qısa yaz ki, axtaranda tapasan", "aria-label": "Mətn", style: "margin-top:16px" })];
}

// Şəkil hara düşür: açıq not onu qəbul edirsə, ora; yoxdursa, yeni nota.
async function paste(files) {
  if (!files.length) return;
  const i = byId(noteOpen), can = i && ["free", "steps", "sketch"].includes(i.method);
  const imgs = [];
  await addImages(files, (x) => imgs.push(x));
  if (!imgs.length) return;
  if (!can) { newNote("free", { ...(planOpen && { planId: planOpen }), body: { blocks: [...imgs.map((x) => ({ k: "img", cap: "", strokes: [], ...x })), { k: "text", v: "" }] } }); return toast("Şəkil yeni nota qoyuldu"); }
  const b = i.body;
  if (i.method === "steps") b.cards.push(...imgs.map((x) => ({ cap: "", strokes: [], ...x })));
  if (i.method === "sketch") Object.assign(b, imgs[0]);
  if (i.method === "free") { const at = Math.min(lastBlock, b.blocks.length - 1), next = b.blocks[at + 1]; b.blocks.splice(at + 1, 0, ...imgs.map((x) => ({ k: "img", cap: "", strokes: [], ...x })), ...(next?.k === "text" ? [] : [{ k: "text", v: "" }])); }
  i.edited = Date.now(); persist(); render();
  document.querySelector(i.method === "steps" ? `[data-c="${b.cards.length - 1}"]` : `[data-b="${lastBlock + imgs.length + 1}"]`)?.focus();
}

setInterval(() => {
  const w = document.querySelector("[data-watch]"); if (w) w.value = clock(watchNow());
  const r = document.querySelector("[data-rec]"); if (r && rec) r.textContent = clock((Date.now() - rec.from) / 1000);
}, 500);
