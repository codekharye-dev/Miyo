// Miyo-nun otağı: ana səhifə, bu günün işləri, həftə, otaq rəngi, geyim və sürüşdürüb yerinə atmaq.
const WEAR = [["", "Geyimsiz", 0, ""],
  ["bant", "Bant", 3, '<path d="M98 20c-9-9-19-7-18 1s10 9 18 3c7 7 18 6 18-3s-10-10-18-1Z" fill="#B3324E"/><circle cx="98" cy="22" r="4.5" fill="#8A2039"/>'],
  ["eynek", "Eynək", 8, '<g fill="#fff" fill-opacity=".22" stroke="#3A2411" stroke-width="3.6"><circle cx="40" cy="66" r="16"/><circle cx="84" cy="66" r="16"/><path d="M56 64q6-5 12 0M24 62l-14-4M100 62l14-4" fill="none"/></g>'],
  ["qulaqliq", "Qulaqlıq", 15, '<path d="M9 66C2 6 38-2 62-2s60 8 53 68" fill="none" stroke="#6A5FD0" stroke-width="7" stroke-linecap="round"/><rect x="0" y="54" width="17" height="32" rx="8" fill="#4F43C0"/><rect x="107" y="54" width="17" height="32" rx="8" fill="#4F43C0"/>'],
  ["papaq", "Papaq", 25, '<path d="M26 36C28 2 44-10 62-10s34 12 36 46Z" fill="#2F7F73"/><rect x="20" y="28" width="84" height="16" rx="8" fill="#F3EDE2"/><circle cx="62" cy="-13" r="9" fill="#F3EDE2"/>'],
  ["tac", "Tac", 50, '<path d="M34 32L28 2l18 13L62-8l16 23L96 2l-6 30Z" fill="#E3B23C" stroke="#A97A17" stroke-width="2.5" stroke-linejoin="round"/><circle cx="62" cy="20" r="4.5" fill="#B3324E"/><circle cx="43" cy="23" r="3" fill="#4F43C0"/><circle cx="81" cy="23" r="3" fill="#4F43C0"/>']];
const ROOMS = [["lavanda", "Lavanda"], ["nane", "Nanə"], ["saftali", "Şaftalı"], ["deniz", "Dəniz"]];
const wearSvg = (id) => WEAR.find(([w]) => w === id)?.[3] || "";
const catSvg = (wear) => `<svg viewBox="0 0 124 118" aria-hidden="true"><path d="M8 118 L6 8 L42 33 Q62 25 82 33 L118 8 L116 118Z" fill="#8E8A9E"/><path d="M15 23 L34 37 L17 49Z M109 23 L90 37 L107 49Z" fill="#C48FA6"/><g class="eyes"><circle cx="40" cy="66" r="10" fill="#2A2438"/><circle cx="84" cy="66" r="10" fill="#2A2438"/><g class="look"><circle cx="42" cy="64" r="3.6" fill="#fff"/><circle cx="86" cy="64" r="3.6" fill="#fff"/></g></g><g class="lids" fill="none" stroke="#2A2438" stroke-width="3.5" stroke-linecap="round"><path d="M31 66q9 7 18 0M75 66q9 7 18 0"/></g><path d="M50 81q6 8 12 0q6 8 12 0" fill="none" stroke="#2A2438" stroke-width="3" stroke-linecap="round"/><path d="M4 74l18 3M4 86l18-2M120 74l-18 3M120 86l-18-2" stroke="#6E6A80" stroke-width="2" stroke-linecap="round"/>${wearSvg(wear)}</svg>`;

// ---- Görülən işlər: qeydlər, plan addımları və bu günün siyahısı
const dayKey = (t = Date.now()) => localStamp(new Date(t)).slice(0, 10);
function doneDays() {
  const days = { ...state.settings.paws }, put = (t) => { if (t) { const k = dayKey(t); days[k] = (days[k] || 0) + 1; } };
  for (const i of [...state.items, ...state.events]) if (i.done) put(i.doneAt);
  for (const p of state.plans) for (const s of p.steps) if (s.done) put(s.doneAt);
  return days;
}
const doneTotal = () => Object.values(doneDays()).reduce((a, b) => a + b, 0);
function streak(days) {
  const d = new Date();
  let n = 0;
  if (!days[dayKey(d)]) d.setDate(d.getDate() - 1);
  while (days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
// Yeni gündə bitənlər gedir, bitməyənlər qalır.
function today() {
  const s = state.settings, key = dayKey();
  if (!Array.isArray(s.today?.rows)) s.today = { date: key, rows: [] };
  if (s.today.date !== key) { s.today = { date: key, rows: s.today.rows.filter((r) => !r.done).map((r) => ({ ...r, late: true })) }; persist(); }
  return s.today.rows;
}
function addToday(t, item = null) {
  const rows = today();
  if (item && rows.some((r) => r.item === item)) return toast("Bu artıq bu günün siyahısındadır");
  rows.push({ id: uid(), t, item, done: false });
  commit();
}
function tickToday(r) {
  r.done = !r.done;
  const i = r.item && byId(r.item), paws = (state.settings.paws ||= {}), k = dayKey();
  if (i) { i.done = r.done; i.doneAt = r.done ? Date.now() : null; if (r.done) i.remindAt = null; }
  else paws[k] = Math.max(0, (paws[k] || 0) + (r.done ? 1 : -1));
  commit();
  if (!r.done) return;
  hop();
  const fresh = WEAR.find(([, , n]) => n && n === doneTotal());
  if (fresh) toast(`Miyo yeni geyim qazandı: ${fresh[1]}. "Otaq və geyim" bölməsində geyindir.`);
  else if (today().every((x) => x.done)) toast("Bu günün hamısı bitdi. Miyo mırıldayır!");
}
function todayCard() {
  const rows = today(), input = h("input", { id: "today-in", placeholder: rows.length ? "Daha biri" : "Bu gün mütləq edəcəyin bir şey", "aria-label": "Bu gün üçün iş" });
  return h("section.today", drops({ today: true }), h("div.row", {}, h("h2.grow", {}, "Bu gün"), rows.length > 0 && h("span.soft.small", {}, `${rows.filter((r) => r.done).length} / ${rows.length}`)),
    rows.map((r) => h("div.todo", { class: r.done ? "done" : "" },
      h("button.paw", { type: "button", role: "checkbox", "aria-checked": String(r.done), "aria-label": r.t, onclick: () => tickToday(r) }, ico("paw-print")),
      r.item && byId(r.item) ? h("button.grow.cut", { onclick: () => openItem(r.item) }, r.t) : h("span.grow", {}, r.t),
      r.late && !r.done && h("span.tag", {}, "əvvəldən qalıb"), iconBtn("Siyahıdan çıxar", "x", () => { state.settings.today.rows = rows.filter((x) => x !== r); commit(); }))),
    h("form", { onsubmit: (e) => { e.preventDefault(); const v = input.value.trim(); if (!v) return; addToday(v.slice(0, 200)); $("today-in")?.focus(); } }, input),
    rows.length < 1 && h("p.soft.small", {}, "Üç şey kifayətdir. Qeydi buraya sürüşdürə də bilərsən."));
}
const WEEK = ["B.e.", "Ç.a.", "Ç.", "C.a.", "C.", "Ş.", "B."];
function weekCard() {
  const days = doneDays(), now = new Date(), first = new Date(now), n = streak(days);
  first.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const soon = soonList(60).filter((x, n, all) => !x.e || all.findIndex((y) => y.e === x.e) === n), marks = Cal.agenda(state.events.filter((e) => !e.done), dayKey(first), 7, base()), week = WEEK.map((name, k) => { const d = new Date(first); d.setDate(first.getDate() + k); return { name, key: dayKey(d), num: d.getDate() }; });
  const sum = week.reduce((a, d) => a + (days[d.key] || 0), 0);
  return h("section.week", {}, h("div.row", {}, h("h2.grow", {}, "Bu həftə"), n > 1 && h("span.tag.hot", {}, ico("flame"), `${n} gün dalbadal`)),
    h("div.days", {}, week.map((d) => { const c = days[d.key] || 0, bells = bellsOn(d.key).length + marks.filter((x) => x.key === d.key).length; return h("button", { type: "button", onclick: () => { calDay = d.key; calMonth = d.key.slice(0, 7); calTab = "month"; go("calendar"); }, class: `${d.key === dayKey() ? "now" : ""} ${c ? "on" : ""}`, title: [c ? `${c} iş bitib` : "", bells ? `təqvimdə ${bells} şey` : ""].filter(Boolean).join(", ") }, h("span", {}, d.name), h("span.stamp", { class: c > 4 ? "l3" : c > 1 ? "l2" : "" }, c ? ico("paw-print") : d.num), h("i", { class: bells ? "bell" : "" })); })),
    h("p.soft.small", {}, sum ? `${sum} iş bitirmisən.` : "Bitirdiyin hər iş üçün Miyo bir iz qoyur."),
    soon.slice(0, 3).map((x) => h("button.soon", { onclick: x.open }, x.e ? h("i.kdot", { class: `k-${x.e.kind}` }) : ico("bell"), h("span.cut.grow", {}, x.title), h("span.soft.small", {}, [leftText(x.key), x.e ? x.e.time : x.time].filter(Boolean).join(", ")))),
    !soon.length && h("button.soon", { onclick: () => go("calendar") }, ico("calendar-days"), "Dərsini və ya imtahanını təqvimə yaz"));
}

// ---- Otaq
const PURR = ["Mırrr...", "Bir az da qaşı.", "Bu gün nəyi bitirəcəyik?", "Qutum rahatdır, təşəkkür edirəm.", "Tabları bağladın? Afərin.", "Su içmisən?"];
let purr = "", purrTimer = null;
function mood() {
  if (purr) return [purr, "happy"];
  const n = inbox().length, left = today().filter((r) => !r.done).length, bells = state.items.filter((i) => i.remindAt && dayKey(i.remindAt) === dayKey()).length;
  if (!state.items.length) return ["Salam, mən Miyo! Linki bura at, niyə lazım olduğunu yaz, mən saxlayım.", ""];
  const big = soonList(8, false).find((x) => x.e && ["exam", "due"].includes(x.e.kind));
  if (big) return [`${big.title}: ${leftText(big.key)}.`, ""];
  if (n >= 5) return [`Qutumda ${n} ayrılmamış şey var. Yerbəyer edək?`, ""];
  if (bells) return [`Bu gün sənə ${bells} şey xatırladacağam.`, ""];
  if (left) return [`Bu gün üçün ${left} iş qalıb.`, ""];
  if (n) return [`${n} şey ayrılmağı gözləyir.`, ""];
  return ["Hər şey yerindədir. Mən bir az mürgüləyim.", "sleep"];
}
function pet(e) {
  purr = PURR[randomInt(PURR.length)];
  const cat = e.currentTarget, box = cat.closest(".catch");
  box.querySelector(".say").textContent = purr;
  cat.classList.remove("sleep"); cat.classList.add("happy");
  for (let k = 0; k < 3; k++) { const x = h("i.heart", { style: `left:${28 + k * 30}px;animation-delay:${k * .13}s` }, ico("heart")); cat.append(x); setTimeout(() => x.remove(), 1500); }
  clearTimeout(purrTimer);
  purrTimer = setTimeout(() => { purr = ""; const c = document.querySelector(".cat"); if (!c) return; const [say, pose] = mood(); c.className = `cat ${pose}`; document.querySelector(".say").textContent = say; }, 2600);
}
const skyOf = (hour) => (hour < 6 || hour >= 20 ? "night" : hour < 9 ? "dawn" : hour < 17 ? "noon" : "dusk");
function pane() {
  const now = new Date(), sky = skyOf(now.getHours()), snow = [11, 0, 1].includes(now.getMonth());
  return h("div.pane", { class: sky, "aria-hidden": "true" }, h("span.orb"), h("span.hill"), snow && Array.from({ length: 9 }, (_x, k) => h("span.flake", { style: `left:${(k * 37) % 96}%;animation-delay:${-k * 1.3}s;animation-duration:${7 + (k % 4)}s` })));
}
function room() {
  const hour = new Date().getHours(), hello = hour < 5 ? "Gecən xeyrə" : hour < 12 ? "Sabahın xeyir" : hour < 18 ? "Günortan xeyir" : "Axşamın xeyir";
  const [say, pose] = mood(), pins = ofType("pin").filter((i) => !i.done);
  const input = h("input", { id: "capture", placeholder: "Link yapışdır və ya fikrini yaz", "aria-label": "Link və ya fikir" });
  const cat = h("button.cat", { type: "button", class: pose, "aria-label": "Miyo-nu tumarla", onclick: pet });
  cat.innerHTML = catSvg(state.settings.wear);
  return h("section.room", {},
    h("div.wall", {}, h("h1", {}, hello),
      h("div.shelf", { "aria-label": "Hər gün girdiklərin" }, state.settings.github && gh?.user && h("button.tile", { onclick: () => go("github") }, fav({ url: gh.user.url, icon: gh.user.avatar, title: gh.user.login }), h("span.cut", {}, "GitHub")),
        pins.map((i) => h("button.tile", { title: i.url || i.title, onclick: () => (i.url ? openLinks([i]) : openItem(i.id)), oncontextmenu: (e) => { e.preventDefault(); openItem(i.id); } }, fav(i), h("span.cut", {}, label(i)))),
        h("button.tile", { title: "Hər gün girdiyin sayt", onclick: () => askText("Daimi sayt əlavə et", "Linki yapışdır", (v) => capture(v, { type: "pin" })) }, h("span.fav.plus", {}, ico("plus")), h("span.cut", {}, "Sayt qoy"))), pane()),
    h("div.catch", {}, cat, h("div.say", { role: "status" }, say),
      h("form", { onsubmit: (e) => { e.preventDefault(); const v = input.value; if (v.trim()) throwIn(input); input.value = ""; capture(v); $("capture")?.focus(); } }, input, h("button.btn", {}, "Qutuya at"))));
}
// Yazılan şey kağız kimi qutuya düşür.
function throwIn(from) {
  const r = from.getBoundingClientRect(), x = h("i.paper", { style: `left:${r.left + r.width / 2}px;top:${r.top - 30}px` });
  document.body.append(x);
  setTimeout(() => x.remove(), 700);
}
addEventListener("mousemove", (e) => {
  const c = document.querySelector(".cat");
  if (!c) return;
  const r = c.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - 66, d = Math.hypot(dx, dy) || 1, k = Math.min(4.5, d / 30);
  c.style.setProperty("--ex", `${(dx / d) * k}px`); c.style.setProperty("--ey", `${(dy / d) * k}px`);
}, { passive: true });

function wardrobe() {
  const s = state.settings, have = doneTotal(), next = WEAR.find(([, , n]) => n > have);
  const set = (k, v) => { s[k] = v; commit(); wardrobe(); document.querySelector(`#modal [data-${k}="${v}"]`)?.focus(); };
  modal("", h("div.row", { style: "margin-bottom:18px" }, h("h1.grow", {}, "Otaq və geyim"), iconBtn("Bağla", "x", () => $("modal").close())),
    h("h2", {}, "Otağın rəngi"), h("div.swatches", {}, ROOMS.map(([id, n]) => h("button", { type: "button", "data-room": id, "aria-pressed": String((s.room || "lavanda") === id), onclick: () => set("room", id) }, h("i"), n))),
    h("h2", {}, "Miyo nə geyinsin?"), h("p.soft", { style: "margin:3px 0 12px" }, next ? `${have} iş bitirmisən. ${next[1]} üçün ${next[2] - have} iş qalıb.` : "Bütün geyimlər səndədir."),
    h("div.wears", {}, WEAR.map(([id, n, need]) => { const b = h("button", { type: "button", "data-wear": id, disabled: need > have, "aria-pressed": String((s.wear || "") === id), onclick: () => set("wear", id) }, h("span.face"), h("strong", {}, n), need > have && h("span.soft.small", {}, `${need} iş`)); b.firstChild.innerHTML = catSvg(id); return b; })));
}

// ---- Sürüşdürüb yerinə atmaq
const DROP = { inbox: "inbox", ideas: "idea", videos: "video" };
let dragId = null;
const drags = (i) => ({ draggable: true, ondragstart: (e) => { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; dragId = i.id; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", label(i)); document.body.classList.add("moving"); }, ondragend: () => { dragId = null; document.body.classList.remove("moving"); } });
const drops = (to) => ({
  ondragover: (e) => { if (dragId) { e.preventDefault(); e.stopPropagation(); e.currentTarget.classList.add("aim"); } },
  ondragleave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.classList.remove("aim"); },
  ondrop: (e) => {
    const i = dragId && byId(dragId);
    if (!i) return;
    e.preventDefault(); e.stopPropagation(); e.currentTarget.classList.remove("aim");
    dragId = null; document.body.classList.remove("moving");
    if (to.today) return addToday(label(i), i.id);
    if (to.type && i.type === "note") return toast("Notu plana və ya bu günə ata bilərsən");
    if (to.planId ? i.planId === to.planId : i.type === to.type && !i.planId) return;
    moveTo([i.id], to.type || i.type, to.planId || null);
  },
});
function choosePlan(ids) {
  const open = state.plans.filter((p) => !p.done), put = (id) => { $("modal").close(); moveTo(ids, null, id); };
  if (!open.length) return askPlan((id) => moveTo(ids, null, id));
  modal("", h("h2", { style: "margin-bottom:14px" }, "Hansı plana?"), h("div.choose", {}, open.map((p) => h("button", { type: "button", style: `--pc:${hue(p.name)}`, onclick: () => put(p.id) }, p.name)), h("button", { type: "button", onclick: () => askPlan((id) => moveTo(ids, null, id)) }, "Yeni plan")));
}
