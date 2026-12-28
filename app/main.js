const { app, BrowserWindow, ipcMain, Tray, Menu, Notification, globalShortcut, clipboard, shell, dialog, nativeTheme, protocol, net, session } = require("electron");
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const { isWeb, isFile, addItem, cleanItem, cleanPlan, videoId, isStore, isPic, fileName } = require("./lib/model.js");
const data = require("./lib/data.js");
const web = require("./lib/web.js");
const { serve } = require("./lib/server.js");
const film = require("./lib/film.js"), Show = require("./lib/show.js");
const { createPair } = require("./lib/pair.js");
const { createPhone } = require("./lib/phone.js");
const local = require("./lib/local.js");
const Cal = require("./lib/calendar.js");
const { createUpdater } = require("./lib/update.js");
const { newer } = require("./lib/update.js");
const { takeOver } = require("./lib/single.js");
const { createSync } = require("./lib/sync.js"), sync = createSync();
const { createPet } = require("./lib/pet.js");
const { takeShot } = require("./lib/shot.js");

// Gün sahələri gün/ay/il ardıcıllığı ilə görünsün.
app.commandLine.appendSwitch("lang", "en-GB");
const WIN = process.platform === "win32";
// Kiçik yeniləmə Miyo.exe-ni dəyişmir, ona görə ikon ayrıca faylda da gəlir.
const catIcon = path.join(process.resourcesPath || "", "miyo.ico"), linkIcon = () => (fs.existsSync(catIcon) ? catIcon : process.execPath);
const deskLink = () => path.join(app.getPath("desktop"), "Miyo.lnk");
const icon = path.join(__dirname, "icons", WIN ? "icon.ico" : "128.png");
let win, tray, state, quitting = false, balloonItem = null, updater = null, pet = null, fullBounds = null, clips = [], clipTimer = null, clipTurn = 0, lastClip = "", secret = "";

// Notlardakı şəkil və səslər miyo://files/<ad> ünvanı ilə oxunur.
protocol.registerSchemesAsPrivileged([{ scheme: "miyo", privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } }]);

const show = () => { if (win.isMinimized()) win.restore(); win.show(); win.focus(); };
function changed(added = 0, claude = null) { const rev = sync.touched(state); data.save(state); pair?.note(); win.webContents.send("state", state, added, claude && { added: claude.added, edited: claude.edited, event: claude.event, pet: claude.pet }, rev); pet?.refresh(); }
async function quickAdd() {
  const copied = (await clipboard.readText().catch(() => "")).trim();
  show();
  win.webContents.send("quick-add", isWeb(copied) ? copied : "");
}
const snips = () => { show(); win.webContents.send("snips"); };
const overlay = () => ({ color: "#00000000", symbolColor: nativeTheme.shouldUseDarkColors ? "#D9D5E6" : "#2A2438", height: 40 });
const paintBar = () => { if (process.platform !== "darwin") win.setTitleBarOverlay(overlay()); };

function remind() {
  const now = Date.now(), due = state.items.filter((i) => i.remindAt && i.remindAt <= now && !i.done);
  const soon = Cal.alerts(state.events, now, state.settings.weekA), today = Cal.keyOf(new Date(now));
  if (!due.length && !soon.length) return;
  for (const i of due) i.remindAt = null;
  changed();
  const n = due.length + soon.length, title = n > 1 ? `Miyo ${n} şeyi xatırladır` : "Miyo xatırladır";
  const day = (key) => { const k = Cal.num(key) - Cal.num(today); return k === 0 ? "bu gün" : k === 1 ? "sabah" : `${k} gün sonra`; };
  const body = [...soon.map(({ e, key }) => `${e.title}: ${[day(key), e.time, e.place].filter(Boolean).join(", ")}`), ...due.map((i) => i.title)].join("\n").slice(0, 240);
  balloonItem = due[0]?.id || "calendar";
  if (!pet?.say(body, 15e3, [SNOOZE(body)])) notify(title, body);
}
const SNOOZE = (text) => ({ text: "10 dəq sonra", cmd: "snooze", arg: text });
// Pişiyə yazılan "20 dəq çay" kimi qısa taymerlər.
function petTimers() {
  const c = state.settings.pet, now = Date.now(), due = (c.timers || []).filter((t) => t.at <= now);
  if (!due.length) return;
  c.timers = c.timers.filter((t) => t.at > now); changed();
  const body = due.map((t) => t.t).join("\n");
  if (!pet?.say(body, 20e3, [SNOOZE(body)])) notify("Miyo xatırladır", body);
}
const addTimer = (t, min) => { const c = state.settings.pet, x = { id: crypto.randomUUID(), t: String(t).slice(0, 200), at: Date.now() + min * 6e4 }; c.timers = [...(c.timers || []), x].slice(-20); return x; };
// Quraşdırıcısız appda Windows bildirişləri çıxmaya bilər, saat yanındakı balon isə işləyir.
function notify(title, body) {
  if (WIN) tray.displayBalloon({ title, content: body, iconType: "none" });
  else { const n = new Notification({ title, body }); n.on("click", openReminded); n.show(); }
}
function openReminded() { show(); if (balloonItem) win.webContents.send("show-item", balloonItem); balloonItem = null; }

// Kopyalama tarixçəsi yalnız yaddaşdadır, diskə yazılmır. Parol menecerlərinin işarələdiyi mətnlər buraxılır.
const HIDDEN = ["ExcludeClipboardContentFromMonitorProcessing", "org.nspasteboard.ConcealedType", "x-kde-passwordManagerHint"];
const isHidden = async () => (await Promise.all(HIDDEN.map((f) => clipboard.has(`electron application/osclipboard;format="${f}"`).catch(() => false)))).some(Boolean);
async function watchClipboard(on) {
  clearTimeout(clipTimer);
  const turn = (clipTurn += 1);
  if (!on) { clips = []; return; }
  lastClip = await clipboard.readText().catch(() => "");
  const look = async () => {
    const t = await clipboard.readText().catch(() => "");
    if (t && t !== lastClip) {
      lastClip = t;
      if (t !== secret && t.length <= 20000 && !(await isHidden())) {
        clips = [{ text: t, at: Date.now() }, ...clips.filter((c) => c.text !== t)].slice(0, 60);
        win.webContents.send("clip", clips);
      }
    }
    if (turn === clipTurn) clipTimer = setTimeout(look, 700);
  };
  look();
}

// AI cavabı kopyalananda götürülür: yalnız bu sorğunun kodu olan mətn qayıdır, qalanına baxılmır.
let aiTurn = 0;
async function waitAnswer(code, before) {
  const skip = before.replace(/\r\n/g, "\n");
  const turn = (aiTurn += 1);
  while (turn === aiTurn) {
    // Windows sətir sonlarını dəyişir, müqayisə üçün eyniləşdirilir.
    const t = (await clipboard.readText().catch(() => "")).replace(/\r\n/g, "\n");
    if (turn === aiTurn && t !== skip && t.includes(code) && t.includes("rows")) { show(); return t; }
    await new Promise((r) => setTimeout(r, 500));
  }
  return "";
}

// Mini rejim: not digər pəncərələrin üstündə, ekranın kənarında qalır.
function mini(on) {
  if (on && !fullBounds) {
    fullBounds = win.getBounds();
    if (win.isMaximized()) win.unmaximize();
    const area = require("electron").screen.getDisplayMatching(fullBounds).workArea;
    win.setMinimumSize(340, 380);
    win.setBounds({ width: 420, height: Math.min(660, area.height - 40), x: area.x + area.width - 440, y: area.y + 20 });
    win.setAlwaysOnTop(true);
  } else if (!on && fullBounds) {
    win.setAlwaysOnTop(false);
    win.setBounds(fullBounds);
    win.setMinimumSize(820, 560);
    fullBounds = null;
  }
}

const safeName = (s) => String(s || "miyo").replace(/[<>:"/\\|?*\x00-\x1f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 90) || "miyo";
async function saveAs(name, bytes) {
  const { filePath, canceled } = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath("downloads"), safeName(name)) });
  if (canceled || !filePath) return false;
  fs.writeFileSync(filePath, Buffer.from(bytes));
  return true;
}
async function saveMany(list) {
  const { filePaths, canceled } = await dialog.showOpenDialog(win, { title: "Hara yazım?", properties: ["openDirectory", "createDirectory"], defaultPath: app.getPath("downloads") });
  if (canceled || !filePaths[0]) return 0;
  for (const { name, bytes } of list) {
    // Eyni adlı faylın üstünə yazılmır.
    const { name: base, ext } = path.parse(safeName(name));
    let target = path.join(filePaths[0], base + ext);
    for (let n = 2; fs.existsSync(target); n++) target = path.join(filePaths[0], `${base} ${n}${ext}`);
    fs.writeFileSync(target, Buffer.from(bytes));
  }
  return list.length;
}

// Proqram faylları özü işə düşmür, qovluqda göstərilir.
const RUNS = /\.(exe|com|scr|bat|cmd|ps1|psm1|vbs|vbe|js|jse|wsf|wsh|hta|msi|msp|reg|lnk|url|jar|cpl|pif|appref-ms|app|sh|command)$/i;
async function openStored(i) {
  const p = data.storePath(i);
  if (!p || !fs.existsSync(p)) return "Fayl tapılmadı.";
  if (RUNS.test(p)) { shell.showItemInFolder(p); return "Bu, proqram faylıdır. Miyo onu açmır, qovluqda göstərdi."; }
  return (await shell.openPath(p)) ? "Bu faylı açan proqram tapılmadı." : "";
}

// ---- Ekrandakı Miyo
// Qutuya düşən şey: fayl və şəkil Fayllara, link qutuya, mətn ideyalara. Qovluq seçilibsə, hamısı ora.
let lastKeep = null;
const clipNow = async () => {
  if (await isHidden()) return null;
  const text = (await clipboard.readText().catch(() => "")).trim();
  if (text) return text === secret ? null : { text };
  for (const i of await clipboard.read().catch(() => [])) if (i.types.includes("image/png")) return { img: async () => new Uint8Array(await (await i.getType("image/png")).arrayBuffer()) };
  return null;
};
async function petKeep({ files, text: raw, clip }, wanted) {
  if (clip) {
    const c = await clipNow();
    if (!c) return { error: "Kopyalanmış heç nə yoxdur." };
    if (c.img) files = [{ path: "", name: "image.png", bytes: await c.img() }]; else raw = c.text;
  }
  const plan = state.plans.find((p) => p.id === wanted && !p.done), planId = plan?.id || null, where = (x) => (plan ? `"${plan.name}" qovluğuna düşdü` : `${x} düşdü`);
  if (Array.isArray(files) && files.length) {
    const got = await handlers["store-files"](files), good = got.filter((f) => f.store);
    if (!good.length) return { error: got[0]?.error || "Fayl oxunmadı." };
    const now = new Date(), at = `${String(now.getDate()).padStart(2, "0")}.${String(now.getMonth() + 1).padStart(2, "0")}, ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const made = good.map((f) => addItem(state, { type: "file", ...f, title: /^image\.png$/i.test(f.name) ? `Şəkil ${at}` : f.name.replace(/\.[^.]+$/, ""), planId }));
    lastKeep = { items: made.map((i) => i.id) };
    changed(0, { pet: good.length > 1 ? `${good.length} fayl` : good[0].name });
    return { undo: true, message: `${good.length > 1 ? `${good.length} fayl ` : ""}${where("Fayllar bölməsinə")}` };
  }
  const value = String(raw || "").trim().slice(0, 20000), url = /^https?:\/\/\S+$/i.test(value) ? value : "";
  if (!value) return { error: "Boş şeyi saxlamıram." };
  const line = !url && !value.includes("\n"), soon = line && Cal.timer(value), when = line && !soon && !plan && Cal.parse(value);
  if (soon) {
    const t = addTimer(soon.title, soon.min); lastKeep = { timer: t.id, text: value }; changed();
    return { undo: true, message: `${soon.min < 60 ? `${soon.min} dəqiqə` : `${String(soon.min / 60).replace(".", ",")} saat`} sonra deyəcəm` };
  }
  if (when?.found) {
    const e = Cal.cleanEvent(when); state.events.push(e); lastKeep = { event: e.id, text: value }; changed(0, { pet: e.title });
    return { undo: true, message: `Təqvimə düşdü: ${Number(e.date.slice(8))} ${Cal.MONTHS[+e.date.slice(5, 7) - 1]}${e.time ? `, ${e.time}` : ""}` };
  }
  const type = url ? (videoId(url) ? "video" : plan ? "link" : "inbox") : "idea";
  const item = addItem(state, url ? { url, type, planId } : { title: value.split("\n")[0].slice(0, 200), note: value.includes("\n") || value.length > 200 ? value.slice(0, 5000) : "", type, planId });
  lastKeep = { items: [item.id], text: url ? "" : value };
  changed(0, { pet: url || item.title });
  if (url && !item.title) web.pageTitle(url).then((t) => { const i = state.items.find((x) => x.id === item.id); if (i && !i.title && t) { i.title = t; changed(); } });
  return { undo: true, message: where({ video: "Videolara", inbox: "Gələnlərə", idea: "İdeyalara" }[type] || "") };
}
function petUndo() {
  const k = lastKeep; lastKeep = null;
  if (!k) return "";
  if (k.items) state.items = state.items.filter((i) => !k.items.includes(i.id));
  if (k.event) state.events = state.events.filter((e) => e.id !== k.event);
  if (k.timer) state.settings.pet.timers = state.settings.pet.timers.filter((t) => t.id !== k.timer);
  changed();
  return k.text || "";
}
// ---- Telefon: eyni qutu, yalnız Wi-Fi ilə
const phone = createPhone({
  root: __dirname, keyFile: () => path.join(data.dir(), "phone.key"), onError: (e) => console.error("Telefon:", e),
  api: {
    keep: async (job, plan) => { const mine = lastKeep, r = await petKeep(job, plan); lastKeep = mine; if (r.message) pet?.say(`Telefondan gəldi. ${r.message}`, 6000); return r; },
    state: () => { const { rows, agenda, recent } = petInfo(); const lib = state.items.filter((i) => i.type === "show" && !i.done), small = (i) => ({ id: i.id, t: i.title, sub: i.show.kind === "serial" && i.show.seen ? `${Show.code(Show.next(i.show))}, qalıb ${Show.left(i.show)}` : [i.show.year || "", i.show.kind === "serial" ? "Serial" : "Film"].filter(Boolean).join(", "), poster: i.show.poster, fresh: i.show.fresh, now: Show.status(i) === "on" }); return { shows: [...lib.filter((i) => Show.status(i) === "on").sort((a, b) => b.show.last - a.show.last), ...lib.filter((i) => Show.status(i) === "want")].slice(0, 60).map(small), rows, agenda, recent: recent.map((r) => ({ ...r, link: itemOf(r.id)?.url || "" })), plans: state.plans.filter((p) => !p.done).slice(0, 60).map(({ id, name }) => ({ id, name })), host: phone.info().host, port: phone.info().port }; },
    file: (id) => { const i = itemOf(id), p = i?.type === "file" && data.storePath(i); return p && fs.existsSync(p) ? p : ""; },
    act: async (cmd, arg) => { if (!["today-add", "today-tick", "show-tick"].includes(cmd) || typeof arg !== "string") return false; win.webContents.send("pet-run", cmd, arg.slice(0, 300)); await new Promise((r) => setTimeout(r, 250)); },
  },
});
// Baxılan serialların yeni bölümü gündə bir dəfə yoxlanır, çıxanda pişik deyir.
async function newEpisodes() {
  const news = [];
  for (const { id } of state.items.filter((i) => i.type === "show" && i.show.kind === "serial" && i.show.src && !i.show.drop && !i.show.ended && (i.show.on || i.done) && Date.now() - i.show.at > 20 * 36e5).slice(0, 40)) {
    const old = itemOf(id), m = old && await film.more(old.show.src, "", true).catch(() => null), i = itemOf(id);
    if (!m?.show || !i) continue;
    const { eps, aired, soon, back, ended, at } = m.show, more = i.show.aired > 0 && aired > i.show.aired, all = i.show.seen >= i.show.aired;
    Object.assign(i.show, { eps, aired, soon, back: back || i.show.back, ended, at });
    if (more && all) { i.show.fresh = true; i.done = false; i.doneAt = null; i.show.on = true; news.push([i, `${i.title}: ${Show.code(Show.next(i.show))} çıxıb`]); }
    changed();
  }
  if (!news.length) return;
  const body = news.map(([, t]) => t).join("\n").slice(0, 240);
  if (!pet?.say(body, 20e3, [{ text: "Bax", cmd: "open-item", arg: news[0][0].id }])) notify("Yeni bölüm", body);
}
let pair = null;
let focusNow = { total: 0 };
const itemOf = (id) => state.items.find((i) => i.id === id);
const petInfo = () => {
  const key = Cal.keyOf(new Date()), hour = new Date().toTimeString().slice(0, 5), t = state.settings.today;
  return {
    focus: focusNow, rows: (t?.date === key ? t.rows : (t?.rows || []).filter((r) => !r.done)).slice(0, 20).map(({ id, t: text, done }) => ({ id, t: text, done })),
    agenda: Cal.agenda(state.events.filter((e) => !e.done), key, 1, state.settings.weekA).filter(({ e }) => !e.time || (e.end || e.time) >= hour).slice(0, 4).map(({ e }) => ({ t: e.title, time: e.time, place: e.place })),
    recent: state.items.filter((i) => !i.done && i.type !== "note").sort((a, b) => b.created - a.created).slice(0, 12).map((i) => ({ id: i.id, type: i.type, t: (i.title || i.url || i.name || "").slice(0, 120), url: !!i.url })),
  };
};
function startPet() {
  pet = createPet({
    settings: () => state.settings, plans: () => state.plans.filter((p) => !p.done).slice(0, 40).map(({ id, name }) => ({ id, name })), info: petInfo, busy: () => focusNow.total > 0, save: () => changed(), keep: petKeep,
    actions: {
      show, shot, snips, undo: petUndo, dragIcon: path.join(__dirname, "icons", "48.png"),
      // Bu gün siyahısı və fokus pəncərədə yaşayır, pişik ona əmr göndərir.
      run: (cmd, arg) => {
        if (cmd === "snooze") { pet.say("Yaxşı, 10 dəqiqədən sonra yenə deyəcəm.", 3000); addTimer(arg, 10); return changed(); }
        if (cmd === "timer-off") { state.settings.pet.timers = (state.settings.pet.timers || []).filter((t) => t.id !== arg); return changed(); }
        if (cmd === "open-item") { show(); return win.webContents.send("show-item", arg); }
        win.webContents.send("pet-run", cmd, arg);
      },
      use: async (id) => { const i = itemOf(id); if (!i) return; if (i.type === "file") { const e = await openStored(i); if (e) pet.say(e); } else if (isWeb(i.url)) shell.openExternal(i.url); else { show(); win.webContents.send("show-item", id); } },
      copy: (id) => { const i = itemOf(id); if (i) clipboard.writeText(i.url || [i.title, i.note].filter(Boolean).join("\n")); },
      fileOf: (id) => { const i = itemOf(id), p = i?.type === "file" && data.storePath(i); return p && fs.existsSync(p) ? p : ""; },
      clip: async () => { const c = await clipNow(); return c && (c.img ? { kind: "image" } : { kind: "text", text: c.text.slice(0, 90) }); },
      gone: () => { changed(); notify("Miyo", "Ekrandan getdim. Ayarlardan və ya saatın yanından geri çağıra bilərsən."); },
      today: () => { const rows = (state.settings.today?.rows || []).filter((r) => !r.done).slice(0, 8); return rows.length ? rows.map((r) => ({ label: r.t.slice(0, 60).replace(/&/g, "&&"), click: show })) : [{ label: "Bu gün üçün iş yazılmayıb", enabled: false }]; },
    },
  });
  if (state.settings.pet.on) pet.show();
}

// Claude girişi yalnız istifadəçi icazə verəndə açılır: açar faylı onda yaranır, söndürüləndə silinir.
const keyFile = () => path.join(data.dir(), "claude.key");
let claudeKey = "";
function claudeAccess(on) {
  if (on) { claudeKey = require("crypto").randomBytes(24).toString("hex"); fs.writeFileSync(keyFile(), claudeKey, { mode: 0o600 }); }
  else { claudeKey = ""; fs.rmSync(keyFile(), { force: true }); }
}
async function claudeInstall() {
  const file = app.isPackaged ? path.join(path.dirname(process.execPath), "Miyo.mcpb") : path.join(__dirname, "..", "dist", "Miyo.mcpb");
  if (!fs.existsSync(file)) return "missing";
  if (await shell.openPath(file)) { shell.showItemInFolder(file); return "folder"; }
  return "";
}

async function shot() {
  const seen = win.isVisible() && !win.isMinimized(), png = await takeShot(win);
  if (png !== undefined) { show(); win.webContents.send("shot", png); } else if (seen) show();
}

const helperDir = () => app.isPackaged ? path.join(path.dirname(process.execPath), "extension") : path.join(__dirname, "..", "extension");

const handlers = {
  load: () => state,
  // Pəncərə yalnız öz hissəsini yazır; tab tarixçəsinə əsas proses cavabdehdir.
  save: ({ items, plans, settings, events, snips, rev }) => { const behind = sync.merge(state, { items, plans, settings, events, snips }, rev); if (behind) changed(); else { data.save(state); pair?.note(); pet?.refresh(); } },
  open: (urls) => { for (const u of urls) if (isWeb(u)) shell.openExternal(u); },
  title: web.pageTitle,
  github: (force) => web.github(state.settings.githubUser, force),
  "set-token": (t) => { try { web.setToken(String(t || "").trim()); return ""; } catch (e) { return e.message; } },
  info: () => ({ version: app.getVersion(), changelog: require("./changelog.json"), hasToken: web.hasToken(), claude: !!claudeKey, startup: app.getLoginItemSettings().openAtLogin, win: WIN, mac: process.platform === "darwin" }),
  "update-state": () => updater.state(), "update-check": () => updater.check(), "update-load": () => updater.load(), "update-cancel": () => updater.cancel(), "update-apply": () => updater.apply(),
  shot, hide: () => win.hide(),
  pair: () => pair.look(), "pair-on": (fresh) => pair.start(!!fresh), "pair-off": () => pair.stop(),
  "show-search": (q, hint) => film.search(String(q || "").slice(0, 200), hint || {}), "show-more": (src, q) => film.more(String(src || ""), String(q || "")),
  phone: () => phone.info(), "phone-new": () => { phone.renew(); return phone.info(); },
  "phone-set": async (on) => { const error = on ? await phone.start() : (phone.stop(), ""); return { ...phone.info(), error }; },
  "focus-now": (f) => { focusNow = f; pet?.refresh(); },
  "pet-on": (on) => { state.settings.pet.on = !!on; data.save(state); if (on) pet.show(); else pet.hide(); }, "pet-look-again": () => pet?.refit(),
  quit: () => app.quit(),
  "claude-access": claudeAccess, "claude-install": claudeInstall,
  "helper-folder": () => shell.openPath(helperDir()),
  "backup-folder": () => { fs.mkdirSync(data.backups(), { recursive: true }); return shell.openPath(data.backups()); },
  shortcut: () => WIN && shell.writeShortcutLink(deskLink(), { target: process.execPath, description: "Miyo", icon: linkIcon(), iconIndex: 0 }),
  startup: (on) => app.setLoginItemSettings({ openAtLogin: on }),
  "store-files": async (list) => { const out = []; for (const f of Array.isArray(list) ? list.slice(0, 200) : []) try { out.push(await data.storeFile(f)); } catch (e) { out.push({ error: e.code ? "Fayl oxunmadı." : e.message }); } return out; },
  "pick-files": async () => { const r = await dialog.showOpenDialog(win, { title: "Fayl seç", properties: ["openFile", "multiSelections"] }); return r.canceled ? [] : handlers["store-files"](r.filePaths.map((p) => ({ path: p }))); },
  "open-file": openStored, "show-file": (i) => { const p = data.storePath(i); if (p && fs.existsSync(p)) shell.showItemInFolder(p); },
  "copy-out": async (i) => { const p = data.storePath(i); return p && fs.existsSync(p) ? saveAs(i.name, fs.readFileSync(p)) : false; },
  "pack-store": (list) => { let room = 60e6; const out = {}; for (const i of list) { const p = data.storePath(i); if (!p || !fs.existsSync(p) || i.size > room) continue; room -= i.size; out[i.store] = { name: i.name, b64: fs.readFileSync(p).toString("base64") }; } return out; },
  "unpack-store": (map) => { for (const [id, f] of Object.entries(map || {})) { const p = data.storePath({ store: id, name: f?.name }); if (!p || fs.existsSync(p)) continue; fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, Buffer.from(String(f.b64), "base64")); } },
  "save-file": (bytes, ext) => data.saveFile(bytes, ext),
  "save-as": saveAs, "save-many": saveMany, mini, notify: (title, body, buttons) => { if (!pet?.say(`${title}\n${body}`, 15e3, buttons || [])) notify(title, body); }, rates: web.rates,
  "pack-files": (names) => Object.fromEntries(names.filter(isFile).map((n) => [n, path.join(data.files(), n)]).filter(([, p]) => fs.existsSync(p)).map(([n, p]) => [n, fs.readFileSync(p).toString("base64")])),
  "unpack-files": (map) => {
    fs.mkdirSync(data.files(), { recursive: true });
    for (const [n, b64] of Object.entries(map || {})) if (isFile(n) && !fs.existsSync(path.join(data.files(), n))) fs.writeFileSync(path.join(data.files(), n), Buffer.from(String(b64), "base64"));
  },
  "print-note": async (title) => saveAs(`${title}.pdf`, await win.webContents.printToPDF({ pageSize: "A4", printBackground: true, margins: { top: 0.5, bottom: 0.5, left: 0.5, right: 0.5 } })),
  mic: () => process.platform !== "darwin" || require("electron").systemPreferences.askForMediaAccess("microphone"),
  clip: async (on) => { if (typeof on === "boolean") await watchClipboard(on); return clips; },
  "clip-copy": (t) => { lastClip = t; return clipboard.writeText(t); },
  "clip-clear": () => { clips = []; return clips; },
  "copy-secret": (t) => { secret = t; return clipboard.writeText(t); },
  "ai-models": local.models, "ai-run": local.run, "ai-wait": waitAnswer, "ai-stop": () => { aiTurn += 1; local.stop(); },
  "clear-history": () => { state.sessions = []; state.live = null; changed(); },
  "drop-session": (id) => { state.sessions = state.sessions.filter((s) => s.id !== id); changed(); },
  theme: (t) => { nativeTheme.themeSource = t; paintBar(); },
};

takeOver(app).then((mine) => {
  if (!mine) return app.exit();
  // Daha yeni versiya açılırsa, bu bağlanıb yerini ona verir.
  app.on("second-instance", (_e, _argv, _cwd, other) => { if (newer(other?.version, app.getVersion())) app.quit(); else if (win) show(); });
  app.on("activate", () => win && show());
  app.on("before-quit", () => (quitting = true));
  app.on("will-quit", () => { globalShortcut.unregisterAll(); pair?.flush(); });
  app.whenReady().then(() => {
    state = data.load();
    state.settings.pet = { on: true, edge: "bottom", x: 0.72, walk: true, planId: "", size: "s", ...state.settings.pet };
    sync.start(state);
    data.dailyBackup();
    data.save(state);
    data.sweepFiles(state);
    data.sweepStore(state);
    try { claudeKey = fs.readFileSync(keyFile(), "utf8").trim(); } catch {}
    protocol.handle("miyo", (req) => {
      const u = new URL(req.url), name = u.pathname.slice(1);
      if (u.hostname === "store") {
        const [id, raw] = name.split("/"), file = fileName(decodeURIComponent(raw || ""));
        if (!isStore(id) || !isPic(file)) return new Response("", { status: 404 });
        return net.fetch(pathToFileURL(path.join(data.stores(), id, file)).href);
      }
      if (u.hostname !== "files" || !isFile(name)) return new Response("", { status: 404 });
      return net.fetch(pathToFileURL(path.join(data.files(), name)).href, { headers: req.headers });
    });
    // Pəncərəyə yalnız mikrofon və kopyalama icazəsi verilir, qalan hər şey bağlıdır.
    const allowed = (p, d) => p === "clipboard-sanitized-write" || (p === "media" && !(d?.mediaTypes || [d?.mediaType]).includes("video"));
    session.defaultSession.setPermissionRequestHandler((_w, p, done, d) => done(allowed(p, d)));
    session.defaultSession.setPermissionCheckHandler((_w, p, _o, d) => allowed(p, d));
    watchClipboard(state.settings.clipboard);
    nativeTheme.themeSource = state.settings.theme;
    for (const [name, fn] of Object.entries(handlers)) ipcMain.handle(name, (_e, ...args) => fn(...args));

    win = new BrowserWindow({
      width: 1180, height: 780, minWidth: 820, minHeight: 560, icon, title: "Miyo",
      backgroundColor: nativeTheme.shouldUseDarkColors ? "#1B1824" : "#E8E6EF",
      titleBarStyle: "hidden", ...(process.platform !== "darwin" && { titleBarOverlay: overlay() }),
      webPreferences: { preload: path.join(__dirname, "preload.js"), backgroundThrottling: false },
    });
    win.removeMenu();
    if (WIN && app.isPackaged && fs.existsSync(catIcon)) {
      win.setAppDetails({ appId: "codekharye.Miyo", appIconPath: catIcon, appIconIndex: 0, relaunchCommand: `"${process.execPath}"`, relaunchDisplayName: "Miyo" });
      // Masaüstündəki öz qısayolumuz köhnə ikonla qalıbsa, düzəlir. Başqa qısayollara toxunulmur.
      try { const l = shell.readShortcutLink(deskLink()); if (l.target.toLowerCase() === process.execPath.toLowerCase() && l.icon !== catIcon) shell.writeShortcutLink(deskLink(), "update", { target: l.target, icon: catIcon, iconIndex: 0 }); } catch {}
    }
    win.loadFile(path.join("ui", "index.html"));
    win.webContents.setWindowOpenHandler(({ url }) => { if (isWeb(url)) shell.openExternal(url); return { action: "deny" }; });
    // Səhifəyə atılan link appı əvəz etməsin.
    win.webContents.on("will-navigate", (e) => e.preventDefault());
    nativeTheme.on("updated", paintBar);
    // Pəncərə bağlananda app saatın yanında işləməyə davam edir.
    win.on("close", (e) => {
      if (quitting) return;
      if (state.settings.tray === false) { quitting = true; return app.quit(); }
      e.preventDefault(); win.hide();
      if (!state.settings.toldTray) { state.settings.toldTray = true; changed(); const t = "Bağlanmadım, arxada işləyirəm. Saatın yanındakı ikonumdan məni aça bilərsən."; if (!pet?.say(t, 9000)) notify("Miyo", t); }
    });

    tray = new Tray(icon);
    tray.setToolTip("Miyo");
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: "Miyo-nu aç", click: show },
      { label: "Tez saxla (Ctrl+Alt+S)", click: quickAdd },
      { label: "Ekran şəkli (Ctrl+Alt+X)", click: shot },
      { label: "Hazır mətnlər (Ctrl+Alt+V)", click: snips },
      { label: "Miyo ekranda gəzsin", type: "checkbox", checked: state.settings.pet.on, id: "pet", click: (m) => { handlers["pet-on"](m.checked); changed(); } },
      { type: "separator" },
      { label: "Çıxış", click: () => app.quit() },
    ]));
    tray.on("click", show);
    tray.on("balloon-click", openReminded);
    startPet();
    globalShortcut.register("Control+Alt+S", quickAdd);
    globalShortcut.register("Control+Alt+X", shot);
    globalShortcut.register("Control+Alt+V", snips);
    setTimeout(newEpisodes, 45e3); setInterval(newEpisodes, 3 * 36e5);
    pair = createPair({ dir: data.dir, state: () => state, clean: { items: cleanItem, plans: cleanPlan, events: Cal.cleanEvent, snips: Cal.cleanSnip }, applied: () => changed(), storePath: data.storePath, onState: (s) => win.webContents.send("pair-info", s), urls: app.isPackaged ? null : process.env.MIYO_RELAY?.split(",") });
    if (pair.wanted()) pair.start();
    if (phone.wanted()) phone.start().then((e) => { if (e) console.error(e); });
    globalShortcut.register("Control+Alt+M", () => { if (!pet?.summon()) quickAdd(); });
    setInterval(remind, 20e3); setInterval(petTimers, 1000);
    updater = createUpdater({ get: (url, o) => net.fetch(url, o), version: app.getVersion(), electron: process.versions.electron, dir: path.join(data.dir(), "update"), appDir: path.dirname(process.execPath), can: WIN && app.isPackaged, send: (s) => { if (!win.isDestroyed()) win.webContents.send("update", s); }, quit: () => app.quit() });
    const lookForUpdate = () => { if (state.settings.autoUpdate !== false) updater.check(); };
    setTimeout(lookForUpdate, 8e3);
    setInterval(lookForUpdate, 6 * 36e5);
    serve(() => state, changed, (port) => dialog.showErrorBox("Miyo", `${port} portu məşğuldur, brauzer köməkçisi işləməyəcək.`), () => claudeKey, app.getVersion());
  });
});
