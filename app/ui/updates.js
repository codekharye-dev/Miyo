// Yeniliklər: yeni versiya bağlama kimi gəlir, Miyo onu özü açıb yerinə qoyur.
let upd = { phase: "idle", at: 0 };
const mb = (n) => `${(n / 1048576).toLocaleString("az", { maximumFractionDigits: n < 1e7 ? 1 : 0 })} MB`;
const longDay = (key) => `${+key.slice(8)} ${Cal.MONTHS[+key.slice(5, 7) - 1]} ${key.slice(0, 4)}`;
const hasUpdate = () => ["found", "loading", "ready", "closing"].includes(upd.phase);

native.onUpdate((next) => {
  const was = upd.phase, step = next.phase === "loading" && was === "loading";
  upd = { ...upd, ...next };
  if (step) return drawPart();
  if (!state) return;
  drawSide();
  if (view === "updates" && !$("modal").open) render();
  if (view === "updates") return;
  if (next.phase === "ready" && was === "loading") toast(`Miyo ${upd.up.version} qurulmağa hazırdır`, () => go("updates"), "Bax");
  if (next.phase === "found" && was === "checking" && state.settings.toldUpdate !== upd.up.version) {
    state.settings.toldUpdate = upd.up.version; persist();
    toast(`Miyo ${upd.up.version} çıxıb`, () => go("updates"), "Bax");
  }
});
function drawPart() {
  const bar = document.querySelector(".parcel progress");
  if (!bar) return;
  bar.value = upd.part; document.querySelector(".parcel .pct").textContent = `${Math.floor(upd.part * 100)}%`;
}
const newsList = (items) => h("ul.news", {}, items.map((t) => h("li", {}, t)));
function parcel() {
  const cat = h("div.cat", { "aria-hidden": "true", class: hasUpdate() ? "" : "sleep" }), up = upd.up, err = upd.error && h("p.warn", { role: "alert" }, upd.error);
  cat.innerHTML = catSvg(state.settings.wear);
  const site = () => btn("GitHub səhifəsi", "external-link", () => native.open([up.page]));
  const body = {
    found: () => [h("h2", {}, `Miyo ${up.version} gəldi`), h("p", {}, `Səndə ${info.version} var. ${upd.can ? `Yükləmə ${mb(up.size)}, qeydlərin yerində qalır.` : "Yeni versiyanı GitHub səhifəsindən yüklə."}`), err, h("div.row.wrap", {}, upd.can && btn("Yenilə", "download", () => native.updateLoad(), "dark"), site())],
    loading: () => [h("h2", {}, `Miyo ${up.version} yüklənir`), h("div.row", {}, h("progress", { value: upd.part || 0, max: 1, "aria-label": "Yükləmə" }), h("strong.pct", {}, `${Math.floor((upd.part || 0) * 100)}%`)), h("div.row.wrap", {}, h("p.grow", {}, "Bu vaxt Miyo-dan istifadə edə bilərsən."), btn("Dayandır", "x", () => native.updateCancel()))],
    ready: () => [h("h2", {}, "Bağlama hazırdır"), h("p", {}, "Miyo bağlanıb bir neçə saniyəyə yeni versiya ilə açılacaq."), err, h("div.row", {}, btn("Yenidən aç və qur", "refresh-cw", () => { flush(); setTimeout(() => native.updateApply(), 400); }, "dark"))],
    closing: () => [h("h2", {}, "Qurulur"), h("p", {}, "Miyo indi bağlanıb yenidən açılacaq.")],
    checking: () => [h("h2", {}, `Miyo ${info.version}`), h("p", { role: "status" }, "Yeni versiya axtarılır")],
  }[upd.phase]?.() || [h("h2", {}, upd.phase === "none" ? "Ən yeni versiyadasan" : `Miyo ${info.version}`), h("p", {}, upd.phase === "none" ? `Miyo ${info.version}, ${ago(upd.at)} yoxlanıb` : "Yeni versiya olub-olmadığına bax."), err, h("div.row", {}, btn("İndi yoxla", "refresh-cw", () => native.updateCheck(), "dark"))];
  return h("section.parcel", {}, cat, h("div.carton", {}, h("div.slip", {}, body)));
}
function updatesPage() {
  const fresh = hasUpdate() ? upd.up.news : [];
  const entry = (v, date, title, items, cls) => h("article.ver", { class: cls }, h("div", {}, h("strong", {}, v), date && h("small", {}, longDay(date))), h("div", {}, title && h("h3", {}, title), items.length ? newsList(items) : h("p.soft", {}, "Kiçik düzəlişlər.")));
  return [head("Yeniliklər", "Bir dəfə qurdun, qalanını Miyo özü edir."), parcel(),
    h("label.row.autoup", {}, h("input", { type: "checkbox", checked: state.settings.autoUpdate !== false, onchange: (e) => { state.settings.autoUpdate = e.target.checked; persist(); if (e.target.checked) native.updateCheck(); } }), "Yeni versiya çıxanda özün xəbər ver"),
    fresh.length > 0 && part("Yeni versiyada nə var", null, h("div.vers", {}, fresh.map((x) => entry(x.version, null, "", x.items, "new")))),
    part("Səndə olanlar", null, h("div.vers", {}, info.changelog.map((x) => entry(x.version, x.date, x.title, x.items, x.version === info.version ? "here" : ""))))];
}
// Açılışda: yenilənmə yeni bitibsə, nəyin dəyişdiyi göstərilir.
async function startUpdates() {
  upd = { ...upd, ...(await native.updateState()) };
  const s = state.settings, before = s.lastVersion;
  if (before !== info.version) { s.lastVersion = info.version; persist(); }
  if (upd.last === "fail") toast("Yenilənmə alınmadı, köhnə versiya yerindədir", () => go("updates"), "Yenidən yoxla");
  else if (before && before !== info.version) { hop(); toast(`Miyo ${info.version} oldu`, () => go("updates"), "Nə dəyişdi?"); }
  drawSide();
}
