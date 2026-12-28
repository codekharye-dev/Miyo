// Telefondakı Miyo ilə sinxron. Bağlantı ayrıca görünməz pəncərədə qurulur, məlumata yalnız buradan toxunulur.
const { BrowserWindow, ipcMain } = require("electron");
const fs = require("fs"), path = require("path");
const Merge = require("./merge.js"), Link = require("./link.js");
const MAX = 120e6;
function createPair({ dir, state, clean, applied, storePath, onState, urls }) {
  let win = null, code = "", log = {}, info = { on: false, peers: 0, last: 0 }, saving = null;
  const key = () => path.join(dir(), "pair.key"), book = () => path.join(dir(), "sync-log.json"), alive = () => win && !win.isDestroyed();
  const keep = () => { clearTimeout(saving); saving = setTimeout(write, 1500); };
  const write = () => { clearTimeout(saving); saving = null; if (!code) return; try { fs.writeFileSync(`${book()}.tmp`, JSON.stringify(log)); fs.renameSync(`${book()}.tmp`, book()); } catch {} };
  function note() { if (!code) return; if (Merge.note(state(), log)) { keep(); if (alive()) win.webContents.send("pair-changed"); } }
  const lacks = () => state().items.filter((i) => { const p = i.type === "file" && i.size <= MAX && storePath(i); return p && !fs.existsSync(p); }).map((i) => i.id);
  const mine = (e) => alive() && e.sender === win.webContents, on = (name, fn) => ipcMain.handle(name, (e, ...a) => (mine(e) ? fn(...a) : null));
  on("pair-start", () => ({ code, urls })); on("pair-index", () => { Merge.note(state(), log); return Merge.index(log); }); on("pair-want", (t) => Merge.want(log, t)); on("pair-get", (keys) => Merge.get(state(), log, keys));
  on("pair-take", (list) => { Merge.note(state(), log); const n = Merge.take(state(), log, list, clean); if (n) { keep(); applied(n); } return n; });
  on("pair-lacks", lacks);
  on("pair-file", (id) => { const i = state().items.find((x) => x.id === id), p = i?.type === "file" && storePath(i); return p && fs.existsSync(p) && fs.statSync(p).size <= MAX ? new Uint8Array(fs.readFileSync(p)) : null; });
  on("pair-put", (id, bytes) => { const i = state().items.find((x) => x.id === id), p = i?.type === "file" && storePath(i); if (!p || !bytes?.byteLength || fs.existsSync(p)) return; fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, Buffer.from(bytes)); applied(0); });
  on("pair-state", (s) => { info = { ...info, on: s.on === true, peers: Number(s.peers) || 0, last: Math.max(info.last, Number(s.last) || 0) }; onState(look()); });
  function open() {
    if (alive()) return;
    win = new BrowserWindow({ show: false, width: 200, height: 200, skipTaskbar: true, title: "Miyo sinxron", webPreferences: { preload: path.join(__dirname, "..", "pair-preload.js"), backgroundThrottling: false } });
    win.webContents.on("will-navigate", (e) => e.preventDefault()); win.webContents.setWindowOpenHandler(() => ({ action: "deny" })); win.webContents.on("render-process-gone", () => { win?.destroy(); win = null; setTimeout(() => { if (code) open(); }, 5000); });
    win.loadFile(path.join(__dirname, "..", "ui", "pair.html"));
  }
  const close = () => { if (alive()) win.destroy(); win = null; info = { on: false, peers: 0, last: 0 }; };
  function start(fresh) {
    if (!fresh) { try { code = Link.cleanCode(fs.readFileSync(key(), "utf8")); } catch {} try { log = JSON.parse(fs.readFileSync(book(), "utf8")); } catch { log = {}; } }
    if (!code || fresh) { code = Link.makeCode(); fs.writeFileSync(key(), code, { mode: 0o600 }); }
    note(); close(); open(); return look();
  }
  function stop() { close(); code = ""; log = {}; clearTimeout(saving); for (const f of [key(), book()]) fs.rmSync(f, { force: true }); return look(); }
  const look = () => ({ paired: !!code, code: code && Link.showCode(code), ...info });
  return { start, stop, note, look, flush: write, wanted: () => fs.existsSync(key()) };
}
module.exports = { createPair };
