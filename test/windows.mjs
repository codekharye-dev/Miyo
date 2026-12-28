// Əsl Windows-da: köhnə versiya açılır, saxta GitHub-dan yenilənir, yeni versiya özü açılır. Sonra yazı alınmayanda geri qayıtma yoxlanır.
// İşlətmək: node test/windows.mjs <Miyo qovluğu> <yeniləmə paketi>. Yalnız müvəqqəti maşında, Miyo məlumatlarını dəyişir.
import fs from "node:fs"; import path from "node:path"; import http from "node:http"; import crypto from "node:crypto"; import os from "node:os";
import { spawn, execSync } from "node:child_process"; import { createRequire } from "node:module";
if (process.platform !== "win32" || !process.env.CI) throw new Error("Bu sınaq yalnız CI-dakı Windows üçündür.");
const asar = await import(createRequire(path.resolve("app/package.json")).resolve("@electron/packager").replace(/@electron[\\/]packager.*/, "@electron/asar/lib/asar.js").replace(/^/, "file:///").replace(/\\/g, "/"));
const [built, zip] = process.argv.slice(2).map((p) => path.resolve(p)), version = JSON.parse(fs.readFileSync("app/package.json")).version, OLD = "0.0.1", PORT = 47700, DBG = 9555;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "miyo-")), home = path.join(tmp, "Şəkil & mənim 100% qovluğum"), appDir = path.join(home, "Miyo-win32-x64"), data = path.join(process.env.APPDATA, "Miyo");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), ok = (name, x) => { console.log(x ? "OK  " : "XƏTA", name); if (!x) throw new Error(name); };
const until = async (fn, sec, name) => { for (let n = 0; n < sec * 2; n++) { try { const x = await fn(); if (x) return x; } catch {} await sleep(500); } throw new Error(`Vaxt bitdi: ${name}`); };
const kill = () => { try { execSync("taskkill /F /IM Miyo.exe", { stdio: "ignore" }); } catch {} };
const running = () => execSync("tasklist /FI \"IMAGENAME eq Miyo.exe\" /NH").toString().includes("Miyo.exe");
const versionOf = () => { asar.uncacheAll(); return JSON.parse(asar.extractFile(path.join(appDir, "resources", "app.asar"), "package.json")).version; };

const src = path.join(tmp, "src");
await fs.promises.cp("app", src, { recursive: true, filter: (f) => !f.includes("node_modules") });
const edit = (f, fn) => fs.writeFileSync(path.join(src, f), fn(fs.readFileSync(path.join(src, f), "utf8")));
edit("package.json", (s) => s.replace(`"version": "${version}"`, `"version": "${OLD}"`));
edit("lib/update.js", (s) => s.replaceAll("https://api.github.com/", `http://127.0.0.1:${PORT}/`).replaceAll('"https://github.com/', `"http://127.0.0.1:${PORT}/`));
await asar.createPackage(src, path.join(tmp, "old.asar"));
const bytes = fs.readFileSync(zip);
// latest.json əsl buraxılışdakı kimi yaranır, API isə limiti dolmuş kimi 403 qaytarır.
execSync(`node scripts/latest.mjs "${path.join(tmp, "latest.json")}" "${zip}"`);
const latest = fs.readFileSync(path.join(tmp, "latest.json"), "utf8").replaceAll("https://github.com/", `http://127.0.0.1:${PORT}/`);
http.createServer((q, r) => { if (q.url.endsWith("/latest.json")) r.end(latest); else if (q.url.endsWith(".zip")) r.end(bytes); else { r.statusCode = 403; r.end(); } }).listen(PORT);

async function install() {
  fs.rmSync(home, { recursive: true, force: true }); fs.rmSync(data, { recursive: true, force: true });
  await fs.promises.cp(built, appDir, { recursive: true }); fs.copyFileSync(path.join(tmp, "old.asar"), path.join(appDir, "resources", "app.asar"));
}
async function open() {
  spawn(path.join(appDir, "Miyo.exe"), [`--remote-debugging-port=${DBG}`], { detached: true, stdio: "ignore" }).unref();
  const m = await connect("index.html");
  await until(() => m.run("!!state && !!document.querySelector('.catch')"), 30, "ev səhifəsi");
  return m;
}
async function connect(file) {
  const page = await until(async () => (await (await fetch(`http://127.0.0.1:${DBG}/json`)).json()).find((p) => p.type === "page" && p.url.includes(file)), 60, `${file} açılmadı`), ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, no) => { ws.onopen = r; ws.onerror = no; });
  let id = 0; const wait = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); wait.get(m.id)?.(m); };
  const send = (method, params) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => { const m = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (m.result?.exceptionDetails) throw new Error(JSON.stringify(m.result.exceptionDetails)); return m.result?.result?.value; };
  const shot = async (n) => { await sleep(700); fs.mkdirSync("shots", { recursive: true }); fs.writeFileSync(`shots/${n}.png`, Buffer.from((await send("Page.captureScreenshot", { format: "png" })).result.data, "base64")); };
  return { run, shot };
}
// Ekrandakı pişik: yeri, qutusu, fayl və link saxlaması, sürüklənməsi. Ekranın özü də çəkilir.
async function pet(m) {
  const p = await connect("pet.html"), box = () => p.run("[screenX, screenY, innerWidth, innerHeight, screen.availHeight + screen.availTop]"), disk = () => JSON.parse(fs.readFileSync(path.join(data, "data.json")));
  await until(() => p.run("!!document.querySelector('#cat svg')"), 20, "pişik çəkilmədi");
  await m.run("state.settings.welcomed = true; if ($('modal').open) $('modal').close(); state.settings.pet.walk = false; persist()"); await sleep(400);
  let b = await box(); ok(`pişik ekranın altındadır (${b})`, b[2] === 83 && Math.abs(b[1] + b[3] - b[4]) <= 1);
  await p.run("pet.show()"); await sleep(1500);
  const top = path.join(tmp, "top.ps1");
  fs.writeFileSync(top, `Add-Type 'using System;using System.Runtime.InteropServices;public class W{[StructLayout(LayoutKind.Sequential)]public struct P{public int X,Y;}[StructLayout(LayoutKind.Sequential)]public struct R{public int L,T,Rt,B;}[DllImport("user32.dll")]public static extern IntPtr WindowFromPoint(P p);[DllImport("user32.dll")]public static extern IntPtr GetAncestor(IntPtr h,uint f);[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out R r);[DllImport("user32.dll")]public static extern int GetWindowLong(IntPtr h,int i);}'
$p=New-Object W+P; $p.X=${b[0] + 41}; $p.Y=${b[1] + 50}; $h=[W]::GetAncestor([W]::WindowFromPoint($p),2); $r=New-Object W+R; [void][W]::GetWindowRect($h,[ref]$r); "$($r.Rt-$r.L) $([W]::GetWindowLong($h,-20) -band 8)"`);
  const on = execSync(`powershell -NoProfile -ExecutionPolicy Bypass -File "${top}"`).toString().trim(); ok(`pişik pəncərələrin üstündədir (${on})`, on === "83 8");
  await p.run("pet.toggle()"); await sleep(900); b = await box(); ok(`qutusunu uzadır (${b})`, b[2] === 330 && Math.abs(b[1] + b[3] - b[4]) <= 1 && await p.run("!$('panel').hidden"));
  ok("yazı sahəsi hazırdır", await p.run("document.hasFocus() && document.activeElement.id === 'in'"));
  const ps = path.join(tmp, "s.ps1"), jpg = path.join(tmp, "s.jpg");
  fs.writeFileSync(ps, `Add-Type -A System.Windows.Forms,System.Drawing; $b=New-Object Drawing.Bitmap 420,520; [Drawing.Graphics]::FromImage($b).CopyFromScreen(${b[0] - 45},${b[4] - 490},0,0,$b.Size); $b.Save("${jpg}",[Drawing.Imaging.ImageFormat]::Jpeg)`);
  try { execSync(`powershell -NoProfile -ExecutionPolicy Bypass -File "${ps}"`); console.log(`PET64 ${fs.readFileSync(jpg).toString("base64")}`); } catch (e) { console.log("ekran çəkilmədi", e.message); }
  await p.run("keep(pet.keepFiles([new File(['salam'], 'ssenari.txt')]))"); console.log("pişik deyir:", await p.run("$('q').textContent")); ok("fayl saxlanır", disk().items.some((i) => i.type === "file" && fs.readFileSync(path.join(data, "store", i.store, i.name), "utf8") === "salam"));
  await p.run("busy = false; keep(pet.keepText('https://youtu.be/dQw4w9WgXcQ'))"); ok("link videolara düşür", disk().items.some((i) => i.type === "video"));
  await p.run("busy = false; keep(pet.keepText('1 dəq çay'))"); ok("taymer qurulur", disk().settings.pet.timers?.[0]?.t === "çay");
  await p.run("pet.run('today-add', 'Zal')"); await sleep(700); ok("bu günə yazılır", disk().settings.today.rows.some((r) => r.t === "Zal"));
  await p.run("pet.close()"); await sleep(600); ok("qutu yığılır", (await box())[2] === 83);
  const cur = (x, y) => execSync(`powershell -NoProfile -Command "Add-Type -A System.Windows.Forms; [Windows.Forms.Cursor]::Position = New-Object Drawing.Point ${x},${y}"`);
  b = await box(); cur(b[0] + 41, b[1] + 50); await p.run(`pet.grab(${b[0] + 41}, ${b[1] + 50})`); cur(b[0] + 10, 160); await sleep(400); await p.run("pet.drop()"); await sleep(900);
  b = await box(); ok(`sürükləyəndə yuxarı qalxır (${b})`, b[1] <= 1 && disk().settings.pet.edge === "top");
  await until(async () => (await p.run("$('bubble').hidden ? '' : $('said').textContent")) === "çay", 70, "taymer danışmadı"); ok("vaxtı çatanda deyir", true);
  await p.run("pet.hush()"); await sleep(500);
  await p.run("pet.size(true)"); await sleep(500); ok("böyüyür", (await box())[2] === 113); await p.run("pet.size(false)"); await sleep(500);
  await m.run("state.items = state.items.filter((i) => !['file', 'video'].includes(i.type)); persist()");
}
// Telefon qapısı əsl Windows-da: açılır, açarla yazılır, söndürülür.
async function tel(m) {
  const r = await m.run("native.phoneSet(true)"), at = `http://127.0.0.1:${r.port}`; ok(`telefon qapısı açılır (${r.ips.length} ünvan)`, r.on && !r.error && r.key.length > 20);
  const send = await fetch(`${at}/api/file?name=${encodeURIComponent("şəkil 1.txt")}`, { method: "POST", headers: { "X-Miyo": r.key }, body: "telefon" }), said = await send.json(); ok(`telefondan fayl gəlir (${said.message})`, send.status === 200);
  ok("açarsız bağlıdır", (await fetch(`${at}/api/state`)).status === 403);
  await m.run("native.phoneSet(false)"); await m.run("state.items = state.items.filter((i) => i.type !== 'file'); persist()");
}
async function update(m) {
  await m.run("state.settings.welcomed = true; if ($('modal').open) $('modal').close(); go('updates'); persist()");
  ok("yeni versiya tapılır", (await m.run("native.updateCheck().then((s) => s.phase + ' ' + s.up?.version)")) === `found ${version}`);
  await m.shot("1-tapildi");
  const s = await m.run("native.updateLoad().then((s) => s.phase + ' ' + s.error)");
  ok(`yüklənir və açılır (${s})`, s.startsWith("ready"));
  await m.shot("2-hazir");
}
kill();
try {
  // Əsl v0.1.0 arxada işləyir, yeni versiya ayrı qovluqdan açılır.
  const first = path.join(tmp, "v010"), git = (a, o) => execSync(`git ${a}`, o);
  git(`worktree add "${first}" v0.1.0`);
  await asar.createPackage(path.join(first, "app"), path.join(tmp, "v010.asar"));
  await install();
  fs.copyFileSync(path.join(tmp, "v010.asar"), path.join(appDir, "resources", "app.asar"));
  spawn(path.join(appDir, "Miyo.exe"), [], { detached: true, stdio: "ignore" }).unref();
  await until(async () => (await fetch("http://127.0.0.1:47615/groups")).ok, 60, "v0.1.0 açılmadı");
  const saw = () => JSON.parse(fs.readFileSync(path.join(data, "data.json"))).settings.lastVersion;
  spawn(path.join(built, "Miyo.exe"), [], { detached: true, stdio: "ignore" }).unref();
  await until(() => saw() === version, 60, "yeni versiya v0.1.0-ı əvəz etmədi");
  ok("arxada qalan v0.1.0 bağlanır, yenisi açılır", (await (await fetch("http://127.0.0.1:47615/version")).json()).version === version);
  kill(); await sleep(1500);
  // Versiyasını bilən köhnə isə xahişlə bağlanır.
  await install(); await open();
  spawn(path.join(built, "Miyo.exe"), [], { detached: true, stdio: "ignore" }).unref();
  await until(() => saw() === version, 60, "yeni versiya köhnəni əvəz etmədi"); ok("köhnə versiya yerini yeniyə verir", true);
  kill(); await sleep(1500);

  await install();
  let m = await open();
  await m.run("capture('Yenilənəndə itməsin')"); await m.run("go('home')"); await m.shot("0-ev"); await m.run("go('calendar')"); await m.shot("0-teqvim");
  await pet(m);
  await tel(m);
  await update(m);
  m.run("native.updateApply()").catch(() => {});
  await until(() => JSON.parse(fs.readFileSync(path.join(data, "data.json"))).settings.lastVersion === version, 90, "yeni versiya açılmadı");
  ok("fayllar yenidir", versionOf() === version && fs.existsSync(path.join(appDir, "resources", "miyo.ico"))); ok("Miyo açıqdır", running());
  ok("qeyd yerindədir", JSON.parse(fs.readFileSync(path.join(data, "data.json"))).items.some((i) => i.title === "Yenilənəndə itməsin"));
  await until(() => !fs.existsSync(path.join(data, "update")), 30, "müvəqqəti fayllar silinmədi"); ok("müvəqqəti fayllar silinir", true);
  kill(); await sleep(1500);

  await install(); m = await open(); await update(m);
  // README kilidlənir ki, yazı alınmasın.
  const lock = spawn("powershell", ["-NoProfile", "-Command", "$f=[IO.File]::Open($env:LOCKED,'Open','Read','None'); Write-Output hazir; Start-Sleep 240"], { env: { ...process.env, LOCKED: path.join(appDir, "README.md") } });
  await new Promise((r) => lock.stdout.once("data", r));
  m.run("native.updateApply()").catch(() => {});
  await until(() => !running(), 30, "Miyo bağlanmadı");
  await until(running, 120, "köhnə versiya geri açılmadı");
  ok("alınmayanda köhnə versiya qalır", versionOf() === OLD);
  lock.kill();
  console.log("Hamısı keçdi");
} catch (e) {
  console.log("Vaxt bitdi, vəziyyət:", { running: running(), version: versionOf(), update: fs.existsSync(path.join(data, "update")) && fs.readdirSync(path.join(data, "update")) });
  for (const f of ["gedis.txt", "netice"]) try { console.log(`Vaxt ${f}:\n${fs.readFileSync(path.join(data, "update", f), "utf8")}`.replace(/\n/g, "\nVaxt | ")); } catch {}
  throw e;
} finally { kill(); }
process.exit(0);
