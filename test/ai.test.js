const test = require("node:test");
const assert = require("node:assert");
const { promptFor, schemaFor, readAnswer } = require("../app/lib/ai.js");

test("cavab izahlı mətnin, kod blokunun və səhv vergülün içindən oxunur", () => {
  const good = { rows: [{ q: "API nədir?", a: "Proqramların {danışıq} dili" }], sum: "Qısa" };
  const json = JSON.stringify({ miyo: "ab12", ...good });
  for (const t of [json, `Buyur:\n\`\`\`json\n${json}\n\`\`\`\nUğurlar!`, `{bu da nədir} ${json.replace("}]", "},]")}`]) assert.deepEqual(readAnswer("cards", t, "ab12"), good, t);
  const odd = '{"miyo":"ab12","rows":[{"q":"Düstur?","a":"\\(x^2\\)\nikinci sətir"}]}';
  assert.equal(readAnswer("cards", odd, "ab12").rows[0].a, "\\(x^2\\)\nikinci sətir");
});
test("başqa sorğunun cavabı, sorğunun özü və yarımçıq mətn qəbul edilmir", () => {
  const json = '{"miyo":"ab12","rows":[{"q":"a","a":"b"}]}';
  assert.equal(readAnswer("cards", json, "cd34"), null);
  assert.equal(readAnswer("cards", promptFor("cards", "ab12", { source: json.replace("ab12", "x"), count: 5 }), "ab12"), null);
  for (const t of ["", null, json.slice(0, -3), '{"miyo":"ab12","rows":[]}', "{{{{"]) assert.equal(readAnswer("cards", t, "ab12"), null);
});
test("yoxlama yalnız 0, 1, 2 balını götürür", () => {
  const r = readAnswer("grade", '{"miyo":"k","rows":[{"n":1,"mark":2,"say":"ok"},{"n":2,"mark":9},{"n":"3","mark":"1","say":"az"},null]}', "k");
  assert.deepEqual(r.rows.map((x) => [x.n, x.mark]), [[1, 2], [3, 1]]);
});
test("sorğuda kod, material və fayl qeydi var", () => {
  const p = promptFor("cards", "ab12", { source: "", file: true, count: 20 });
  assert.match(p, /ab12/); assert.match(p, /20 sual/); assert.match(p, /fayldadır/);
  assert.match(promptFor("grade", "k", { rows: [{ n: 1, q: "S", a: "", mine: "M" }] }), /Cavabım: M/);
  for (const k of ["cards", "fill", "grade"]) assert.equal(schemaFor(k).properties.rows.type, "array");
});
