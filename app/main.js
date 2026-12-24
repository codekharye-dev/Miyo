const { app, BrowserWindow, ipcMain, Tray, Menu, globalShortcut, clipboard, shell, dialog } = require("electron");
const fs = require("fs");
const http = require("http");
const path = require("path");
const { TYPES, isWeb, upsert } = require("./store.js");

const PORT = 47615;
const icon = path.join(__dirname, "icons", process.platform === "win32" ? "icon.ico" : "128.png");
let win, tray, items = [], quitting = false;
const file = () => path.join(app.getPath("userData"), "items.json");

function read() {
  // Əvvəlki "TabRef" adı ilə saxlanılan qeydlər köçürülür.
  const old = path.join(app.getPath("appData"), "TabRef", "items.json");
  if (!fs.existsSync(file()) && fs.existsSync(old)) { fs.mkdirSync(path.dirname(file()), { recursive: true }); fs.copyFileSync(old, file()); }
  if (!fs.existsSync(file())) return [];
  try { return JSON.parse(fs.readFileSync(file(), "utf8")); }
  catch {
    // Zədələnmiş fayl üzərinə yazılmasın deyə kənara qoyulur.
    fs.renameSync(file(), file() + ".zedeli-" + Date.now());
    return [];
  }
}
// Əvvəl müvəqqəti fayla yazılır ki, işıq sönsə də məlumat yarımçıq qalmasın.
function write(next) {
  items = next;
  fs.writeFileSync(file() + ".tmp", JSON.stringify(items, null, 2));
  fs.renameSync(file() + ".tmp", file());
}
const show = () => { win.show(); win.focus(); };
function quickAdd() {
  const text = clipboard.readText().trim();
  show();
  win.webContents.send("quick-add", isWeb(text) ? text : "");
}

// Brauzer köməkçisi üçün qapı: yalnız bu kompüterdən və yalnız genişlənmələrdən qəbul edilir.
function serve() {
  const server = http.createServer((req, res) => {
    const origin = req.headers.origin || "";
    const reply = (code, body) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(body)); };
    if (req.headers.host !== `127.0.0.1:${PORT}` || (origin && !origin.startsWith("chrome-extension://"))) return reply(403, {});
    if (req.method === "GET" && req.url === "/groups") return reply(200, [...new Set(items.map((i) => i.group).filter(Boolean))]);
    if (req.method !== "POST" || req.url !== "/items" || !origin) return reply(404, {});
    let body = "";
    req.setEncoding("utf8");
    req.on("data", (c) => { body += c; if (body.length > 1e6) req.destroy(); });
    req.on("end", () => {
      try {
        const next = structuredClone(items);
        const text = (v) => (typeof v === "string" ? v : "");
        for (const d of JSON.parse(body))
          upsert(next, { url: isWeb(d.url) ? d.url : "", title: text(d.title), note: text(d.note), group: text(d.group), type: Object.hasOwn(TYPES, d.type) ? d.type : "" });
        // Toplu yığımda bölmə boş gəlir: yeni qeydlər Gələnlərə düşür.
        for (const i of next) i.type ||= "inbox";
        write(next);
        win.webContents.send("changed", items);
        reply(200, {});
      } catch { reply(400, {}); }
    });
  });
  server.on("error", () => dialog.showErrorBox("Miyo", `${PORT} portu məşğuldur, brauzer köməkçisi işləməyəcək.`));
  server.listen(PORT, "127.0.0.1");
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", show);
  app.on("before-quit", () => (quitting = true));
  app.on("will-quit", () => globalShortcut.unregisterAll());
  app.whenReady().then(() => {
    items = read();
    ipcMain.handle("load", () => items);
    ipcMain.handle("save", (_e, next) => write(next));

    win = new BrowserWindow({ width: 1000, height: 700, icon, autoHideMenuBar: true, webPreferences: { preload: path.join(__dirname, "preload.js") } });
    win.removeMenu();
    win.loadFile("app.html");
    win.webContents.setWindowOpenHandler(({ url }) => { if (isWeb(url)) shell.openExternal(url); return { action: "deny" }; });
    // Pəncərə bağlananda app saatın yanında işləməyə davam edir.
    win.on("close", (e) => { if (!quitting) { e.preventDefault(); win.hide(); } });

    tray = new Tray(icon);
    tray.setToolTip("Miyo");
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: "Aç", click: show },
      { label: "Yeni fikir (Ctrl+Alt+S)", click: quickAdd },
      { label: "Windows ilə birlikdə başlasın", type: "checkbox", checked: app.getLoginItemSettings().openAtLogin, click: (m) => app.setLoginItemSettings({ openAtLogin: m.checked }) },
      { type: "separator" },
      { label: "Çıxış", click: () => app.quit() },
    ]));
    tray.on("click", show);
    globalShortcut.register("Control+Alt+S", quickAdd);
    serve();
  });
}
