const test = require("node:test");
const assert = require("node:assert");
const { solve, evaluate } = require("../app/lib/calc.js");
const n = require("../app/lib/notes.js");
const m = require("../app/lib/model.js");

test("hesablayıcı: faiz, mötərizə, vahid və valyuta", () => {
  const usd = { AZN: 1, USD: 1.7, EUR: 1.9 };
  for (const [q, a] of [["80 + 15%", "92"], ["(2+3)*4", "20"], ["2^10", "1 024"], ["12 inch cm", "30.48 cm"], ["30 c f", "86 °F"], ["100 usd azn", "170 AZN"], ["1,5*2", "3"], ["√16+1", "5"]]) assert.equal(solve(q, usd)?.text, a, q);
  for (const q of ["", "2026", "salam", "2+", "process.exit()", "9/0", "5 kg cm"]) assert.equal(solve(q, usd), null, q);
  assert.throws(() => evaluate("1;2"));
});
test("hər metod boş, zədəli və dolu məzmunla işləyir", () => {
  for (const k of Object.keys(n.BLANK)) {
    n.toMarkdown(k, n.BLANK[k]());
    n.toMarkdown(k, n.fix(k, {}));
    n.toMarkdown(k, n.fix(k, null));
    if (!["sketch", "steps", "compare"].includes(k)) assert.match(n.toMarkdown(k, n.seed(k, "bir\niki")), /bir/, k);
  }
});
test("fikir xəritəsi və siyahı Markdown olur", () => {
  assert.equal(n.toMarkdown("map", { root: { t: "A", kids: [{ t: "B", kids: [{ t: "C", kids: [] }] }] } }), "- A\n  - B\n    - C");
  assert.equal(n.toMarkdown("list", { rows: [{ t: "x", done: true }, { t: "y", done: false }] }), "- [x] x\n- [ ] y");
});
test("ehtiyat nüsxədən gələn fayl adı qovluqdan çıxa bilmir", () => {
  const i = m.cleanItem({ type: "note", method: "free", body: { blocks: [{ k: "img", file: "../../x.png" }, { k: "img", file: "a-1.webp" }] } });
  assert.deepEqual([...m.filesIn(i)], ["a-1.webp"]);
});
test("səhifədən seçilən mətn mənbəsi ilə nota düşür, saxlanmış linki dəyişmir", () => {
  const s = { items: [], plans: [] };
  m.addTabs(s, { items: [{ url: "https://a.com/", title: "A" }], dest: { type: "pin" } });
  assert.equal(m.addQuote(s, { url: "https://a.com/", title: "A", quote: "  vacib  " }), 1);
  assert.deepEqual(s.items.map((i) => i.type), ["note", "pin"]);
  assert.equal(s.items[0].body.blocks[0].v, "vacib");
});
