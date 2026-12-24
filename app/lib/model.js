// Məlumat modeli: həm əsas proses, həm də pəncərə istifadə edir.
const isWeb = (url) => /^https?:\/\//i.test(url || "");
const uid = () => globalThis.crypto.randomUUID();
const text = (v, max = 5000) => (typeof v === "string" ? v.slice(0, max) : "");

function videoId(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^(www|m|music)\./, "");
    const id = host === "youtu.be" ? u.pathname.slice(1)
      : host === "youtube.com" ? u.searchParams.get("v") || u.pathname.match(/^\/(?:shorts|live)\/([\w-]+)/)?.[1] : "";
    return /^[\w-]{11}$/.test(id || "") ? id : "";
  } catch { return ""; }
}
const hostOf = (url) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } };

// type: inbox | idea | video | pin | link | note. planId varsa, qeyd həmin planın qutusundadır.
const TYPES = ["inbox", "idea", "video", "pin", "link", "note"];
const isFile = (name) => /^[\w-]{1,80}\.(png|jpg|webp|webm)$/.test(name || "");

// Notun məzmunu metoddan asılıdır, ona görə burada yalnız forması və ölçüsü məhdudlaşdırılır.
function cleanBody(v, depth = 0) {
  if (typeof v === "string") return v.slice(0, 50000);
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  if (typeof v === "boolean") return v;
  if (!v || typeof v !== "object" || depth > 40) return null;
  if (Array.isArray(v)) return v.slice(0, 20000).map((x) => cleanBody(x, depth + 1));
  return Object.fromEntries(Object.entries(v).filter(([k]) => k !== "__proto__" && k.length < 40).map(([k, x]) => [k, k === "file" ? (isFile(x) ? x : "") : cleanBody(x, depth + 1)]));
}
// Notun içində istifadə olunan şəkil və səs faylları.
function filesIn(v, out = new Set()) {
  if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) { if (k === "file" && isFile(x)) out.add(x); else filesIn(x, out); }
  return out;
}
const newItem = (d) => ({
  id: uid(), url: "", title: "", linkTitle: "", note: "", icon: "", type: "inbox", planId: null, links: [],
  done: false, remindAt: null, created: Date.now(), ...d,
});
const newPlan = (name) => ({ id: uid(), name, goal: "", steps: [], focus: 0, done: false, created: Date.now() });

const cleanLink = (l) => ({ url: isWeb(l?.url) ? l.url : "", title: text(l?.title, 500), icon: /^https:\/\//.test(l?.icon || "") ? text(l.icon, 1000) : "" });

function cleanItem(d) {
  return newItem({
    ...cleanLink(d), linkTitle: text(d.linkTitle, 500), note: text(d.note), id: text(d.id, 60) || uid(),
    type: TYPES.includes(d.type) ? d.type : "inbox",
    planId: text(d.planId, 60) || null,
    links: Array.isArray(d.links) ? d.links.map(cleanLink).filter((l) => l.url) : [],
    done: d.done === true,
    remindAt: Number.isFinite(d.remindAt) ? d.remindAt : null,
    created: Number.isFinite(d.created) ? d.created : Date.now(),
    ...(d.done === true && Number.isFinite(d.doneAt) && { doneAt: d.doneAt }),
    ...(d.type === "note" && { method: text(d.method, 20) || "free", body: cleanBody(d.body) || {}, edited: Number.isFinite(d.edited) ? d.edited : Date.now() }),
  });
}
function cleanPlan(p) {
  return {
    ...newPlan(text(p.name, 200) || "Adsız plan"), id: text(p.id, 60) || uid(), goal: text(p.goal), done: p.done === true,
    steps: Array.isArray(p.steps) ? p.steps.map((s) => ({ id: text(s.id, 60) || uid(), text: text(s.text, 500), done: s.done === true, ...(s.done === true && Number.isFinite(s.doneAt) && { doneAt: s.doneAt }) })) : [],
    focus: Number.isFinite(p.focus) ? p.focus : 0,
    created: Number.isFinite(p.created) ? p.created : Date.now(),
  };
}

// v0.1 faylı sadə siyahı idi: qruplar plana, "watch" videoya, "pinned" daimiyə çevrilir.
function migrate(list) {
  const plans = new Map();
  const items = list.map((i) => {
    if (i.group && !plans.has(i.group)) plans.set(i.group, newPlan(i.group));
    const type = { watch: "video", pinned: "pin", plan: i.group ? "link" : "idea" }[i.type] || i.type;
    return cleanItem({ ...i, type, planId: i.group ? plans.get(i.group).id : null });
  });
  return { items, plans: [...plans.values()] };
}

// Eyni link təkrar saxlanılanda ikinci nüsxə yaranmır, köhnəsi yenilənir.
function addItem(state, data) {
  const old = data.url && data.type !== "note" && state.items.find((i) => i.url === data.url && i.type !== "note");
  if (!old) { const item = newItem(data); state.items.unshift(item); return item; }
  if (data.type === "inbox" && !data.planId) delete data.type;
  const { note, links, ...rest } = data;
  for (const [k, v] of Object.entries(rest)) if (v) old[k] = v;
  if (note && !old.note.includes(note)) old.note = old.note ? `${old.note}\n${note}` : note;
  for (const l of links || []) if (!old.links.some((x) => x.url === l.url)) old.links.push(l);
  old.done = false;
  return old;
}

// Səhifədə seçilmiş mətn mənbə linki ilə birlikdə sərbəst nota çevrilir.
function addQuote(state, d) {
  const { url, title, icon } = cleanLink(d), quote = text(d.quote, 20000).trim();
  if (!quote) return 0;
  addItem(state, { type: "note", method: "free", url, icon, linkTitle: title, title: title || quote.slice(0, 80), edited: Date.now(), body: { blocks: [{ k: "text", v: quote }] } });
  return 1;
}

// Brauzerdən gələn tabları seçilmiş yerə qoyur. Bir ideyaya bir neçə tab bağlana bilər.
function addTabs(state, { items, dest, note }) {
  const tabs = (Array.isArray(items) ? items : []).map(cleanLink).filter((t) => t.url);
  const memo = text(note).trim();
  if (!tabs.length) return 0;
  if (dest?.type === "idea") {
    const [first, ...rest] = tabs;
    addItem(state, { ...first, type: "idea", title: memo.split("\n")[0].slice(0, 120) || first.title, linkTitle: first.title, note: memo.includes("\n") || memo.length > 120 ? memo : "", links: rest });
    return tabs.length;
  }
  let planId = state.plans.find((p) => p.id === dest?.planId)?.id || null;
  if (dest?.newPlan) {
    const plan = newPlan(text(dest.newPlan, 200));
    state.plans.unshift(plan);
    planId = plan.id;
  }
  for (const t of [...tabs].reverse()) {
    const type = planId ? (videoId(t.url) ? "video" : "link") : ["video", "pin"].includes(dest?.type) ? dest.type : "inbox";
    addItem(state, { ...t, type, planId, note: memo });
  }
  return tabs.length;
}

if (typeof module !== "undefined") module.exports = { isWeb, videoId, text, cleanLink, cleanItem, cleanPlan, migrate, addItem, addTabs, addQuote, cleanBody, filesIn, isFile, uid };
