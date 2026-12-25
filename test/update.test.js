const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs"), os = require("os"), path = require("path"), crypto = require("crypto");
const { newer, pick, download, createUpdater } = require("../app/lib/update.js");
const hash = "a".repeat(64), base = "https://github.com/codekharye-dev/Miyo/releases/download/";
const rel = (v, names, extra) => ({ tag_name: `v${v}`, body: `Salam\n- ${v} yeni\n- ikinci`, assets: names.map((name) => ({ name, size: 5, digest: `sha256:${hash}`, browser_download_url: `${base}v${v}/${name}` })), ...extra });

test("versiya rəqəm kimi müqayisə olunur", () => {
  assert.ok(newer("v0.10.0", "0.9.9")); assert.ok(newer("1.0.0", "0.99.0")); assert.ok(!newer("0.8.0", "0.8.0")); assert.ok(!newer("0.7.9", "0.8.0")); assert.ok(!newer("beta", "0.1.0"));
});
test("ən yeni uyğun buraxılış seçilir, kiçik paket üstündür", () => {
  const small = "Miyo-update-electron-45.8.2.zip", list = [rel("0.8.1", [small, "Miyo-win.zip"]), rel("0.10.0", ["Miyo-win.zip", small]), rel("0.11.0", [small], { draft: true }), rel("0.12.0", []), rel("0.8.0", [small])];
  const u = pick(list, "0.8.0", "45.8.2");
  assert.equal(u.version, "0.10.0"); assert.equal(u.full, false); assert.deepEqual(u.news.map((x) => x.version), ["0.10.0", "0.8.1"]); assert.deepEqual(u.news[0].items, ["0.10.0 yeni", "ikinci"]);
  assert.equal(pick(list, "0.8.0", "46.0.0").full, true);
  assert.equal(pick(list, "0.12.0", "45.8.2"), null); assert.equal(pick({ message: "x" }, "0.1.0", "1"), null);
  const bad = rel("0.9.0", ["Miyo-win.zip"]); bad.assets[0].browser_download_url = "https://evil.com/Miyo-win.zip"; assert.equal(pick([bad], "0.8.0", "1"), null);
  const none = rel("0.9.0", ["Miyo-win.zip"]); none.assets[0].digest = null; assert.equal(pick([none], "0.8.0", "1"), null);
});
test("zədəli və uzun paket qəbul edilmir", async () => {
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "miyo-")), "u"), data = Buffer.from("salam"), good = crypto.createHash("sha256").update(data).digest("hex"), get = async () => new Response(data), run = (size, h) => download(get, { url: "x", size, hash: h }, dir, undefined, () => {});
  assert.equal(fs.readFileSync(await run(5, good), "utf8"), "salam");
  for (const [n, h] of [[5, hash], [4, good], [6, good]]) { await assert.rejects(run(n, h), /zədəli/); assert.ok(!fs.existsSync(dir)); }
});
test("internet yoxdursa aydın mesaj, sonra yenidən yoxlamaq olur", async () => {
  let up = false;
  const seen = [], u = createUpdater({ get: async () => { if (!up) throw new TypeError("fetch failed"); return new Response("[]"); }, version: "0.8.0", electron: "1", dir: path.join(os.tmpdir(), "miyo-yox"), appDir: ".", can: false, send: (s) => seen.push(s.phase), quit() {} });
  assert.match((await u.check()).error, /İnternet/); up = true;
  const s = await u.check(); assert.equal(s.phase, "none"); assert.equal(s.error, "");
});
test("GitHub API limiti dolsa da yeni versiya tapılır", async () => {
  const mk = (file) => createUpdater({ get: async (u) => (u.includes("api.github.com") ? new Response("", { status: 403 }) : file()), version: "0.8.0", electron: "1", dir: path.join(os.tmpdir(), "miyo-yox"), appDir: ".", can: false, send() {}, quit() {} });
  const s = await mk(() => new Response(JSON.stringify([rel("0.9.0", ["Miyo-win.zip"]), rel("0.8.5", [])]))).check();
  assert.equal(s.up.version, "0.9.0"); assert.equal(s.up.news.length, 2);
  assert.match((await mk(() => new Response("", { status: 404 })).check()).error, /çox sorğu/);
});
test("versiya hər yerdə eynidir və dəyişikliklər yazılıb", () => {
  const read = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, "..", f))), v = read("app/package.json").version;
  assert.equal(read("app/changelog.json")[0].version, v); assert.equal(read("extension/manifest.json").version, v); assert.equal(read("claude/manifest.json").version, v);
});
