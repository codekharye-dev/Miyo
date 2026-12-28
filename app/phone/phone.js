// Telefonda açılan Miyo. Açar ünvanın # hissəsindədir, ona görə şəbəkəyə ünvanla birlikdə getmir.
const $ = (id) => document.getElementById(id);
let key = location.hash.slice(1), data = null, tab = "box", plan = "", draft = "", todo = "", busy = "";
try { if (key) localStorage.setItem("miyo", key); else key = localStorage.getItem("miyo") || ""; plan = localStorage.getItem("plan") || ""; } catch {}
if (key && !location.hash) history.replaceState(null, "", `#${key}`);
const ios = /iPhone|iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 0;
function h(tag, props = {}, ...kids) {
  const [name, ...cls] = tag.split("."), n = document.createElement(name); if (cls.length) n.className = cls.join(" ");
  for (const [k, v] of Object.entries(props)) if (v === null || v === undefined || v === false) continue; else if (k.startsWith("on")) n[k] = v; else n.setAttribute(k, v === true ? "" : v);
  n.append(...kids.flat(5).filter((x) => x !== null && x !== undefined && x !== false)); return n;
}
const ico = (name) => { const t = document.createElement("template"); t.innerHTML = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`; return t.content.firstChild; };
function toast(t) { $("toast").textContent = t; $("toast").hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { $("toast").hidden = true; }, 3200); }
async function api(path, body) {
  const r = await fetch(path, { method: body === undefined ? "GET" : "POST", headers: { "X-Miyo": key, ...(body !== undefined && { "Content-Type": "application/json" }) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || "Alınmadı."), { code: r.status });
  return j;
}
const act = async (cmd, arg) => { try { data = await api("/api/do", { cmd, arg }); setTimeout(load, 500); draw(); } catch (e) { toast(e.code ? e.message : "Kompüterlə əlaqə yoxdur."); } };
async function load() {
  try { data = await api("/api/state"); draw(); } catch (e) { if (e.code === 403 || !data) lost(e.code === 403); else toast("Kompüterlə əlaqə yoxdur."); }
}
function lost(old) {
  $("tabs").hidden = true;
  $("app").replaceChildren(h("div.gone", {}, h("img", { src: "/miyo.svg", alt: "" }), h("h1", {}, old ? "Bağlantı köhnəlib" : "Kompüter tapılmadı"), h("p.soft", {}, old ? "Kompüterdə Miyo-nun Telefon bölməsindəki QR kodu yenidən oxut." : "Kompüterdə Miyo açıq olmalı, telefon isə eyni Wi-Fi-da qalmalıdır."), h("button.btn.main", { onclick: () => location.reload() }, "Yenidən yoxla")));
}
const CAT = '<svg viewBox="0 0 124 118" aria-hidden="true"><path d="M8 118 L6 8 L42 33 Q62 25 82 33 L118 8 L116 118Z" fill="#8E8A9E"/><path d="M15 23 L34 37 L17 49Z M109 23 L90 37 L107 49Z" fill="#C48FA6"/><circle cx="40" cy="66" r="10" fill="#2A2438"/><circle cx="84" cy="66" r="10" fill="#2A2438"/><circle cx="42" cy="64" r="3.6" fill="#fff"/><circle cx="86" cy="64" r="3.6" fill="#fff"/><path d="M50 81q6 8 12 0q6 8 12 0" fill="none" stroke="#2A2438" stroke-width="3" stroke-linecap="round"/></svg>';
function fed(message) { busy = ""; toast(message); const c = document.querySelector(".carton"); c?.classList.add("fed"); setTimeout(() => c?.classList.remove("fed"), 700); navigator.vibrate?.(15); load(); }
async function put() {
  const t = draft.trim(); if (!t || busy) return;
  busy = "Göndərirəm..."; draw();
  try { const r = await api("/api/text", { text: t, plan }); draft = ""; fed(r.message); } catch (e) { busy = ""; draw(); toast(e.code ? e.message : "Kompüterlə əlaqə yoxdur. Yazdığın burada qalır."); }
}
function up(file, n, all) {
  return new Promise((done, no) => {
    const x = new XMLHttpRequest(); x.open("POST", `/api/file?name=${encodeURIComponent(file.name || "Telefondan")}&plan=${encodeURIComponent(plan)}`); x.setRequestHeader("X-Miyo", key);
    x.upload.onprogress = (e) => { const b = document.querySelector(".bar i"), t = $("prog"); if (b) b.style.width = `${(e.loaded / e.total) * 100}%`; if (t) t.textContent = all > 1 ? `${n} / ${all}: ${file.name}` : file.name; };
    x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText); } catch {} if (x.status === 200) done(j); else no(new Error(j.error || "Alınmadı.")); };
    x.onerror = () => no(new Error("Kompüterlə əlaqə kəsildi.")); x.send(file);
  });
}
$("files").onchange = async (e) => {
  const files = [...e.target.files]; e.target.value = ""; if (!files.length || busy) return;
  busy = "file"; draw();
  try { let r; for (const [n, f] of files.entries()) r = await up(f, n + 1, files.length); fed(files.length > 1 ? `${files.length} fayl kompüterdədir` : r.message); } catch (err) { busy = ""; draw(); toast(err.message); }
};
const TABS = [["box", "Qutu", "package"], ["today", "Bu gün", "list-checks"], ["shows", "Siyahım", "clapperboard"], ["pc", "Kompüterdən", "download"]];
const KIND = { file: "paperclip", video: "video", idea: "lightbulb", pin: "pin" };
const pages = {
  box() {
    const area = h("textarea", { id: "text", placeholder: "Link, fikir və ya \"20 dəq çay\"", "aria-label": "Nə atırsan", oninput: (e) => { draft = e.target.value; } }); area.value = draft;
    const dest = h("select", { "aria-label": "Hara düşsün", onchange: (e) => { plan = e.target.value; try { localStorage.setItem("plan", plan); } catch {} } }, h("option", { value: "" }, "Miyo özü seçsin"), data.plans.map((p) => h("option", { value: p.id }, p.name)));
    if (!data.plans.some((p) => p.id === plan)) plan = ""; dest.value = plan;
    const cat = h("div.cat"); cat.innerHTML = CAT;
    return [h("h1", {}, "Qutuya at"), h("section.carton", {}, cat, area, data.plans.length > 0 && dest,
      busy === "file" ? h("div", { style: "display:grid;gap:7px" }, h("span", { id: "prog" }, "Göndərirəm..."), h("div.bar", {}, h("i"))) : h("div.two", {}, h("button.btn", { onclick: () => $("files").click(), disabled: !!busy }, ico("camera"), "Şəkil, fayl"), h("button.btn.main", { onclick: put, disabled: !!busy }, ico("send"), busy || "Göndər"))),
      h("button.btn.plain", { onclick: () => { tab = "how"; draw(); scrollTo(0, 0); } }, ico("smartphone"), ios ? "Paylaş düyməsinə Miyo əlavə et" : "Ana ekrana qoy")];
  },
  today() {
    const input = h("input.add", { id: "todo", placeholder: "Bu gün nə edəcəksən?", "aria-label": "Bu gün üçün iş", enterkeyhint: "done", oninput: (e) => { todo = e.target.value; } }); input.value = todo;
    return [h("h1", {}, "Bu gün"), data.agenda.length > 0 && h("div.list", {}, data.agenda.map((e) => h("div.row", {}, ico("clock"), h("span.t", {}, [e.t, e.place].filter(Boolean).join(", ")), h("b", {}, e.time || "bu gün")))),
      data.rows.length > 0 && h("div.list", {}, data.rows.map((r) => h("button.row", { role: "checkbox", "aria-checked": String(r.done), onclick: () => { r.done = !r.done; draw(); act("today-tick", r.id); } }, h("span.tick", {}, ico("check")), h("span.t", {}, r.t)))),
      h("form", { onsubmit: (e) => { e.preventDefault(); const v = input.value.trim(); if (v) { input.value = todo = ""; act("today-add", v); } } }, input)];
  },
  shows() {
    const card = (s) => h("div.film", {}, h("div.pic", {}, h("b", {}, s.t), s.poster && h("img", { src: s.poster, alt: "", loading: "lazy", referrerpolicy: "no-referrer", onerror: (e) => e.target.remove() }), s.fresh && h("span", {}, "Yeni bölüm")), h("strong", {}, s.t), h("small", {}, s.sub), s.now && h("button.btn.plain", { onclick: () => act("show-tick", s.id) }, ico("check"), "Baxdım"));
    const on = data.shows.filter((s) => s.now), want = data.shows.filter((s) => !s.now);
    return [h("h1", {}, "Siyahım"), !data.shows.length && h("p", {}, "Siyahın boşdur. Kompüterdə Siyahım bölməsindən film və serial əlavə et."), on.length > 0 && [h("h2", {}, "Davam et"), h("div.films", {}, on.map(card))], want.length > 0 && [h("h2", {}, "İzləyəcəklərim"), h("div.films", {}, want.map(card))]];
  },
  pc() {
    return [h("h1", {}, "Kompüterdən"), h("p.soft", {}, "Miyo-ya son atdıqların. Faylı telefona yükləyə bilərsən."),
      data.recent.length ? h("div.list", {}, data.recent.map((i) => (i.type === "file" ? h("a.row", { href: `/api/file/${i.id}?k=${encodeURIComponent(key)}` }, ico("paperclip"), h("span.t", {}, i.t), ico("download"))
        : i.link ? h("a.row", { href: i.link, target: "_blank", rel: "noreferrer" }, ico(KIND[i.type] || "link"), h("span.t", {}, i.t), ico("external-link")) : h("div.row", {}, ico(KIND[i.type] || "file-text"), h("span.t", {}, i.t))))) : h("p", {}, "Hələ heç nə yoxdur.")];
  },
  how() {
    const code = h("code", {}, `${location.origin}/at/${key}`);
    // Kompüterin adı ilə ünvan IP dəyişəndə də işləyir, amma hər şəbəkədə açılmır. Açılırsa, o yazılır.
    if (data.host) fetch(`http://${data.host}.local:${data.port}/ping`, { signal: AbortSignal.timeout(3000) }).then((r) => r.json()).then((j) => { if (j.miyo) code.textContent = `http://${data.host}.local:${data.port}/at/${key}`; }).catch(() => {});
    return [h("button.btn.plain", { style: "justify-self:start;min-height:44px", onclick: () => { tab = "box"; draw(); } }, "Geri"),
      ios && [h("h1", {}, "Paylaş düyməsinə Miyo"), h("p.soft", {}, "Bir dəfə qurursan, sonra istənilən appda Paylaş, Miyo basırsan."),
        h("ol", {}, h("li", {}, "Shortcuts appını aç, + bas və \"Get Contents of URL\" əlavə et."), h("li", { style: "display:grid;gap:8px" }, "URL yerinə bunu yapışdır:", code), h("li", {}, "Addımı genişləndir: Method POST, Request Body isə Form olsun."), h("li", {}, "Text sahəsi əlavə et: adı text, dəyəri Shortcut Input."), h("li", {}, "File sahəsi əlavə et: adı file, dəyəri Shortcut Input."), h("li", {}, "Məlumat (i) düyməsindən \"Show in Share Sheet\" aç, adını Miyo qoy."))],
      h("h2", {}, "Ana ekrana qoy"), h("p", {}, ios ? "Safari-də Paylaş düyməsini bas, \"Add to Home Screen\" seç. Miyo app kimi açılacaq." : "Brauzerin menyusundan \"Ana ekrana əlavə et\" seç. Miyo app kimi açılacaq."),
      h("p.soft", {}, "Bu ünvan sənin açarındır, başqasına göndərmə. Kompüterdəki Miyo açıq olanda və eyni Wi-Fi-da işləyir.")];
  },
};
function draw() {
  if (!data) return;
  const a = document.activeElement, was = /^(text|todo)$/.test(a?.id) && a.id, at = was && a.selectionStart;
  $("tabs").hidden = false;
  $("tabs").replaceChildren(...TABS.map(([id, name, icon]) => h("button", { "aria-current": tab === id ? "page" : null, onclick: () => { tab = id; draw(); scrollTo(0, 0); load(); } }, ico(icon), name)));
  $("app").replaceChildren(...pages[tab]().flat(5).filter(Boolean));
  if (was && $(was)) { $(was).focus(); $(was).setSelectionRange(at, at); }
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && data && !busy && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) load(); });
if (key) load(); else lost(true);
