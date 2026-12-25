const { test } = require("node:test"), assert = require("node:assert"), { createSync } = require("../app/lib/sync.js");
const copy = (x) => JSON.parse(JSON.stringify(x));
test("pəncərə köhnə nüsxə yazanda pişiyin əlavəsi itmir", () => {
  const state = { items: [{ id: "a", title: "A" }], plans: [], events: [], settings: { pet: { x: 1 } } }, s = createSync(); s.start(state);
  const old = copy(state), seen = s.rev();
  state.items.unshift({ id: "b", title: "B" }); state.settings.pet = { x: 2 }; s.touched(state);
  old.items[0].title = "A2";
  assert.equal(s.merge(state, old, seen), true);
  assert.deepEqual(state.items, [{ id: "b", title: "B" }, { id: "a", title: "A2" }]); assert.equal(state.settings.pet.x, 2);
  // Pəncərə yenini gördükdən sonra silsə, geri qayıtmır.
  const now = copy(state); now.items.shift();
  assert.equal(s.merge(state, now, s.rev()), false); assert.deepEqual(state.items.map((i) => i.id), ["a"]);
  // Köhnə dəyişikliklər sonrakı yazıya təkrar qarışmır.
  const later = copy(state); s.touched(state); assert.equal(s.merge(state, later, s.rev()), false); assert.equal(state.items.length, 1);
});
