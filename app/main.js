const { app, BrowserWindow, ipcMain, Tray, Menu, Notification, globalShortcut, clipboard, shell, dialog, nativeTheme, protocol, net, session } = require("electron");
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const { isWeb, isFile } = require("./lib/model.js");
const data = require("./lib/data.js");
const web = require("./lib/web.js");
const { serve } = require("./lib/server.js");
const local = require("./lib/local.js");
const Cal = require("./lib/calendar.js");
const { createUpdater } = require("./lib/update.js");
const { newer } = require("./lib/update.js");
const { takeOver } = require("./lib/single.js");
const { takeShot } = require("./lib/shot.js");

// Gün sahələri gün/ay/il ardıcıllığı ilə görünsün.
app.commandLine.appendSwitch("lang", "en-GB");
const WIN = process.platform === "win32";
const icon = path.join(__dirname, "icons", WIN ? "icon.ico" : "128.png");
let win, tray, state, quitting = false, balloonItem = null, updater = null, fullBounds = null, clips = [], clipTimer = null, clipTurn = 0, lastClip = "", secret = "";

// Notlardakı şəkil və səslər miyo://files/<ad> ünvanı ilə oxunur.
protocol.registerSchemesAsPrivileged([{ scheme: "miyo", privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } }]);

const show = () => { if (win.isMinimized()) win.restore(); win.show(); win.focus(); };
function changed(added = 0, claude = null) { data.save(state); win.webContents.send("state", state, added, claude && { added: claude.added, edited: claude.edited, event: claude.event }); }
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
  notify(title, body);
}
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
  save: ({ items, plans, settings, events, snips }) => { Object.assign(state, { items, plans, settings, events, snips }); data.save(state); },
  open: (urls) => { for (const u of urls) if (isWeb(u)) shell.openExternal(u); },
  title: web.pageTitle,
  github: (force) => web.github(state.settings.githubUser, force),
  "set-token": (t) => { try { web.setToken(String(t || "").trim()); return ""; } catch (e) { return e.message; } },
  info: () => ({ version: app.getVersion(), changelog: require("./changelog.json"), hasToken: web.hasToken(), claude: !!claudeKey, startup: app.getLoginItemSettings().openAtLogin, win: WIN, mac: process.platform === "darwin" }),
  "update-state": () => updater.state(), "update-check": () => updater.check(), "update-load": () => updater.load(), "update-cancel": () => updater.cancel(), "update-apply": () => updater.apply(),
  shot, hide: () => win.hide(),
  "claude-access": claudeAccess, "claude-install": claudeInstall,
  "helper-folder": () => shell.openPath(helperDir()),
  "backup-folder": () => { fs.mkdirSync(data.backups(), { recursive: true }); return shell.openPath(data.backups()); },
  shortcut: () => WIN && shell.writeShortcutLink(path.join(app.getPath("desktop"), "Miyo.lnk"), { target: process.execPath, description: "Miyo", icon: process.execPath, iconIndex: 0 }),
  startup: (on) => app.setLoginItemSettings({ openAtLogin: on }),
  "save-file": (bytes, ext) => data.saveFile(bytes, ext),
  "save-as": saveAs, "save-many": saveMany, mini, notify, rates: web.rates,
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
  app.on("will-quit", () => globalShortcut.unregisterAll());
  app.whenReady().then(() => {
    state = data.load();
    data.dailyBackup();
    data.save(state);
    data.sweepFiles(state);
    try { claudeKey = fs.readFileSync(keyFile(), "utf8").trim(); } catch {}
    protocol.handle("miyo", (req) => {
      const u = new URL(req.url), name = u.pathname.slice(1);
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
    win.loadFile(path.join("ui", "index.html"));
    win.webContents.setWindowOpenHandler(({ url }) => { if (isWeb(url)) shell.openExternal(url); return { action: "deny" }; });
    // Səhifəyə atılan link appı əvəz etməsin.
    win.webContents.on("will-navigate", (e) => e.preventDefault());
    nativeTheme.on("updated", paintBar);
    // Pəncərə bağlananda app saatın yanında işləməyə davam edir.
    win.on("close", (e) => { if (!quitting) { e.preventDefault(); win.hide(); } });

    tray = new Tray(icon);
    tray.setToolTip("Miyo");
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: "Miyo-nu aç", click: show },
      { label: "Tez saxla (Ctrl+Alt+S)", click: quickAdd },
      { label: "Ekran şəkli (Ctrl+Alt+X)", click: shot },
      { label: "Hazır mətnlər (Ctrl+Alt+V)", click: snips },
      { type: "separator" },
      { label: "Çıxış", click: () => app.quit() },
    ]));
    tray.on("click", show);
    tray.on("balloon-click", openReminded);
    globalShortcut.register("Control+Alt+S", quickAdd);
    globalShortcut.register("Control+Alt+X", shot);
    globalShortcut.register("Control+Alt+V", snips);
    setInterval(remind, 20e3);
    updater = createUpdater({ get: (url, o) => net.fetch(url, o), version: app.getVersion(), electron: process.versions.electron, dir: path.join(data.dir(), "update"), appDir: path.dirname(process.execPath), can: WIN && app.isPackaged, send: (s) => { if (!win.isDestroyed()) win.webContents.send("update", s); }, quit: () => app.quit() });
    const lookForUpdate = () => { if (state.settings.autoUpdate !== false) updater.check(); };
    setTimeout(lookForUpdate, 8e3);
    setInterval(lookForUpdate, 6 * 36e5);
    serve(() => state, changed, (port) => dialog.showErrorBox("Miyo", `${port} portu məşğuldur, brauzer köməkçisi işləməyəcək.`), () => claudeKey, app.getVersion());
  });
});
