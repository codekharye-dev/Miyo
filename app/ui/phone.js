// Telefon səhifəsi: qapını açmaq, QR kod, bağlantını yeniləmək.
let phone = null;
async function phonePage$(on) { const r = on === undefined ? await native.phone() : await native.phoneSet(on); if (r.error) toast(r.error); phone = r; if (view === "phone") render(); }
function phonePage() {
  if (!phone) { phonePage$(); return [head("Telefon", "")]; }
  const ip = phone.ips.includes(phone.pick) ? phone.pick : phone.ips[0], url = ip && `http://${ip}:${phone.port}/#${phone.key}`;
  if (!phone.on) return [head("Telefon", "Telefonda gördüyünü birbaşa qutuya at."),
    h("section.phone", {}, h("div", {}, h("ul.can", {}, [["send", "Link, fikir, şəkil və fayl göndər"], ["smartphone", "iPhone-da Paylaş düyməsinə Miyo əlavə et"], ["list-checks", "Bu günün işlərinə bax, bitir"], ["download", "Kompüterdəki faylı telefona yüklə"]].map(([i, t]) => h("li", {}, ico(i), t))),
      btn("Telefonu qoş", "smartphone", () => phonePage$(true), "go"), h("p.soft.small", {}, "Pulsuzdur, hesab lazım deyil. Hər şey öz Wi-Fi şəbəkəndə qalır.")))];
  if (!ip) return [head("Telefon", "Kompüter heç bir şəbəkəyə qoşulu deyil."), h("div", {}, btn("Yenidən yoxla", "refresh-cw", () => phonePage$()))];
  const q = qrcode(0, "M"); q.addData(url); q.make();
  const pic = h("div.qr", { role: "img", "aria-label": "Telefonu qoşan QR kod" }); pic.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  return [head("Telefon", "Kameranı QR koda tut, açılan linkə bas."),
    h("section.phone.on", {}, pic, h("div", {},
      h("ol", {}, h("li", {}, "Telefon bu kompüterlə eyni Wi-Fi-da olsun."), h("li", {}, "Kamera ilə QR kodu oxut."), h("li", {}, "Açılan səhifəni ana ekrana qoy, iPhone-da Paylaş qısayolunu da ordan qur.")),
      info.win && h("p.soft", {}, "Windows şəbəkə icazəsi soruşsa, icazə ver. Açılmasa, Windows ayarlarında bu Wi-Fi-ı Private network et."),
      phone.ips.length > 1 && h("label.row", {}, "Açılmırsa, başqa şəbəkəni seç", h("select", { style: "width:auto", onchange: (e) => { phone.pick = e.target.value; render(); } }, phone.ips.map((x) => h("option", { value: x, selected: x === ip }, x)))),
      h("div.row.wrap", {}, btn("Linki kopyala", "copy", () => copy(url)), btn("Bütün telefonları ayır", "refresh-cw", async () => { phone = await native.phoneNew(); render(); toast("Köhnə bağlantılar bağlandı. Yeni kodu oxut."); }), btn("Söndür", "x", () => phonePage$(false))),
      h("p.soft.small", {}, "QR kod açar kimidir: onu oxudan hər kəs qutuna yaza və son fayllarını görə bilər, ona görə paylaşma. Bağlantı şifrələnmir, tanımadığın ictimai Wi-Fi-da söndür.")))];
}
