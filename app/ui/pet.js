// Ekrandakı Miyo. Sol klik: qutusunu uzadır. İki klik: app açılır. Sağ klik: menyu. Tutub çəkmək: yerini dəyişir.
const $ = (id) => document.getElementById(id), body = document.body, cat = $("cat");
let isOpen = false, wear = null, planId = "", pressed = null, dragged = false, clickTimer = null, mode = "sit", info = {}, tab = "box";
const put = (tag, props, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.flat().filter(Boolean)); return n; };
const ico = (name) => { const t = document.createElement("template"); t.innerHTML = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`; return t.content.firstChild; };
// Gövdə başla eyni endədir, qutunu kəmər kimi geyinib. Baş 124x118-lik əsas şəkildəki kimidir, 30,34 qədər sürüşdürülüb.
const draw = (w) => `<svg viewBox="0 0 184 211" aria-hidden="true"><g class="all">
<path d="M150 168q26-4 22-34q-2-13 7-16" fill="none" stroke="#7D798E" stroke-width="13" stroke-linecap="round"/>
<g class="foot"><rect x="56" y="182" width="32" height="26" rx="12" fill="#7D798E"/></g><g class="foot b"><rect x="96" y="182" width="32" height="26" rx="12" fill="#7D798E"/></g>
<g class="cat"><g transform="translate(30 34)"><path d="M8 118 L6 8 L42 33 Q62 25 82 33 L118 8 L116 118 Q118 160 92 160 L32 160 Q6 160 8 118Z" fill="#8E8A9E"/><path d="M15 23 L34 37 L17 49Z M109 23 L90 37 L107 49Z" fill="#C48FA6"/><ellipse cx="62" cy="128" rx="34" ry="30" fill="#A5A1B4"/>
<g class="eyes" style="transform-origin:62px 66px"><circle cx="40" cy="66" r="10" fill="#2A2438"/><circle cx="84" cy="66" r="10" fill="#2A2438"/><g class="look"><circle cx="42" cy="64" r="3.6" fill="#fff"/><circle cx="86" cy="64" r="3.6" fill="#fff"/></g></g>
<g class="lids" fill="none" stroke="#2A2438" stroke-width="3.5" stroke-linecap="round"><path d="M31 66q9 7 18 0M75 66q9 7 18 0"/></g>
<path class="smile" d="M50 81q6 8 12 0q6 8 12 0" fill="none" stroke="#2A2438" stroke-width="3" stroke-linecap="round"/><ellipse class="wow" cx="62" cy="85" rx="5" ry="6" fill="#2A2438"/>
<path d="M4 74l18 3M4 86l18-2M120 74l-18 3M120 86l-18-2" stroke="#6E6A80" stroke-width="2" stroke-linecap="round"/>${w}</g></g>
<g class="boxed"><path d="M36 150h112v36q0 7-7 7H43q-7 0-7-7Z" fill="#C9955C"/><path d="M83 150h18v43H83Z" fill="#D9AC78"/><path d="M34 141h116v11H34Z" fill="#B37F48" class="rim"/><path d="M34 141l-15 17 9 5 13-15ZM150 141l15 17-9 5-13-15Z" fill="#B37F48"/>
<g class="inside"><path d="M36 152L48 126h88l12 26Z" fill="#B37F48"/><path d="M44 150l9-20h78l9 20Z" fill="#5E3E20"/><path d="M36 150h112v6H36Z" fill="#C9955C"/><path d="M48 126l-24-7-9 14 21 19ZM136 126l24-7 9 14-21 19Z" fill="#D9AC78"/></g>
<g class="paws" fill="#A5A1B4"><rect x="50" y="131" width="24" height="21" rx="10"/><rect x="110" y="131" width="24" height="21" rx="10"/></g>
<g class="reach"><path d="M38 128Q16 142 30 166M146 128Q168 142 154 166" fill="none" stroke="#8E8A9E" stroke-width="15" stroke-linecap="round"/><circle cx="33" cy="168" r="11" fill="#A5A1B4"/><circle cx="151" cy="168" r="11" fill="#A5A1B4"/></g></g></g></svg>`;
function pose() {
  cat.className = [isOpen ? "open" : "", mode, ["happy", "eat", "beat"].filter((c) => cat.classList.contains(c)).join(" ")].join(" ");
  document.querySelector(".zz")?.remove();
  if (mode === "sleep" && !isOpen) { const z = document.createElement("span"); z.className = "zz"; z.textContent = "z"; cat.append(z); }
}
pet.onLook((s) => {
  if (wear !== s.wear) { wear = s.wear; cat.querySelector("svg")?.remove(); cat.insertAdjacentHTML("afterbegin", draw(wearSvg(wear))); }
  body.classList.toggle("top", s.edge === "top"); mode = s.mode; info = s;
  body.style.setProperty("--z", s.zoom);
  const was = isOpen; isOpen = s.open; planId = s.planId;
  $("panel").hidden = !isOpen; if (isOpen) $("bubble").hidden = true;
  if (document.activeElement !== $("to")) { $("to").replaceChildren(new Option("Miyo özü seçsin", ""), ...s.plans.map((p) => new Option(p.name, p.id))); $("to").value = s.plans.some((p) => p.id === planId) ? planId : ""; }
  if (isOpen && !was) { $("in").value = ""; undoable(false); $("q").textContent = "Qutuma nə qoyum?"; turn("box"); } else if (isOpen && tab !== "box") page();
  if (!isOpen) body.style.setProperty("--shift", "0px");
  tock(); pose();
});

// ---- Qutunun bölmələri
const TABS = [["box", "Qutu", "package"], ["today", "Bu gün", "list-checks"], ["recent", "Son", "history"], ["focus", "Fokus", "timer"], ["shot", "Şəkil", "camera"], ["snips", "Mətnlər", "quote"]];
$("tabs").append(...TABS.map(([id, name, icon]) => { const b = put("button", { type: "button", onclick: () => (id === "shot" ? pet.shot() : id === "snips" ? pet.snips() : turn(id)) }, ico(icon), name); if (id !== "shot" && id !== "snips") { b.setAttribute("role", "tab"); b.dataset.tab = id; } else b.title = id === "shot" ? "Ekran şəkli çək" : "Hazır mətnlər"; return b; }));
function turn(id) {
  tab = id;
  document.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === id)));
  $("ask").hidden = id !== "box"; $("page").hidden = id === "box";
  if (id === "box") { hint(); copied(); setTimeout(() => $("in").focus(), 60); } else { $("page").replaceChildren(); page(); setTimeout(() => $("page").querySelector("input")?.focus(), 60); }
}
const small = (label, icon, onclick) => { const b = put("button", { type: "button", className: "ib", title: label, onclick }, ico(icon)); b.setAttribute("aria-label", label); return b; };
const pill = (text, onclick, go) => put("button", { type: "button", className: go ? "pill go" : "pill", onclick }, text);
const KIND = { file: "paperclip", video: "video", idea: "lightbulb", pin: "pin" };
function page() {
  const box = $("page");
  if (tab === "today") {
    const old = box.querySelector("input"), at = box.scrollTop, input = old || put("input", { placeholder: "Bu gün nə edəcəksən?", onkeydown: (e) => { if (e.key === "Enter" && input.value.trim()) { pet.run("today-add", input.value); input.value = ""; } } });
    input.setAttribute("aria-label", "Bu gün üçün iş");
    const typing = document.activeElement === old, was = document.activeElement?.dataset?.row;
    box.replaceChildren(...info.agenda.map((e) => put("div", { className: "line" }, ico("clock"), put("span", { className: "t" }, e.t), put("b", {}, e.time || "bu gün"))),
      ...info.rows.map((r) => { const b = put("button", { type: "button", className: "tick", onclick: () => { if (!r.done) love(); pet.run("today-tick", r.id); } }, ico("check")); b.setAttribute("role", "checkbox"); b.setAttribute("aria-checked", String(r.done)); b.setAttribute("aria-label", r.t); b.dataset.row = r.id; return put("div", { className: r.done ? "line off" : "line" }, b, put("span", { className: "t", title: r.t }, r.t)); }), input);
    box.scrollTop = at; if (typing) input.focus(); else if (was) box.querySelector(`[data-row="${was}"]`)?.focus();
  }
  if (tab === "recent") box.replaceChildren(...(info.recent.length ? info.recent.map((i) => {
    const row = put("div", { className: "line" }, ico(KIND[i.type] || "link"), put("button", { type: "button", className: "t", title: i.t, onclick: () => pet.use(i.id) }, i.t || "Adsız"));
    // Fayl qutudan birbaşa başqa proqrama sürüşdürülür.
    if (i.type === "file") { row.draggable = true; row.title = "Başqa proqrama sürüşdür"; row.ondragstart = (e) => { e.preventDefault(); leaving = true; pet.out(i.id); setTimeout(() => { leaving = false; }, 1500); }; }
    else row.append(small("Kopyala", "copy", (e) => { pet.copy(i.id); e.currentTarget.replaceChildren(ico("check")); }));
    return row;
  }) : [put("p", { className: "none" }, "Hələ heç nə atmamısan.")]));
  if (tab === "focus") {
    const f = info.focus, waits = info.timers.map((t) => put("div", { className: "line" }, ico("bell"), put("span", { className: "t", title: t.t }, t.t), Object.assign(put("b", {}, left(t.at - Date.now())), { at: t.at }), small("Ləğv et", "x", () => pet.run("timer-off", t.id))));
    box.replaceChildren(...(f.total ? [put("div", { className: "big", id: "bigclock" }, focusText()), put("p", { className: "note" }, f.rest ? "Fasilədəsən" : f.plan || "Fokusdasan"), put("div", { className: "mid" }, pill(f.end ? "Saxla" : "Davam et", () => pet.run("focus-pause"), true), pill("Dayandır", () => pet.run("focus-stop")))]
      : [put("p", { className: "note" }, "Neçə dəqiqə işləyək?"), put("div", { className: "mid" }, ...[10, 25, 50].map((n) => pill(`${n} dəq`, () => { pet.run("focus", n); pet.close(); }, n === 25)), pill("5 dəq fasilə", () => { pet.run("rest", 5); pet.close(); }))]), ...waits);
  }
}
const left = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), z = (n) => String(n).padStart(2, "0"); return h ? `${h}:${z(Math.floor(s / 60) % 60)}:${z(s % 60)}` : `${z(Math.floor(s / 60))}:${z(s % 60)}`; };
const focusText = () => left(info.focus.end ? info.focus.end - Date.now() : info.focus.left);
// Fokus gedəndə vaxt qutunun üstündə yazılır.
let ticking = null;
function tock() {
  const run = info.focus?.total > 0, c = $("clock");
  if (run) { if (!c) cat.append(put("span", { id: "clock" })); $("clock").textContent = focusText(); if ($("bigclock")) $("bigclock").textContent = focusText(); } else c?.remove();
  document.querySelectorAll("#page b").forEach((b) => { if (b.at) b.textContent = left(b.at - Date.now()); });
  const need = run || (isOpen && info.timers?.length > 0);
  if (need && !ticking) ticking = setInterval(tock, 500); if (!need && ticking) { clearInterval(ticking); ticking = null; }
}
// Yazdıqca hara düşəcəyi görünür.
function hint() {
  const v = $("in").value.trim(), t = v && Cal.timer(v), e = v && !t && !planId && !/^https?:/i.test(v) && Cal.parse(v);
  $("hint").textContent = t ? `${t.min < 60 ? `${t.min} dəqiqə` : `${String(t.min / 60).replace(".", ",")} saat`} sonra deyəcəm: ${t.title}` : e?.found ? `Təqvimə: ${Number(e.date.slice(8))} ${Cal.MONTHS[+e.date.slice(5, 7) - 1]}${e.time ? `, ${e.time}` : ""}, ${e.title}` : v ? "" : "Məsələn: 20 dəq çay, sabah 14:00 lab";
}
$("in").oninput = hint;
async function copied() {
  $("clip").hidden = true;
  const c = await pet.clip().catch(() => null);
  if (!c || !isOpen) return;
  $("clip").replaceChildren(ico(c.kind === "image" ? "camera" : /^https?:/i.test(c.text) ? "link" : "file-text"), put("span", {}, c.kind === "image" ? "Kopyaladığın şəkli qutuya sal" : `Qutuya sal: ${c.text.replace(/^https?:\/\/(www\.)?/i, "")}`));
  $("clip").hidden = false;
}
$("clip").onclick = () => { $("clip").hidden = true; keep(pet.keepClip()); };
const undoable = (on) => { $("undo").hidden = !on; };
$("undo").onclick = async () => { undoable(false); clearTimeout(keep.t); $("in").value = await pet.undo(); $("q").textContent = "Geri götürdüm."; hint(); $("in").focus(); };
pet.onShift((n) => body.style.setProperty("--shift", `${n}px`));
pet.onMode((s) => { mode = s.mode; if (mode === "walk") { cat.style.setProperty("--ex", `${s.dir * 4}px`); cat.style.setProperty("--ey", "0px"); } pose(); });
pet.onSay((t, buttons = []) => {
  $("said").textContent = t; $("bubble").hidden = !t || isOpen; if (!t) body.style.setProperty("--shift", "0px");
  $("acts").replaceChildren(...(t ? buttons.map((b, n) => pill(b.text, () => { pet.hush(); pet.run(b.cmd, b.arg); }, !n)) : []), ...(t && buttons.length ? [pill("Oldu", () => pet.hush())] : []));
});
pet.onLand(() => { cat.querySelector("svg").animate([{ transform: "scale(1.1,.86)" }, { transform: "scale(.97,1.04)" }, { transform: "none" }], { duration: 260 }); });
$("to").onchange = (e) => { planId = e.target.value; pet.plan(planId); hint(); $("in").focus(); };

function eat() {
  const p = document.createElement("i"); p.className = "drop"; cat.append(p); setTimeout(() => p.remove(), 560);
  cat.classList.add("happy"); setTimeout(() => cat.classList.add("eat"), 380); setTimeout(() => cat.classList.remove("eat"), 900); setTimeout(() => cat.classList.remove("happy"), 1900);
}
let busy = false;
async function keep(job) {
  if (busy) return;
  if (tab !== "box") turn("box");
  busy = true; $("q").textContent = "Qoyuram...";
  const r = await job.catch(() => ({ error: "Saxlamaq alınmadı." }));
  busy = false;
  if (r.error) { $("q").textContent = r.error; return; }
  eat(); $("q").textContent = r.message; $("in").value = ""; undoable(r.undo); hint();
  clearTimeout(keep.t); keep.t = setTimeout(() => { if (isOpen && !$("in").value) pet.close(); }, 4000);
}
// Fayl, şəkil, link və mətn eyni yerdən keçir.
function take(data) {
  const files = [...(data?.files || [])];
  if (files.length) return keep(pet.keepFiles(files));
  const text = (data?.getData("text/uri-list") || "").split("\n").find((l) => /^https?:/i.test(l)) || data?.getData("text/plain") || "";
  if (text.trim()) return keep(pet.keepText(text));
  $("q").textContent = "Kopyalanmış heç nə yoxdur.";
}
addEventListener("paste", (e) => { if (e.target.closest?.("#page")) return; e.preventDefault(); if (isOpen) take(e.clipboardData); });
$("ask").onsubmit = (e) => { e.preventDefault(); const v = $("in").value.trim(); if (v) keep(pet.keepText(v)); };
addEventListener("keydown", (e) => { if (e.key === "Escape") pet.close(); if (e.key === "Enter" && !isOpen) pet.toggle(); clearTimeout(keep.t); });

cat.addEventListener("pointerdown", (e) => { if (e.button !== 0) return; pressed = [e.screenX, e.screenY]; dragged = false; cat.setPointerCapture(e.pointerId); });
cat.addEventListener("pointermove", (e) => {
  if (!pressed) { stroke(e.clientX); const r = cat.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height * 0.46, d = Math.hypot(dx, dy) || 1, k = Math.min(4.5, d / 14); cat.style.setProperty("--ex", `${(dx / d) * k}px`); cat.style.setProperty("--ey", `${(dy / d) * k}px`); return; }
  if (!dragged && Math.hypot(e.screenX - pressed[0], e.screenY - pressed[1]) > 6) { dragged = true; if (isOpen) pet.close(); pet.grab(...pressed); }
});
// Üstündə sağa-sola gəzdirəndə tumarlanır, siçan çarxı ölçüsünü dəyişir.
let rub = { x: 0, dir: 0, n: 0, at: 0 };
function love() { cat.classList.add("happy"); cat.insertAdjacentHTML("beforeend", '<svg class="heart" viewBox="0 0 24 24"><path d="M12 21S3 15 3 8.500A5 5 0 0 1 12 6a5 5 0 0 1 9 2.500C21 15 12 21 12 21Z"/></svg>'.repeat(2)); setTimeout(() => { cat.classList.remove("happy"); cat.querySelectorAll(".heart").forEach((h) => h.remove()); }, 1500); }
function stroke(x) {
  const d = Math.sign(x - rub.x), now = Date.now();
  if (Math.abs(x - rub.x) < 4) return;
  if (now - rub.at > 700) rub.n = 0;
  if (d !== rub.dir) rub.n++;
  rub = { x, dir: d, n: rub.n, at: now };
  if (rub.n > 5 && !cat.classList.contains("happy")) { rub.n = 0; love(); }
}
let wheeled = 0;
cat.addEventListener("wheel", (e) => { e.preventDefault(); if (isOpen || Date.now() - wheeled < 350) return; wheeled = Date.now(); pet.size(e.deltaY < 0); }, { passive: false });
const release = () => { if (pressed && dragged) pet.drop(); else if (pressed) { clearTimeout(clickTimer); clickTimer = setTimeout(() => pet.toggle(), 230); } pressed = null; };
cat.addEventListener("pointerup", release);
cat.addEventListener("pointercancel", () => { if (dragged) pet.drop(); pressed = null; });
cat.addEventListener("dblclick", () => { clearTimeout(clickTimer); pet.show(); });
addEventListener("contextmenu", (e) => { e.preventDefault(); if (!/^(INPUT|SELECT)$/.test(e.target.tagName)) pet.menu(); });
// Fayl üstünə gətiriləndə qutunu özü açır.
let leaving = false;
addEventListener("dragover", (e) => { if (leaving) return; e.preventDefault(); body.classList.add("over"); if (!isOpen) pet.open(); });
addEventListener("dragleave", (e) => { if (!e.relatedTarget) body.classList.remove("over"); });
addEventListener("drop", (e) => { e.preventDefault(); if (leaving) return; body.classList.remove("over"); if (!isOpen) pet.open(); take(e.dataTransfer); });
// Dayananda prosessoru yormasın: göz qırpma və nəfəs daim yox, arabir oynayır.
setInterval(() => { cat.classList.add("beat"); setTimeout(() => cat.classList.remove("beat"), mode === "sleep" ? 2700 : 320); }, 4600);
pet.ready();
