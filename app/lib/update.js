// Yeniləmə: GitHub-dakı buraxılışlara baxır, paketi yükləyir, yoxlayır və Miyo bağlananda faylları dəyişir.
// Qeydlər ayrı qovluqdadır, bu əməliyyat onlara toxunmur.
const path = require("path"), os = require("os"), crypto = require("crypto"), { spawn, execFile } = require("child_process");
// Electron-da adi fs .asar faylını qovluq sayır, ona görə toxunulmamış fs lazımdır.
const fs = (() => { try { return require("original-fs"); } catch { return require("fs"); } })();
const API = "https://api.github.com/repos/codekharye-dev/Miyo/releases?per_page=20";
const FILES = "https://github.com/codekharye-dev/Miyo/releases/download/";
// Əsas mənbə adi fayldır: API-nin saatda 60 sorğu limiti bir internet ünvanındakı hamı üçün ortaqdır və tez dolur.
const LATEST = "https://github.com/codekharye-dev/Miyo/releases/latest/download/latest.json";
const ROOT = "Miyo-win32-x64";

const parts = (v) => (/^v?\d+\.\d+\.\d+$/.test(v || "") ? v.replace("v", "").split(".").map(Number) : null);
function newer(a, b) {
  const x = parts(a), y = parts(b);
  if (!x || !y) return false;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
}
const lines = (body) => String(body || "").split("\n").filter((l) => /^\s*[-*] /.test(l)).map((l) => l.replace(/^\s*[-*] /, "").trim().slice(0, 300)).slice(0, 20);

// Ən yeni buraxılış. Mühərrik (Electron) eynidirsə, yalnız Miyo-nun öz faylları olan kiçik paket seçilir.
function pick(releases, version, electron) {
  const list = (Array.isArray(releases) ? releases : []).filter((r) => r && !r.draft && !r.prerelease && newer(r.tag_name, version)).sort((a, b) => (newer(a.tag_name, b.tag_name) ? -1 : 1));
  for (const r of list) {
    const good = (r.assets || []).filter((a) => String(a.browser_download_url).startsWith(FILES) && /^sha256:[0-9a-f]{64}$/.test(a.digest || "") && a.state !== "starter");
    const asset = good.find((a) => a.name === `Miyo-update-electron-${electron}.zip`) || good.find((a) => a.name === "Miyo-win.zip");
    if (asset) return { version: r.tag_name.replace("v", ""), page: `https://github.com/codekharye-dev/Miyo/releases/tag/${r.tag_name}`, url: asset.browser_download_url, size: asset.size, hash: asset.digest.slice(7), full: asset.name === "Miyo-win.zip",
      news: list.filter((x) => !newer(x.tag_name, r.tag_name)).map((x) => ({ version: x.tag_name.replace("v", ""), items: lines(x.body) })) };
  }
  return null;
}
async function find(get, version, electron) {
  try {
    const f = await get(LATEST, { headers: { "User-Agent": "Miyo" }, cache: "no-store", signal: AbortSignal.timeout(15e3) }), list = f.ok && await f.json();
    if (Array.isArray(list)) return pick(list, version, electron);
  } catch {}
  const r = await get(API, { headers: { Accept: "application/vnd.github+json", "User-Agent": "Miyo" }, signal: AbortSignal.timeout(15e3) });
  if (r.status === 403 || r.status === 429) throw new Error("GitHub indi çox sorğu aldığını deyir. Bir saatdan sonra yenidən yoxla.");
  if (!r.ok) throw new Error(`GitHub cavab vermədi (${r.status}).`);
  return pick(await r.json(), version, electron);
}

const clean = (dir) => { try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); } catch {} };
async function download(get, up, dir, signal, onProgress) {
  clean(dir);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "paket.zip"), out = fs.createWriteStream(file), hash = crypto.createHash("sha256");
  let got = 0;
  try {
    const r = await get(up.url, { headers: { "User-Agent": "Miyo" }, signal });
    if (!r.ok) throw new Error(`Paket yüklənmədi (${r.status}).`);
    for await (const part of r.body) {
      got += part.length;
      if (got > up.size) break;
      hash.update(part);
      if (!out.write(part)) await new Promise((ok, no) => { out.once("drain", ok); out.once("error", no); });
      onProgress(got / up.size);
    }
  } finally { await new Promise((ok) => { out.once("error", ok); out.end(ok); }); }
  if (got !== up.size || hash.digest("hex") !== up.hash) { clean(dir); throw new Error("Paket yarımçıq və ya zədəli gəldi. Yenidən yoxla."); }
  return file;
}
// Windows 10 və 11-də tar.exe var və zip aça bilir.
function unpack(file, dir) {
  const to = path.join(dir, "yeni"), tar = process.platform === "win32" ? path.join(process.env.SystemRoot || "C:\\Windows", "System32", "tar.exe") : "unzip";
  fs.mkdirSync(to, { recursive: true });
  return new Promise((ok, no) => execFile(tar, process.platform === "win32" ? ["-xf", file, "-C", to] : ["-q", file, "-d", to], { windowsHide: true, maxBuffer: 1 << 26 }, (e, _out, err) => {
    const root = path.join(to, ROOT);
    if (e || !fs.existsSync(path.join(root, "resources", "app.asar"))) return no(new Error(`Paket açılmadı. Yenidən yoxla. ${String(err || e?.message || "").trim().slice(-160)}`.trim()));
    fs.rmSync(file, { force: true });
    ok(root);
  }));
}
function writable(dir) {
  const probe = path.join(dir, `miyo-yoxla-${process.pid}`);
  try { fs.writeFileSync(probe, ""); fs.rmSync(probe); return true; } catch { return false; }
}

// Miyo işlədiyi müddətdə öz fayllarını dəyişə bilmir. Bu skript onun bağlanmasını gözləyir, köhnəni kənara qoyur, yenini yazır.
// Konsolsuz prosesdə "|" ilə birləşdirilən əmrlər asılı qalır, ona görə nəticələr fayla yazılır.
// Yazı alınmasa, köhnə geri qaytarılır. Bütün yollar mühit dəyişəni ilə verilir ki, addakı hərflər skripti pozmasın.
const SWAP = `@echo off
setlocal DisableDelayedExpansion
set SYS=%SystemRoot%\\System32
set TRY=0
echo basladi %MIYO_PID%>gedis.txt
:wait
"%SYS%\\tasklist.exe" /FI "PID eq %MIYO_PID%" /NH >pid.txt 2>nul <nul
"%SYS%\\findstr.exe" /C:" %MIYO_PID% " pid.txt >nul 2>nul
if errorlevel 1 goto closed
set /a TRY+=1
if %TRY% GEQ 60 goto fail
echo gozle %TRY%>>gedis.txt
"%SYS%\\ping.exe" -n 2 127.0.0.1 >nul <nul
goto wait
:closed
echo baglandi>>gedis.txt
if "%MIYO_FULL%"=="1" goto backupall
"%SYS%\\robocopy.exe" "%MIYO_APP%\\resources" "%MIYO_DIR%\\kohne\\resources" app.asar /R:20 /W:1 /NP /NFL /NDL >>gedis.txt 2>&1 <nul
if errorlevel 8 goto fail
goto copy
:backupall
"%SYS%\\robocopy.exe" "%MIYO_APP%" "%MIYO_DIR%\\kohne" /E /R:20 /W:1 /NP /NFL /NDL >>gedis.txt 2>&1 <nul
if errorlevel 8 goto fail
:copy
"%SYS%\\robocopy.exe" "%MIYO_NEW%" "%MIYO_APP%" /E /IS /IT /R:20 /W:1 /NP /NFL /NDL >>gedis.txt 2>&1 <nul
if errorlevel 8 goto undo
echo ok>"%MIYO_DIR%\\netice"
goto open
:undo
"%SYS%\\robocopy.exe" "%MIYO_DIR%\\kohne" "%MIYO_APP%" /E /IS /IT /R:20 /W:1 /NP /NFL /NDL >>gedis.txt 2>&1 <nul
:fail
echo fail>"%MIYO_DIR%\\netice"
:open
echo acilir>>gedis.txt
start "" /D "%MIYO_APP%" "%MIYO_APP%\\Miyo.exe"
`.replace(/\n/g, "\r\n");
function swap({ dir, root, app, full, pid }) {
  fs.writeFileSync(path.join(dir, "deyis.cmd"), SWAP);
  const child = spawn(process.env.ComSpec || "cmd.exe", ["/d", "/c", "deyis.cmd"], { cwd: dir, detached: true, stdio: "ignore", windowsHide: true, env: { ...process.env, MIYO_PID: String(pid), MIYO_APP: app, MIYO_NEW: root, MIYO_DIR: dir, MIYO_FULL: full ? "1" : "0" } });
  return new Promise((ok, no) => { child.once("error", () => no(new Error("Yeniləmə başlamadı."))); child.once("spawn", () => { child.unref(); ok(); }); });
}
// Yeni açılışda əvvəlki yeniləmənin nəticəsi oxunur.
function result(dir) {
  let r = "";
  try { r = fs.readFileSync(path.join(dir, "netice"), "utf8").trim(); } catch {}
  return r;
}

// Bütün gediş bir yerdə: vəziyyət dəyişdikcə send(vəziyyət) çağırılır.
function createUpdater({ get, version, electron, dir, appDir, can, send, quit }) {
  let st = { phase: "idle", at: 0 }, up = null, root = "", stop = null;
  const last = result(dir);
  // Skript tam bitsin deyə bir az gözləyib silinir. Yeni yükləmə başlasa, silmə ləğv olunur, yoxsa təzə paketi silərdi.
  const tidy = setTimeout(() => clean(dir), 5000);
  tidy.unref?.();
  const set = (x) => { st = { ...st, error: "", ...x }; send(st); return st; };
  const show = () => up && { version: up.version, size: up.size, news: up.news, page: up.page };
  const fail = (e, phase) => set({ phase, error: e.name === "TimeoutError" || e instanceof TypeError || /net::|fetch failed/.test(e.message) ? "İnternetə qoşulmaq alınmadı. Bağlantını yoxla." : e.message });
  return {
    state: () => ({ ...st, last, can }),
    async check() {
      if (["checking", "loading", "ready", "closing"].includes(st.phase)) return st;
      const before = up ? "found" : st.phase;
      set({ phase: "checking" });
      try { up = await find(get, version, electron); return set({ phase: up ? "found" : "none", at: Date.now(), up: show() }); } catch (e) { return fail(e, before === "found" ? "found" : "idle"); }
    },
    async load() {
      if (st.phase !== "found") return st;
      if (!can) return fail(new Error("Bu kompüterdə yeni versiya GitHub səhifəsindən yüklənir."), "found");
      if (!writable(appDir)) return fail(new Error("Miyo-nun qovluğuna yazmaq olmur. Qovluğu Sənədlər və ya Masaüstü kimi öz yerinə köçür."), "found");
      clearTimeout(tidy);
      stop = new AbortController();
      let shown = -1;
      set({ phase: "loading", part: 0 });
      try {
        const file = await download(get, up, dir, stop.signal, (p) => { const n = Math.floor(p * 100); if (n !== shown) { shown = n; set({ part: p }); } });
        root = await unpack(file, dir);
        return set({ phase: "ready" });
      } catch (e) { clean(dir); return stop.signal.aborted ? set({ phase: "found" }) : fail(e, "found"); }
    },
    cancel() { stop?.abort(); },
    async apply() {
      if (st.phase !== "ready") return st;
      set({ phase: "closing" });
      try { await swap({ dir, root, app: appDir, full: up.full, pid: process.pid }); quit(); return st; } catch (e) { return fail(e, "ready"); }
    },
  };
}
module.exports = { newer, pick, download, lines, createUpdater };
