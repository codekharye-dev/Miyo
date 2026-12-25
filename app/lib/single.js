// Miyo eyni anda bir dənə işləyir. X basanda çıxmır, saatın yanına keçir, ona görə köhnə versiya arxada qalıb yenisinin açılmasına mane ola bilir.
// Açılan versiya işləyəndən yenidirsə, köhnə bağlanır və yenisi açılır.
const path = require("path"), { execFileSync } = require("child_process");
const { newer } = require("./update.js");
const PORT = 47615;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// İşləyən Miyo-nun versiyası. 0.8.1-dən əvvəlkilər bunu bilmir, onlar üçün "0.0.0" qayıdır. Cavab yoxdursa null.
async function runningVersion() {
  try {
    const r = await fetch(`http://127.0.0.1:${PORT}/version`, { signal: AbortSignal.timeout(2000) });
    const v = r.ok ? (await r.json()).version : "";
    return typeof v === "string" && v ? v : "0.0.0";
  } catch { return null; }
}
// true: bu proses işləyir. false: başqası işləyir, bu bağlanmalıdır.
async function takeOver(app) {
  const mine = app.getVersion();
  if (app.requestSingleInstanceLock({ version: mine })) return true;
  const other = await runningVersion();
  if (other && !newer(mine, other)) return false;
  // Yeni versiyalar xahişlə özü bağlanır (cavab da verməyə bilər, çünki artıq bağlanır), köhnələr isə bilmir.
  for (let n = 0; n < 8; n++) { await sleep(400); if (app.requestSingleInstanceLock({ version: mine })) return true; }
  // Cavab verməyən Miyo zorla bağlanmır.
  if (!other || process.platform !== "win32" || !app.isPackaged) return false;
  try { execFileSync(path.join(process.env.SystemRoot || "C:\\Windows", "System32", "taskkill.exe"), ["/F", "/IM", path.basename(process.execPath), "/FI", `PID ne ${process.pid}`], { windowsHide: true, stdio: "ignore", timeout: 10e3 }); } catch {}
  // Bu prosesin köməkçiləri də bağlandığı üçün təmiz açılış lazımdır.
  await sleep(800);
  app.relaunch();
  return false;
}
module.exports = { takeOver, runningVersion };
