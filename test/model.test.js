const test = require("node:test");
const assert = require("node:assert");
const m = require("../app/lib/model.js");
const { snapshot } = require("../app/lib/server.js");
const blank = () => ({ items: [], plans: [], sessions: [], live: null });
const tab = (n) => ({ url: `https://site${n}.com/`, title: `Sayt ${n}` });

test("YouTube linkləri tanınır", () => {
  for (const u of ["https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=4", "https://youtu.be/dQw4w9WgXcQ", "https://youtube.com/shorts/dQw4w9WgXcQ"]) assert.equal(m.videoId(u), "dQw4w9WgXcQ");
  assert.equal(m.videoId("https://www.youtube.com/@kanal"), "");
  assert.equal(m.videoId("https://evil.com/watch?v=dQw4w9WgXcQ"), "");
});
test("iki tab bir ideyada, ikisi yeni planda qalır", () => {
  const s = blank();
  m.addTabs(s, { items: [tab(1), tab(2)], dest: { type: "idea" }, note: "Birlikdə sınayım" });
  m.addTabs(s, { items: [tab(3), tab(4)], dest: { newPlan: "Video plan" } });
  assert.equal(s.items.filter((i) => i.type === "idea")[0].links.length, 1);
  assert.equal(s.items.filter((i) => i.planId === s.plans[0].id).length, 2);
});
test("eyni link təkrarlanmır, bölməsi itmir", () => {
  const s = blank();
  m.addTabs(s, { items: [tab(1)], dest: { type: "pin" } });
  m.addTabs(s, { items: [tab(1)], dest: { type: "inbox" }, note: "qeyd" });
  assert.deepEqual([s.items.length, s.items[0].type, s.items[0].note], [1, "pin", "qeyd"]);
});
test("təhlükəli linklər qəbul edilmir", () => {
  const s = blank();
  assert.equal(m.addTabs(s, { items: [{ url: "javascript:alert(1)" }, { url: "file:///c:/x" }] }), 0);
});
test("v0.1 qrupları plana çevrilir", () => {
  const { items, plans } = m.migrate([{ id: "a", url: "https://a.com", title: "A", type: "plan", group: "Kurs" }, { id: "b", title: "B", type: "watch" }]);
  assert.equal(plans[0].name, "Kurs");
  assert.deepEqual([items[0].planId === plans[0].id, items[1].type], [true, "video"]);
});
test("brauzer yenidən açılanda və tablar itəndə tarixçə qalır", () => {
  const s = blank();
  snapshot(s, { session: "1", tabs: [1, 2, 3, 4, 5].map(tab) });
  snapshot(s, { session: "1", tabs: [1, 2, 3, 4].map(tab) });
  assert.equal(s.sessions.length, 0);
  snapshot(s, { session: "2", tabs: [tab(9)] });
  assert.equal(s.sessions[0].tabs.length, 4);
});
