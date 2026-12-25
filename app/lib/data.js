const { app } = require("electron");
const fs = require("fs");
const path = require("path");
const Cal = require("./calendar.js");
const { cleanItem, cleanPlan, migrate, filesIn, isFile } = require("./model.js");

const dir = () => app.getPath("userData");
const file = () => path.join(dir(), "data.json");
const backups = () => path.join(dir(), "backups");
const DEFAULTS = { theme: "system", github: false, githubUser: "", history: true, welcomed: false, clipboard: false, colors: [], ai: "claude", room: "lavanda", wear: "", today: { date: "", rows: [] }, paws: {}, weekA: "", autoUpdate: true, lastVersion: "", toldUpdate: "" };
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
  fs.renameSync(`${file()}.tmp`, file());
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

module.exports = { files, saveFile, sweepFiles, load, save, dailyBackup, backups, dir };
