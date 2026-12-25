// Claude qoşması üçün əməliyyatlar. Yalnız oxumaq, əlavə etmək və bitdi işarəsi var; heç nə silinmir.
const { addItem, videoId, isWeb, text, cleanItem, uid } = require("./model.js");
const Cal = require("./calendar.js");
const { BLANK, fix, toMarkdown, plain, nameFrom } = require("./notes.js");

const list = (x, max = 300) => (Array.isArray(x) ? x.slice(0, max) : []);
const line = (x) => text(x, 2000).trim();
const need = (ok, message) => { if (!ok) throw new Error(message); };
const cards = (x) => list(x).map((c) => ({ q: line(c?.q), a: text(c?.a, 5000).trim() })).filter((c) => c.q || c.a);
const tasks = (x) => list(x).map(line).filter(Boolean).map((t) => ({ t, done: false }));
const label = (i) => i.title || (i.type === "note" ? nameFrom(i.method, fix(i.method, i.body)) : "") || i.url || "Adsız";
// "IT" və "it", "İmtahan" və "imtahan" eyni sayılır.
const fold = (t) => t.toLocaleLowerCase("az").replace(/ı/g, "i");
const isOpen = (p) => !p.done;

function when(v) {
  const t = Date.parse(v);
  need(Number.isFinite(t) && t > Date.now(), "Xatırlatma vaxtı gələcəkdə olmalıdır, məsələn 2027-01-05T18:00:00+04:00.");
  return t;
}
function planFor(state, name, create = true) {
  const n = line(name).slice(0, 200);
  if (!n) return null;
  let p = state.plans.find((x) => fold(x.name) === fold(n) && isOpen(x));
  if (!p && create) { p = { id: uid(), name: n, goal: "", steps: [], focus: 0, done: false, created: Date.now() }; state.plans.unshift(p); }
  return p;
}
const find = (state, id) => { const i = state.items.find((x) => x.id === id); need(i, "Bu id ilə qeyd yoxdur. Əvvəl miyo_search ilə tap."); return i; };

// "- A\n  - B" şəklində mətn budaqlara çevrilir.
function tree(outline, title) {
  const root = { t: title, kids: [] }, stack = [{ depth: -1, node: root }];
  for (const raw of text(outline, 20000).split("\n").filter((l) => l.trim())) {
    const depth = raw.replace(/\t/g, "  ").match(/^ */)[0].length, node = { t: raw.replace(/^\s*(?:[-*•]\s+)?/, "").trim().slice(0, 200), kids: [] };
    while (stack.at(-1).depth >= depth) stack.pop();
    stack.at(-1).node.kids.push(node);
    stack.push({ depth, node });
  }
  return root;
}
function bodyOf(a) {
  const b = BLANK[a.method](), fill = (n) => Array.from({ length: n }, (_x, k) => text(a.answers?.[k], 5000));
  if (a.method === "free") b.blocks[0].v = text(a.text, 50000);
  if (a.method === "list") b.rows = tasks(a.items);
  if (a.method === "cornell") { b.rows = cards(a.cards); b.sum = text(a.summary); }
  if (a.method === "map") b.root = tree(a.outline, line(a.title));
  if (a.method === "feynman") b.a = fill(4);
  if (a.method === "five") b.a = fill(6);
  if (a.method === "matrix") b.q = [0, 1, 2, 3].map((k) => tasks(a.quadrants?.[k]));
  if (a.method === "compare") {
    b.cols = list(a.columns, 6).map(line);
    need(b.cols.length > 1, "Müqayisə üçün ən azı iki variant (columns) lazımdır.");
    b.rows = list(a.rows, 40).map((r) => ({ t: line(r?.name), cells: b.cols.map((_c, k) => ({ t: line(r?.cells?.[k]?.text), s: Math.min(5, Math.max(0, Math.round(Number(r?.cells?.[k]?.score) || 0))) })) }));
    need(b.rows.length, "Müqayisə üçün meyarlar (rows) lazımdır.");
  }
  need(plain(a.method, b), `"${a.method}" notu boş qaldı. Bu metodun sahəsini doldur.`);
  return b;
}
const brief = (state, i) => ({ id: i.id, type: i.type, title: label(i), ...(i.method && { method: i.method }), ...(i.url && { url: i.url }), ...(i.planId && { plan: state.plans.find((p) => p.id === i.planId)?.name }), done: i.done, ...(i.remindAt && { remind_at: new Date(i.remindAt).toISOString() }) });
const wordsOf = (i) => `${label(i)} ${i.url} ${i.linkTitle} ${i.note} ${i.links.map((l) => `${l.url} ${l.title}`).join(" ")} ${i.type === "note" ? plain(i.method, fix(i.method, i.body)) : ""}`;

const ACTIONS = {
  miyo_search(state, a) {
    const q = fold(line(a.query)).split(/\s+/).filter(Boolean);
    const hits = state.items.filter((i) => (!a.type || i.type === a.type) && (a.include_done || !i.done) && q.every((w) => fold(wordsOf(i)).includes(w)));
    return { data: { total: hits.length, items: hits.slice(0, 40).map((i) => ({ ...brief(state, i), preview: (i.type === "note" ? plain(i.method, fix(i.method, i.body)) : i.note).slice(0, 160) })), plans: state.plans.filter(isOpen).map((p) => ({ name: p.name, goal: p.goal, steps: p.steps.map((s) => ({ text: s.text, done: s.done })) })) } };
  },
  miyo_read(state, a) {
    const i = find(state, a.id);
    return { data: { ...brief(state, i), content: i.type === "note" ? toMarkdown(i.method, fix(i.method, i.body)) : i.note, links: i.links.map(({ url, title }) => ({ url, title })) } };
  },
  miyo_add_note(state, a) {
    need(["free", "list", "cornell", "map", "feynman", "five", "matrix", "compare"].includes(a.method), "Bu metod yoxdur.");
    need(line(a.title), "Notun başlığı lazımdır.");
    const body = bodyOf(a), remindAt = a.remind_at ? when(a.remind_at) : null;
    const item = addItem(state, cleanItem({ type: "note", method: a.method, title: line(a.title), url: a.url, body, remindAt, planId: planFor(state, a.plan)?.id }));
    return { data: brief(state, item), added: item.id };
  },
  miyo_add_to_note(state, a) {
    const i = find(state, a.id);
    need(i.type === "note" && ["free", "list", "cornell"].includes(i.method), "Yalnız sərbəst, siyahı və Cornell notlarına əlavə etmək olur. Başqası üçün yeni not yarat.");
    const b = (i.body = fix(i.method, i.body));
    const more = i.method === "free" ? text(a.text, 20000).trim() : i.method === "list" ? tasks(a.items) : cards(a.cards);
    need(more.length, { free: "text", list: "items", cornell: "cards" }[i.method] + " sahəsi boşdur.");
    if (i.method === "free") { const last = b.blocks.at(-1); if (last?.k === "text") last.v = last.v.trim() ? `${last.v}\n\n${more}` : more; else b.blocks.push({ k: "text", v: more }); }
    else b.rows = [...b.rows.filter((r) => r.t || r.q || r.a), ...more];
    i.edited = Date.now();
    return { data: brief(state, i), edited: i.id };
  },
  miyo_save(state, a) {
    const url = isWeb(a.url) ? a.url : "", title = line(a.title).slice(0, 200);
    need(url || (a.kind === "idea" && title), "Link http ilə başlamalıdır. Linksiz yalnız ideya saxlanılır.");
    const remindAt = a.remind_at ? when(a.remind_at) : null, before = state.items.length, plan = planFor(state, a.plan);
    const type = a.kind === "idea" ? "idea" : a.kind === "pin" ? "pin" : videoId(url) ? "video" : plan ? "link" : "inbox";
    const item = addItem(state, { type, url, title, note: text(a.note), planId: plan?.id || null, remindAt });
    return { data: brief(state, item), ...(state.items.length > before ? { added: item.id } : { edited: item.id }) };
  },
  miyo_plan(state, a) {
    const p = planFor(state, a.name);
    need(p, "Qovluğun adı lazımdır.");
    if (line(a.goal)) p.goal = text(a.goal);
    p.steps.push(...list(a.steps, 60).map(line).filter(Boolean).map((t) => ({ id: uid(), text: t.slice(0, 500), done: false })));
    return { data: { name: p.name, goal: p.goal, steps: p.steps.map((s) => s.text) }, edited: p.id };
  },
  miyo_add_event(state, a) {
    need(line(a.title), "Hadisənin adı lazımdır.");
    need(Cal.isKey(a.date), "Tarix 2027-01-05 şəklində olmalıdır.");
    need(!a.time || Cal.isTime(a.time), "Saat 14:00 şəklində olmalıdır.");
    const [repeat, half] = a.repeat === "upper_week" ? ["week", "ust"] : a.repeat === "lower_week" ? ["week", "alt"] : [a.repeat, ""];
    const e = Cal.cleanEvent({ title: line(a.title), kind: a.kind, date: a.date, time: a.time, end: a.end, repeat, half, place: a.place, price: a.price, url: a.url, note: a.note, remind: a.remind_minutes });
    state.events.push(e);
    return { data: { title: e.title, kind: e.kind, date: e.date, time: e.time, repeat: a.repeat || "once" }, event: e.title };
  },
  miyo_agenda(state, a) {
    const from = Cal.isKey(a.from) ? a.from : Cal.keyOf(new Date()), days = Math.max(1, Math.min(120, Math.round(Number(a.days) || 14)));
    return { data: { from, days, this_week: Cal.halfOf(Cal.keyOf(new Date()), state.settings?.weekA) === "ust" ? "upper" : "lower", events: Cal.agenda(state.events, from, days, state.settings?.weekA).slice(0, 200).map(({ e, key }) => ({ date: key, time: e.time, end: e.end, title: e.title, kind: e.kind, place: e.place, price: e.price, done: e.done })) } };
  },
  miyo_update(state, a) {
    const i = find(state, a.id), at = a.remind_at ? when(a.remind_at) : null;
    if (typeof a.done === "boolean") { i.done = a.done; i.doneAt = a.done ? Date.now() : null; if (a.done) i.remindAt = null; }
    if (at) i.remindAt = at;
    return { data: brief(state, i), edited: i.id };
  },
};
function run(state, name, args) {
  need(Object.hasOwn(ACTIONS, name), "Bu əməliyyat yoxdur.");
  return ACTIONS[name](state, args && typeof args === "object" ? args : {});
}
module.exports = { run, names: Object.keys(ACTIONS) };
