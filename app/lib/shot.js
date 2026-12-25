// Ekranın şəklini çəkir, üstündə sahə seçdirir və kəsilmiş PNG qaytarır. Ləğv olunanda undefined.
const { BrowserWindow, desktopCapturer, screen, ipcMain } = require("electron");
const path = require("path");
let busy = false;
async function takeShot(win) {
  if (busy) return undefined;
  busy = true;
  let pick;
  try {
    // Miyo öz şəklini çəkməsin.
    if (win.isVisible() && !win.isMinimized()) { win.hide(); await new Promise((r) => setTimeout(r, 260)); }
    const d = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()), k = d.scaleFactor;
    const size = { width: Math.round(d.size.width * k), height: Math.round(d.size.height * k) };
    const all = await desktopCapturer.getSources({ types: ["screen"], thumbnailSize: size });
    const img = (all.find((s) => s.display_id === String(d.id)) || (all.length === 1 && all[0]))?.thumbnail;
    if (!img || img.isEmpty()) return null;
    const png = img.toPNG();
    pick = new BrowserWindow({ ...d.bounds, frame: false, show: false, resizable: false, movable: false, skipTaskbar: true, alwaysOnTop: true, enableLargerThanScreen: true, backgroundColor: "#15121D", webPreferences: { preload: path.join(__dirname, "..", "pick-preload.js") } });
    pick.setAlwaysOnTop(true, "screen-saver");
    const rect = await new Promise((done) => {
      const mine = (e) => e.sender === pick.webContents;
      ipcMain.removeHandler("pick-image");
      ipcMain.handle("pick-image", (e) => (mine(e) ? png : null));
      const ready = (e) => { if (mine(e)) { pick.setBounds(d.bounds); pick.show(); pick.focus(); } }, end = (e, r) => { if (mine(e)) done(r); };
      ipcMain.on("pick-ready", ready); ipcMain.on("pick-done", end);
      pick.once("closed", () => { ipcMain.off("pick-ready", ready); ipcMain.off("pick-done", end); done(null); });
      pick.loadFile(path.join(__dirname, "..", "ui", "pick.html"));
    });
    if (!rect) return undefined;
    const { width, height } = img.getSize(), px = (v, max) => Math.max(0, Math.min(max, Math.round((Number(v) || 0) * max)));
    const x = px(rect.x, width - 1), y = px(rect.y, height - 1);
    return img.crop({ x, y, width: Math.max(1, Math.min(width - x, px(rect.w, width))), height: Math.max(1, Math.min(height - y, px(rect.h, height))) }).toPNG();
  } catch (e) { console.error("shot", e); return null; }
  finally { busy = false; if (pick && !pick.isDestroyed()) pick.destroy(); }
}
module.exports = { takeShot };
