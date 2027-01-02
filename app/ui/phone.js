// Telefon səhifəsi: qapını açmaq, QR kod, bağlantını yeniləmək.
let phone = null;
async function phonePage$(on) { const r = on === undefined ? await native.phone() : await native.phoneSet(on); if (r.error) toast(r.error); phone = r; if (view === "phone") render(); }
const APP_URL = "https://codekharye-dev.github.io/Miyo/";
let pair = null;
native.onPair((s) => { pair = s; if (view === "phone" && !$("modal").open) render(); });
const pairDo = async (fn) => { pair = await fn(); if (view === "phone") render(); };
function qrBox(url, name) { const q = qrcode(0, "M"); q.addData(url); q.make(); const pic = h("div.qr", { role: "img", "aria-label": name }); pic.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); return pic; }
// Telefona qurulan Miyo appı: hər yerdən birbaşa sinxron.
function appCard() {
  if (!pair) { pairDo(native.pair); return null; }
  if (!pair.paired) return h("section.phone", {}, h("div", {}, h("h2", {}, "Telefondakı Miyo appı"), h("ul.can", {}, [["smartphone", "Telefonda öz appı olur, internetsiz də açılır"], ["refresh-cw", "Qeydlər, Siyahım, təqvim və fayllar hər iki tərəfdə eyni qalır"], ["wifi", "Eyni Wi-Fi lazım deyil, iki cihaz birbaşa və şifrəli danışır"]].map(([i, t]) => h("li", {}, ico(i), t))),
    btn("Miyo appını qoş", "smartphone", () => pairDo(() => native.pairOn(false)), "go"), h("p.soft.small", {}, "Pulsuzdur, hesab lazım deyil.")));
  return h("section.phone.on", {}, qrBox(`${APP_URL}#k=${pair.code.replace(/-/g, "")}`, "Miyo appını qoşan QR kod"), h("div", {}, h("h2", {}, pair.on ? "Telefon qoşuludur" : "Telefondakı Miyo appı"),
    h("p", {}, h("i.lamp", { class: pair.on ? "on" : "" }), pair.on ? `Sinxrondur${pair.last ? `, son dəfə ${ago(pair.last)}` : ""}.` : pair.last ? `Telefonda Miyo açılanda özü qoşulacaq. Son sinxron ${ago(pair.last)}.` : "Telefonu gözləyirəm."),
    h("ol", {}, h("li", {}, "Kamera ilə QR kodu oxut. Android-də Miyo.apk yüklə, iPhone-da səhifəni ana ekrana qoy."), h("li", {}, "Miyo-nu telefonda aç, Miyo bölməsində \"Kompüteri qoş\" bas."), h("li", {}, "Bu QR kodu orada oxut və ya kodu yaz:")), h("p.paircode", {}, pair.code),
    h("div.row.wrap", {}, btn("Kodu kopyala", "copy", () => copy(pair.code)), btn("Yeni kod", "refresh-cw", () => pairDo(async () => { const r = await native.pairOn(true); toast("Köhnə telefonlar ayrıldı. Yeni kodu oxut."); return r; })), btn("Ayır", "x", () => pairDo(native.pairOff))),
    h("p.soft.small", {}, "Kod açar kimidir: onu bilən bütün qeydlərini görə bilər, paylaşma. Sinxron üçün hər iki tərəfdə Miyo açıq olmalıdır.")));
}
function phonePage() {
  return [head("Telefon", "Qeydlərin cibində də olsun."), appCard(), h("section.part", {}, h("h2", {}, "Appsız sürətli göndərmə"), h("p.soft", {}, "Eyni Wi-Fi-da brauzerdən və ya iPhone-un Paylaş düyməsindən qutuya atmaq üçün."), quickCard())];
}
function quickCard() {
  if (!phone) { phonePage$(); return null; }
  const ip = phone.ips.includes(phone.pick) ? phone.pick : phone.ips[0], url = ip && `http://${ip}:${phone.port}/#${phone.key}`;
  if (!phone.on) return h("div", {}, btn("Sürətli göndərməni aç", "send", () => phonePage$(true)));
  if (!ip) return h("div.row", {}, h("span", {}, "Kompüter heç bir şəbəkəyə qoşulu deyil."), btn("Yenidən yoxla", "refresh-cw", () => phonePage$()));
  return h("section.phone.on", {}, qrBox(url, "Sürətli göndərmə QR kodu"), h("div", {},
    h("ol", {}, h("li", {}, "Telefon bu kompüterlə eyni Wi-Fi-da olsun."), h("li", {}, "Kamera ilə QR kodu oxut."), h("li", {}, "iPhone-da Paylaş qısayolunu açılan səhifədən qur.")),
    info.win && h("p.soft", {}, "Windows şəbəkə icazəsi soruşsa, icazə ver. Açılmasa, Windows ayarlarında bu Wi-Fi-ı Private network et."),
    phone.ips.length > 1 && h("label.row", {}, "Açılmırsa, başqa şəbəkəni seç", h("select", { style: "width:auto", onchange: (e) => { phone.pick = e.target.value; render(); } }, phone.ips.map((x) => h("option", { value: x, selected: x === ip }, x)))),
    h("div.row.wrap", {}, btn("Linki kopyala", "copy", () => copy(url)), btn("Köhnə linkləri bağla", "refresh-cw", async () => { phone = await native.phoneNew(); render(); toast("Köhnə bağlantılar bağlandı. Yeni kodu oxut."); }), btn("Söndür", "x", () => phonePage$(false))),
    h("p.soft.small", {}, "Bu bağlantı şifrələnmir, tanımadığın ictimai Wi-Fi-da söndür.")));
}
