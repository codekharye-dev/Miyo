// Ekranda gəzən Miyo: kiçik şəffaf pəncərə. Aşağı və ya yuxarı kənarda gəzir, qutusuna atılan hər şey Miyo-ya düşür.
const { BrowserWindow, Menu, screen, ipcMain, powerMonitor } = require("electron");
const path = require("path");
// Bağlı halda yalnız pişiyin özü qədər yer tutur ki, ətrafına klikləmək mümkün olsun.
// Danışanda və qutunu açanda pəncərə yalnız lazım olduğu qədər böyüyür.
const SIZES = { s: 0.55, m: 0.75, l: 1 }, NAMES = { s: "Balaca", m: "Orta", l: "Böyük" }, PANEL = 350, SAY = 170;
const TICK = 33;

function createPet({ settings, plans, info, busy, save, keep, actions, onError }) {
  let win = null, timer = null, open = false, big = false, held = null, talking = false, mode = "sit", dir = 1, until = 0, hiddenUntil = 0, x = 0, edge = "bottom", sayTimer = null;
  const alive = () => win && !win.isDestroyed(), send = (name, ...data) => { if (alive()) win.webContents.send(name, ...data); };
  const conf = () => (settings().pet ||= { on: true, edge: "bottom", x: 0.72, walk: true, planId: "", size: "s" });
  const zoom = () => SIZES[conf().size] || SIZES.s, openZoom = () => Math.max(zoom(), 0.8);
  const small = () => ({ width: Math.round(150 * zoom()), height: Math.round(172 * zoom()) });
  const wide = () => (talking ? { width: 270, height: SAY + small().height } : { width: 330, height: PANEL + Math.round(172 * openZoom()) });
  const areaAt = () => screen.getDisplayNearestPoint({ x: Math.round(x), y: 0 }).workArea;
  let area = null;
  // Gizli pəncərəyə verilən "həmişə üstdə" Windows-da göstəriləndə itir, ona görə hər göstərilmədən sonra yenidən verilir.
  // Aşağı səviyyələr isə tapşırıq panelinin altında qalır, "screen-saver" bunun üçündür.
  const raise = () => { if (!alive()) return; win.setAlwaysOnTop(false); win.setAlwaysOnTop(true, "screen-saver"); };
  const clampX = () => { const w = small().width / 2; x = Math.max(area.x + w, Math.min(area.x + area.width - w, x)); };
  // Pişik həmişə pəncərənin kənarına yapışıqdır, ona görə qutu açılanda yerindən tərpənmir.
  function put(y = null) {
    if (!alive()) return;
    const s = big ? wide() : small();
    let left = Math.round(x - s.width / 2), shift = 0;
    const min = area.x, max = area.x + area.width - s.width;
    if (big && (left < min || left > max)) { const to = Math.max(min, Math.min(max, left)); shift = left - to; left = to; }
    win.setBounds({ x: left, y: Math.round(y ?? (edge === "top" ? area.y : area.y + area.height - s.height)), ...s });
    if (big) send("pet-shift", shift);
  }
  function look() { send("pet-look", { edge, mode, dir, open, wear: settings().wear || "", zoom: open ? openZoom() : zoom(), plans: plans(), planId: conf().planId || "", timers: conf().timers || [], ...info() }); }
  function setMode(m, ms) { if (mode !== m) { mode = m; send("pet-mode", { mode, dir }); } until = Date.now() + ms; }
  function think() {
    if (!open && !held) raise();
    if (busy()) return setMode("sit", 4000);
    if (open || held || !conf().walk) return setMode(mode === "sleep" && !open && !held ? "sleep" : "sit", 4000);
    if (powerMonitor.getSystemIdleTime() > 240) return setMode("sleep", 20000);
    if (mode === "walk") return setMode("sit", 7000 + Math.random() * 14000);
    dir = Math.random() < 0.5 ? -1 : 1;
    if (x < area.x + 220) dir = 1; if (x > area.x + area.width - 220) dir = -1;
    send("pet-mode", { mode: "walk", dir }); mode = "walk"; until = Date.now() + 3500 + Math.random() * 6500;
  }
  function tick() {
    if (!alive() || !win.isVisible()) return;
    if (held) { const p = screen.getCursorScreenPoint(); area = screen.getDisplayNearestPoint(p).workArea; x = p.x - held.dx; const y = p.y - held.dy; held.y = y; win.setBounds({ x: Math.round(x - small().width / 2), y: Math.round(y), ...small() }); return; }
    if (Date.now() > until) think();
    if (mode === "walk" && !open) { const old = x; x += dir * (0.5 + zoom()); clampX(); if (x === old) { dir = -dir; send("pet-mode", { mode, dir }); } put(); }
  }
  // Buraxılanda ən yaxın kənara enir və ya qalxır.
  function land(y, want) {
    big = talking = false;
    const SMALL = small();
    edge = want || (y + SMALL.height / 2 < area.y + area.height / 2 ? "top" : "bottom");
    clampX();
    const to = edge === "top" ? area.y : area.y + area.height - SMALL.height, from = y, start = Date.now();
    look(); setMode("sit", 5000);
    const fall = setInterval(() => { const k = Math.min(1, (Date.now() - start) / 260); if (!alive() || held) return clearInterval(fall); put(from + (to - from) * k * k); if (k === 1) { clearInterval(fall); send("pet-land"); Object.assign(conf(), { edge, x: (x - area.x) / area.width }); save(); } }, 16);
  }
  function setOpen(on, focus = true) {
    if (!alive() || open === on) return;
    open = on; clearTimeout(sayTimer);
    if (on) { big = true; talking = false; win.setFocusable(true); win.setSkipTaskbar(true); raise(); put(); look(); if (focus) { win.focus(); } setMode("sit", 5000); }
    else { look(); setTimeout(() => { if (open || !alive()) return; big = false; win.setFocusable(false); raise(); put(); }, 180); }
  }
  // Miyo danışır: xatırlatma, saxlanılan fayl. Fokusu oğurlamır.
  function say(text, ms = 7000, buttons = []) {
    if (!alive() || !win.isVisible() || open || held) return false;
    clearTimeout(sayTimer);
    if (mode === "sleep" || mode === "walk") setMode("sit", ms + 2000); else until = Date.now() + ms + 2000;
    big = talking = true; put(); send("pet-say", String(text).slice(0, 220), buttons);
    sayTimer = setTimeout(hush, ms);
    return true;
  }
  function hush() { clearTimeout(sayTimer); send("pet-say", ""); setTimeout(() => { if (!open && alive() && talking) { big = talking = false; put(); } }, 180); }
  function resize(k) { if (!SIZES[k] || !alive()) return; const c = conf(); if (c.size !== k) { c.size = k; save(); } refit(); }
  function refit() { if (!alive() || held) return; area = areaAt(); clampX(); put(); look(); }
  // Qısayolla istənilən yerdən qutunu açmaq.
  function summon() { if (!alive()) return false; hiddenUntil = 0; if (!win.isVisible()) win.showInactive(); setOpen(!open); return true; }
  function menu() {
    setOpen(false);
    const c = conf();
    Menu.buildFromTemplate([
      { label: "Miyo-nu aç", click: actions.show }, { label: "Qutunu aç", accelerator: "Ctrl+Alt+M", registerAccelerator: false, click: () => setOpen(true) }, { type: "separator" },
      { label: "Ekran şəkli çək", accelerator: "Ctrl+Alt+X", registerAccelerator: false, click: actions.shot }, { label: "Hazır mətnlər", accelerator: "Ctrl+Alt+V", registerAccelerator: false, click: actions.snips },
      { label: busy() ? "Fokusu dayandır" : "25 dəqiqə fokus", click: () => actions.run(busy() ? "focus-stop" : "focus", 25) }, { label: "Bu günün işləri", submenu: actions.today() }, { type: "separator" },
      { label: "Gəzsin", type: "checkbox", checked: c.walk, click: (m) => { c.walk = m.checked; setMode("sit", 500); save(); } },
      { label: "Ölçüsü", submenu: Object.keys(SIZES).map((k) => ({ label: NAMES[k], type: "radio", checked: (conf().size || "s") === k, click: () => resize(k) })) },
      { label: edge === "top" ? "Aşağı en" : "Yuxarı qalx", click: () => land(edge === "top" ? area.y : area.y + area.height - small().height, edge === "top" ? "bottom" : "top") },
      { label: "1 saat gizlən", click: () => { hiddenUntil = Date.now() + 36e5; win.hide(); setTimeout(() => { if (alive() && conf().on && Date.now() >= hiddenUntil - 1000) win.showInactive(); }, 36e5); } },
      { label: "Ekrandan götür", click: () => { c.on = false; save(); hide(); actions.gone(); } },
    ]).popup({ window: win });
  }

  const from = (e) => alive() && e.sender === win.webContents;
  const on = (name, fn) => ipcMain.on(name, (e, ...a) => { if (from(e)) fn(...a); });
  on("pet-ready", () => { look(); if (!win.isVisible()) win.showInactive(); });
  on("pet-toggle", () => setOpen(!open)); on("pet-open", () => setOpen(true, false)); on("pet-close", () => setOpen(false));
  on("pet-menu", menu); on("pet-show", () => { setOpen(false); actions.show(); });
  on("pet-grab", (px, py) => { const c = screen.getCursorScreenPoint(), near = Math.abs(px - c.x) < 400 && Math.abs(py - c.y) < 400, p = near ? { x: px, y: py } : c, b = win.getBounds(); clearTimeout(sayTimer); send("pet-say", ""); big = talking = false; held = { dx: p.x - x, dy: p.y - (edge === "top" ? b.y : b.y + b.height - small().height), y: b.y }; setMode("held", 1e9); });
  on("pet-size", (up) => { const all = Object.keys(SIZES), k = all[all.indexOf(SIZES[conf().size] ? conf().size : "s") + (up ? 1 : -1)]; if (k) resize(k); });
  on("pet-hush", hush); on("pet-shot", () => { setOpen(false); setTimeout(actions.shot, 250); }); on("pet-snips", () => { setOpen(false); actions.snips(); });
  on("pet-run", (cmd, arg) => actions.run(cmd, arg)); on("pet-use", (id) => { setOpen(false); actions.use(id); }); on("pet-copy", (id) => actions.copy(id));
  on("pet-out", (id) => { const file = actions.fileOf(id); if (file) win.webContents.startDrag({ file, icon: actions.dragIcon }); });
  ipcMain.handle("pet-clip", (e) => (from(e) ? actions.clip() : null)); ipcMain.handle("pet-undo", (e) => (from(e) ? actions.undo() : null));
  on("pet-drop", () => { if (!held) return; const y = held.y; held = null; land(y); });
  on("pet-plan", (id) => { conf().planId = typeof id === "string" ? id : ""; save(); });
  ipcMain.handle("pet-keep", async (e, data) => { if (!from(e)) return { error: "" }; try { return await keep(data, conf().planId || ""); } catch (err) { onError?.(err); return { error: "Saxlamaq alınmadı." }; } });

  function show() {
    if (alive()) return win.showInactive();
    const c = conf(), d = screen.getPrimaryDisplay().workArea;
    area = d; edge = c.edge === "top" ? "top" : "bottom"; x = d.x + d.width * (Number.isFinite(c.x) ? c.x : 0.72); clampX(); open = big = talking = false; mode = "sit"; until = Date.now() + 3000;
    const size = small();
    win = new BrowserWindow({ ...size, x: Math.round(x - size.width / 2), y: edge === "top" ? d.y : d.y + d.height - size.height, frame: false, transparent: true, backgroundColor: "#00000000", hasShadow: false, resizable: false, maximizable: false, minimizable: false, fullscreenable: false, skipTaskbar: true, focusable: false, alwaysOnTop: true, show: false, title: "Miyo pişiyi", webPreferences: { preload: path.join(__dirname, "..", "pet-preload.js"), backgroundThrottling: false } });
    win.on("show", raise);
    win.on("blur", () => setOpen(false));
    win.webContents.on("will-navigate", (e) => e.preventDefault());
    win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    win.loadFile(path.join(__dirname, "..", "ui", "pet.html"));
    clearInterval(timer); timer = setInterval(tick, TICK);
    screen.removeListener("display-metrics-changed", fit); screen.on("display-metrics-changed", fit);
  }
  function fit() { refit(); }
  function hide() { clearInterval(timer); clearTimeout(sayTimer); screen.removeListener("display-metrics-changed", fit); if (alive()) win.destroy(); win = null; }
  return { show, hide, say, summon, refresh: look, refit, on: () => alive() && win.isVisible(), window: () => win };
}
module.exports = { createPet };
