// Ekranda gəzən Miyo: kiçik şəffaf pəncərə. Aşağı və ya yuxarı kənarda gəzir, qutusuna atılan hər şey Miyo-ya düşür.
const { BrowserWindow, Menu, screen, ipcMain, powerMonitor } = require("electron");
const path = require("path");
// Bağlı halda yalnız pişiyin özü qədər yer tutur ki, ətrafına klikləmək mümkün olsun.
const SMALL = { width: 150, height: 172 }, BIG = { width: 330, height: 400 };
const TICK = 33;

function createPet({ settings, plans, save, keep, actions, onError }) {
  let win = null, timer = null, open = false, big = false, held = null, mode = "sit", dir = 1, until = 0, hiddenUntil = 0, x = 0, edge = "bottom", sayTimer = null;
  const alive = () => win && !win.isDestroyed(), send = (name, data) => { if (alive()) win.webContents.send(name, data); };
  const conf = () => (settings().pet ||= { on: true, edge: "bottom", x: 0.72, walk: true, planId: "" });
  const areaAt = () => screen.getDisplayNearestPoint({ x: Math.round(x), y: 0 }).workArea;
  let area = null;
  // Gizli pəncərəyə verilən "həmişə üstdə" Windows-da göstəriləndə itir, ona görə hər göstərilmədən sonra yenidən verilir.
  // Aşağı səviyyələr isə tapşırıq panelinin altında qalır, "screen-saver" bunun üçündür.
  const raise = () => { if (!alive()) return; win.setAlwaysOnTop(false); win.setAlwaysOnTop(true, "screen-saver"); };
  const clampX = () => { x = Math.max(area.x + SMALL.width / 2, Math.min(area.x + area.width - SMALL.width / 2, x)); };
  // Pişik həmişə pəncərənin kənarına yapışıqdır, ona görə qutu açılanda yerindən tərpənmir.
  function put(y = null) {
    if (!alive()) return;
    const s = big ? BIG : SMALL;
    let left = Math.round(x - s.width / 2), shift = 0;
    const min = area.x, max = area.x + area.width - s.width;
    if (big && (left < min || left > max)) { const to = Math.max(min, Math.min(max, left)); shift = left - to; left = to; }
    win.setBounds({ x: left, y: Math.round(y ?? (edge === "top" ? area.y : area.y + area.height - s.height)), ...s });
    if (big) send("pet-shift", shift);
  }
  function look() { send("pet-look", { edge, mode, dir, open, wear: settings().wear || "", dark: false, plans: plans(), planId: conf().planId || "" }); }
  function setMode(m, ms) { if (mode !== m) { mode = m; send("pet-mode", { mode, dir }); } until = Date.now() + ms; }
  function think() {
    if (!open && !held) raise();
    if (open || held || !conf().walk) return setMode(mode === "sleep" && !open && !held ? "sleep" : "sit", 4000);
    if (powerMonitor.getSystemIdleTime() > 240) return setMode("sleep", 20000);
    if (mode === "walk") return setMode("sit", 7000 + Math.random() * 14000);
    dir = Math.random() < 0.5 ? -1 : 1;
    if (x < area.x + 220) dir = 1; if (x > area.x + area.width - 220) dir = -1;
    send("pet-mode", { mode: "walk", dir }); mode = "walk"; until = Date.now() + 3500 + Math.random() * 6500;
  }
  function tick() {
    if (!alive() || !win.isVisible()) return;
    if (held) { const p = screen.getCursorScreenPoint(); area = screen.getDisplayNearestPoint(p).workArea; x = p.x - held.dx; const y = p.y - held.dy; held.y = y; win.setBounds({ x: Math.round(x - SMALL.width / 2), y: Math.round(y), ...SMALL }); return; }
    if (Date.now() > until) think();
    if (mode === "walk" && !open) { const old = x; x += dir * 1.5; clampX(); if (x === old) { dir = -dir; send("pet-mode", { mode, dir }); } put(); }
  }
  // Buraxılanda ən yaxın kənara enir və ya qalxır.
  function land(y, want) {
    big = false;
    edge = want || (y + SMALL.height / 2 < area.y + area.height / 2 ? "top" : "bottom");
    clampX();
    const to = edge === "top" ? area.y : area.y + area.height - SMALL.height, from = y, start = Date.now();
    look(); setMode("sit", 5000);
    const fall = setInterval(() => { const k = Math.min(1, (Date.now() - start) / 260); if (!alive() || held) return clearInterval(fall); put(from + (to - from) * k * k); if (k === 1) { clearInterval(fall); send("pet-land"); Object.assign(conf(), { edge, x: (x - area.x) / area.width }); save(); } }, 16);
  }
  function setOpen(on, focus = true) {
    if (!alive() || open === on) return;
    open = on; clearTimeout(sayTimer);
    if (on) { big = true; win.setFocusable(true); win.setSkipTaskbar(true); raise(); put(); look(); if (focus) { win.focus(); } setMode("sit", 5000); }
    else { look(); setTimeout(() => { if (open || !alive()) return; big = false; win.setFocusable(false); raise(); put(); }, 180); }
  }
  // Miyo danışır: xatırlatma, saxlanılan fayl. Fokusu oğurlamır.
  function say(text, ms = 7000) {
    if (!alive() || !win.isVisible() || open || held) return false;
    clearTimeout(sayTimer);
    if (mode === "sleep" || mode === "walk") setMode("sit", ms + 2000); else until = Date.now() + ms + 2000;
    big = true; put(); send("pet-say", String(text).slice(0, 220));
    sayTimer = setTimeout(() => { send("pet-say", ""); setTimeout(() => { if (!open && alive()) { big = false; put(); } }, 180); }, ms);
    return true;
  }
  function menu() {
    setOpen(false);
    const c = conf();
    Menu.buildFromTemplate([
      { label: "Miyo-nu aç", click: actions.show }, { label: "Tez fikir yaz", click: () => setOpen(true) }, { type: "separator" },
      { label: "Ekran şəkli çək", accelerator: "Ctrl+Alt+X", registerAccelerator: false, click: actions.shot }, { label: "Hazır mətnlər", accelerator: "Ctrl+Alt+V", registerAccelerator: false, click: actions.snips },
      { label: "25 dəqiqə fokus", click: actions.focus }, { label: "Bu günün işləri", submenu: actions.today() }, { type: "separator" },
      { label: "Gəzsin", type: "checkbox", checked: c.walk, click: (m) => { c.walk = m.checked; setMode("sit", 500); save(); } },
      { label: edge === "top" ? "Aşağı en" : "Yuxarı qalx", click: () => land(edge === "top" ? area.y : area.y + area.height - SMALL.height, edge === "top" ? "bottom" : "top") },
      { label: "1 saat gizlən", click: () => { hiddenUntil = Date.now() + 36e5; win.hide(); setTimeout(() => { if (alive() && conf().on && Date.now() >= hiddenUntil - 1000) win.showInactive(); }, 36e5); } },
      { label: "Ekrandan götür", click: () => { c.on = false; save(); hide(); actions.gone(); } },
    ]).popup({ window: win });
  }

  const from = (e) => alive() && e.sender === win.webContents;
  const on = (name, fn) => ipcMain.on(name, (e, ...a) => { if (from(e)) fn(...a); });
  on("pet-ready", () => { look(); if (!win.isVisible()) win.showInactive(); });
  on("pet-toggle", () => setOpen(!open)); on("pet-open", () => setOpen(true, false)); on("pet-close", () => setOpen(false));
  on("pet-menu", menu); on("pet-show", () => { setOpen(false); actions.show(); });
  on("pet-grab", (px, py) => { const c = screen.getCursorScreenPoint(), near = Math.abs(px - c.x) < 400 && Math.abs(py - c.y) < 400, p = near ? { x: px, y: py } : c, b = win.getBounds(); clearTimeout(sayTimer); send("pet-say", ""); big = false; held = { dx: p.x - x, dy: p.y - (edge === "top" ? b.y : b.y + b.height - SMALL.height), y: b.y }; setMode("held", 1e9); });
  on("pet-drop", () => { if (!held) return; const y = held.y; held = null; land(y); });
  on("pet-plan", (id) => { conf().planId = typeof id === "string" ? id : ""; save(); });
  ipcMain.handle("pet-keep", async (e, data) => { if (!from(e)) return { error: "" }; try { return await keep(data, conf().planId || ""); } catch (err) { onError?.(err); return { error: "Saxlamaq alınmadı." }; } });

  function show() {
    if (alive()) return win.showInactive();
    const c = conf(), d = screen.getPrimaryDisplay().workArea;
    area = d; edge = c.edge === "top" ? "top" : "bottom"; x = d.x + d.width * (Number.isFinite(c.x) ? c.x : 0.72); clampX(); open = big = false; mode = "sit"; until = Date.now() + 3000;
    win = new BrowserWindow({ ...SMALL, x: Math.round(x - SMALL.width / 2), y: edge === "top" ? d.y : d.y + d.height - SMALL.height, frame: false, transparent: true, backgroundColor: "#00000000", hasShadow: false, resizable: false, maximizable: false, minimizable: false, fullscreenable: false, skipTaskbar: true, focusable: false, alwaysOnTop: true, show: false, title: "Miyo pişiyi", webPreferences: { preload: path.join(__dirname, "..", "pet-preload.js"), backgroundThrottling: false } });
    win.on("show", raise);
    win.on("blur", () => setOpen(false));
    win.webContents.on("will-navigate", (e) => e.preventDefault());
    win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    win.loadFile(path.join(__dirname, "..", "ui", "pet.html"));
    clearInterval(timer); timer = setInterval(tick, TICK);
    screen.removeListener("display-metrics-changed", fit); screen.on("display-metrics-changed", fit);
  }
  function fit() { if (!alive() || held) return; area = areaAt(); clampX(); put(); }
  function hide() { clearInterval(timer); clearTimeout(sayTimer); screen.removeListener("display-metrics-changed", fit); if (alive()) win.destroy(); win = null; }
  return { show, hide, say, refresh: look, on: () => alive() && win.isVisible(), window: () => win };
}
module.exports = { createPet };
