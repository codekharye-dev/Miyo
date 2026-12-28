const { test } = require("node:test"), assert = require("node:assert"), S = require("../app/lib/show.js");
const ep = (season, number, airdate) => ({ season, number, airdate, airstamp: `${airdate}T20:00:00+00:00`, name: `B${number}` });
const raw = { id: 7, name: "Sınaq", status: "Running", premiered: "2024-01-01", weight: 90, genres: ["Drama", "Science-Fiction"], averageRuntime: 50, summary: "<p>Bir &amp; iki</p>", image: { original: "https://a/b.jpg" }, _embedded: { episodes: [ep(1, 1, "2024-01-01"), ep(1, 2, "2024-01-08"), { season: 1, number: null, airdate: "2024-01-09" }, ep(2, 1, "2025-01-01"), ep(2, 2, "2027-01-05")], images: [{ type: "background", resolutions: { original: { url: "https://a/bg.jpg" } } }] } };
const now = Date.parse("2026-12-29T00:00:00Z");
test("serial: bölümlər, növbəti, gözləmə, bitmə", () => {
  const m = S.tvMore(raw, now), i = { done: false, show: m.show };
  assert.deepEqual(m.show.eps, [2, 2]); assert.equal(m.show.aired, 3); assert.equal(m.show.soon, "2027-01-05"); assert.equal(m.show.about, "Bir & iki"); assert.deepEqual(m.show.genres, ["Dram", "Elmi fantastika"]); assert.equal(m.show.back, "https://a/bg.jpg");
  assert.equal(S.code(S.next(i.show)), "S1 B1"); assert.equal(S.status(i), "want"); S.tick(i, now); S.tick(i, now); assert.equal(S.code(S.next(i.show)), "S2 B1"); assert.equal(S.status(i), "on");
  S.tick(i, now); assert.equal(S.next(i.show), null); assert.equal(S.status(i), "wait"); assert.equal(i.show.years[2026], 3);
  i.show.aired = 4; i.show.ended = true; assert.equal(S.tick(i, now), true); assert.equal(S.status(i), "done"); assert.equal(S.upTo(i.show, 2, 1), 3);
});
test("il ilə nömrələnən sezonlar", () => assert.deepEqual(S.tvMore({ id: 1, name: "x", _embedded: { episodes: [ep(2019, 1, "2019-01-01"), ep(2021, 1, "2021-01-01"), ep(2021, 2, "2021-01-02")] } }, now).show.eps, [1, 2]));
test("Vikipediyadan yalnız filmlər", () => {
  const r = S.wiki({ query: { pages: { a: { pageid: 5, index: 2, title: "Furious 7", description: "2015 film by James Wan", extract: "Furious 7 is a 2015 American action film directed by James Wan. It is a drama.", thumbnail: { source: "https://u/p.jpg" }, pageprops: { wikibase_item: "Q1" } }, b: { pageid: 6, index: 1, title: "The Maze Runner (film)", description: "2014 American film", extract: "The Maze Runner is a 2014 American dystopian science fiction film" }, c: { pageid: 7, index: 3, title: "Maze Runner (film series)", description: "Film series" } } } });
  assert.deepEqual(r.map((x) => [x.title, x.show.year, x.show.genres]), [["The Maze Runner", 2014, ["Elmi fantastika"]], ["Furious 7", 2015, ["Döyüş"]]]);
  assert.equal(S.rank("Wednesday", [{ ...S.tv({ id: 1, name: "Wednesday", weight: 99 }) }], [{ title: "Wednesday", pop: 0, show: S.clean({ kind: "film", src: "wiki:1" }) }])[0].show.kind, "serial");
  assert.equal(S.rank("Furious 7", [{ ...S.tv({ id: 1, name: "Furious", weight: 30 }) }], r)[0].title, "Furious 7");
});
test("yapışdırılan siyahı və Netflix tarixçəsi", () => {
  assert.deepEqual(S.lines("1. The 100 (serial)\n- Star Wars: Episode III (2005) 10/10\n\n2 Fast 2 Furious").map((x) => [x.name, x.kind, x.year, x.rate]), [["The 100", "serial", 0, 0], ["Star Wars: Episode III", "", 2005, 10], ["2 Fast 2 Furious", "", 0, 0]]);
  const csv = 'Title,Date\n"Dark: Season 3: Between the Time","25/07/20"\n"Dark: Season 3: Light and Shadow","23/07/20"\n"Dark: Season 1: Crossroads","14/07/20"\n"Stranger Things: Stranger Things 4: Chapter One: The Hellfire Club","01/06/22"\n"Enola Holmes","02/01/21"\n"Mission: Impossible","03/01/21"';
  assert.ok(S.isNetflix(csv)); const r = Object.fromEntries(S.netflix(csv).map((x) => [x.name, x]));
  assert.deepEqual([r.Dark.season, r.Dark.ep, new Date(r.Dark.when).getMonth()], [3, 2, 6]); assert.equal(r["Stranger Things"].season, 4); assert.equal(r["Enola Holmes"].kind, "film"); assert.equal(r["Mission: Impossible"].kind, "film");
});
