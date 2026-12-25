const { app } = require("electron");
const fs = require("fs");
const path = require("path");
const Cal = require("./calendar.js");
const { cleanItem, cleanPlan, migrate, filesIn, isFile, isStore, fileName } = require("./model.js");

const dir = () => app.getPath("userData");
const file = () => path.join(dir(), "data.json");
const backups = () => path.join(dir(), "backups");
const DEFAULTS = { theme: "system", github: false, githubUser: "", history: true, welcomed: false, clipboard: false, colors: [], ai: "claude", room: "lavanda", wear: "", today: { date: "", rows: [] }, paws: {}, weekA: "", autoUpdate: true, lastVersion: "", toldUpdate: "", toldTray: false, tray: true, pet: { on: true, edge: "bottom", x: 0.72, walk: true, planId: "" } };
const blank = () => ({ version: 2, items: [], plans: [], events: [], snips: [], settings: { ...DEFAULTS }, sessions: [], live: null, helperSeen: 0 });

const json = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

function load() {
  if (fs.existsSync(file())) {
    try {
      const d = json(file());
      return { ...blank(), ...d, settings: { ...DEFAULTS, ...d.settings }, items: d.items.map(cleanItem), plans: d.plans.map(cleanPlan), events: (d.events || []).map(Cal.cleanEvent), snips: (d.snips || []).map(Cal.cleanSnip) };
    } catch {
      // Zədələnmiş faylın üstünə yazılmır, kənara qoyulur.
      fs.renameSync(file(), `${file()}.zedeli-${Date.now()}`);
    }
  }
  for (const old of [path.join(dir(), "items.json"), path.join(app.getPath("appData"), "TabRef", "items.json")]) {
    try { return { ...blank(), ...migrate(json(old)) }; } catch {}
  }
  return blank();
}

// Əvvəl müvəqqəti fayl yazılır ki, işıq sönsə də məlumat yarımçıq qalmasın.
function save(state) {
  fs.mkdirSync(dir(), { recursive: true });
  fs.writeFileSync(`${file()}.tmp`, JSON.stringify(state));
  // Windows-da antivirus faylı bir anlıq tuta bilir, ona görə bir neçə dəfə yoxlanır.
  for (let n = 0; ; n++) try { return fs.renameSync(`${file()}.tmp`, file()); } catch (e) { if (n > 12 || !["EPERM", "EACCES", "EBUSY"].includes(e.code)) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 40); }
}

// Gündə bir ehtiyat nüsxə, son 14 gün saxlanılır.
function dailyBackup() {
  if (!fs.existsSync(file())) return;
  fs.mkdirSync(backups(), { recursive: true });
  const target = path.join(backups(), `miyo-${new Date().toISOString().slice(0, 10)}.json`);
  if (!fs.existsSync(target)) fs.copyFileSync(file(), target);
  const all = fs.readdirSync(backups()).filter((f) => /^miyo-[\d-]+\.json$/.test(f)).sort();
  for (const f of all.slice(0, -14)) fs.unlinkSync(path.join(backups(), f));
}

const files = () => path.join(dir(), "files");
function saveFile(bytes, ext) {
  const name = `${globalThis.crypto.randomUUID()}.${ext}`;
  if (!isFile(name) || !bytes?.byteLength || bytes.byteLength > 80e6) throw new Error("Fayl qəbul edilmədi.");
  fs.mkdirSync(files(), { recursive: true });
  fs.writeFileSync(path.join(files(), name), Buffer.from(bytes));
  return name;
}
// Nə indiki məlumatda, nə də ehtiyat nüsxələrdə adı keçməyən fayllar silinir.
function sweepFiles(state) {
  if (!fs.existsSync(files())) return;
  const used = filesIn(state.items);
  try { for (const f of fs.existsSync(backups()) ? fs.readdirSync(backups()) : []) filesIn(json(path.join(backups(), f)).items, used); }
  catch { return; }
  for (const f of fs.readdirSync(files())) if (isFile(f) && !used.has(f)) fs.unlinkSync(path.join(files(), f));
}

// ---- Qovluqlardakı əsl fayllar. Hər fayl öz adı ilə ayrıca qovluqdadır ki, Word və başqaları onu adı ilə açsın.
const stores = () => path.join(dir(), "store");
const storePath = (i) => (isStore(i?.store) ? path.join(stores(), i.store, fileName(i.name)) : "");
const MAX = 500e6;
async function storeFile({ path: from, bytes, name }) {
  const store = globalThis.crypto.randomUUID(), clean = fileName(name || path.basename(from || "")), to = path.join(stores(), store, clean);
  if (from) {
    const st = await fs.promises.stat(from);
    if (!st.isFile()) throw new Error(`${clean}: qovluğu bütöv qoymaq olmur, içindəki faylları seç.`);
    if (st.size > MAX) throw new Error(`${clean}: 500 MB-dan böyükdür.`);
  } else if (!bytes?.byteLength || bytes.byteLength > MAX) throw new Error(`${clean}: fayl boşdur və ya çox böyükdür.`);
  await fs.promises.mkdir(path.dirname(to), { recursive: true });
  if (from) await fs.promises.copyFile(from, to); else await fs.promises.writeFile(to, Buffer.from(bytes));
  return { store, name: clean, size: (await fs.promises.stat(to)).size };
}
// Nə indiki məlumatda, nə də nüsxələrdə olmayan fayllar silinir.
function sweepStore(state) {
  if (!fs.existsSync(stores())) return;
  const used = new Set(), see = (items) => { for (const i of items || []) if (i.store) used.add(i.store); };
  see(state.items);
  try { for (const f of fs.existsSync(backups()) ? fs.readdirSync(backups()) : []) see(json(path.join(backups(), f)).items); } catch { return; }
  for (const id of fs.readdirSync(stores())) if (isStore(id) && !used.has(id)) fs.rmSync(path.join(stores(), id), { recursive: true, force: true });
}

module.exports = { stores, storePath, storeFile, sweepStore, files, saveFile, sweepFiles, load, save, dailyBackup, backups, dir };
