// Əsl Windows appı ilə brauzerdəki telefon appı açıq relelərdən bir-birini tapır və sinxron olur. İnternet lazımdır.
import fs from "node:fs"; import path from "node:path"; import http from "node:http"; import os from "node:os"; import { spawn } from "node:child_process";
if (!process.env.CI) throw new Error("Yalnız CI üçündür.");
const exe = path.resolve(process.argv[2], "Miyo.exe"), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "miyo-pair-")), sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let bad = 0;
const ok = (n, c) => { console.log(`QOŞ ${c ? "OK  " : "XƏTA"} ${n}`); if (!c) bad++; };
const until = async (f, s) => { const t = Date.now(); while (Date.now() - t < s * 1000) { try { const v = await f(); if (v) return v; } catch {} await sleep(400); } return null; };
async function connect(port, file) {
  const page = await until(async () => (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((p) => p.type === "page" && p.url.includes(file)), 60), ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
  let id = 0; const wait = new Map(); ws.onmessage = (e) => { const m = JSON.parse(e.data); wait.get(m.id)?.(m); };
  return async (expression) => { const m = await new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression, awaitPromise: true, returnByValue: true } })); }); if (m.result?.exceptionDetails) throw new Error(JSON.stringify(m.result.exceptionDetails).slice(0, 400)); return m.result?.result?.value; };
}
const TYPES = { html: "text/html", js: "text/javascript", css: "text/css", svg: "image/svg+xml", png: "image/png", woff2: "font/woff2" };
http.createServer((q, r) => { const f = path.join("dist/mobile", q.url.split(/[?#]/)[0].replace(/\/$/, "/index.html")); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader("Content-Type", TYPES[f.split(".").pop()] || "application/octet-stream"); r.end(fs.readFileSync(f)); }).listen(8124);
const kids = [spawn(exe, ["--remote-debugging-port=9451", `--user-data-dir=${path.join(tmp, "pc")}`], { stdio: "ignore" })];
const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find((f) => fs.existsSync(f));
kids.push(spawn(chrome, ["--headless=new", "--remote-debugging-port=9452", `--user-data-dir=${path.join(tmp, "tel")}`, "http://localhost:8124/"], { stdio: "ignore" }));
try {
  const pc = await connect(9451, "index.html"), tel = await connect(9452, "localhost:8124"); await until(() => pc("!!state"), 30); await until(() => tel("!!db && !!document.querySelector('.carton')"), 30);
  await pc("capture('Kompüterdən')"); await tel("capture('Telefondan')"); const { code } = await pc("native.pairOn(false)"); await tel(`pairWith(${JSON.stringify(code)})`); const t = Date.now();
  ok(`kompüterdəki telefona gəldi, ${Math.round((Date.now() - t) / 1000)} s`, await until(() => tel("state.items.some((i) => i.title === 'Kompüterdən')"), 90)); console.log(`QOŞ vaxt ${Math.round((Date.now() - t) / 1000)} s`);
  ok("telefondakı kompüterə keçdi", await until(() => pc("state.items.some((i) => i.title === 'Telefondan')"), 30));
  await tel("connect()"); await sleep(1500); await tel("capture('İkinci dəfə')"); ok("yenidən qoşulanda da keçir", await until(() => pc("state.items.some((i) => i.title === 'İkinci dəfə')"), 90));
} catch (e) { ok(String(e.message || e), false); } finally { kids.forEach((k) => k.kill()); }
process.exit(bad ? 1 : 0);
