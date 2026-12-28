// Qovluq = bir ideyanın iş masası. İçində fayl, şəkil, link, not, kağız və başqa qovluqlar olur, hərəsini istədiyin yerə qoyursan.
const rootPlans = () => state.plans.filter((p) => !planOf(p.parent));
const subPlans = (p) => state.plans.filter((x) => x.parent === p.id && !x.done);
const pathOf = (p) => { const names = []; for (let x = p, n = 0; x && n < 20; x = planOf(x.parent), n++) names.unshift(x.name); return names.join(" / "); };
const isUnder = (p, top) => { for (let x = p, n = 0; x && n < 40; x = planOf(x.parent), n++) if (x === top) return true; return false; };
const extOf = (name) => (name.match(/\.([^.]{1,8})$/)?.[1] || "").toLowerCase();
const EXT = { pdf: "#B3324E", doc: "#2F6FB0", docx: "#2F6FB0", txt: "#645D78", md: "#645D78", xls: "#2A7567", xlsx: "#2A7567", csv: "#2A7567", ppt: "#B5561E", pptx: "#B5561E", zip: "#8C6A1E", rar: "#8C6A1E", mp4: "#75499E", mov: "#75499E", mp3: "#75499E", wav: "#75499E", py: "#2F6FB0", js: "#8C6A1E", html: "#B5561E" };
const picUrl = (i) => `miyo://store/${i.store}/${encodeURIComponent(i.name)}`;
const paperIcon = (i) => h("span.sheet", { style: `--ec:${EXT[extOf(i.name)] || "#645D78"}`, "aria-hidden": "true" }, h("b", {}, extOf(i.name).slice(0, 5) || "fayl"));
const fileMark = (i) => (isPic(i.name) ? h("span.fav.pic", {}, h("img", { src: picUrl(i), alt: "" })) : h("span.fav", { style: `--fc:${EXT[extOf(i.name)] || "#645D78"}` }, (extOf(i.name)[0] || "f").toUpperCase()));
async function openFile(i) { const m = await native.openFile({ store: i.store, name: i.name }); if (m) toast(m); }

// Faylları nüsxələyib saxlayır. spot verilsə, birincisi masada həmin yerə düşür.
async function dropFiles(files, e) {
  const spot = e && deskSpot(e.clientX, e.clientY), plan = planOpen;
  toast(files.length > 1 ? `${files.length} fayl saxlanılır` : "Saxlanılır");
  keepFiles(await native.storeFiles(files), plan, spot);
}
function keepFiles(list, planId, spot) {
  const good = list.filter((f) => f.store), bad = list.filter((f) => f.error);
  if (good.length) {
    change(good.length > 1 ? `${good.length} fayl saxlanıldı` : `Saxlanıldı: ${good[0].name}`, () => { for (const [n, f] of good.entries()) { const shot = /^image\.png$/i.test(f.name); state.items.unshift(newItem({ type: "file", ...f, title: shot ? `Şəkil ${stamp(Date.now())}` : f.name.replace(/\.[^.]+$/, ""), planId: planOf(planId) ? planId : null, ...(spot && !n && { desk: spot }) })); } });
    hop();
  }
  if (bad.length) toast(bad[0].error);
}

function planBox(p) {
  const inside = inPlan(p).filter((i) => !i.done), subs = subPlans(p), count = (t) => inside.filter((i) => t.includes(i.type)).length;
  const files = count(["file"]), notes = count(["note", "idea"]), links = count(["link", "video", "pin", "inbox"]), done = p.steps.filter((s) => s.done).length;
  return h("button.box", { ...drops({ planId: p.id }), draggable: true, ondragstart: (e) => { dragId = p.id; e.dataTransfer.setData("text/plain", p.name); }, ondragend: () => { dragId = null; }, class: p.done ? "done" : "", style: `--pc:${hue(p.name)}`, onclick: () => go("plans", p.id), oncontextmenu: (e) => planMenu(e, p) },
    h("div.peek", {}, [...inside.filter((i) => i.type === "file" && isPic(i.name)), ...inside.filter((i) => !(i.type === "file" && isPic(i.name)))].slice(0, 5).map(mark)), h("div.lip"),
    h("div.front", {}, h("strong.label", {}, p.name),
      h("small", {}, [subs.length && `${subs.length} qovluq`, files && `${files} fayl`, links && `${links} link`, notes && `${notes} not`].filter(Boolean).join(", ") || "Boşdur"),
      p.steps.length > 0 && h("div.bar", {}, h("i", { style: `width:${(done / p.steps.length) * 100}%` }))));
}

// ---- Masa. Əşyalar xanalara oturur, ona görə pəncərə daralanda da üst-üstə düşmür.
const CW = 134, CH = 144;
let deskCols = 6, listOpen = null, deskPick = null;
function arrange(things) {
  const taken = new Set(), at = new Map(), key = (c, r) => `${c},${r}`;
  for (const t of things) if (t.desk && t.desk.c < deskCols && !taken.has(key(t.desk.c, t.desk.r))) { taken.add(key(t.desk.c, t.desk.r)); at.set(t.id, t.desk); }
  let n = 0;
  for (const t of things) { if (at.has(t.id)) continue; while (taken.has(key(n % deskCols, Math.floor(n / deskCols)))) n++; const s = { c: n % deskCols, r: Math.floor(n / deskCols) }; taken.add(key(s.c, s.r)); at.set(t.id, s); }
  return at;
}
const deskThings = (p) => [...subPlans(p), ...inPlan(p).filter((i) => !i.done || showDone)];
function deskSpot(x, y) {
  const d = document.querySelector(".desk");
  if (!d) return null;
  const r = d.getBoundingClientRect();
  if (x < r.left || y < r.top || x > r.right || y > r.bottom) return null;
  return { c: Math.max(0, Math.min(deskCols - 1, Math.floor((x - r.left - 10) / CW))), r: Math.max(0, Math.floor((y - r.top - 10) / CH)) };
}
// Dolu xanaya qoyulanda oradakı ilə yerini dəyişir.
function place(p, id, spot) {
  const things = deskThings(p), at = arrange(things), other = things.find((t) => t.id !== id && at.get(t.id).c === spot.c && at.get(t.id).r === spot.r), from = at.get(id);
  for (const t of things) t.desk = at.get(t.id);
  if (other && from) other.desk = from;
  const me = things.find((t) => t.id === id);
  if (me) me.desk = spot;
  commit();
}
function thing(i) {
  if (i.type === "file") return isPic(i.name) ? h("span.photo", {}, h("img", { src: picUrl(i), alt: "", draggable: false, loading: "lazy" })) : paperIcon(i);
  if (i.type === "show") return h("span.ticket.poster", { style: `--pc:${hue(i.title)}` }, h("b", { style: "font-size:9px;padding:6px" }, i.title), i.show.poster && h("img", { src: i.show.poster, alt: "", draggable: false, loading: "lazy", referrerpolicy: "no-referrer", onerror: (e) => e.target.remove() }));
  if (i.type === "note") return h("span.jot", {}, ico(methodOf(i.method).icon), h("i"), h("i"), h("i"));
  if (i.type === "idea" && !i.url) return h("span.stick", { class: `s${[...i.id].reduce((n, c) => n + c.charCodeAt(0), 0) % 4}` }, i.note || label(i));
  if (i.type === "video") return h("span.clip", { style: `--fc:${hue(label(i))}` }, thumb(i), h("span.playb", {}, ico("play")));
  return h("span.webcard", {}, fav(i), h("small", {}, hostOf(i.url)));
}
const useThing = (i) => (i.type === "file" ? openFile(i) : i.url && i.type !== "idea" && i.type !== "note" && i.type !== "show" ? openLinks([i]) : openItem(i.id));
function deskPage(p) {
  const things = deskThings(p), links = inPlan(p).filter((i) => !i.done && i.type !== "note").flatMap(allLinks), up = planOf(p.parent), done = p.steps.filter((s) => s.done).length, finished = inPlan(p).filter((i) => i.done).length;
  const showList = listOpen === null ? p.steps.length > 0 : listOpen;
  // Eni bilmək üçün səhifənin öz eni götürülür: 34 px kənar boşluqlar və siyahı vərəqi çıxılır.
  deskCols = Math.max(2, Math.floor((Math.min(1020, $("main").clientWidth - 68) - (showList && $("main").clientWidth > 820 ? 268 : 0) - 20) / CW));
  const at = arrange(things), rows = Math.max(3, ...[...at.values()].map((s) => s.r + 1)) + (things.length ? 0 : 0);
  const crumbs = [h("button", { onclick: () => go("plans") }, "Qovluqlar")];
  const chain = []; for (let x = up; x && chain.length < 20; x = planOf(x.parent)) chain.unshift(x);
  for (const x of chain) crumbs.push(ico("arrow-right"), h("button", { ...drops({ planId: x.id }), onclick: () => go("plans", x.id) }, x.name));
  const tile = (t) => {
    const s = at.get(t.id), folder = !t.type, name = folder ? t.name : label(t), hint = folder ? "Qovluq" : t.type === "file" ? sizeText(t.size) : "";
    return h("button.tile2", { type: "button", "data-id": t.id, title: hint ? `${name}, ${hint}` : name, style: `left:${10 + s.c * CW}px;top:${10 + s.r * CH}px;--pc:${hue(name)}`, class: `${t.done ? "done" : ""} ${deskPick === t.id ? "sel" : ""}`, ...(folder ? { ...drops({ planId: t.id }), draggable: true, ondragstart: (e) => { dragId = t.id; e.dataTransfer.setData("text/plain", t.name); document.body.classList.add("moving"); }, ondragend: () => { dragId = null; document.body.classList.remove("moving"); } } : drags(t)),
      onclick: () => (folder ? go("plans", t.id) : useThing(t)), oncontextmenu: (e) => (folder ? planMenu(e, t) : itemMenu(e, t)),
      onkeydown: (e) => { if (e.key === "Delete") { e.preventDefault(); folder ? dropPlan(t) : removeItems([t.id]); } if (e.key === "F2") { e.preventDefault(); rename(t); } } },
      h("span.obj", {}, folder ? h("span.minibox", {}, h("i"), h("b")) : thing(t), t.remindAt && h("span.badge", {}, ico("bell"))), h("span.nm", {}, name));
  };
  const desk = h("div.desk", { style: `height:${20 + rows * CH}px`, oncontextmenu: (e) => { if (e.target.closest(".tile2")) return; deskMenu(e, p); },
    ondragover: (e) => { if (!dragId || e.target.closest(".tile2.aim")) return; e.preventDefault(); e.stopPropagation(); const s = deskSpot(e.clientX, e.clientY), g = desk.querySelector(".ghost"); if (s) { g.hidden = false; g.style.left = `${10 + s.c * CW}px`; g.style.top = `${10 + s.r * CH}px`; } },
    ondragleave: (e) => { if (!desk.contains(e.relatedTarget)) desk.querySelector(".ghost").hidden = true; },
    ondrop: (e) => {
      if (!dragId) return;
      e.preventDefault(); e.stopPropagation();
      const id = dragId, s = deskSpot(e.clientX, e.clientY);
      dragId = null; document.body.classList.remove("moving");
      if (s) place(p, id, s);
    } }, h("span.ghost", { hidden: true }), things.map(tile),
    !things.length && h("div.bare", {}, h("img", { src: "miyo.svg", alt: "", width: 92 }), h("strong", {}, "Masa boşdur"), h("p", {}, "Fayl, şəkil və ya linki bura sürüşdür, Ctrl+V ilə yapışdır və ya sağ klik elə.")));
  return [
    h("nav.crumbs", { "aria-label": "Yol" }, crumbs),
    h("div.deskhead", {}, h("input.title", { value: p.name, "aria-label": "Qovluğun adı", onchange: (e) => { p.name = e.target.value.trim() || p.name; commit(); } }),
      btn("Əlavə et", "plus", (e) => deskMenu(e, p), "go"), links.length > 1 && btn(`${links.length} linki aç`, "external-link", () => openMany(links)),
      btn(p.steps.length ? `Siyahı ${done}/${p.steps.length}` : "Siyahı", "list-checks", () => { listOpen = !showList; render(); }), iconBtn("Qovluq haqqında", "settings", (e) => planMenu(e, p, true))),
    h("input.goal", { value: p.goal, placeholder: "Bu qovluq nə üçündür?", "aria-label": "Məqsəd", onchange: (e) => { p.goal = e.target.value; persist(); } }),
    h("div.table", { class: showList ? "with" : "" }, desk, showList && stepSheet(p, done)),
    finished > 0 && h("button.soft.showdone", { onclick: () => { showDone = !showDone; render(); } }, showDone ? "Bitmişləri gizlət" : `${finished} bitmiş şeyi göstər`)];
}
function stepSheet(p, done) {
  const input = h("input", { placeholder: "Növbəti iş", id: "step-in", "aria-label": "Növbəti iş" });
  return h("aside.checks", {}, h("h2", {}, "Görüləcəklər"), p.focus > 0 && h("small", {}, `${spent(p.focus)} fokus`),
    p.steps.map((s) => h("div.step", { class: s.done ? "done" : "" }, h("input", { type: "checkbox", checked: s.done, "aria-label": s.text, onchange: () => { s.done = !s.done; s.doneAt = s.done ? Date.now() : null; if (s.done && p.steps.every((x) => x.done)) toast("Hamısı bitdi. Miyo fəxr edir!"); commit(); } }),
      h("input", { type: "text", value: s.text, "aria-label": "İş", onchange: (e) => { s.text = e.target.value.trim() || s.text; persist(); } }), iconBtn("Sil", "x", () => change("Silindi", () => { p.steps = p.steps.filter((x) => x !== s); })))),
    h("form", { onsubmit: (e) => { e.preventDefault(); const v = input.value.trim(); if (!v) return; p.steps.push({ id: uid(), text: v, done: false }); listOpen = true; commit(); $("step-in")?.focus(); } }, input),
    !p.done && btn("Fokuslan", "timer", () => { focus.planId = p.id; openTool("focus"); }));
}
let lastWide = 0;
addEventListener("resize", () => { if (!state || view !== "plans" || !planOpen || noteOpen || typing()) return; const w = Math.floor($("main").clientWidth / 40); if (w !== lastWide) { lastWide = w; render(); } });

// ---- Sağ klik menyuları
function menu(e, rows) {
  e.preventDefault(); e.stopPropagation();
  document.querySelector(".ctx")?.remove();
  const box = h("div.ctx", { role: "menu", popover: "auto" }, rows.filter(Boolean).map((r) => (r === "-" ? h("hr") : h("button", { type: "button", role: "menuitem", class: r[3] || "", onclick: () => { box.hidePopover(); r[2](); } }, ico(r[1]), r[0]))));
  document.body.append(box);
  box.addEventListener("toggle", (t) => { if (t.newState === "closed") box.remove(); });
  box.onkeydown = (k) => { if (!/^Arrow(Up|Down)$/.test(k.key)) return; k.preventDefault(); const b = [...box.querySelectorAll("button")], n = b.indexOf(document.activeElement) + (k.key === "ArrowDown" ? 1 : -1); b[(n + b.length) % b.length].focus(); };
  box.showPopover();
  const r = e.currentTarget?.getBoundingClientRect?.(), byKey = e.type === "click", x = byKey && r ? r.left : e.clientX, y = byKey && r ? r.bottom + 6 : e.clientY;
  box.style.left = `${Math.max(8, Math.min(x, innerWidth - box.offsetWidth - 8))}px`; box.style.top = `${Math.max(8, Math.min(y, innerHeight - box.offsetHeight - 8))}px`;
  box.querySelector("button")?.focus();
}
const rename = (t) => askText("Adını dəyiş", "Yeni ad", (v) => change("Adı dəyişdi", () => { const x = byId(t.id) || planOf(t.id); if (t.type) x.title = v; else x.name = v; }), t.type ? label(t) : t.name);
function itemMenu(e, i) {
  const main = !!i.url && i.type !== "note";
  menu(e, [[i.type === "file" || main ? "Aç" : "Aç və yaz", i.type === "file" || !main ? "file-text" : "external-link", () => useThing(i)],
    i.type === "file" && ["Qovluqda göstər", "folder-open", () => native.showFile({ store: i.store, name: i.name })], i.type === "file" && ["Nüsxəsini başqa yerə saxla", "download", async () => { if (await native.copyOut({ store: i.store, name: i.name })) toast("Saxlanıldı"); }],
    main && ["Linki kopyala", "copy", () => { native.clipCopy(i.url); toast("Link kopyalandı"); }],
    i.type !== "note" && ["Not və xatırlatma", "bell", () => openItem(i.id, true)], ["Adını dəyiş", "pencil", () => rename(i)], "-",
    ["Bu günə at", "sun", () => addToday(label(i), i.id)], ["Başqa qovluğa", "folder", () => choosePlan([i.id])],
    i.planId && ["Qovluqdan çıxar", "undo-2", () => change("Qovluqdan çıxarıldı", () => { const x = byId(i.id); x.planId = null; delete x.desk; if (x.type === "link") x.type = "inbox"; })],
    [i.done ? "Qaytar" : "Bitdi", i.done ? "undo-2" : "check", () => toggleDone(byId(i.id))], "-", ["Sil", "trash-2", () => removeItems([i.id]), "bad"]]);
}
function deskMenu(e, p) {
  const spot = e.type === "contextmenu" ? deskSpot(e.clientX, e.clientY) : null, free = spot && ![...arrange(deskThings(p)).values()].some((s) => s.c === spot.c && s.r === spot.r) ? { desk: spot } : {};
  menu(e, [["Fayl seç", "paperclip", async () => keepFiles(await native.pickFiles(), p.id, free.desk)], ["Kağız yapışdır", "lightbulb", () => askText("Kağıza nə yazım?", "Qısa fikir", (v) => capture(v, { type: "idea", planId: p.id, ...free }))],
    ["Link əlavə et", "link", () => askText("Link əlavə et", "https://", (v) => { const u = isWeb(v) ? v : `https://${v}`; capture(u, { type: videoId(u) ? "video" : "link", planId: p.id, ...free }); })],
    ["Not yaz", "notebook-pen", () => pickMethod((m) => newNote(m, { planId: p.id, ...free }))], ["Ekran şəkli çək", "camera", () => native.shot()], ["İçində qovluq", "folder-plus", () => askPlan((id) => { if (free.desk) planOf(id).desk = free.desk; go("plans", p.id); }, p.id)], "-",
    ["Səliqəyə sal", "layout-grid", () => change("Masa səliqəyə salındı", () => { const rank = (t) => ["", "file", "note", "idea", "link", "video"].indexOf(t.type || ""); for (const t of deskThings(p)) delete t.desk; deskThings(p).sort((a, b) => rank(a) - rank(b) || (a.name || label(a)).localeCompare(b.name || label(b), "az")).forEach((t, n) => { t.desk = { c: n % deskCols, r: Math.floor(n / deskCols) }; }); })]]);
}
function dropPlan(p) {
  change("Qovluq silindi, içindəkilər yuxarıya keçdi", () => {
    const up = planOf(p.parent)?.id || null;
    for (const i of inPlan(p)) { i.planId = up; delete i.desk; if (!up && i.type === "link") i.type = "inbox"; }
    for (const x of state.plans) if (x.parent === p.id) { if (up) x.parent = up; else delete x.parent; delete x.desk; }
    state.plans = state.plans.filter((x) => x.id !== p.id);
    if (planOpen === p.id) planOpen = up;
  });
}
const planMenu = (e, p, inside) => menu(e, [!inside && ["Aç", "folder-open", () => go("plans", p.id)], ["Adını dəyiş", "pencil", () => rename(p)], ["Başqa qovluğa köçür", "folder", () => movePlan(p)],
  ["Fokuslan", "timer", () => { focus.planId = p.id; openTool("focus"); }], [p.done ? "Arxivdən çıxar" : "Arxivə qoy", p.done ? "undo-2" : "archive", () => change(p.done ? "Arxivdən çıxdı" : "Arxivə qoyuldu", () => { const x = planOf(p.id); x.done = !x.done; if (inside && x.done) planOpen = null; })], "-", ["Qovluğu sil", "trash-2", () => dropPlan(p), "bad"]]);
function putPlan(p, up) {
  if (up && isUnder(planOf(up), p)) return toast("Qovluğu öz içinə qoymaq olmur");
  change(up ? `"${planOf(up).name}" qovluğuna keçdi` : "Əsas səhifəyə keçdi", () => { const x = planOf(p.id); if (up) x.parent = up; else delete x.parent; delete x.desk; });
}
function movePlan(p) {
  const to = state.plans.filter((x) => !x.done && !isUnder(x, p) && x.id !== p.parent);
  modal("", h("h2", { style: "margin-bottom:14px" }, `"${p.name}" hara keçsin?`), h("div.choose", {}, planOf(p.parent) && h("button", { type: "button", onclick: () => { $("modal").close(); putPlan(p, null); } }, "Əsas səhifəyə"), to.map((x) => h("button", { type: "button", style: `--pc:${hue(x.name)}`, onclick: () => { $("modal").close(); putPlan(p, x.id); } }, pathOf(x))), !to.length && !planOf(p.parent) && h("p.soft", {}, "Başqa qovluq yoxdur.")));
}

// ---- Fayllar: Miyo-ya atılan bütün şəkil və sənədlər
let fileKind = "";
function filesPage() {
  const all = ofType("file").filter((i) => !i.done), pics = all.filter((i) => isPic(i.name)), docs = all.filter((i) => !isPic(i.name)), show = fileKind === "pics" ? pics : fileKind === "docs" ? docs : all;
  const day = (i) => dayKey(i.created), groups = [...new Set(show.map(day))].sort().reverse();
  return [head("Fayllar", "Miyo-nun qutusuna atdığın şəkillər və sənədlər. Fayl sürüşdür və ya Ctrl+V bas.", all.length > 0 && h("div.seg", { role: "group", "aria-label": "Növ" }, [["", `Hamısı ${all.length}`], ["pics", `Şəkillər ${pics.length}`], ["docs", `Sənədlər ${docs.length}`]].map(([k, n]) => h("button", { type: "button", "aria-pressed": String(fileKind === k), onclick: () => { fileKind = k; render(); } }, n))), btn("Fayl seç", "plus", async () => keepFiles(await native.pickFiles(), null), "go")),
    all.length ? groups.map((k) => part(dayName(k), null, h("div.shots", {}, show.filter((i) => day(i) === k).sort((a, b) => b.created - a.created).map((i) => h("button.shotcard", { ...drags(i), onclick: () => openFile(i), oncontextmenu: (e) => itemMenu(e, i) }, h("span.view", {}, isPic(i.name) ? h("img", { src: picUrl(i), alt: "", loading: "lazy", draggable: false }) : paperIcon(i)), h("strong.cut", {}, label(i)), h("small.cut", {}, i.planId ? planOf(i.planId)?.name : sizeText(i.size)))))))
      : empty("Hələ fayl yoxdur", "Ekran şəklini kopyala və burada Ctrl+V bas, ya da ekranında gəzən Miyo-nun qutusuna at.")];
}
