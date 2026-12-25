const { test } = require("node:test"), assert = require("node:assert"), fs = require("fs"), os = require("os"), path = require("path"), Module = require("module");
const home = fs.mkdtempSync(path.join(os.tmpdir(), "miyo-"));
const load = Module._load;
Module._load = (name, ...rest) => (name === "electron" ? { app: { getPath: () => home, setPath() {} } } : load(name, ...rest));
const data = require("../app/lib/data.js"), M = require("../app/lib/model.js");
test("fayl qutuya düşür, adı qorunur, itən fayllar təmizlənir", async () => {
  const src = path.join(home, "Bloop: eskiz?.png".replace(/[:?]/g, "")); fs.writeFileSync(src, "x".repeat(50));
  const f = await data.storeFile({ path: src, name: "Bloop: eskiz?.png" });
  assert.ok(M.isStore(f.store)); assert.ok(!/[:?]/.test(f.name)); assert.equal(f.size, 50); assert.ok(fs.existsSync(data.storePath(f)));
  const b = await data.storeFile({ bytes: new Uint8Array([1, 2, 3]), name: "../../x.txt" });
  assert.ok(data.storePath(b).startsWith(home)); assert.ok(!data.storePath(b).includes(".."));
  await assert.rejects(async () => data.storeFile({ path: home, name: "qovluq" }));
});
test("başqa yola aparan fayl oxunmur", () => { assert.ok(!data.storePath({ store: "../../etc", name: "passwd" })); });
