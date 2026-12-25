const test = require("node:test");
const assert = require("node:assert");
const C = require("../app/lib/calendar.js");
const now = new Date(2026, 11, 25, 15, 0); // cümə, 15:00
const is = (text, want) => { const r = C.parse(text, now); for (const [k, v] of Object.entries(want)) assert.equal(r[k], v, `${text}: ${k}`); };

test("yazıdan gün, saat, təkrar və növ oxunur", () => {
  is("Sabah 14:00 Python lab", { date: "2026-12-26", time: "14:00", title: "Python lab", kind: "lesson" });
  is("5 yanvar riyaziyyat imtahanı", { date: "2027-01-05", time: "", title: "riyaziyyat imtahanı", kind: "exam" });
  is("Hər cümə axşamı 09:00-10:20 Şəbəkələr mühazirəsi", { date: "2026-12-31", time: "09:00", end: "10:20", repeat: "week", title: "Şəbəkələr mühazirəsi" });
  is("çərşənbə axşamı üst həftə 11:10 Fizika", { date: "2026-12-29", repeat: "week", half: "ust", time: "11:10", title: "Fizika" });
  is("ElevenLabs sınaq müddəti 3 gün sonra", { date: "2026-12-28", kind: "pay" });
  is("sabah axsam 8-de mesq", { date: "2026-12-26", time: "20:00", title: "mesq" });
  is("sərbəst iş təhvil 12.01", { date: "2027-01-12", kind: "due", title: "sərbəst iş təhvil" });
  is("gələn həftə çərşənbə görüş saat 9", { date: "2026-12-30", time: "09:00", title: "görüş" });
  is("cümə 14:00 zal", { date: "2027-01-01" }); is("cümə 16:00 zal", { date: "2026-12-25" });
  is("AI ilə 5 video çək", { found: false }); is("Python 3.12 öyrən", { found: false }); is("31.02 nəsə", { found: false });
});
test("təkrar: üst və alt həftə, ayın sonu, buraxılan gün", () => {
  const e = C.cleanEvent({ title: "F", date: "2026-12-29", repeat: "week", half: "alt" }), days = C.agenda([e], "2026-12-25", 40, "2026-12-21").map((x) => x.key);
  assert.deepEqual(days, ["2026-12-29", "2027-01-12", "2027-01-26"]);
  e.skip = ["2027-01-12"]; assert.equal(C.next(e, "2027-01-01", "2026-12-21"), "2027-01-26");
  const m = C.cleanEvent({ title: "A", date: "2027-01-31", repeat: "month" });
  assert.deepEqual(C.agenda([m], "2027-01-01", 90).map((x) => x.key), ["2027-01-31", "2027-02-28", "2027-03-31"]);
});
test("xatırlatma vaxtında və bir dəfə çıxır", () => {
  const e = C.cleanEvent({ title: "D", date: "2026-12-25", time: "15:10", repeat: "week", remind: 15 }), late = C.cleanEvent({ date: "2026-12-25", time: "14:00", remind: 15 }), ex = C.cleanEvent({ date: "2026-12-26", kind: "exam" }), done = { ...ex, done: true };
  assert.deepEqual(C.alerts([e, late, ex, done], +now).map((x) => x.key), ["2026-12-25", "2026-12-26"]);
  assert.equal(C.alerts([e, late, ex, done], +now + 6e4).length, 0);
  assert.equal(C.alerts([e], +new Date(2027, 0, 1, 14, 56)).length, 1);
});
test("telefon faylı düzgündür", () => {
  const t = C.ics([C.cleanEvent({ title: "Uzun, ad; ".repeat(12), date: "2026-12-29", time: "11:10", repeat: "week", half: "alt" }), C.cleanEvent({ date: "2027-01-31", repeat: "month" })], "2026-12-21");
  assert.match(t, /DTSTART:20261229T111000/); assert.match(t, /INTERVAL=2;BYDAY=TU/); assert.match(t, /BYMONTHDAY=28,29,30,31;BYSETPOS=-1/);
  for (const l of t.split("\r\n")) assert.ok(Buffer.byteLength(l) <= 75);
});
test("pozulmuş məlumat təmizlənir, boşluqlar tapılır", () => {
  const e = C.cleanEvent({ title: 5, kind: "constructor", date: "2026-13-99", time: "99:99", url: "javascript:1", skip: "x" });
  assert.equal(e.kind, "other"); assert.ok(C.isKey(e.date)); assert.equal(e.url + e.time, "");
  assert.deepEqual(C.holes('{mövzu} və {Dil} {mövzu} {"a":1} {}'), ["mövzu", "Dil"]);
  assert.equal(C.fillIn("{mövzu} {Dil}", { "mövzu": "$& DNS" }), "$& DNS {Dil}");
});
test("qısa taymer oxunur, adi cümlə taymer sayılmır", () => {
  const t = (x) => { const r = C.timer(x); return r && [r.min, r.title]; };
  assert.deepEqual(t("20 dəq çay"), [20, "çay"]); assert.deepEqual(t("1 saat sonra Anama zəng"), [60, "Anama zəng"]); assert.deepEqual(t("Çaydanı söndür 5 dəqiqədən sonra"), [5, "Çaydanı söndür"]);
  assert.deepEqual(t("1,5 saat"), [90, "Vaxt bitdi"]); assert.deepEqual(t("10 dəqiqə sonra: su iç"), [10, "su iç"]);
  for (const x of ["5 dəqiqəlik video çək", "saat 9 görüş", "20 dekabr", "Video 10 dəqiqə olsun", "0 dəq", "99 saat yuxu", ""]) assert.equal(C.timer(x), null, x);
});
