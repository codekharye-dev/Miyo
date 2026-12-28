const { test } = require("node:test"), assert = require("node:assert"), fs = require("fs"), os = require("os"), path = require("path");
const { createPhone, addresses, shared } = require("../app/lib/phone.js");
test("Wi-Fi ünvanı virtual şəbəkədən əvvəl gəlir", () => {
  const a = (address, internal = false) => [{ family: "IPv4", address, internal }];
  assert.deepEqual(addresses({ "vEthernet (WSL)": a("172.20.1.1"), Ethernet: a("192.168.0.5"), "Wi-Fi": a("192.168.1.7"), lo: a("127.0.0.1", true), x: a("8.8.8.8") }), ["192.168.1.7", "192.168.0.5", "172.20.1.1"]);
});
test("qısayolun göndərdiyi hər forma oxunur", async () => {
  const form = async (o) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v, ...(v instanceof Blob ? [v.name] : [])); const r = new Response(f); return shared(Buffer.from(await r.arrayBuffer()), r.headers.get("content-type")); };
  assert.equal((await form({ text: "https://youtu.be/dQw4w9WgXcQ", file: new File(["<html>"], "a.html", { type: "text/html" }) })).text, "https://youtu.be/dQw4w9WgXcQ");
  const pic = await form({ text: "IMG_1", file: new File([new Uint8Array([1, 2])], "IMG_1.HEIC", { type: "image/heic" }) }); assert.equal(pic.files[0].name, "IMG_1.HEIC"); assert.equal(pic.files[0].bytes.length, 2);
  assert.equal((await form({ text: "salam" })).text, "salam");
  assert.equal((await shared(Buffer.from('{"text":"a"}'), "application/json")).text, "a");
  assert.equal((await shared(Buffer.from('<?xml?><!DOCTYPE plist PUBLIC "x" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist><string>https://a.az/b</string></plist>'), "")).text, "https://a.az/b");
  assert.equal((await shared(Buffer.from([255, 216]), "image/jpeg")).files[0].name, "Telefondan.jpg");
});
test("açarsız heç nə olmur, açarla yazılır, yüklənir, endirilir", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "miyo-p-")), got = [], f = path.join(dir, "ə b.txt"); fs.writeFileSync(f, "salam");
  const ph = createPhone({ root: path.join(__dirname, "..", "app"), keyFile: () => path.join(dir, "phone.key"), api: { keep: async (j, p) => { got.push([j.text || fs.readFileSync(j.files[0].path, "utf8"), j.files?.[0].name, p]); return { message: "oldu" }; }, state: () => ({ ok: 1 }), file: (id) => (id === "x" ? f : ""), act: () => true } });
  assert.equal(ph.wanted(), false); assert.equal(await ph.start(), ""); assert.equal(ph.wanted(), true);
  const { key, port } = ph.info(), at = `http://127.0.0.1:${port}`, H = { "X-Miyo": key };
  try {
    assert.equal((await fetch(`${at}/api/state`)).status, 403); assert.equal((await fetch(`${at}/api/state`, { headers: H })).status, 200);
    assert.equal((await fetch(`${at}/at/yox`, { method: "POST", body: "x" })).status, 403);
    assert.equal((await fetch(`${at}/api/text`, { method: "POST", headers: { ...H, Origin: "http://evil.az" }, body: "{}" })).status, 403);
    assert.equal((await fetch(`${at}/..%2f..%2fmain.js`)).status, 403); assert.match(await (await fetch(at)).text(), /phone\.js/);
    await fetch(`${at}/api/text`, { method: "POST", headers: H, body: JSON.stringify({ text: "a", plan: "p" }) });
    await fetch(`${at}/api/file?name=${encodeURIComponent("şəkil.png")}`, { method: "POST", headers: H, body: "fayl" });
    assert.equal(await (await fetch(`${at}/at/${key}`, { method: "POST", headers: { "Content-Type": "text/plain" }, body: "qısa" })).text(), "oldu");
    assert.deepEqual(got, [["a", undefined, "p"], ["fayl", "şəkil.png", ""], ["qısa", undefined, ""]]);
    assert.equal(await (await fetch(`${at}/api/file/x?k=${key}`)).text(), "salam"); assert.equal((await fetch(`${at}/api/file/x`)).status, 403);
    ph.renew(); assert.equal((await fetch(`${at}/api/state`, { headers: H })).status, 403);
    for (let n = 0; n < 25; n++) await fetch(`${at}/api/state`); assert.equal((await fetch(`${at}/api/state`)).status, 429);
  } finally { ph.stop(); }
  assert.equal(ph.wanted(), false);
});
