// Miyo telefonda. Məlumat telefonun özündədir, internetsiz işləyir, kompüterlə birbaşa sinxron olur.
const VER = "__VERSION__", $ = (id) => document.getElementById(id), DAY = 864e5;
const ios = /iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), android = /Android/.test(navigator.userAgent), APK = "https://codekharye-dev.github.io/Miyo/Miyo.apk", alone = !!N || navigator.standalone === true || matchMedia("(display-mode:standalone)").matches;
function h(tag, props = {}, ...kids) {
  const [name, ...cls] = tag.split("."), n = document.createElement(name); if (cls.length) n.className = cls.join(" ");
  for (const [k, v] of Object.entries(props)) if (v === null || v === undefined || v === false) continue; else if (k.startsWith("on")) n[k] = v; else if (k === "value") n.value = v; else if (k === "class") n.className = `${n.className} ${v}`.trim(); else n.setAttribute(k, v === true ? "" : v);
  n.append(...kids.flat(6).filter((x) => x !== null && x !== undefined && x !== false && x !== "")); if (name === "select" && props.value !== undefined) n.value = props.value; return n;
}
const ico = (name) => { const t = document.createElement("template"); t.innerHTML = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`; return t.content.firstChild; };
const btn = (text, icon, onclick, cls = "") => h("button", { class: `btn ${cls}`, type: "button", onclick }, icon && ico(icon), text), ib = (text, icon, onclick) => h("button.ib", { type: "button", "aria-label": text, onclick }, ico(icon));

// ---- Yaddaş
let db; const LISTS = ["items", "plans", "events", "snips"];
const openDb = () => new Promise((ok, no) => { const r = indexedDB.open("miyo", 1); r.onupgradeneeded = () => { r.result.createObjectStore("kv"); r.result.createObjectStore("files"); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = (store, mode, fn) => new Promise((ok, no) => { const t = db.transaction(store, mode), r = fn(t.objectStore(store)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); });
const kv = (k) => tx("kv", "readonly", (s) => s.get(k)), putKv = (k, v) => tx("kv", "readwrite", (s) => (v === null ? s.delete(k) : s.put(v, k)));
const blobOf = (id) => tx("files", "readonly", (s) => s.get(id)), putBlob = (id, v) => tx("files", "readwrite", (s) => s.put(v, id));
const CLEAN = { items: cleanItem, plans: cleanPlan, events: Cal.cleanEvent, snips: Cal.cleanSnip };
let state = { items: [], plans: [], events: [], snips: [], settings: { today: { date: "", rows: [] }, paws: {} } }, log = {}, my = { code: "", last: 0, theme: "system", hideInstall: false }, writing = Promise.resolve();
function save() { Merge.note(state, log); link?.changed(); planAlerts(); return keep(); }
const buzz = () => (N ? N.call("buzz") : navigator.vibrate?.(12)), readClip = () => (N ? N.call("clip") : navigator.clipboard.readText());
const share = (d) => (N ? N.call("share", { title: d.title || "", text: d.url || d.text || "" }) : navigator.share(d).catch(() => {}));
function keep() { const s = JSON.stringify(state), l = JSON.stringify(log); writing = writing.then(() => tx("kv", "readwrite", (st) => { st.put(s, "state"); st.put(l, "log"); })).catch(() => toast("Yaddaşa yazılmadı. Telefonda yer az ola bilər.")); return writing; }
const keepMy = () => putKv("my", my);
const byId = (id) => state.items.find((i) => i.id === id), planOf = (id) => state.plans.find((p) => p.id === id), hostOfUrl = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const label = (i) => i.title || (i.type === "note" && nameFrom(i.method, fix(i.method, i.body))) || hostOfUrl(i.url) || "Adsız";
const dayKey = () => Cal.keyOf(new Date());

let toastT;
function toast(text, undo) { $("toast").replaceChildren(h("span", {}, text), undo ? h("button", { onclick: () => { $("toast").hidden = true; undo(); } }, "Geri al") : ""); $("toast").hidden = false; const p = $("toast"); if (p.showPopover) { if (p.matches(":popover-open")) p.hidePopover(); p.showPopover(); } clearTimeout(toastT); toastT = setTimeout(() => { $("toast").hidden = true; }, undo ? 6000 : 3200); }
// Hər dəyişiklik geri alına bilir.
function change(text, fn) { const before = structuredClone({ items: state.items, plans: state.plans, events: state.events, today: state.settings.today, paws: state.settings.paws }); fn(); save(); draw(); if (text) toast(text, () => { const { today, paws, ...lists } = before; Object.assign(state, lists); Object.assign(state.settings, { today, paws }); save(); draw(); }); }

// ---- Kompüterlə sinxron
let link = null, sync = { on: false, last: 0, error: "" };
const me = { index: () => { Merge.note(state, log); return Merge.index(log); }, want: (t) => Merge.want(log, t), get: (k) => Merge.get(state, log, k), take: async (list) => { Merge.note(state, log); const n = Merge.take(state, log, list, CLEAN); if (n) { await keep(); planAlerts(); } return n; }, file: async (id) => { const i = byId(id), b = i?.type === "file" && (await blobOf(i.store)); return b ? new Uint8Array(await b.arrayBuffer()) : null; } };
function connect() {
  link?.close(); link = null; sync = { on: false, last: my.last, error: "" }; if (!my.code) return drawTop();
  link = Link.open({ join: Trystero.joinRoom, code: my.code, me, urls: window.MIYO_RELAY, onState: (s) => { sync = { ...sync, on: s.on, last: Math.max(s.last || 0, my.last), error: s.error || "" }; if (s.last > my.last) { my.last = s.last; keepMy(); } drawTop(); if (tab === "more" && !typing()) draw(); }, onTake: (n) => { if (n && !typing() && !$("sheet").open) draw(); } });
}
function pairWith(text) { const c = Link.cleanCode(text); if (!c) return toast("Kod tam deyil. Kompüterdəki 20 işarəni yoxla."); my.code = c; my.last = 0; keepMy(); connect(); $("sheet").close(); tab = "more"; draw(); toast("Kompüteri axtarıram..."); }
const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
const ago = (t) => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? "indicə" : m < 60 ? `${m} dəqiqə əvvəl` : m < 1440 ? `${Math.round(m / 60)} saat əvvəl` : `${Math.round(m / 1440)} gün əvvəl`; };
const WD = ["bazar ertəsi", "çərşənbə axşamı", "çərşənbə", "cümə axşamı", "cümə", "şənbə", "bazar"], dayName = (k) => { const n = Cal.num(k) - Cal.num(dayKey()); return n === 0 ? "Bu gün" : n === 1 ? "Sabah" : `${+k.slice(8)} ${Cal.MONTHS[+k.slice(5, 7) - 1]}, ${WD[Cal.weekday(k)]}`; };

// ---- Qutuya salmaq
let draft = "", dest = "";
async function capture(raw) {
  const v = raw.trim(); if (!v) return false;
  const url = v.match(/https?:\/\/[^\s]+/i)?.[0] || (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(v) ? `https://${v}` : ""), one = !v.includes("\n"), plan = planOf(dest);
  const soon = !url && one && Cal.timer(v), when = !url && one && !soon && !plan && Cal.parse(v);
  if (soon || when?.found) {
    const d = soon && new Date(Math.ceil((Date.now() + soon.min * 6e4) / 6e4) * 6e4), e = Cal.cleanEvent(soon ? { title: soon.title, date: Cal.keyOf(d), time: `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`, remind: 0 } : when);
    change(`Təqvimə düşdü: ${dayName(e.date)}${e.time ? `, ${e.time}` : ""}`, () => state.events.push(e)); askNotify(); return true;
  }
  let item; const note = url ? v.replace(url, "").trim() : "", type = url ? (videoId(url) ? "video" : plan ? "link" : "inbox") : "idea";
  change(plan ? `"${plan.name}" qovluğuna düşdü` : { video: "Videolara düşdü", inbox: "Gələnlərə düşdü", idea: "İdeyalara düşdü" }[type] || "Saxlanıldı", () => { item = addItem(state, url ? { url, type, note: note.slice(0, 5000), planId: plan?.id || null } : { title: v.split("\n")[0].slice(0, 200), note: one && v.length <= 200 ? "" : v.slice(0, 5000), type, planId: plan?.id || null }); });
  feed(); if (type === "video" && !item.title) fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`).then((r) => r.json()).then((j) => { const i = byId(item.id); if (i && !i.title && j.title) { i.title = String(j.title).slice(0, 300); save(); if (!typing()) draw(); } }).catch(() => {});
  return true;
}
function feed() { const c = document.querySelector(".carton"); c?.classList.add("fed"); setTimeout(() => c?.classList.remove("fed"), 700); buzz(); }
$("files").onchange = async (e) => {
  const list = [...e.target.files]; e.target.value = ""; const ok = [];
  for (const f of list) { if (!f.size || f.size > 120e6) { toast(`${f.name}: ${f.size ? "120 MB-dan böyükdür" : "fayl boşdur"}`); continue; } const store = uid(); try { await putBlob(store, f.slice(0, f.size, f.type)); } catch { toast("Fayla yer çatmadı."); break; } ok.push({ type: "file", store, name: fileName(f.name || "Şəkil.jpg"), size: f.size, title: (f.name || "Şəkil").replace(/\.[^.]+$/, ""), planId: planOf(dest)?.id || null }); }
  if (ok.length) { change(ok.length > 1 ? `${ok.length} fayl saxlanıldı` : `${ok[0].name} saxlanıldı`, () => ok.forEach((x) => addItem(state, x))); feed(); }
};

// ---- Bu gün
function today() { const s = state.settings, k = dayKey(); if (!Array.isArray(s.today?.rows)) s.today = { date: k, rows: [] }; if (s.today.date !== k) { s.today = { date: k, rows: s.today.rows.filter((r) => !r.done).map((r) => ({ ...r, late: true })) }; save(); } return s.today.rows; }
function tick(r) { r.done = !r.done; const i = r.item && byId(r.item), p = (state.settings.paws ||= {}), k = dayKey(); if (i) { i.done = r.done; i.doneAt = r.done ? Date.now() : null; } else p[k] = Math.max(0, (p[k] || 0) + (r.done ? 1 : -1)); save(); draw(); if (r.done) buzz(); }
const events = (from, days) => Cal.agenda(state.events.filter((e) => !e.done), from, days, state.settings.weekA);

// ---- Bölmələr
let tab = "box", pick = "", find = "";
const TABS = [["box", "Qutu", "package"], ["notes", "Qeydlər", "notebook-pen"], ["shows", "Siyahım", "clapperboard"], ["cal", "Təqvim", "calendar-days"], ["more", "Miyo", "settings"]];
const KIND = { inbox: ["Gələnlər", "inbox"], idea: ["İdeyalar", "lightbulb"], video: ["Videolar", "play"], note: ["Notlar", "notebook-pen"], file: ["Fayllar", "paperclip"], pin: ["Daimi", "pin"], link: ["Linklər", "link"] };
const catSvg = (sleep) => `<svg viewBox="0 0 124 118" aria-hidden="true"><path d="M8 118 L6 8 L42 33 Q62 25 82 33 L118 8 L116 118Z" fill="#8E8A9E"/><path d="M15 23 L34 37 L17 49Z M109 23 L90 37 L107 49Z" fill="#C48FA6"/>${sleep ? '<g fill="none" stroke="#2A2438" stroke-width="3.5" stroke-linecap="round"><path d="M31 66q9 7 18 0M75 66q9 7 18 0"/></g>' : '<g class="eyes"><circle cx="40" cy="66" r="10" fill="#2A2438"/><circle cx="84" cy="66" r="10" fill="#2A2438"/><circle cx="42" cy="64" r="3.6" fill="#fff"/><circle cx="86" cy="64" r="3.6" fill="#fff"/></g>'}<path d="M50 81q6 8 12 0q6 8 12 0" fill="none" stroke="#2A2438" stroke-width="3" stroke-linecap="round"/><path d="M4 74l18 3M4 86l18-2M120 74l-18 3M120 86l-18-2" stroke="#6E6A80" stroke-width="2" stroke-linecap="round"/></svg>`;
function todayBlock() {
  const rows = today(), soon = events(dayKey(), 1), input = h("input.add", { id: "todo", placeholder: rows.length ? "Daha biri" : "Bu gün nə edəcəksən?", "aria-label": "Bu gün üçün iş", enterkeyhint: "done", value: todo, oninput: (e) => { todo = e.target.value; } });
  return h("section.block", {}, h("h2", {}, "Bu gün"), (soon.length > 0 || rows.length > 0) && h("div.list", {}, soon.map(({ e, key }) => h("button.row", { onclick: () => eventSheet(e, key) }, ico("clock"), h("span.t", {}, [e.title, e.place].filter(Boolean).join(", ")), h("b", {}, e.time))),
    rows.map((r) => h("div.row", {}, h("button.tickrow", { role: "checkbox", "aria-checked": String(r.done), onclick: () => tick(r) }, h("span.tick", {}, ico("check")), h("span.t", {}, r.t)), ib("Siyahıdan çıxar", "x", () => change("Çıxarıldı", () => { state.settings.today.rows = rows.filter((x) => x !== r); }))))),
    h("form", { onsubmit: (e) => { e.preventDefault(); const v = todo.trim(); if (!v) return; todo = ""; today().push({ id: uid(), t: v.slice(0, 200), item: null, done: false }); save(); draw(); $("todo")?.focus(); } }, input));
}
let todo = "";
function hintFor(v) { const t = v.trim(); if (!t || t.includes("\n") || /https?:/i.test(t)) return ""; const s = Cal.timer(t), e = !s && !planOf(dest) && Cal.parse(t); return s ? `Təqvimə: ${s.min} dəqiqə sonra, ${s.title}` : e?.found ? `Təqvimə: ${dayName(e.date)}${e.time ? `, ${e.time}` : ""}, ${e.title}` : ""; }
function installCard() {
  if (N) return fresh && h("section.tip", {}, h("img", { src: "icon-180.png", alt: "", width: 52, height: 52 }), h("div", {}, h("strong", {}, `Yeni Miyo.apk var: ${fresh}`), h("p", {}, "Üstünə quraşdır, qeydlərin yerində qalır."), h("div.wrap", {}, btn("Yüklə", "download", () => N.call("open", { url: APK }), "main"))));
  if (android) return h("section.tip", {}, h("img", { src: "icon-180.png", alt: "", width: 52, height: 52 }), h("div", {}, h("strong", {}, "Miyo-nu telefona qur"), h("p", {}, "Yüklə, açılan faylı bas, soruşsa bu brauzerə icazə ver. Xatırlatmalar və Paylaş düyməsi yalnız appda işləyir."), h("div.wrap", {}, h("a.btn.main", { href: APK }, ico("download"), "Miyo.apk yüklə"))));
  if (alone || my.hideInstall) return null;
  return h("section.tip", {}, h("img", { src: "icon-180.png", alt: "", width: 52, height: 52 }), h("div", {}, h("strong", {}, "Miyo-nu ana ekrana qoy"), h("p", {}, ios ? "Safari-də Paylaş düyməsini bas, \"Add to Home Screen\" seç. Sonra Miyo-nu ordan aç: qeydlərin orada qalacaq." : "App kimi açılsın, internetsiz də işləsin."),
    h("div.wrap", {}, !ios && h("a.btn", { href: APK }, ico("download"), "Android: Miyo.apk"), !ios && installer && btn("Qur", "download", async () => { installer.prompt(); installer = null; draw(); }, "main"), btn("Sonra", null, () => { my.hideInstall = true; keepMy(); draw(); }))));
}
let fresh = "";
// ---- Android: xatırlatmalar, başqa appdan gələnlər, geri düyməsi
let alertT, alertWas = "";
function planAlerts() {
  if (!N) return; clearTimeout(alertT); alertT = setTimeout(() => {
    const now = Date.now(), out = [];
    for (const { e, key } of events(dayKey(), 45)) { if (e.remind < 0) continue; const start = new Date(`${key}T${e.time || "09:00"}`).getTime(), at = start - e.remind * 6e4; if (at > now) out.push({ id: `${e.id} ${key}`, at, title: e.title, body: [e.remind || !e.time ? dayText(key, new Date(at)) : "Vaxtı çatdı", e.time, e.place].filter(Boolean).join(", ") }); }
    for (const i of state.items) if (!i.done && i.remindAt > now) out.push({ id: i.id, at: i.remindAt, title: label(i), body: i.note || "Miyo xatırladır" });
    out.sort((a, b) => a.at - b.at); const list = out.slice(0, 150), t = JSON.stringify(list); if (t !== alertWas) { alertWas = t; N.call("alerts", { list }); }
  }, 500);
}
const dayText = (key, from) => { const n = Cal.num(key) - Cal.num(Cal.keyOf(from)); return n === 0 ? "Bu gün" : n === 1 ? "Sabah" : `${+key.slice(8)} ${Cal.MONTHS[+key.slice(5, 7) - 1]}`; };
const askNotify = () => { if (N && !N.notify) N.call("notify"); };
if (N) Object.assign(N.on, {
  notify: (m) => { N.notify = m.yes; if (!m.yes) toast("İcazə verilmədi. Telefon ayarlarında Miyo üçün bildirişləri aça bilərsən."); if (!typing()) draw(); },
  text: (m) => { $("sheet").open && $("sheet").close(); tab = "box"; const url = /https?:\/\/\S+/i.test(m.text); dest = ""; capture(url && m.title && !m.text.includes(m.title) ? `${m.text}\n${m.title}` : m.text); draw(); },
  failed: (m) => toast(`${m.name}: fayl oxunmadı, ya da 120 MB-dan böyükdür`), code: (m) => { const c = Link.cleanCode(m.code); if (c && c !== my.code) sheet("Kompüteri qoş", [h("p", {}, "Bu kodla açılan kompüter qeydlərini görəcək. Kodu öz kompüterindən götürmüsənsə, davam et."), h("p.bigcode", {}, Link.showCode(c)), btn("Qoş", "check", () => pairWith(c), "dark")]); },
  go: (m) => { $("sheet").open && $("sheet").close(); tab = m.to === "note" ? "notes" : m.to; draw(); if (m.to === "note") newNote(); },
  file: async (m) => {
    const r = await fetch(`__in/${m.file}`).catch(() => null), b = r?.ok && (await r.blob()); N.call("in-done", { file: m.file }); if (!b?.size) return toast(`${m.name}: fayl oxunmadı`);
    const store = uid(), name = fileName(m.name); try { await putBlob(store, new Blob([b], { type: m.type })); } catch { return toast("Fayla yer çatmadı."); }
    tab = "box"; change(`${name} saxlanıldı`, () => addItem(state, { type: "file", store, name, size: b.size, title: name.replace(/\.[^.]+$/, "") })); feed();
  },
});
window.miyoBack = () => { if ($("sheet").open) { $("sheet").close(); return true; } if (tab !== "box") { tab = "box"; draw(); scrollTo(0, 0); return true; } return false; };
let installer = null; addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installer = e; if (tab === "box" && !typing()) draw(); });
const pages = {
  box() {
    const hour = new Date().getHours(), cat = h("div.cat"), hint = h("p.hint", {}, hintFor(draft)), plans = state.plans.filter((p) => !p.done); cat.innerHTML = catSvg(hour < 6 || hour > 22);
    const area = h("textarea", { id: "text", placeholder: "Link, fikir və ya \"sabah 14:00 lab\"", "aria-label": "Nə saxlayırsan", value: draft, oninput: (e) => { draft = e.target.value; hint.textContent = hintFor(draft); } });
    const put = async () => { const v = draft; draft = ""; if (!(await capture(v))) $("text")?.focus(); };
    const on = state.items.filter((i) => i.type === "show" && Show.status(i) === "on").sort((a, b) => b.show.last - a.show.last).slice(0, 6);
    return [h("h1", {}, hour < 6 ? "Gecən xeyir" : hour < 12 ? "Sabahın xeyir" : hour < 18 ? "Günortan xeyir" : "Axşamın xeyir"), installCard(),
      h("section.carton", {}, cat, area, hint, plans.length > 0 && h("select", { "aria-label": "Hara düşsün", value: planOf(dest) ? dest : "", onchange: (e) => { dest = e.target.value; hint.textContent = hintFor(draft); } }, h("option", { value: "" }, "Miyo özü seçsin"), plans.map((p) => h("option", { value: p.id }, p.name))),
        h("div.two", {}, btn("Yapışdır", "copy", async () => { try { const t = (await readClip()).trim(); if (t) capture(t); else toast("Kopyalanmış mətn yoxdur"); } catch { $("text").focus(); toast("Sahəyə basılı saxla, Yapışdır seç"); } }), btn("Şəkil, fayl", "camera", () => $("files").click())), btn("Qutuya at", "package", put, "main")),
      todayBlock(), on.length > 0 && h("section.block", {}, h("h2", {}, "Davam et"), h("div.rail", {}, on.map(filmCard)))];
  },
  notes() {
    const low = (s) => s.toLocaleLowerCase("az"), q = low(find).split(/\s+/).filter(Boolean), plan = planOf(pick), all = state.items.filter((i) => i.type !== "show"), done = pick === "done";
    const list = all.filter((i) => (done ? i.done : !i.done) && (!pick || done || (plan ? i.planId === plan.id : i.type === pick)) && (!q.length || q.every((w) => low([label(i), i.note, i.url, i.type === "note" ? plain(i.method, fix(i.method, i.body)) : ""].join(" ")).includes(w)))).sort((a, b) => (b.edited || b.created) - (a.edited || a.created));
    const chip = (id, text) => h("button.chip", { "aria-pressed": String(pick === id), onclick: () => { pick = id; draw(); } }, text), plans = state.plans.filter((p) => !p.done), have = Object.keys(KIND).filter((k) => all.some((i) => i.type === k && !i.done));
    return [h("div.headrow", {}, h("h1", {}, "Qeydlər"), ib("Yeni not", "plus", newNote)), h("input.add", { id: "find", type: "search", placeholder: "Axtar", "aria-label": "Qeydlərdə axtar", value: find, oninput: (e) => { find = e.target.value; draw(); } }),
      h("div.chips", {}, chip("", "Hamısı"), have.map((k) => chip(k, KIND[k][0])), plans.map((p) => chip(p.id, p.name)), all.some((i) => i.done) && chip("done", "Bitənlər")), plan?.goal && h("p.soft", {}, plan.goal),
      plan?.steps.length > 0 && h("div.list", {}, plan.steps.map((s) => h("button.row", { role: "checkbox", "aria-checked": String(s.done), onclick: () => { s.done = !s.done; if (s.done) s.doneAt = Date.now(); save(); draw(); } }, h("span.tick", {}, ico("check")), h("span.t", {}, s.text)))),
      list.length ? h("div.list", {}, list.slice(0, 200).map((i) => h("button.row", { onclick: () => itemSheet(i.id) }, mark(i), h("span.t", {}, label(i), h("small", {}, [i.url && hostOfUrl(i.url), !plan && planOf(i.planId)?.name, ago(i.edited || i.created)].filter(Boolean).join(", "))))))
        : h("div.none", {}, h("img", { src: "miyo.svg", alt: "", width: 96 }), h("p", {}, find ? "Tapılmadı." : my.code ? "Burada hələ heç nə yoxdur." : "Hələ boşdur. Qutuya nəsə at və ya kompüterdəki Miyo-nu qoş."), !find && !my.code && btn("Kompüteri qoş", "smartphone", () => { tab = "more"; draw(); }))];
  },
  shows() {
    const all = state.items.filter((i) => i.type === "show"), of = (s) => all.filter((i) => Show.status(i) === s), on = of("on").sort((a, b) => b.show.last - a.show.last), row = (t, l) => l.length > 0 && h("section.block", {}, h("h2", {}, t, h("small", {}, l.length)), h("div.rail", {}, l.map(filmCard)));
    return [h("div.headrow", {}, h("h1", {}, "Siyahım"), ib("Film və ya serial əlavə et", "plus", addFilm)), !all.length && h("div.none", {}, h("img", { src: "miyo.svg", alt: "", width: 96 }), h("p", {}, "Film və ya serial əlavə et, qaldığın bölümü Miyo yadda saxlasın."), btn("Əlavə et", "plus", addFilm, "dark")),
      row("Davam et", on), row("İzləyəcəklərim", of("want")), row("Yeni bölüm gözləyirsən", of("wait")), row("Baxdıqların", of("done").sort((a, b) => b.show.rate - a.show.rate)), row("Yarımçıq qoydun", of("drop")), all.length > 0 && h("p.soft.tiny", {}, "Seriallar TVmaze (CC BY-SA), filmlər Vikipediya.")];
  },
  cal() {
    const list = events(dayKey(), 60).slice(0, 80), days = [...new Set(list.map((x) => x.key))], hint = h("p.soft", {}, ""), input = h("input.add", { id: "ev", placeholder: "Sabah 14:00 Python lab", "aria-label": "Təqvimə yaz", enterkeyhint: "done", oninput: () => { const r = Cal.parse(input.value); hint.textContent = input.value.trim() && r.found ? `${dayName(r.date)}${r.time ? `, ${r.time}` : ""}${r.repeat ? ", təkrarlanır" : ""}: ${r.title}` : ""; } });
    return [h("h1", {}, "Təqvim"), h("form", { onsubmit: (x) => { x.preventDefault(); const r = Cal.parse(input.value); if (!input.value.trim()) return; const e = Cal.cleanEvent(r); change(`Yazıldı: ${dayName(e.date)}${e.time ? `, ${e.time}` : ""}`, () => state.events.push(e)); askNotify(); } }, input, hint),
      days.length ? days.map((d) => h("section.block", {}, h("h2", {}, dayName(d)), h("div.list", {}, list.filter((x) => x.key === d).map(({ e, key }) => h("button.row", { onclick: () => eventSheet(e, key) }, h("i.dot", { "data-kind": e.kind }), h("span.t", {}, e.title, (e.place || e.price) && h("small", {}, [e.place, e.price].filter(Boolean).join(", "))), h("b", {}, e.time ? `${e.time}${e.end ? ` - ${e.end}` : ""}` : "")))))) : h("div.none", {}, h("img", { src: "miyo.svg", alt: "", width: 96 }), h("p", {}, "Qarşıdakı 60 gün boşdur. Yuxarıda cümlə kimi yaz, tarixi Miyo özü tutur.")),
      state.events.length > 0 && [N ? (N.notify ? h("p.soft", {}, "Vaxtı çatanda Miyo bu telefonda xəbər verir, app bağlı olsa da.") : h("section.card", {}, h("strong", {}, "Xatırlatmalar bağlıdır"), h("p", {}, "İcazə versən, Miyo dərs və imtahanı vaxtında xatırladar."), btn("İcazə ver", "bell", askNotify, "dark"))) : h("p.soft", {}, "Telefon bağlı olanda Miyo səs çıxara bilmir. Xatırlatma üçün hadisələri telefonun təqviminə köçür."), btn("Telefonun təqviminə köçür", "calendar-days", () => shareFile("miyo-teqvim.ics", Cal.ics(state.events.filter((e) => !e.done), state.settings.weekA), "text/calendar"), "plain")]];
  },
  more() {
    const s = sync, size = state.items.length;
    return [h("h1", {}, "Miyo"), h("section.card", {}, h("div.syncline", {}, h("i.lamp", { class: s.on ? "on" : "" }), h("strong", {}, !my.code ? "Kompüter qoşulmayıb" : s.on ? "Kompüterlə sinxrondur" : "Kompüter axtarılır")),
      h("p", {}, !my.code ? "Qeydlərin, siyahın, təqvimin və faylların hər iki tərəfdə eyni olsun. Hesab lazım deyil, məlumat birbaşa iki cihazın arasında şifrəli gedir." : s.on ? `Son dəfə ${s.last ? ago(s.last) : "indi"}. Dəyişiklik dərhal o biri tərəfə keçir.` : `${s.last ? `Son sinxron ${ago(s.last)}. ` : ""}Kompüterdə Miyo açılanda özü qoşulacaq. O vaxta qədər yazdıqların burada qalır.`),
      my.code ? h("div.wrap", {}, btn("Yenidən yoxla", "refresh-cw", () => { connect(); draw(); }), btn("Ayır", "x", () => sheet("Kompüterdən ayrılsın?", [h("p", {}, "Telefondakı qeydlər silinmir, sadəcə sinxron dayanır."), btn("Ayır", null, () => { my.code = ""; my.last = 0; keepMy(); connect(); $("sheet").close(); draw(); }, "dark")]))) : btn("Kompüteri qoş", "smartphone", pairSheet, "dark")),
      installCard(), h("section.card", {}, h("strong", {}, "Görünüş"), h("div.seg", {}, [["system", "Sistem"], ["light", "Açıq"], ["dark", "Tünd"]].map(([v, t]) => h("button", { "aria-pressed": String(my.theme === v), onclick: () => { my.theme = v; keepMy(); paint(); draw(); } }, t)))),
      !N && (ios || (!android && (alone || my.hideInstall))) && h("section.card", {}, h("strong", {}, "Android appı"), h("p", {}, ios ? "Bu, Android telefonlar üçündür. iPhone-da Miyo ana ekrandan işləyir." : "Miyo.apk faylını Android telefonda yüklə və aç."), h("div.wrap", {}, h("a.btn", { href: APK }, ico("download"), "Miyo.apk yüklə"))),
      h("section.card", {}, h("strong", {}, "Nüsxə"), h("p", {}, `Telefonda ${size} qeyd və ${state.events.length} hadisə var.`), h("div.wrap", {}, btn("Nüsxə saxla", "download", () => shareFile(`miyo-nusxe-${dayKey()}.json`, JSON.stringify({ items: state.items, plans: state.plans, events: state.events, snips: state.snips }), "application/json")), btn("Nüsxədən gətir", "upload", restore))),
      h("p.soft.tiny", {}, `Miyo ${VER}, ${N ? `Android ${N.version}` : "telefon"}. © 2026 codekharye-dev, bütün hüquqlar qorunur.`)];
  },
};
const mark = (i) => { const id = i.type === "video" && videoId(i.url); return id ? h("span.mini", {}, h("img", { src: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`, alt: "", loading: "lazy", onerror: (e) => e.target.remove() })) : h("span.kind", {}, ico(KIND[i.type]?.[1] || "file-text")); };
async function shareFile(name, text, type) { const f = new File([text], name, { type }); if (N) return N.file(f, /calendar/.test(type)); try { if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] }); } catch (e) { if (e.name === "AbortError") return; } const u = URL.createObjectURL(f); h("a", { href: u, download: name }).click(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
function restore() { const f = h("input", { type: "file", accept: "application/json,.json", onchange: async () => { try { const d = JSON.parse(await f.files[0].text()); if (!Array.isArray(d.items)) throw 0; change("Nüsxə gətirildi", () => { for (const k of LISTS) for (const x of d[k] || []) { const v = CLEAN[k](x); if (!state[k].some((y) => y.id === v.id)) state[k].push(v); } }); } catch { toast("Bu, Miyo nüsxəsi deyil."); } } }); f.click(); }

// ---- Aşağıdan açılan vərəqlər
function sheet(title, body) { const s = $("sheet"); s.replaceChildren(h("div.sheethead", {}, h("h2", {}, title), ib("Bağla", "x", () => s.close())), ...[body].flat(6).filter(Boolean)); if (!s.open) s.showModal(); s.scrollTop = 0; return s; }
$("sheet").addEventListener("click", (e) => { if (e.target === $("sheet")) $("sheet").close(); });
let onClose = null; $("sheet").addEventListener("close", () => { const f = onClose; onClose = null; f?.(); stopCam(); draw(); });
function itemSheet(id) {
  const i = byId(id); if (!i) return; const again = () => itemSheet(id), set = (k) => (e) => { i[k] = e.target.value.slice(0, 5000); save(); }, close = () => $("sheet").close();
  const pic = h("div.preview"); if (i.type === "file") showFile(i, pic);
  const body = i.type === "note" ? noteBody(i) : null;
  sheet(KIND[i.type]?.[0] || "Qeyd", [h("label.field", {}, "Başlıq", h("input", { value: i.title, placeholder: label(i), onchange: set("title") })), i.type === "file" && pic, i.url && h("a.btn.dark", { href: i.url, target: "_blank", rel: "noreferrer" }, ico(videoId(i.url) ? "play" : "external-link"), `Aç: ${hostOfUrl(i.url)}`), i.links.map((l) => h("a.btn", { href: l.url, target: "_blank", rel: "noreferrer" }, ico("link"), l.title || hostOfUrl(l.url))),
    body, i.type !== "note" && h("label.field", {}, "Qeyd", h("textarea", { rows: 4, value: i.note, placeholder: "Niyə saxladın?", onchange: set("note") })),
    h("div.pair", {}, !/^(note|file)$/.test(i.type) && h("label.field", {}, "Harada", h("select", { value: i.type, onchange: (e) => { i.type = e.target.value; save(); } }, ["inbox", "idea", "video", "pin", "link"].filter((t) => t !== "link" || i.type === "link").map((t) => h("option", { value: t }, KIND[t][0])))),
      h("label.field", {}, "Qovluq", h("select", { value: i.planId || "", onchange: (e) => { if (e.target.value === "+") { const n = prompt("Yeni qovluğun adı"); if (n?.trim()) { const p = newPlan(n.trim().slice(0, 200)); state.plans.unshift(p); i.planId = p.id; } save(); return again(); } i.planId = e.target.value || null; delete i.desk; if (i.planId && i.type === "inbox") i.type = videoId(i.url) ? "video" : "link"; save(); } }, h("option", { value: "" }, "Yoxdur"), state.plans.filter((p) => !p.done || p.id === i.planId).map((p) => h("option", { value: p.id }, p.name)), h("option", { value: "+" }, "Yeni qovluq...")))),
    h("div.wrap", {}, btn(i.done ? "Geri qaytar" : "Bitdi", i.done ? "undo-2" : "check", () => { close(); change(i.done ? "Geri qaytarıldı" : "Bitdi", () => { i.done = !i.done; i.doneAt = i.done ? Date.now() : null; }); }), i.url && (N || navigator.share) && btn("Paylaş", "send", () => share({ title: label(i), url: i.url })), btn("Sil", "trash-2", () => { close(); change("Silindi", () => { state.items = state.items.filter((x) => x.id !== id); }); }, "bad"))]);
}
// Mətndən ibarət sərbəst not telefonda yazılır, qalan metodlar oxunur.
function noteBody(i) {
  const b = fix(i.method, i.body), easy = i.method === "free" && b.blocks.every((x) => x.k === "text");
  return easy ? h("textarea.note", { rows: 12, "aria-label": "Not", placeholder: "Yaz...", value: b.blocks.map((x) => x.v).join("\n\n"), oninput: (e) => { i.body = { blocks: [{ k: "text", v: e.target.value }] }; i.edited = Date.now(); clearTimeout(noteBody.t); noteBody.t = setTimeout(save, 600); onClose = save; } }) : [h("div.reading", {}, toMarkdown(i.method, b).trim() || "Not boşdur."), h("p.soft.tiny", {}, "Bu notu kompüterdə dəyişə bilərsən.")];
}
function newNote() { const i = addItem(state, { type: "note", method: "free", title: "", edited: Date.now(), body: { blocks: [{ k: "text", v: "" }] }, planId: planOf(pick)?.id || null }); save(); itemSheet(i.id); onClose = () => { if (!i.title && !plain("free", fix("free", i.body))) { state.items = state.items.filter((x) => x !== i); save(); } }; document.querySelector(".note")?.focus(); }
async function showFile(i, box) {
  let b = await blobOf(i.store).catch(() => null); const mb = `${(i.size / 1e6).toFixed(1).replace(".", ",")} MB`;
  if (!b) {
    const go = btn(`Kompüterdən gətir, ${mb}`, "download", async () => { if (!link?.state().on) return toast("Kompüterdəki Miyo indi qoşulu deyil."); go.disabled = true; go.lastChild.textContent = "Gətirirəm..."; const x = await link.file(i.id); if (!x) { go.disabled = false; go.lastChild.textContent = "Alınmadı, yenidən yoxla"; return; } await putBlob(i.store, new Blob([x])).catch(() => {}); showFile(i, box); }, "dark"); return box.replaceChildren(go);
  }
  const type = b.type || { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif", heic: "image/heic", pdf: "application/pdf", txt: "text/plain", mp4: "video/mp4", mp3: "audio/mpeg" }[i.name.split(".").pop().toLowerCase()] || "application/octet-stream", f = new File([b], i.name, { type });
  if (isPic(i.name) || type.startsWith("image/")) { const u = URL.createObjectURL(f); box.append(h("img", { src: u, alt: i.name, onload: () => URL.revokeObjectURL(u), onerror: (e) => e.target.remove() })); }
  box.append(btn(`Aç və ya paylaş, ${mb}`, "send", async () => { if (N) return N.file(f); try { if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] }); } catch (e) { if (e.name === "AbortError") return; } const u = URL.createObjectURL(f); h("a", { href: u, download: i.name }).click(); setTimeout(() => URL.revokeObjectURL(u), 60000); }));
}
function eventSheet(e, key) {
  const up = (k, v) => { Object.assign(e, Cal.cleanEvent({ ...e, [k]: v })); save(); }, close = () => $("sheet").close();
  sheet("Hadisə", [h("label.field", {}, "Nə", h("input", { value: e.title, onchange: (x) => up("title", x.target.value) })), h("div.pair", {}, h("label.field", {}, "Gün", h("input", { type: "date", value: e.date, onchange: (x) => up("date", x.target.value) })), h("label.field", {}, "Saat", h("input", { type: "time", value: e.time, onchange: (x) => up("time", x.target.value) }))),
    h("div.pair", {}, h("label.field", {}, "Növ", h("select", { value: e.kind, onchange: (x) => up("kind", x.target.value) }, Object.entries(Cal.KINDS).map(([k, v]) => h("option", { value: k }, v.name)))), h("label.field", {}, "Təkrar", h("select", { value: e.repeat, onchange: (x) => up("repeat", x.target.value) }, [["", "Yoxdur"], ["day", "Hər gün"], ["week", "Hər həftə"], ["month", "Hər ay"], ["year", "Hər il"]].map(([v, t]) => h("option", { value: v }, t))))),
    h("label.field", {}, "Yer", h("input", { value: e.place, onchange: (x) => up("place", x.target.value) })), h("label.field", {}, "Qeyd", h("textarea", { rows: 3, value: e.note, onchange: (x) => up("note", x.target.value) })),
    h("div.wrap", {}, !e.repeat && btn("Bitdi", "check", () => { close(); change("Bitdi", () => { e.done = true; e.doneAt = Date.now(); }); }), e.repeat && btn("Yalnız bu günü burax", "x", () => { close(); change("Bu gün buraxıldı", () => { e.skip = [...e.skip, key]; }); }), btn("Sil", "trash-2", () => { close(); change("Silindi", () => { state.events = state.events.filter((x) => x.id !== e.id); }); }, "bad"))]);
}

// ---- Siyahım
const poster = (i) => h("span.pic", {}, h("b", {}, i.title), i.show.poster && h("img", { src: i.show.poster, alt: "", loading: "lazy", referrerpolicy: "no-referrer", onerror: (e) => e.target.remove() }));
const whereAt = (i) => { const x = i.show, n = Show.next(x), s = Show.status(i); return i.done ? (x.rate ? `${x.rate} / 10` : "Baxmısan") : s === "wait" ? (x.soon ? dayName(x.soon) : "Gözlənilir") : x.kind === "serial" && x.seen ? `${Show.code(n)}${Show.left(x) ? `, qalıb ${Show.left(x)}` : ""}` : [x.year || "", x.kind === "serial" ? "Serial" : "Film"].filter(Boolean).join(", "); };
const saw = (i) => { const at = Show.code(Show.next(i.show)); change(i.show.kind === "serial" ? `${i.title}: ${at || "bölüm"} baxıldı` : `${i.title} baxdıqlarına keçdi`, () => Show.tick(i)); };
const filmCard = (i) => h("article.film", {}, h("button", { onclick: () => filmSheet(i.id), "aria-label": i.title }, poster(i), i.show.kind === "serial" && i.show.seen > 0 && !i.done && i.show.aired > 0 && h("span.meter", {}, h("i", { style: `width:${Math.min(100, (i.show.seen / i.show.aired) * 100)}%` }))), h("strong", {}, i.title), h("small", {}, whereAt(i)), Show.status(i) === "on" && btn("Baxdım", "check", () => saw(i)));
function status(i, to) { const x = i.show; x.drop = to === "drop"; x.fresh = false; if (to === "done") { i.done = true; i.doneAt = i.doneAt || Date.now(); x.on = false; if (x.eps.length) x.seen = x.ended ? Show.total(x) : x.aired; } else { i.done = false; i.doneAt = null; x.on = to === "on"; if (to === "on") x.last = Date.now(); if (to === "want") x.seen = 0; } }
let season = {};
function filmSheet(id) {
  const i = byId(id); if (!i) return; const x = i.show, s = Show.status(i), again = () => { save(); filmSheet(id); }, n = Show.next(x), cur = Math.min(x.eps.length, Math.max(1, season[id] || n?.s || x.eps.length)), before = Show.upTo(x, cur, 0);
  const at = $("sheet").open ? $("sheet").scrollTop : 0;
  sheet(i.title, [h("div.filmtop", {}, poster(i), h("div", {}, h("p.soft", {}, [x.kind === "serial" ? "Serial" : "Film", x.year, x.mins && `${x.mins} dəq`, ...x.genres].filter(Boolean).join(", ")), h("label.field", {}, "Vəziyyət", h("select", { value: s === "wait" ? "on" : s, onchange: (e) => { status(i, e.target.value); again(); } }, [["want", "İzləyəcəyəm"], ["on", "İzləyirəm"], ["done", "Baxmışam"], ["drop", "Yarımçıq qoydum"]].map(([v, t]) => h("option", { value: v }, t)))), h("label.field", {}, "Qiymətin", h("select", { value: String(x.rate), onchange: (e) => { x.rate = +e.target.value; again(); } }, h("option", { value: "0" }, "Yoxdur"), Array.from({ length: 10 }, (_v, k) => h("option", { value: String(10 - k) }, `${10 - k} / 10`)))))),
    !i.done && (x.kind === "film" || n) && btn(x.kind === "serial" ? `${Show.code(n) || "Bölüm"} baxdım` : "Baxdım", "check", () => { Show.tick(i); again(); }, "dark"),
    x.eps.length > 0 && [h("div.chips", {}, x.eps.map((_c, k) => h("button.chip", { "aria-pressed": String(cur === k + 1), onclick: () => { season[id] = k + 1; filmSheet(id); } }, `Sezon ${k + 1}`))), h("div.eps", {}, Array.from({ length: x.eps[cur - 1] }, (_v, k) => { const a = before + k + 1; return h("button", { class: a <= x.seen ? "seen" : a === x.seen + 1 && a <= x.aired ? "nextep" : "", disabled: a > x.aired, "aria-label": `Bölüm ${k + 1}`, onclick: () => { x.seen = a === x.seen ? a - 1 : a; x.last = Date.now(); x.drop = false; i.done = x.ended && x.seen >= Show.total(x); i.doneAt = i.done ? Date.now() : null; x.on = !i.done && x.seen > 0; again(); } }, k + 1); }))],
    x.soon && h("p", {}, `Növbəti bölüm: ${dayName(x.soon)}`), x.about && h("p", {}, x.about), h("div.wrap", {}, h("a.btn", { href: i.url || `https://www.netflix.com/search?q=${encodeURIComponent(i.title)}`, target: "_blank", rel: "noreferrer" }, ico("play"), i.url ? hostOfUrl(i.url) : "Netflix"), btn("Sil", "trash-2", () => { $("sheet").close(); change("Silindi", () => { state.items = state.items.filter((y) => y.id !== id); }); }, "bad"))]);
  $("sheet").scrollTop = at;
}
async function fill(i, q) { const m = await Film.more(i.show.src, q || "").catch(() => null), now = byId(i.id); if (!m || !now) return; if (m.show) { const { eps, aired, soon, back, ended, at } = m.show; Object.assign(now.show, { eps, aired, soon, back, ended, at }); if (now.done) now.show.seen = ended ? Show.total(now.show) : aired; } else if (m.mins) now.show.mins = m.mins; save(); if (!typing() && !$("sheet").open) draw(); }
function addFilm() {
  const out = h("div.found", { "aria-live": "polite" }), input = h("input.add", { placeholder: "Film və ya serialın adı", "aria-label": "Film və ya serialın adı", enterkeyhint: "search", autocapitalize: "words" }); let t, turn = 0;
  const run = async () => {
    const q = input.value.trim(), mine = ++turn; if (q.length < 2) return out.replaceChildren(h("p.soft", {}, "İngiliscə adı ilə daha tez tapılır.")); out.replaceChildren(h("p.soft", {}, "Axtarıram..."));
    const r = await Film.search(q).catch(() => ({ list: [], error: "Axtarış alınmadı." })); if (mine !== turn) return;
    const put = (x, to) => { let i; $("sheet").close(); change(`${x.title} siyahına düşdü`, () => { i = addItem(state, { type: "show", title: x.title, show: Show.clean(x.show) }); if (to !== "want") status(i, to); }); if (i.show.src) fill(i, x.q); };
    out.replaceChildren(...r.list.map((x) => { const had = state.items.some((i) => i.type === "show" && (i.show.src === x.show.src || (Show.fold(i.title) === Show.fold(x.title) && i.show.kind === x.show.kind && i.show.year === x.show.year))); return h("article.hit", {}, poster(x), h("div", {}, h("strong", {}, x.title), h("p.soft", {}, [x.show.kind === "serial" ? "Serial" : "Film", x.show.year, ...x.show.genres.slice(0, 2)].filter(Boolean).join(", ")), had ? h("p", {}, "Siyahındadır") : h("div.wrap", {}, btn("İzləyəcəyəm", null, () => put(x, "want"), "dark"), btn("İzləyirəm", null, () => put(x, "on")), btn("Baxmışam", null, () => put(x, "done"))))); }), r.error || !r.list.length ? h("p.soft", {}, r.error || "Tapılmadı. İngiliscə adını yoxla.") : "");
  };
  input.oninput = () => { clearTimeout(t); t = setTimeout(run, 450); }; sheet("Nə əlavə edirik?", [input, out]); run(); input.focus();
}

// ---- Kompüteri qoşmaq
let cam = null; const stopCam = () => { cam?.getTracks().forEach((t) => t.stop()); cam = null; };
function pairSheet() {
  const code = h("input.add.code", { placeholder: "ABCDE-FGHJK-MNPQR-STVWX", "aria-label": "Qoşulma kodu", autocapitalize: "characters", autocomplete: "off", spellcheck: "false", enterkeyhint: "go", onkeydown: (e) => { if (e.key === "Enter") pairWith(code.value); } }), view = h("div.camera");
  const scan = async () => {
    try { cam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }); } catch { return toast("Kamera icazəsi verilmədi. Kodu əl ilə yaz."); }
    const v = h("video", { playsinline: true, muted: true }), c = h("canvas"), g = c.getContext("2d", { willReadFrequently: true }); v.muted = true; v.srcObject = cam; view.replaceChildren(v); await v.play();
    if (!window.jsQR) await new Promise((ok) => { const s = h("script", { src: "vendor/jsqr.js" }); s.onload = s.onerror = ok; document.head.append(s); });
    const look = () => { if (!cam) return; if (v.videoWidth) { const k = Math.min(1, 640 / v.videoWidth); c.width = v.videoWidth * k; c.height = v.videoHeight * k; g.drawImage(v, 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height), r = window.jsQR?.(d.data, d.width, d.height); if (r && Link.cleanCode(r.data)) return pairWith(r.data); } setTimeout(look, 180); }; look();
  };
  sheet("Kompüteri qoş", [h("ol", {}, h("li", {}, "Kompüterdə Miyo-nu aç, sol menyudan Telefon bölməsinə keç."), h("li", {}, "\"Miyo appını qoş\" bas."), h("li", {}, "Çıxan QR kodu burada oxut və ya kodu yaz.")), view, btn("Kamera ilə oxut", "camera", scan, "dark"), code, h("div.wrap", {}, btn("Qoş", "check", () => pairWith(code.value)), btn("Kopyalanmış kodu yapışdır", "copy", async () => { try { code.value = await readClip(); pairWith(code.value); } catch { code.focus(); } }))]);
}
// QR kod kamera ilə Safari-də açılıbsa, kod ana ekrandakı appa kopyalanır: iPhone-da onların yaddaşı ayrıdır.
function handoff(c) {
  if (android && !alone) return sheet("Kompüteri qoş", [h("p", {}, "Miyo appı telefondadırsa, orada aç. Yoxdursa, əvvəl yüklə, sonra bura qayıt."), h("a.btn.dark", { href: `miyo://qos?k=${c}` }, ico("smartphone"), "Miyo appında aç"), h("a.btn", { href: APK }, ico("download"), "Miyo.apk yüklə"), btn("Appsız, bu brauzerdə qoş", null, () => pairWith(c))]);
  if (alone || !ios) return pairWith(c);
  sheet("Az qaldı", [h("ol", {}, h("li", {}, "Miyo ana ekranda deyilsə: Paylaş düyməsi, \"Add to Home Screen\"."), h("li", {}, "Aşağıdan kodu kopyala."), h("li", {}, "Miyo-nu ana ekrandan aç: Miyo, Kompüteri qoş, Kopyalanmış kodu yapışdır.")), h("p.bigcode", {}, Link.showCode(c)), btn("Kodu kopyala", "copy", async () => { await navigator.clipboard.writeText(Link.showCode(c)); toast("Kopyalandı"); }, "dark"), btn("Elə burada qoş", null, () => pairWith(c))]);
}

// ---- Çəkmək
function drawTop() { $("top").replaceChildren(...(my.code ? [h("button.syncchip", { onclick: () => { tab = "more"; draw(); } }, h("i.lamp", { class: sync.on ? "on" : "" }), sync.on ? "Kompüterlə sinxron" : "Kompüter bağlıdır")] : [])); }
function paint() { document.documentElement.style.colorScheme = my.theme === "system" ? "light dark" : my.theme; const dark = my.theme === "dark" || (my.theme === "system" && matchMedia("(prefers-color-scheme:dark)").matches); N?.call("paint", { bg: dark ? "#1B1824" : "#E8E6EF", dark }); }
matchMedia("(prefers-color-scheme:dark)").addEventListener?.("change", () => paint());
function draw() {
  const a = document.activeElement, was = $("app").contains(a) && a.id, at = was && a.selectionStart, top = scrollY; drawTop();
  $("tabs").replaceChildren(...TABS.map(([id, name, icon]) => h("button", { "aria-current": tab === id ? "page" : null, onclick: () => { tab = id; draw(); scrollTo(0, 0); } }, ico(icon), name)));
  $("app").replaceChildren(...pages[tab]().flat(6).filter(Boolean)); scrollTo(0, top);
  if (was && $(was)) { $(was).focus(); try { $(was).setSelectionRange(at, at); } catch {} }
}
document.addEventListener("visibilitychange", () => { if (document.hidden) { save(); return; } if (!typing() && !$("sheet").open) draw(); if (my.code && !link?.state().on) connect(); else link?.pull(); });
(async () => {
  try { db = await openDb(); } catch { document.body.replaceChildren(h("p", { style: "padding:30px" }, "Bu brauzer yaddaşa icazə vermir. Gizli pəncərədirsə, adi pəncərədə aç.")); return; }
  try { const s = JSON.parse((await kv("state")) || "null"), l = JSON.parse((await kv("log")) || "null"); if (s) state = { ...state, ...Object.fromEntries(LISTS.map((k) => [k, (s[k] || []).map(CLEAN[k])])), settings: { ...state.settings, ...s.settings } }; if (l) log = l; my = { ...my, ...(await kv("my")) }; } catch (e) { console.error(e); }
  if (N) { const r = await N.call("ready"); if (r) Object.assign(N, r); planAlerts(); fetch("android.json", { cache: "no-store" }).then((x) => x.json()).then((x) => { if (x.code > N.code) { fresh = String(x.version); if (!typing()) draw(); } }).catch(() => {}); }
  paint(); draw(); if (N) requestAnimationFrame(() => requestAnimationFrame(() => N.call("shown"))); navigator.storage?.persist?.().catch(() => {});
  const c = Link.cleanCode(location.hash), q = new URLSearchParams(location.search), sent = [q.get("u"), q.get("x"), q.get("t")].filter(Boolean).join(" ");
  if (location.hash || location.search) history.replaceState(null, "", location.pathname);
  if (sent) capture(sent); if (c && c !== my.code) handoff(c); else connect();
  if ("serviceWorker" in navigator) {
    // Köhnə nüsxə açılıbsa, yenisi hazır olan kimi səhifə özü təzələnir.
    const had = !!navigator.serviceWorker.controller; let once = false; navigator.serviceWorker.addEventListener("controllerchange", () => { if (had && !once && !typing() && !$("sheet").open) { once = true; location.reload(); } });
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
