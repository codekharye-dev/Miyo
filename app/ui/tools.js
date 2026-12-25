// Alət qutusu: hər dəfə başqa sayta qaçmadan iki dəqiqəyə bitən işlər. Fayllar kompüterdən kənara çıxmır.
let toolOpen = null, money = null;
const copy = (t, msg = "Kopyalandı") => { native.clipCopy(t); toast(msg); };
const toNote = (t, title) => { newNote("free", { title, body: { blocks: [{ k: "text", v: t }] } }); toast("Nota yazıldı"); };
async function imageNote(blob, title) { newNote("free", { title, body: { blocks: [{ k: "img", cap: "", strokes: [], ...await importImage(blob) }, { k: "text", v: "" }] } }); }
const field = (name, node, hint) => h("label.fld", {}, h("strong", {}, name), node, hint && h("span.soft.small", {}, hint));
const sizeText = (n) => (n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`);
const baseName = (n) => n.replace(/\.[^.]+$/, "");
async function loadRates() { if (!money || money.error) money = await native.rates(); return money; }
// Kripto təsadüfilik, bütün variantlara bərabər şans.
function randomInt(n) { const a = new Uint32Array(1), top = Math.floor(2 ** 32 / n) * n; do crypto.getRandomValues(a); while (a[0] >= top); return a[0] % n; }
function script(src) { return new Promise((ok, no) => { const x = h("script", { src }); x.onload = ok; x.onerror = no; document.head.append(x); }); }

// ---- Fokus
const focus = { end: 0, left: 0, total: 0, rest: false, planId: null };
const focusLeft = () => (focus.end ? Math.max(0, focus.end - Date.now()) : focus.left);
// Ekrandakı pişik də vaxtı sayır.
const tellFocus = () => native.focusNow({ end: focus.end, left: focus.left, total: focus.total, rest: focus.rest, plan: planOf(focus.planId)?.name || "" });
function startFocus(min, rest = false, planId = focus.planId) { Object.assign(focus, { total: min * 6e4, left: 0, end: Date.now() + min * 6e4, rest, planId }); tellFocus(); render(); }
function stopFocus() { Object.assign(focus, { end: 0, left: 0, total: 0 }); tellFocus(); render(); }
function pauseFocus() { if (focus.end) { focus.left = focusLeft(); focus.end = 0; } else { focus.end = Date.now() + focus.left; focus.left = 0; } tellFocus(); render(); }
const spent = (m) => (m < 60 ? `${m} dəqiqə` : `${Math.floor(m / 60)} saat${m % 60 ? ` ${m % 60} dəqiqə` : ""}`);
setInterval(() => {
  if (!focus.total) return;
  const t = clock(Math.ceil(focusLeft() / 1000));
  document.querySelectorAll("[data-focus]").forEach((x) => { x.textContent = t; });
  document.querySelector(".sinkcat")?.style.setProperty("--up", 1 - focusLeft() / focus.total);
  if (!focus.end || focusLeft() > 0) return;
  const min = Math.round(focus.total / 6e4), plan = !focus.rest && planOf(focus.planId);
  if (plan) { plan.focus = (plan.focus || 0) + min; persist(); }
  native.notify(focus.rest ? "Fasilə bitdi" : `${min} dəqiqə fokus bitdi`, focus.rest ? "Davam edək?" : plan ? `"${plan.name}" qovluğuna yazıldı. İndi 5 dəqiqə fasilə ver.` : "İndi 5 dəqiqə fasilə ver.", focus.rest ? [{ text: "Yenə 25 dəq", cmd: "focus", arg: 25 }] : [{ text: "5 dəq fasilə", cmd: "rest", arg: 5 }]);
  toast(focus.rest ? "Fasilə bitdi" : `${min} dəqiqə fokus bitdi`);
  Object.assign(focus, { end: 0, left: 0, total: 0 }); tellFocus();
  if (!typing()) render(); else drawSide();
}, 500);

function qrCanvas(text, px = 640) {
  const q = qrcode(0, "M");
  q.addData(text, "Byte"); q.make();
  const n = q.getModuleCount(), k = Math.max(2, Math.floor(px / (n + 8))), c = h("canvas", { width: k * (n + 8), height: k * (n + 8) }), g = c.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#1B1824";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + 4) * k, (y + 4) * k, k, k);
  return c;
}
function toPhone(url, title) {
  let c; try { c = qrCanvas(url); } catch { return toast("Bu link QR üçün çox uzundur."); }
  c.className = "qr";
  const close = modal("", h("div.row", {}, h("h2.grow", {}, "Telefonda aç"), iconBtn("Bağla", "x", () => close())), h("p.soft", { style: "margin:6px 0 14px" }, "Telefonun kamerasını tut, link orada açılacaq."), c, h("p.cut", { style: "margin-top:12px;font-weight:500" }, title || url));
}

const LEVELS = [[40, "Zəif"], [65, "Orta"], [90, "Güclü"], [Infinity, "Çox güclü"]];
const hexRgb = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
function rgbHsl([r, g, b]) { r /= 255; g /= 255; b /= 255; const x = Math.max(r, g, b), n = Math.min(r, g, b), d = x - n, l = (x + n) / 2; const hue2 = !d ? 0 : x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4; return [Math.round(hue2 * 60), Math.round((d ? d / (1 - Math.abs(2 * l - 1)) : 0) * 100), Math.round(l * 100)]; }
const mix = (c, to, k) => `#${hexRgb(c).map((v, i) => Math.round(v + (to[i] - v) * k).toString(16).padStart(2, "0")).join("")}`;

// "1-3, 5" yazısından səhifə nömrələri.
function pageList(text, count) {
  if (!text.trim()) return Array.from({ length: count }, (_x, i) => i);
  const out = [];
  for (const p of text.split(",")) {
    const m = /^\s*(\d+)\s*(?:[-–]\s*(\d+)\s*)?$/.exec(p), a = m && +m[1], b = m && +(m[2] || m[1]);
    if (!m || a < 1 || b > count || a > b) throw new Error(`"${p.trim()}" səhifəsi yoxdur. Bu faylda ${count} səhifə var.`);
    for (let i = a; i <= b; i++) out.push(i - 1);
  }
  return out;
}

const keepIn = { calc: { v: "", past: [] }, img: { list: [], max: 1600, type: "image/jpeg", q: 80 }, pdf: { list: [], fit: true }, text: { v: "", back: [] }, pass: { n: 18, up: true, num: true, sym: true }, pick: { v: "" }, color: "#C9955C", dev: { v: "" }, wifi: false, cash: { n: "100", a: "USD", b: "AZN" } };

const TOOLS = [
  { id: "focus", name: "Fokus", icon: "timer", hint: "Taymer qur, vaxt qovluğa yazılsın", page() {
    const plan = h("select", { "aria-label": "Hansı qovluq üçün", onchange: (e) => { focus.planId = e.target.value || null; } }, new Option("Qovluqsuz", ""), state.plans.filter((p) => !p.done).map((p) => new Option(p.name, p.id)));
    plan.value = planOf(focus.planId) ? focus.planId : "";
    const own = h("input", { type: "number", min: "1", max: "240", placeholder: "dəq", "aria-label": "Öz dəqiqən", style: "width:86px" });
    const cat = h("div.sinkcat", { style: `--up:${focus.total ? 1 - focusLeft() / focus.total : 0}` }); cat.innerHTML = catSvg(state.settings.wear);
    return h("div.focus", {}, h("div.sink", { class: focus.total && !focus.rest ? "sleeping" : "" }, cat, h("div.sinkbox", {}, h("strong", { "data-focus": focus.total ? "1" : null }, focus.total ? clock(Math.ceil(focusLeft() / 1000)) : "25:00"))),
      focus.total ? [h("p", {}, focus.rest ? "Fasilədəsən. Bir az gəz, su iç." : planOf(focus.planId) ? `"${planOf(focus.planId).name}" üzərində işləyirsən. Vaxt bitəndə Miyo qutudan tam çıxacaq.` : "Vaxt bitəndə Miyo qutudan tam çıxacaq."), h("div.row", { style: "justify-content:center" }, btn(focus.end ? "Saxla" : "Davam et", focus.end ? "pause" : "play", pauseFocus), btn("Dayandır", "x", stopFocus))]
        : [h("div.row.wrap", { style: "justify-content:center" }, [15, 25, 50].map((m) => btn(`${m} dəqiqə`, null, () => startFocus(m), m === 25 ? "go" : "")), btn("5 dəqiqə fasilə", null, () => startFocus(5, true)), h("form.row", { onsubmit: (e) => { e.preventDefault(); const m = Math.round(+own.value); if (m >= 1 && m <= 240) startFocus(m); else toast("1 ilə 240 dəqiqə arasında yaz."); } }, own, h("button.btn", {}, "Başlat"))), field("Hansı plan üçün?", plan, "Bitən vaxt planın üstünə əlavə olunur.")]);
  } },
  { id: "calc", name: "Hesabla və çevir", icon: "calculator", hint: "150*1.18, 12 inch cm, 100 usd azn", page() {
    const k = keepIn.calc, out = h("output.answer"), past = h("div.list");
    const input = h("input.bigin", { value: k.v, placeholder: "80 + 15%", "aria-label": "Hesab" });
    const run = () => { k.v = input.value; const r = solve(k.v, money?.rates); out.textContent = r ? `= ${r.text}` : k.v.trim() ? "…" : "Nəticə burada görünəcək"; return r; };
    const drawPast = () => { past.hidden = !k.past.length; past.replaceChildren(...k.past.map((x) => h("div.item", {}, h("button.open", { onclick: () => { input.value = x.q; run(); input.focus(); } }, h("span.soft", {}, x.q)), h("strong", {}, x.a), iconBtn("Nəticəni kopyala", "copy", () => copy(x.a.replace(/ (?=\d{3})/g, "")))))); };
    input.oninput = run;
    input.onkeydown = (e) => { const r = e.key === "Enter" && run(); if (!r) return; k.past.unshift({ q: k.v, a: r.text }); k.past.length = Math.min(12, k.past.length); input.select(); drawPast(); };
    run(); drawPast(); loadRates().then(run);
    return [input, out, h("div.row.wrap", { style: "margin:4px 0 20px" }, ["80 + 15%", "12 inch cm", "5 mil km", "100 usd azn", "30 c f", "2 gb mb", "√144 * 3"].map((x) => h("button.sample", { type: "button", onclick: () => { input.value = x; run(); input.focus(); } }, x))), past, h("p.soft.small", { style: "margin-top:14px" }, "Eyni şeyi Ctrl+K pəncərəsində də yaza bilərsən.")];
  } },
  { id: "cash", name: "Valyuta", icon: "coins", hint: "Mərkəzi Bankın bugünkü məzənnəsi", page() {
    const box = h("div", {}, h("p.soft", {}, "Məzənnə yüklənir…"));
    loadRates().then((m) => {
      if (m.error) return box.replaceChildren(empty("Məzənnə gəlmədi", m.error, btn("Yenidən cəhd et", "refresh-cw", () => { money = null; render(); })));
      const k = keepIn.cash, codes = Object.keys(m.rates).sort((a, b) => (["AZN", "USD", "EUR", "TRY", "RUB", "GBP"].indexOf(b) - ["AZN", "USD", "EUR", "TRY", "RUB", "GBP"].indexOf(a)) || a.localeCompare(b));
      const first = ["AZN", "USD", "EUR", "TRY", "RUB", "GBP", "GEL"].filter((c) => m.rates[c]), all = [...first, ...codes.filter((c) => !first.includes(c)).sort()];
      const sel = (key, name) => { const x = h("select", { "aria-label": name, onchange: (e) => { k[key] = e.target.value; run(); } }, all.map((c) => new Option(`${c}, ${m.names[c]}`, c))); x.value = m.rates[k[key]] ? k[key] : "AZN"; return x; };
      const amount = h("input.bigin", { value: k.n, inputMode: "decimal", "aria-label": "Məbləğ", oninput: (e) => { k.n = e.target.value; run(); } }), out = h("output.answer");
      const run = () => { const n = parseFloat(k.n.replace(/\s/g, "").replace(",", ".")); out.textContent = Number.isFinite(n) ? `${((n * m.rates[k.a]) / m.rates[k.b]).toLocaleString("en-US", { maximumFractionDigits: 2 }).replace(/,/g, " ")} ${k.b}` : "Məbləği rəqəmlə yaz"; };
      box.replaceChildren(amount, h("div.row", { style: "margin-top:10px" }, sel("a", "Hansı valyutadan"), iconBtn("Yerini dəyiş", "arrow-right", () => { [k.a, k.b] = [k.b, k.a]; render(); }), sel("b", "Hansı valyutaya")), out,
        h("div.list", {}, first.filter((c) => c !== "AZN").map((c) => h("div.item", {}, h("strong", { style: "width:48px" }, c), h("span.soft.grow", {}, m.names[c]), h("span", {}, `${m.rates[c].toFixed(4)} AZN`)))),
        h("p.soft.small", { style: "margin-top:12px" }, `Azərbaycan Mərkəzi Bankı, ${m.date}.${m.stale ? " İnternet yoxdur, son yüklənən məzənnədir." : ""} Bankların alış-satış qiyməti fərqli olur.`));
      run();
    });
    return box;
  } },
  { id: "qr", name: "QR kod", icon: "qr-code", hint: "Linki telefona keçir, Wi-Fi paylaş", page() {
    const out = h("div.qrout"), esc = (x) => x.replace(/([\\;,:"])/g, "\\$1");
    const link = h("textarea", { placeholder: "Link və ya mətn", "aria-label": "QR üçün mətn" }), net = h("input", { placeholder: "Şəbəkənin adı", "aria-label": "Wi-Fi adı" }), pass = h("input", { placeholder: "Parol (yoxdursa, boş saxla)", "aria-label": "Wi-Fi parolu" });
    let c = null;
    const run = () => {
      const t = keepIn.wifi ? net.value && `WIFI:T:${pass.value ? "WPA" : "nopass"};S:${esc(net.value)};${pass.value ? `P:${esc(pass.value)};` : ""};` : link.value.trim();
      c = null;
      if (!t) return out.replaceChildren(h("p.soft", {}, "Yazmağa başla, kod burada çıxacaq."));
      try { c = qrCanvas(t, 900); c.className = "qr"; } catch { return out.replaceChildren(h("p.soft", {}, "Mətn QR üçün çox uzundur.")); }
      out.replaceChildren(c, h("div.row.wrap", {}, btn("PNG saxla", "download", async () => { if (await native.saveAs("qr.png", await bytesOf(await blobOf(c, "image/png")))) toast("QR saxlanıldı"); }), btn("Nota qoy", "notebook-pen", async () => imageNote(await blobOf(c, "image/png"), keepIn.wifi ? `Wi-Fi: ${net.value}` : "QR kod"))));
    };
    [link, net, pass].forEach((x) => { x.oninput = run; }); run();
    const seg = h("div.seg", {}, [[false, "Link və mətn"], [true, "Wi-Fi"]].map(([v, n]) => h("button", { type: "button", "aria-pressed": String(keepIn.wifi === v), onclick: () => { keepIn.wifi = v; render(); } }, n)));
    return h("div.two", {}, h("div", { style: "display:grid;gap:12px;align-content:start" }, h("div", {}, seg), keepIn.wifi ? [net, pass, h("p.soft.small", {}, "Qonaq kameranı tutur və parolu yazmadan qoşulur.")] : link), out);
  } },
  { id: "img", name: "Şəkil kiçilt", icon: "image", hint: "Ölçünü azalt, JPG, PNG, WebP et", accept: (f) => imageFiles(f), page() {
    const k = keepIn.img, listBox = h("div.list");
    const pick = (name, key, opts, num) => field(name, (() => { const x = h("select", { onchange: (e) => { k[key] = num ? +e.target.value : e.target.value; run(); render(); } }, opts.map(([v, n]) => new Option(n, v))); x.value = String(k[key]); return x; })());
    const q = h("input", { type: "range", min: "30", max: "95", value: String(k.q), "aria-label": "Keyfiyyət", onchange: (e) => { k.q = +e.target.value; run(); render(); } });
    const run = () => k.list.forEach((x) => { x.out = null; });
    const make = async (x) => {
      const r = Math.min(1, (k.max || Infinity) / Math.max(x.bmp.width, x.bmp.height)), c = h("canvas", { width: Math.max(1, Math.round(x.bmp.width * r)), height: Math.max(1, Math.round(x.bmp.height * r)) }), g = c.getContext("2d");
      if (k.type === "image/jpeg") { g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); }
      g.imageSmoothingQuality = "high"; g.drawImage(x.bmp, 0, 0, c.width, c.height);
      x.out = { blob: await blobOf(c, k.type, k.q / 100), w: c.width, h: c.height };
    };
    const draw = () => listBox.replaceChildren(...k.list.map((x) => h("div.item", {}, h("span.grow", { style: "min-width:0" }, h("strong.cut", { style: "display:block" }, x.name), h("span.soft.small", {}, `${x.bmp.width}×${x.bmp.height}, ${sizeText(x.size)}`)),
      x.out ? h("span", { style: "text-align:right" }, h("strong", {}, sizeText(x.out.blob.size)), h("span.soft.small", { style: "display:block" }, x.out.blob.size < x.size ? `${Math.round((1 - x.out.blob.size / x.size) * 100)}% yüngül, ${x.out.w}×${x.out.h}` : "Əslindən yüngül olmadı")) : h("span.soft", {}, "hazırlanır…"),
      iconBtn("Siyahıdan çıxar", "x", () => { k.list = k.list.filter((y) => y !== x); render(); }))));
    draw(); (async () => { for (const x of k.list) if (!x.out) { await make(x); draw(); } })();
    const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[k.type];
    const save = async () => {
      for (const x of k.list) if (!x.out) await make(x);
      const files = await Promise.all(k.list.map(async (x) => ({ name: `${baseName(x.name)}-miyo.${ext}`, bytes: await bytesOf(x.out.blob) })));
      const n = files.length === 1 ? await native.saveAs(files[0].name, files[0].bytes) : await native.saveMany(files);
      if (n) toast(`${files.length} şəkil saxlanıldı`);
    };
    return [dropArea("Şəkilləri bura at", "və ya Ctrl+V ilə yapışdır", "image/*", imageFiles), k.list.length > 0 && [h("div.opts", {}, pick("Ən uzun tərəf", "max", [[0, "Dəyişmə"], [2560, "2560 piksel"], [1600, "1600 piksel"], [1080, "1080 piksel"], [640, "640 piksel"]], true), pick("Format", "type", [["image/jpeg", "JPG"], ["image/webp", "WebP"], ["image/png", "PNG"]]), k.type !== "image/png" && field(`Keyfiyyət: ${k.q}`, q)), listBox,
      h("div.row.wrap.foot", {}, btn(k.list.length > 1 ? `${k.list.length} şəkli saxla` : "Şəkli saxla", "download", save, "go"), btn("Siyahını təmizlə", null, () => { k.list = []; render(); }), h("span.soft.small", {}, "Yer və kamera məlumatı da silinir."))]];
  } },
  { id: "pdf", name: "PDF yığ", icon: "file-stack", hint: "PDF və şəkilləri bir fayl et, səhifə seç", accept: (f) => pdfFiles(f), page() {
    const k = keepIn.pdf, move = (n, d) => { const [x] = k.list.splice(n, 1); k.list.splice(n + d, 0, x); render(); };
    const save = async () => {
      const { PDFDocument } = PDFLib, out = await PDFDocument.create();
      try {
        for (const f of k.list) {
          if (f.doc) { const pages = await out.copyPages(f.doc, pageList(f.range, f.pages)); pages.forEach((p) => out.addPage(p)); continue; }
          const im = await out.embedJpg(f.jpg), A = im.width > im.height ? [841.89, 595.28] : [595.28, 841.89], r = Math.min((A[0] - 48) / im.width, (A[1] - 48) / im.height);
          if (k.fit) { const p = out.addPage(A); p.drawImage(im, { x: (A[0] - im.width * r) / 2, y: (A[1] - im.height * r) / 2, width: im.width * r, height: im.height * r }); }
          else { const p = out.addPage([im.width * 0.75, im.height * 0.75]); p.drawImage(im, { x: 0, y: 0, width: im.width * 0.75, height: im.height * 0.75 }); }
        }
      } catch (e) { return toast(/səhifə/.test(e.message) ? e.message : "PDF yığılmadı. Fayllardan biri zədəli ola bilər."); }
      if (await native.saveAs(`${baseName(k.list[0].name)}-miyo.pdf`, await out.save())) toast(`${out.getPageCount()} səhifəlik PDF saxlanıldı`);
    };
    return [dropArea("PDF və şəkilləri bura at", "sırası sonra dəyişir", "application/pdf,image/*", pdfFiles), k.list.length > 0 && [h("div.list", { style: "margin-top:16px" }, k.list.map((f, n) => h("div.item", {}, ico(f.doc ? "file-text" : "image"), h("span.grow", { style: "min-width:0" }, h("strong.cut", { style: "display:block" }, f.name), h("span.soft.small", {}, f.doc ? `${f.pages} səhifə` : "Şəkil")),
      f.doc && h("input", { value: f.range, placeholder: "Hamısı, və ya 1-3, 5", "aria-label": `${f.name}: səhifələr`, style: "width:170px", oninput: (e) => { f.range = e.target.value; } }), n > 0 && iconBtn("Yuxarı", "arrow-up", () => move(n, -1)), n < k.list.length - 1 && iconBtn("Aşağı", "arrow-down", () => move(n, 1)), iconBtn("Çıxar", "x", () => { k.list.splice(n, 1); render(); })))),
      h("div.row.wrap.foot", {}, btn("PDF-i saxla", "download", save, "go"), k.list.some((f) => f.jpg) && h("label.row", {}, h("input", { type: "checkbox", checked: k.fit, onchange: (e) => { k.fit = e.target.checked; } }), "Şəkilləri A4 səhifəyə sığışdır"), btn("Təmizlə", null, () => { k.list = []; render(); }))]];
  } },
  { id: "text", name: "Mətn təmizlə", icon: "type", hint: "Söz say, sətir qırıqlarını düzəlt", page() {
    const k = keepIn.text, stats = h("p.soft"), t = h("textarea.prose", { value: k.v, placeholder: "PDF-dən kopyaladığın mətni bura yapışdır", "aria-label": "Mətn", style: "min-height:240px;background:var(--card)" });
    const run = () => { k.v = t.value; const w = k.v.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)?.length || 0; stats.textContent = `${w} söz, ${[...k.v].length} simvol, boşluqsuz ${[...k.v.replace(/\s/g, "")].length}, ${w ? Math.max(1, Math.round(w / 200)) : 0} dəqiqəlik oxu`; };
    const put = (fn) => () => { k.back.push(t.value); t.value = fn(t.value); run(); };
    const lines = (fn) => (x) => fn(x.split(/\r?\n/)).join("\n");
    t.oninput = run; run();
    return [t, h("div", { style: "margin:8px 0 14px" }, stats), h("div.row.wrap", {},
      btn("Sətir qırıqlarını düzəlt", null, put((x) => x.replace(/\r/g, "").replace(/([\p{L}])-\n(\p{Ll})/gu, "$1$2").replace(/([^\n])\n(?!\n|\s*(?:[-•*]|\d+[.)])\s)/g, "$1 ").replace(/[ \t]{2,}/g, " "))), btn("Artıq boşluqları sil", null, put((x) => x.replace(/[ \t\u00a0]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim())),
      btn("BÖYÜK", null, put((x) => x.toLocaleUpperCase("az"))), btn("kiçik", null, put((x) => x.toLocaleLowerCase("az"))), btn("Cümlə kimi", null, put((x) => x.toLocaleLowerCase("az").replace(/(^|[.!?…]\s+|\n\s*)(\p{L})/gu, (_m, a, b) => a + b.toLocaleUpperCase("az")))),
      btn("Əlifba sırası", null, put(lines((a) => a.filter((x) => x.trim()).sort((x, y) => x.localeCompare(y, "az"))))), btn("Təkrar sətirləri sil", null, put(lines((a) => [...new Set(a)])))),
      h("div.row.wrap.foot", {}, btn("Kopyala", "copy", () => copy(t.value), "go"), btn("Nota yaz", "notebook-pen", () => t.value.trim() && toNote(t.value, "")), btn("Geri al", "undo-2", () => { if (k.back.length) { t.value = k.back.pop(); run(); } }))];
  } },
  { id: "color", name: "Rəng götür", icon: "pipette", hint: "Ekrandakı istənilən rəngin kodu", page() {
    const c = keepIn.color, rgb = hexRgb(c), hsl = rgbHsl(rgb), saved = state.settings.colors ||= [];
    const use = (x) => { keepIn.color = x.toUpperCase(); render(); };
    const row = (n, v) => h("div.item", {}, h("span.soft", { style: "width:44px" }, n), h("strong.grow", { style: "user-select:text" }, v), iconBtn(`${n} kopyala`, "copy", () => copy(v, `${v} kopyalandı`)));
    return h("div.two", {}, h("div", {}, h("div.swatch", { style: `background:${c}` }), h("div.row.wrap.foot", {}, "EyeDropper" in window && btn("Ekrandan götür", "pipette", async () => { try { use((await new EyeDropper().open()).sRGBHex); } catch {} }, "go"), h("input", { type: "color", value: c, "aria-label": "Rəng seç", style: "width:52px;height:36px;padding:3px", onchange: (e) => use(e.target.value) }), btn("Yadda saxla", "plus", () => { if (!saved.includes(c)) { saved.unshift(c); saved.length = Math.min(24, saved.length); commit(); } }))),
      h("div", {}, h("div.list", {}, row("HEX", c), row("RGB", `rgb(${rgb.join(", ")})`), row("HSL", `hsl(${hsl[0]}, ${hsl[1]}%, ${hsl[2]}%)`)),
        h("h2", { style: "margin:20px 0 9px" }, "Tonları"), h("div.tones", {}, [0.75, 0.5, 0.25, 0, -0.25, -0.5, -0.7].map((v) => { const x = (v >= 0 ? mix(c, [255, 255, 255], v) : mix(c, [0, 0, 0], -v)).toUpperCase(); return h("button", { type: "button", title: x, "aria-label": x, style: `background:${x}`, onclick: () => copy(x, `${x} kopyalandı`) }); })),
        saved.length > 0 && [h("h2", { style: "margin:20px 0 9px" }, "Yadda saxladıqların"), h("div.tones.kept", {}, saved.map((x) => h("button", { type: "button", title: `${x}, silmək üçün sağ klik`, "aria-label": x, style: `background:${x}`, onclick: () => use(x), oncontextmenu: (e) => { e.preventDefault(); state.settings.colors = saved.filter((y) => y !== x); commit(); } })))]));
  } },
  { id: "pass", name: "Parol yarat", icon: "key-round", hint: "Güclü parol, heç yerə yazılmır", page() {
    const k = keepIn.pass, out = h("output.answer.pw"), power = h("p.soft");
    const sets = () => ["abcdefghijkmnpqrstuvwxyz", k.up && "ABCDEFGHJKLMNPQRSTUVWXYZ", k.num && "23456789", k.sym && "!@#$%&*?-_+="].filter(Boolean);
    const make = () => {
      const g = sets(), all = g.join(""), a = g.map((x) => x[randomInt(x.length)]);
      while (a.length < k.n) a.push(all[randomInt(all.length)]);
      for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
      out.textContent = a.join(""); power.textContent = LEVELS.find(([x]) => k.n * Math.log2(all.length) < x)[1];
    };
    const len = h("strong", {}, k.n), box = (n, key) => h("label.row", {}, h("input", { type: "checkbox", checked: k[key], onchange: (e) => { k[key] = e.target.checked; make(); } }), n);
    make();
    return [out, power, h("div.opts", { style: "margin-top:16px" }, h("label.fld", {}, h("span", {}, "Uzunluq: ", len), h("input", { type: "range", min: "8", max: "40", value: String(k.n), oninput: (e) => { k.n = +e.target.value; len.textContent = k.n; make(); } })), h("div.row.wrap", { style: "gap:16px" }, box("Böyük hərf", "up"), box("Rəqəm", "num"), box("İşarə", "sym"))),
      h("div.row.wrap.foot", {}, btn("Kopyala", "copy", () => { native.copySecret(out.textContent); toast("Parol kopyalandı"); }, "go"), btn("Başqası", "refresh-cw", make)), h("p.soft.small", { style: "margin-top:14px" }, "Miyo parol saxlamır, kopyalama tarixçəsinə də yazmır. Onu brauzerin və ya parol menecerinin yaddaşında saxla.")];
  } },
  { id: "clip", name: "Kopyaladıqların", icon: "clipboard-list", hint: "Əvvəl kopyaladığını geri qaytar", page() {
    const on = state.settings.clipboard, box = h("div"), find = h("input", { type: "search", placeholder: "Axtar", "aria-label": "Kopyaladıqlarında axtar", style: "max-width:240px" });
    let all = [];
    const draw = () => { const q = find.value.toLocaleLowerCase("az"), hits = all.filter((x) => x.text.toLocaleLowerCase("az").includes(q)); box.replaceChildren(hits.length ? h("div.list", {}, hits.map((x) => h("div.item", {}, h("button.open", { title: "Yenidən kopyala", onclick: () => copy(x.text) }, h("strong.cut", {}, x.text.trim().slice(0, 200)), h("span.soft.small", {}, ago(x.at))), iconBtn("Nota yaz", "notebook-pen", () => toNote(x.text, "")), isWeb(x.text.trim()) && iconBtn("Qutuya at", "inbox", () => capture(x.text))))) : empty(all.length ? "Uyğun mətn yoxdur" : "Hələ boşdur", "Hər hansı yerdə Ctrl+C bas, mətn burada görünəcək.")); };
    clipDraw = (list) => { all = list; if (box.isConnected || !all.length) draw(); };
    find.oninput = draw;
    if (on) native.clip().then((x) => { all = x; draw(); });
    return [h("label.row", { style: "margin-bottom:16px" }, h("input", { type: "checkbox", checked: on, onchange: async (e) => { state.settings.clipboard = e.target.checked; persist(); await native.clip(e.target.checked); render(); } }), "Kopyaladığım mətnləri yadda saxla"),
      on ? [h("div.row", { style: "margin-bottom:12px" }, find, h("span.grow"), btn("Təmizlə", "trash-2", async () => { all = await native.clipClear(); draw(); })), box] : empty("Söndürülüb", "Yandırsan, son 60 mətn yalnız Miyo açıq olduğu müddətdə yadda qalır. Diskə heç nə yazılmır."), h("p.soft.small", { style: "margin-top:14px" }, "Parol menecerlərinin gizli işarələdiyi mətnlər yadda saxlanılmır.")];
  } },
  { id: "pick", name: "Miyo seçsin", icon: "dices", hint: "Qərar verə bilmirsən? O versin", page() {
    const t = h("textarea", { value: keepIn.pick.v, placeholder: "Hər sətrə bir variant yaz", "aria-label": "Variantlar", style: "min-height:170px", oninput: (e) => { keepIn.pick.v = e.target.value; } }), out = h("div.say", {}, "Variantları yaz, mən seçim."), cat = h("div.cat"); cat.innerHTML = catSvg(state.settings.wear);
    return h("div.two", {}, h("div", {}, t, h("div.foot", {}, btn("Miyo seçsin", "dices", () => { const v = t.value.split("\n").map((x) => x.trim()).filter(Boolean); if (v.length < 2) { out.textContent = "Ən azı iki variant yaz."; return; } hop(); out.textContent = "Hmm…"; setTimeout(() => { out.textContent = `${v[randomInt(v.length)]}. Qərar verildi.`; }, 900); }, "go"))), h("div.oracle", {}, out, cat));
  } },
  { id: "dev", name: "Kod mətni", icon: "braces", hint: "JSON, Base64, URL", dev: true, page() {
    const k = keepIn.dev, t = h("textarea.code", { value: k.v, placeholder: '{"miyo": true}', "aria-label": "Kod mətni", spellcheck: "false", oninput: (e) => { k.v = e.target.value; } }), note = h("p.soft", { role: "status" });
    const run = (fn) => () => { try { t.value = k.v = fn(t.value); note.textContent = ""; } catch (e) { note.textContent = `Alınmadı: ${e.message}`; } };
    const b64 = (x) => { const a = new TextEncoder().encode(x); let o = ""; for (const c of a) o += String.fromCharCode(c); return btoa(o); }, un = (x) => new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(atob(x.trim().replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));
    return [t, note, h("div.row.wrap.foot", {}, btn("JSON düzəlt", null, run((x) => JSON.stringify(JSON.parse(x), null, 2)), "go"), btn("JSON sıx", null, run((x) => JSON.stringify(JSON.parse(x)))), btn("Base64-ə", null, run(b64)), btn("Base64-dən", null, run(un)), btn("URL kodla", null, run(encodeURIComponent)), btn("URL aç", null, run(decodeURIComponent)), h("span.grow"), btn("Kopyala", "copy", () => copy(t.value)))];
  } },
];
let clipDraw = () => {};
const shownTools = () => TOOLS.filter((t) => !t.dev || state.settings.github);
function openTool(id) { if (noteOpen) leaveNote(); planOpen = null; view = "tools"; toolOpen = id; picked.clear(); closeDrawer(); render(); $("main").scrollTop = 0; $("main").querySelector(".bigin, .tool textarea")?.focus(); }

function dropArea(title, sub, accept, add) { return h("button.drop", { type: "button", onclick: async () => add(await pickFiles(accept, true)) }, ico("image-plus"), h("strong", {}, title), h("span.soft.small", {}, sub)); }
async function imageFiles(files) {
  for (const f of files) { try { keepIn.img.list.push({ name: f.name || "sekil.png", size: f.size, bmp: await createImageBitmap(f), out: null }); } catch { toast(`${f.name} şəkil kimi açılmadı.`); } }
  render();
}
async function pdfFiles(files) {
  if (!window.PDFLib) await script("vendor/pdf-lib.min.js");
  for (const f of files) {
    try {
      if (f.type === "application/pdf" || /\.pdf$/i.test(f.name)) { const doc = await PDFLib.PDFDocument.load(await f.arrayBuffer()); keepIn.pdf.list.push({ name: f.name, doc, pages: doc.getPageCount(), range: "" }); continue; }
      const bmp = await createImageBitmap(f), r = Math.min(1, 2400 / Math.max(bmp.width, bmp.height)), c = h("canvas", { width: Math.round(bmp.width * r), height: Math.round(bmp.height * r) }), g = c.getContext("2d");
      g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
      keepIn.pdf.list.push({ name: f.name || "sekil.png", jpg: await bytesOf(await blobOf(c, "image/jpeg", 0.9)) });
    } catch (e) { toast(/encrypt/i.test(e.message) ? `${f.name} parolla qorunur, açılmadı.` : `${f.name} açılmadı.`); }
  }
  render();
}

pages.tools = () => {
  const t = TOOLS.find((x) => x.id === toolOpen);
  if (t) return [h("div.notebar", {}, btn("Alətlər", "chevron-left", () => go("tools"))), h("div.tool", {}, h("h1", { style: "margin-bottom:18px" }, t.name), t.page())];
  return [head("Alətlər", "Hər dəfə başqa sayta qaçdığın işlər. Burada iki dəqiqəyə bitir, faylların kompüterindən çıxmır."), h("div.tray", {}, shownTools().map((x) => h("button.slot", { type: "button", onclick: () => openTool(x.id) }, ico(x.icon), h("strong", {}, x.name), h("span", {}, x.hint))))];
};
