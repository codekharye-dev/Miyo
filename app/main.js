const { app, BrowserWindow, ipcMain, Tray, Menu, Notification, globalShortcut, clipboard, shell, dialog, nativeTheme } = require("electron");
const fs = require("fs");
const path = require("path");
const { isWeb } = require("./lib/model.js");
const data = require("./lib/data.js");
const web = require("./lib/web.js");
const { serve } = require("./lib/server.js");

const WIN = process.platform === "win32";
const icon = path.join(__dirname, "icons", WIN ? "icon.ico" : "128.png");
let win, tray, state, quitting = false, balloonItem = null;

const show = () => { if (win.isMinimized()) win.restore(); win.show(); win.focus(); };
function changed(added = 0) { data.save(state); win.webContents.send("state", state, added); }
function quickAdd() {
  const copied = clipboard.readText().trim();
  show();
  win.webContents.send("quick-add", isWeb(copied) ? copied : "");
}
const overlay = () => ({ color: "#00000000", symbolColor: nativeTheme.shouldUseDarkColors ? "#D9D5E6" : "#2A2438", height: 40 });
const paintBar = () => { if (process.platform !== "darwin") win.setTitleBarOverlay(overlay()); };

function remind() {
  const due = state.items.filter((i) => i.remindAt && i.remindAt <= Date.now() && !i.done);
  if (!due.length) return;
  for (const i of due) i.remindAt = null;
  changed();
  const title = due.length > 1 ? `Miyo ${due.length} şeyi xatırladır` : "Miyo xatırladır";
  const body = due.map((i) => i.title).join("\n").slice(0, 240);
  balloonItem = due[0].id;
  // Quraşdırıcısız appda Windows bildirişləri çıxmaya bilər, saat yanındakı balon isə işləyir.
  if (WIN) tray.displayBalloon({ title, content: body, iconType: "none" });
  else { const n = new Notification({ title, body }); n.on("click", openReminded); n.show(); }
}
function openReminded() { show(); win.webContents.send("show-item", balloonItem); }

const helperDir = () => app.isPackaged ? path.join(path.dirname(process.execPath), "extension") : path.join(__dirname, "..", "extension");

const handlers = {
  load: () => state,
  // Pəncərə yalnız öz hissəsini yazır; tab tarixçəsinə əsas proses cavabdehdir.
  save: ({ items, plans, settings }) => { Object.assign(state, { items, plans, settings }); data.save(state); },
  open: (urls) => { for (const u of urls) if (isWeb(u)) shell.openExternal(u); },
  title: web.pageTitle,
  github: (force) => web.github(state.settings.githubUser, force),
  "set-token": (t) => { try { web.setToken(String(t || "").trim()); return ""; } catch (e) { return e.message; } },
  info: () => ({ version: app.getVersion(), hasToken: web.hasToken(), startup: app.getLoginItemSettings().openAtLogin, win: WIN, mac: process.platform === "darwin" }),
  "helper-folder": () => shell.openPath(helperDir()),
  "backup-folder": () => { fs.mkdirSync(data.backups(), { recursive: true }); return shell.openPath(data.backups()); },
  shortcut: () => WIN && shell.writeShortcutLink(path.join(app.getPath("desktop"), "Miyo.lnk"), { target: process.execPath, description: "Miyo", icon: process.execPath, iconIndex: 0 }),
  startup: (on) => app.setLoginItemSettings({ openAtLogin: on }),
  "clear-history": () => { state.sessions = []; state.live = null; changed(); },
  "drop-session": (id) => { state.sessions = state.sessions.filter((s) => s.id !== id); changed(); },
  theme: (t) => { nativeTheme.themeSource = t; paintBar(); },
};

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", show);
  app.on("activate", () => win && show());
  app.on("before-quit", () => (quitting = true));
  app.on("will-quit", () => globalShortcut.unregisterAll());
  app.whenReady().then(() => {
    state = data.load();
    data.dailyBackup();
    data.save(state);
    nativeTheme.themeSource = state.settings.theme;
    for (const [name, fn] of Object.entries(handlers)) ipcMain.handle(name, (_e, ...args) => fn(...args));

    win = new BrowserWindow({
      width: 1180, height: 780, minWidth: 820, minHeight: 560, icon, title: "Miyo",
      backgroundColor: nativeTheme.shouldUseDarkColors ? "#1B1824" : "#E8E6EF",
      titleBarStyle: "hidden", ...(process.platform !== "darwin" && { titleBarOverlay: overlay() }),
      webPreferences: { preload: path.join(__dirname, "preload.js") },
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
      { type: "separator" },
      { label: "Çıxış", click: () => app.quit() },
    ]));
    tray.on("click", show);
    tray.on("balloon-click", openReminded);
    globalShortcut.register("Control+Alt+S", quickAdd);
    setInterval(remind, 20e3);
    serve(() => state, changed, (port) => dialog.showErrorBox("Miyo", `${port} portu məşğuldur, brauzer köməkçisi işləməyəcək.`));
  });
}
