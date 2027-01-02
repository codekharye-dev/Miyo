// Android appını emulyatorda sınayır: paylaşma, fayl, xatırlatma, geri düyməsi, internetsiz açılış.
import { execFileSync } from "node:child_process"; import fs from "node:fs"; import { createRequire } from "node:module";
const CODE = createRequire(import.meta.url)("../app/lib/link.js").makeCode(), P = "io.github.codekharye_dev.miyo", A = `${P}/.Main`, signed = process.argv[2] === "true";
const adb = (...a) => execFileSync("adb", a, { encoding: "utf8", maxBuffer: 6e7 }), sh = (c) => adb("shell", c), sleep = (s) => new Promise((ok) => setTimeout(ok, s * 1000));
let bad = 0; const check = (n, ok, more = "") => { console.log(`${ok ? "OK  " : "XƏTA"} ${n} ${ok ? "" : more}`); if (!ok) bad++; };
fs.mkdirSync("shots", { recursive: true });
const shot = (n) => fs.writeFileSync(`shots/android-${signed ? "imzali-" : ""}${n}.png`, execFileSync("adb", ["exec-out", "screencap", "-p"], { maxBuffer: 6e7 }));
const until = async (f, s = 25) => { for (let k = 0; k < s * 2; k++) { try { const v = await f(); if (v) return v; } catch {} await sleep(0.5); } return false; };
let ws, n = 0; const wait = new Map();
async function attach() {
  const pid = await until(() => sh(`pidof ${P}`).trim(), 30); await until(() => sh("cat /proc/net/unix").includes(`webview_devtools_remote_${pid}`), 30);
  adb("forward", "tcp:9333", `localabstract:webview_devtools_remote_${pid}`);
  const t = await until(async () => (await (await fetch("http://127.0.0.1:9333/json")).json()).find((x) => x.type === "page" && x.url.includes("/Miyo/")), 60);
  ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  ws.onmessage = (e) => { const m = JSON.parse(e.data); wait.get(m.id)?.(m.result); wait.delete(m.id); };
  await until(() => js("!!db && !!N?.version && !!document.querySelector('#tabs button')").then((v) => v === true), 40); await sleep(1.5);
}
const js = (x) => Promise.race([new Promise((ok) => { const id = ++n; wait.set(id, (r) => ok(r?.exceptionDetails ? `! ${r.exceptionDetails.exception?.description}` : r?.result?.value)); ws.send(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression: x, awaitPromise: true, returnByValue: true } })); }), sleep(8).then(() => null)]);
const ui = () => { sh("uiautomator dump /sdcard/u.xml"); return sh("cat /sdcard/u.xml"); };

adb("install", "-r", signed ? "Miyo.apk" : "android/app/build/outputs/apk/debug/app-debug.apk");
sh("settings put global hide_error_dialogs 1");
if (signed) {
  // Hamının yükləyəcəyi APK: səhifə internetdən gəlir, sonra internetsiz açılır.
  const tap = async (t) => { const b = await until(() => [...ui().matchAll(new RegExp(`(?:text|content-desc)="${t}"[^>]*?bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"`, "g"))].at(-1), 20); if (b) sh(`input tap ${(+b[1] + +b[3]) / 2 | 0} ${(+b[2] + +b[4]) / 2 | 0}`); await sleep(1.5); return !!b; };
  const texts = () => [...ui().matchAll(/ text="([^"]+)"/g)].map((m) => m[1]).join(" | ").slice(0, 700);
  sh(`am start -W -n ${A}`); check("imzalı app açılır", await until(() => /Qutu/.test(ui()), 60)); await sleep(6); shot("ilk");
  sh(`am start -n ${A} -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT 'https://github.com/codekharye-dev/Miyo'`); await sleep(3); shot("paylas"); await tap("Qeydlər"); check("paylaşılan link qeydlərdədir", await until(() => /codekharye-dev|github\.com/.test(ui()), 15), texts()); shot("qeydler");
  await tap("Miyo"); check("Android versiyası görünür", await until(() => /Android 0\.\d+/.test(ui()), 10), texts());
  sh("svc wifi disable; svc data disable"); await sleep(3); sh(`am force-stop ${P}`); sh(`am start -W -n ${A}`); await tap("Qeydlər"); check("internetsiz açılır, link yerindədir", await until(() => /codekharye-dev|github\.com/.test(ui()), 30), texts()); shot("internetsiz");
  sh("svc wifi enable; svc data enable");
} else {
  sh(`am start -W -n ${A}`); await attach(); check("açılır", (await js("N.version")) && (await js("document.querySelectorAll('#tabs button').length")) >= 4, await js("document.body.innerText")); shot("ilk");
  check("məlumat bazası və servis işləyir", await until(() => js("navigator.serviceWorker.ready.then(r=>!!r.active)")));
  sh(`am start -n ${A} -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT 'https://example.com/meqale'`); check("link paylaşılır", await until(() => js("state.items.some(i=>i.url==='https://example.com/meqale')")), await js("JSON.stringify(state.items)"));
  adb("push", "mobile/icon-512.png", "/sdcard/Download/sekil.png"); sh("content call --method scan_volume --uri content://media --arg external_primary"); await sleep(3);
  const id = sh("content query --uri content://media/external/file --projection _id:_display_name").match(/_id=(\d+), _display_name=sekil\.png/)?.[1];
  sh(`am start -n ${A} -a android.intent.action.SEND -d content://media/external/file/${id} -t image/png --eu android.intent.extra.STREAM content://media/external/file/${id} --grant-read-uri-permission`);
  check("şəkil paylaşılır", await until(() => js(`state.items.some(i=>i.type==='file'&&i.name==='sekil.png'&&i.size===${fs.statSync("mobile/icon-512.png").size})`)), `${id} ${await js("JSON.stringify(state.items.map(i=>[i.name,i.size]))+document.body.innerText.slice(-200)")} ${adb("logcat", "-d", "-s", "Miyo:*", "chromium:*").slice(-900)}`);
  await sleep(1); shot("paylas");
  sh(`am start -n ${A} -a android.intent.action.SEND -t text/plain --eu android.intent.extra.STREAM file:///data/data/${P}/shared_prefs/alerts.xml`); await sleep(2); check("appın öz daxili faylı götürülmür", !(await js("state.items.some(i=>/alerts/.test(i.name||''))")));
  await js("sheet('Sınaq',[h('p',{},'x')])"); sh("input keyevent KEYCODE_BACK"); check("geri düyməsi vərəqi bağlayır", await until(() => js("!$('sheet').open"), 6)); check("app açıq qalır", sh("dumpsys activity activities").match(/(topResumedActivity|ResumedActivity).*/)?.[0].includes(P));
  sh(`am start -a android.intent.action.VIEW -d 'miyo://qos?k=${CODE}' ${P}`); check("qoşulma linki kodu soruşur", await until(() => js(`$('sheet').open && $('sheet').innerText.includes('${CODE.slice(0, 5)}')`), 8), await js("$('sheet').innerText")); await js("$('sheet').close()");
  sh(`pm grant ${P} android.permission.POST_NOTIFICATIONS`);
  await js("capture('1 dəq çay')"); await sleep(3); check("taymer zəngə qoyulur", /Miyo|miyo/.test(sh("dumpsys alarm").split("\n").filter((l) => l.includes(P)).join()), await js("JSON.stringify(state.events)"));
  sh("input keyevent KEYCODE_HOME"); await sleep(1); ws.close(); sh(`am kill ${P}`); sh("input keyevent KEYCODE_SLEEP"); await sleep(3); console.log("proses:", (() => { try { return sh(`pidof ${P}`).trim(); } catch { return "yoxdur"; } })());
  check("app bağlı, ekran sönülü: xatırlatma gəlir", await until(() => new RegExp(`NotificationRecord.*${P}`).test(sh("dumpsys notification --noredact")), 130), sh("dumpsys alarm").split("\n").filter((l) => l.includes(P)).slice(0, 6).join("\n"));
  sh("input keyevent KEYCODE_WAKEUP; wm dismiss-keyguard; cmd statusbar expand-notifications"); await sleep(3); shot("xatirlatma"); check("xatırlatmada mətn və təxir düyməsi var", await until(() => { const u = ui(); return /ay/.test(u) && /10 dəq sonra/i.test(u); }, 8)); sh("cmd statusbar collapse");
  // Söndürülüb-yandırma: zənglər silinir, sonra telefonun "yandı" siqnalı gəlir.
  sh(`am start -W -n ${A}`); await attach(); await js("capture('sabah 23:50 lab')"); await sleep(2); sh(`am force-stop ${P}`);
  const armed = () => sh("dumpsys alarm").split("\n").some((l) => /RTC_WAKEUP.*/.test(l) && l.includes(P)); const gone = !armed();
  adb("root"); await sleep(4); adb("wait-for-device"); sh(`am broadcast -a android.intent.action.BOOT_COMPLETED --include-stopped-packages -p ${P}`); check("telefon yenidən yananda xatırlatmalar qayıdır", gone && (await until(armed, 10)), `silindi: ${gone}`);
  sh(`pm grant ${P} android.permission.CAMERA; am start -W -n ${A}`); await attach();
  const cam = await js("navigator.mediaDevices.getUserMedia({video:true}).then(s=>{const n=s.getTracks().length;s.getTracks().forEach(t=>t.stop());return n},e=>'! '+e)"); check("kamera açılır", cam === 1, cam);
  const sent = await js("shareFile('miyo.json','{\"a\":1}','application/json')"); await sleep(2); check("nüsxə faylı paylaşma siyahısına gedir", sent === true && /ResolverActivity|ChooserActivity/.test(sh("dumpsys activity activities")), String(sent)); sh("input keyevent KEYCODE_BACK");
  sh("svc wifi disable; svc data disable"); await sleep(2); sh(`am force-stop ${P}`); sh(`am start -W -n ${A}`); await attach(); check("internetsiz açılır, qeydlər yerindədir", await until(() => js("state.items.length>=2").then((v) => v === true), 10), await js("JSON.stringify(state.items)")); sh("svc wifi enable; svc data enable");
  await js("tab='more';draw();scrollTo(0,0)"); await sleep(1); shot("miyo"); await js("tab='box';draw()");
  sh("cmd uimode night yes"); await sleep(3); shot("gece");
}
console.log(bad ? `${bad} xəta` : "Hamısı keçdi"); process.exit(bad ? 1 : 0);
