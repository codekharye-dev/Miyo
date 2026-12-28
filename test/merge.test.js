const { test } = require("node:test"), assert = require("node:assert"), Merge = require("../app/lib/merge.js"), Link = require("../app/lib/link.js"), { cleanItem, cleanPlan, addItem } = require("../app/lib/model.js"), Cal = require("../app/lib/calendar.js");
const clean = { items: cleanItem, plans: cleanPlan, events: Cal.cleanEvent, snips: Cal.cleanSnip }, side = () => ({ s: { items: [], plans: [], events: [], snips: [], settings: { today: { date: "", rows: [] }, paws: {} } }, log: {} });
const pull = (a, b) => { Merge.note(a.s, a.log); Merge.note(b.s, b.log); return Merge.take(a.s, a.log, JSON.parse(JSON.stringify(Merge.get(b.s, b.log, Merge.want(a.log, Merge.index(b.log))))), clean); };
const both = (a, b) => { pull(a, b); pull(b, a); };
test("iki cihaz: əlavə, dəyişmə, silmə, bu gün", () => {
  const pc = side(), tel = side(); addItem(pc.s, { title: "pc", type: "idea" }); addItem(tel.s, { title: "tel", type: "idea", url: "https://a.az" }); pc.s.settings.today.rows.push({ id: "1", t: "Zal", item: null, done: false }); tel.s.settings.today.rows.push({ id: "2", t: "Dərs", item: null, done: false }); tel.s.settings.paws["2026-12-29"] = 3;
  both(pc, tel); assert.equal(pc.s.items.length, 2); assert.equal(tel.s.items.length, 2); assert.deepEqual(pc.s.settings.today.rows.map((r) => r.t).sort(), ["Dərs", "Zal"]); assert.equal(pc.s.settings.paws["2026-12-29"], 3);
  assert.equal(pull(pc, tel) + pull(tel, pc), 0, "ikinci dəfə heç nə getmir");
  const at = (s, t) => s.items.find((i) => i.title === t);
  at(tel.s, "pc").note = "telefondan"; pc.s.items = pc.s.items.filter((i) => i.title !== "tel"); both(pc, tel);
  assert.equal(at(pc.s, "pc").note, "telefondan"); assert.equal(tel.s.items.length, 1); assert.equal(pull(pc, tel) + pull(tel, pc), 0);
});
test("sonuncu dəyişiklik qalır, pozulmuş qeyd keçmir", () => {
  const a = side(), b = side(); addItem(a.s, { title: "x", type: "idea" }); both(a, b); const now = Date.now();
  a.s.items[0].title = "köhnə"; Merge.note(a.s, a.log, now + 1000); b.s.items[0].title = "yeni"; Merge.note(b.s, b.log, now + 2000); both(a, b); assert.equal(a.s.items[0].title, "yeni"); assert.equal(b.s.items[0].title, "yeni");
  assert.equal(Merge.take(a.s, a.log, [{ k: "i:q", t: now, v: { type: "zad", url: "javascript:1", title: 5 } }, { k: "z:1", t: now, v: {} }, { k: "w:__proto__", t: now, v: { n: 1 } }, null], clean), 1); assert.equal(a.s.items.find((i) => i.id === "q").url, "");
});
test("kod", () => { const c = Link.makeCode(); assert.equal(Link.cleanCode(Link.showCode(c).toLowerCase()), c); assert.equal(Link.cleanCode(`https://x.io/Miyo/#k=${c}`), c); assert.equal(Link.cleanCode("abc"), ""); });
