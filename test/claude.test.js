const test = require("node:test");
const assert = require("node:assert");
const { run, names } = require("../app/lib/claude.js");
const { toMarkdown } = require("../app/lib/notes.js");
const blank = () => ({ items: [], plans: [], events: [], snips: [], settings: {} });
const md = (s) => toMarkdown(s.items[0].method, s.items[0].body);

test("Claude hər metodla dolu not yazır", () => {
  const s = blank(), add = (method, extra) => { run(s, "miyo_add_note", { method, title: "T", ...extra }); return md(s); };
  assert.equal(add("free", { text: "salam" }), "salam");
  assert.equal(add("list", { items: ["a", " ", "b"] }), "- [ ] a\n- [ ] b");
  assert.match(add("cornell", { cards: [{ q: "S?", a: "C" }], summary: "X" }), /S\?[\s\S]*C[\s\S]*Xülasə/);
  assert.equal(add("map", { outline: "- A\n  - B\n    - C\n- D" }), "- T\n  - A\n    - B\n      - C\n  - D");
  assert.match(add("feynman", { answers: ["m", "izah"] }), /izah/);
  assert.match(add("five", { answers: ["nə", "", "", "", "", "necə"] }), /necə/);
  assert.match(add("matrix", { quadrants: [["indi"], ["sonra"]] }), /indi[\s\S]*sonra/);
  assert.match(add("compare", { columns: ["A", "B"], rows: [{ name: "Qiymət", cells: [{ text: "10", score: 9 }] }] }), /10 \(5\/5\)/);
  assert.equal(s.items.length, 8);
});
test("boş və səhv sorğu heç nə yaratmır", () => {
  const s = blank();
  for (const [n, a] of [["miyo_add_note", { method: "free", title: "T", plan: "P" }], ["miyo_add_note", { method: "__proto__", title: "T" }], ["miyo_save", { kind: "link", title: "x", url: "javascript:alert(1)", plan: "P" }], ["miyo_save", { kind: "idea", title: "x", remind_at: "dünən", plan: "P" }], ["miyo_read", { id: "yox" }], ["constructor", {}], ["miyo_plan", {}]]) assert.throws(() => run(s, n, a), undefined, n);
  assert.deepEqual(s, blank());
});
test("əlavə etmək köhnəni saxlayır, axtarış və plan işləyir", () => {
  const s = blank(), id = run(s, "miyo_add_note", { method: "free", title: "DNS", text: "bir", plan: "İmtahan" }).data.id;
  run(s, "miyo_add_to_note", { id, text: "iki" });
  assert.equal(run(s, "miyo_read", { id }).data.content, "bir\n\niki");
  run(s, "miyo_plan", { name: "imtahan", steps: ["oxu"] });
  assert.equal(s.plans.length, 1);
  assert.equal(run(s, "miyo_search", { query: "dns iki" }).data.items[0].plan, "İmtahan");
  run(s, "miyo_save", { kind: "link", title: "V", url: "https://youtu.be/dQw4w9WgXcQ" });
  assert.equal(s.items[0].type, "video");
  run(s, "miyo_update", { id, done: true });
  assert.equal(run(s, "miyo_search", { query: "dns" }).data.total, 0);
  assert.ok(!names.some((n) => /delete|sil/.test(n)));
});
test("Claude təqvimə yazır və oxuyur", () => {
  const s = blank();
  run(s, "miyo_add_event", { title: "Fizika", kind: "lesson", date: "2027-01-05", time: "11:10", repeat: "upper_week" });
  assert.equal(s.events[0].half, "ust");
  assert.equal(run(s, "miyo_agenda", { from: "2027-01-01", days: 28 }).data.events.length, 2);
  assert.throws(() => run(s, "miyo_add_event", { title: "x", date: "sabah" }));
});
