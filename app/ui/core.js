// Vəziyyət, köməkçi funksiyalar və dəyişikliklər.
let state, info, gh = null, ghBusy = false;
let view = "home", planOpen = null, itemOpen = null, showDone = false;
const picked = new Set();
const $ = (id) => document.getElementById(id);

// Mətn həmişə mətn kimi əlavə olunur: səhifə başlıqları kod kimi işləyə bilməz.
function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split(".");
  const node = document.createElement(name || "div");
  if (cls.length) node.className = cls.join(" ");
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (k === "class") node.className += ` ${v}`;
    else if (k in node && typeof v !== "string") node[k] = v;
    else if (k === "value") node.value = v;
    else node.setAttribute(k, v);
  }
  node.append(...kids.flat(9).filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}
function ico(name) {
  const t = document.createElement("template");
  t.innerHTML = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
  return t.content.firstChild;
}
const btn = (label, icon, onclick, cls = "") => h("button.btn", { class: cls, type: "button", onclick }, icon && ico(icon), label);
const iconBtn = (label, icon, onclick) => h("button.ib", { type: "button", title: label, "aria-label": label, onclick }, ico(icon));

const HUES = ["#5B5BD6", "#B3324E", "#2F7F73", "#A3622A", "#7A4FA3", "#3E6FA8"];
const hue = (s) => HUES[[...s].reduce((n, c) => n + c.charCodeAt(0), 0) % HUES.length];
function fav(link) {
  const host = hostOf(link.url);
  const node = h("span.fav", { "aria-hidden": "true" }, (host || link.title || "?")[0].toUpperCase());
  node.style.setProperty("--fc", hue(host || link.title || ""));
  const src = link.icon || (host && `https://${host}/favicon.ico`);
  if (src) {
    const img = new Image();
    img.referrerPolicy = "no-referrer";
    img.onload = () => { if (img.naturalWidth > 1) node.replaceChildren(img); };
    img.src = src;
  }
  return node;
}
function thumb(item) {
  const id = videoId(item.url);
  return id && h("img", { src: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`, alt: "", onerror: (e) => e.target.remove() });
}

const DAY = 864e5;
function ago(t) {
  const m = Math.round((Date.now() - new Date(t)) / 6e4);
  if (m < 1) return "indicə";
  if (m < 60) return `${m} dəqiqə əvvəl`;
  if (m < 1440) return `${Math.round(m / 60)} saat əvvəl`;
  if (m < 43200) return `${Math.round(m / 1440)} gün əvvəl`;
  return m < 525600 ? `${Math.round(m / 43200)} ay əvvəl` : `${Math.round(m / 525600)} il əvvəl`;
}
const two = (n) => String(n).padStart(2, "0");
const localStamp = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`;
const stamp = (t) => { const d = new Date(t); return `${two(d.getDate())}.${two(d.getMonth() + 1)}, ${two(d.getHours())}:${two(d.getMinutes())}`; };

const byId = (id) => state.items.find((i) => i.id === id);
const planOf = (id) => state.plans.find((p) => p.id === id);
const inbox = () => state.items.filter((i) => i.type === "inbox" && !i.planId && !i.done);
const ofType = (t) => state.items.filter((i) => i.type === t);
const inPlan = (p) => state.items.filter((i) => i.planId === p.id);
const allLinks = (i) => [{ url: i.url, title: i.linkTitle || i.title, icon: i.icon, main: true }, ...i.links].filter((l) => l.url);
const label = (i) => i.title || (i.type === "note" && nameFrom(i.method, fix(i.method, i.body))) || hostOf(i.url) || "Adsız";

let seenRev = 0;
const persist = () => { clearTimeout(saveTimer); saveTimer = null; return native.save({ items: state.items, plans: state.plans, settings: state.settings, events: state.events, snips: state.snips, rev: seenRev }); };
function commit() { persist(); render(); }

let toastTimer;
function toast(message, undo, action = "Geri al") {
  clearTimeout(toastTimer);
  $("toast").replaceChildren(h("span", {}, message), undo ? h("button", { onclick: () => { $("toast").classList.remove("on"); undo(); } }, action) : "");
  const box = $("toast");
  // Dialoqun üstündə də görünsün.
  if (box.matches(":popover-open")) box.hidePopover();
  box.showPopover();
  box.classList.add("on");
  toastTimer = setTimeout(() => $("toast").classList.remove("on"), undo ? 7000 : 3500);
}
// Hər dəyişiklik geri alına bilir.
function change(message, fn) {
  const before = structuredClone({ items: state.items, plans: state.plans, events: state.events, snips: state.snips });
  fn();
  commit();
  if (message) toast(message, () => { Object.assign(state, before); commit(); });
}

const NAMES = { inbox: "Gələnlər", idea: "İdeyalar", video: "Videolar", pin: "Daimi", link: "Linklər", note: "Notlar", file: "Fayllar", show: "Siyahım" };
function moveTo(ids, type, planId = null) {
  const n = ids.length;
  change(planId ? `${n} şey "${planOf(planId).name}" qovluğuna qoyuldu` : `${n} şey ${NAMES[type]} bölməsinə keçdi`, () => {
    for (const i of ids.map(byId)) {
      delete i.desk;
      if (planId) { i.planId = planId; if (i.type === "inbox") i.type = videoId(i.url) ? "video" : "link"; }
      else if (i.type === "file") i.planId = null;
      else { i.type = type; if (type === "inbox" || type === "pin") i.planId = null; }
    }
    picked.clear();
  });
}
function removeItems(ids) {
  if (ids.includes(itemOpen)) closeDrawer();
  change(`${ids.length} şey silindi`, () => { state.items = state.items.filter((i) => !ids.includes(i.id)); picked.clear(); });
}
const toggleDone = (i) => change(i.done ? "Geri qaytarıldı" : "Bitdi", () => { i.done = !i.done; i.doneAt = i.done ? Date.now() : null; if (i.done) i.remindAt = null; });
const openLinks = (links) => native.open(links.map((l) => l.url));

function go(name, plan = null) { if (noteOpen) leaveNote(); flush(); toolOpen = null; view = name; planOpen = plan; picked.clear(); closeDrawer(); render(); $("main").scrollTop = 0; }

// Yazılan mətn: link varsa link, yoxdursa ideya.
async function capture(raw, extra = {}) {
  const value = raw.trim();
  if (!value) return;
  const url = value.match(/https?:\/\/\S+/i)?.[0] || (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(value) ? `https://${value}` : "");
  const note = url ? value.replace(url, "").replace(value, "").trim() : "";
  let item;
  change("Saxlanıldı", () => {
    item = addItem(state, url
      ? { url, title: "", note, type: videoId(url) ? "video" : "inbox", ...extra }
      : { title: value.split("\n")[0].slice(0, 200), note: value.includes("\n") ? value : "", type: "idea", ...extra });
  });
  hop();
  // Fikirdə vaxt varsa, təqvimə keçirmək təklif olunur, özü keçirilmir.
  const when = !url && !value.includes("\n") && item.type === "idea" && Cal.parse(value);
  if (when?.found) toast(`Saxlanıldı. Təqvimə yazım: ${dayName(when.date)}${when.time ? `, ${when.time}` : ""}?`, () => addEventFrom(item.id, when), "Təqvimə keçir");
  if (url && !item.title) {
    const title = await native.title(url);
    const now = byId(item.id);
    if (now && !now.title && title) { now.title = title; persist(); if (!typing()) render(); }
  }
}
const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) && $("main").contains(document.activeElement) && !!document.activeElement.value;
function hop() { const c = document.querySelector(".cat"); if (c) { c.classList.remove("jump", "sleep"); void c.offsetWidth; c.classList.add("jump"); } }

async function loadGithub(force) {
  if (!state.settings.github || !state.settings.githubUser || ghBusy) return;
  ghBusy = true;
  gh = { ...await native.github(force) };
  ghBusy = false;
  if (!typing()) render();
}
