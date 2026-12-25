// Hazır mətnlər: promptlar, həştəqlər, ünvan və hər dəfə yenidən yazılan hər şey. {mövzu} kimi yerlər kopyalayanda soruşulur.
let snipTag = "", snipFind = "", fromHotkey = false;
const SAMPLES = [
  ["Mövzunu sadə izah et", "Prompt", "Mənə {mövzu} mövzusunu izah et. Əvvəl gündəlik həyatdan bir misalla başla, sonra əsl tərifini ver. Sonda məni yoxlamaq üçün 3 sual soruş, cavabları dərhal yazma."],
  ["Mətni səliqəyə sal", "Prompt", "Aşağıdakı mətndə yalnız yazı səhvlərini düzəlt, üslubumu və mənanı dəyişmə. Nəyi dəyişdiyini sonda siyahı ilə yaz.\n\n{mətn}"],
  ["Shorts ssenarisi", "Prompt", "{mövzu} haqqında {saniyə} saniyəlik Shorts ssenarisi yaz. İlk 2 saniyə marağı tutsun, hər cümlə ayrı sətirdə olsun, sonda izləyiciyə bir sual ver."],
  ["Müəllimə məktub", "Məktub", "Salam, {müəllim} müəllim.\n\nMən {qrup} qrupunun tələbəsiyəm. {iş} ilə bağlı bir sualım var: {sual}\n\nVaxt ayırdığınız üçün təşəkkür edirəm."],
];
// Hər növ öz rəngini alır, növlər arasında rəng təkrarlanmır.
const tagHue = (t) => HUES[Math.max(0, [...new Set([...state.snips].sort((a, b) => a.created - b.created).map((s) => s.tag))].indexOf(t)) % HUES.length];
const snipOf = (id) => state.snips.find((s) => s.id === id);
const sortedSnips = () => [...state.snips].sort((a, b) => b.used - a.used || b.created - a.created);

function useSnip(s) {
  const names = Cal.holes(s.text), hotkey = fromHotkey;
  fromHotkey = false;
  const put = async (text) => {
    await native.clipCopy(text);
    const x = snipOf(s.id); if (x) x.used += 1;
    persist();
    if (hotkey) return native.hide();
    render(); toast("Kopyalandı, istədiyin yerə yapışdır");
  };
  if (!names.length) return put(s.text);
  const vals = {}, view = h("div.fill"), draw = () => view.replaceChildren(...s.text.split(/(\{[^{}\n]+\})/u).map((part) => { const k = Cal.holes(part)[0]; return k && part.startsWith("{") ? h("mark", { class: vals[k] ? "ok" : "" }, vals[k] || k) : part; }));
  const inputs = names.map((n) => h("label.field", {}, h("span", {}, n), h("textarea", { rows: 1, "aria-label": n, oninput: (e) => { vals[n] = e.target.value; draw(); }, onkeydown: (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.target.form.requestSubmit(); } } })));
  draw();
  modal("", h("form.evform", { onsubmit: (e) => { e.preventDefault(); $("modal").close(); put(Cal.fillIn(s.text, vals)); } }, h("h1", {}, s.title), inputs, view, h("div.row", { style: "justify-content:flex-end" }, btn("Ləğv et", null, () => $("modal").close()), h("button.btn.go", {}, ico("copy"), "Kopyala"))));
  inputs[0].querySelector("textarea").focus();
}
function editSnip(s, seed = {}) {
  const title = h("input", { value: s?.title || seed.title || "", placeholder: "Ad", "aria-label": "Ad", class: "big", maxlength: 200 }), body = h("textarea", { value: s?.text || seed.text || "", placeholder: "Mətni bura yaz və ya yapışdır", "aria-label": "Mətn", style: "min-height:190px;max-height:46vh" });
  const tags = [...new Set(state.snips.map((x) => x.tag).filter(Boolean))], tag = h("input", { value: s?.tag ?? seed.tag ?? snipTag, placeholder: "Prompt, məktub, həştəq", "aria-label": "Növ", list: "tags", maxlength: 40 }), info = h("p.soft.small");
  const sync = () => { const n = Cal.holes(body.value); info.textContent = n.length ? `Kopyalayanda soruşulacaq: ${n.join(", ")}` : "Hər dəfə dəyişən yeri {mövzu} kimi fiqurlu mötərizədə yaz, kopyalayanda soruşulsun."; };
  body.oninput = sync; sync();
  modal("", h("form.evform", { onsubmit: (e) => {
    e.preventDefault();
    if (!body.value.trim()) return body.focus();
    const n = Cal.cleanSnip({ ...s, title: title.value, text: body.value, tag: tag.value });
    $("modal").close();
    change("Saxlanıldı", () => { if (s) state.snips = state.snips.map((x) => (x.id === s.id ? n : x)); else state.snips.unshift(n); });
  } }, title, body, info, h("label.field", {}, h("span", {}, "Növ"), tag, h("datalist", { id: "tags" }, tags.map((t) => h("option", { value: t })))),
    h("div.row", {}, s && btn("Sil", "trash-2", () => { $("modal").close(); change("Mətn silindi", () => { state.snips = state.snips.filter((x) => x.id !== s.id); }); }, "bad"), h("span.grow"), btn("Ləğv et", null, () => $("modal").close()), h("button.btn.go", {}, "Saxla"))));
  (body.value ? title : body).focus();
}
function snipCard(s) {
  const n = Cal.holes(s.text).length;
  return h("article.snip", { style: `--lc:${tagHue(s.tag)}` }, h("span.tab", {}, s.tag || "Mətn"),
    h("button.body", { onclick: () => useSnip(s), "aria-label": `Kopyala: ${s.title}` }, h("strong", {}, s.title), h("p", {}, s.text.split(/(\{[^{}\n]+\})/u).map((x) => (Cal.holes(x).length && x.startsWith("{") ? h("mark", {}, x.slice(1, -1)) : x)))),
    h("div.row", {}, h("small.soft.grow", {}, n ? `${n} yeri soruşur` : s.used ? `${s.used} dəfə işlənib` : ""), iconBtn("Düzəlt", "pencil", () => editSnip(s)), h("button.take", { onclick: () => useSnip(s) }, ico("copy"), "Kopyala")));
}
function snipsPage() {
  const tags = [...new Set(state.snips.map((s) => s.tag).filter(Boolean))].sort((a, b) => a.localeCompare(b, "az")), box = h("div.snips"), low = (t) => t.toLocaleLowerCase("az");
  if (!tags.includes(snipTag)) snipTag = "";
  const draw = () => { const list = sortedSnips().filter((s) => (!snipTag || s.tag === snipTag) && low(`${s.title} ${s.text} ${s.tag}`).includes(low(snipFind.trim()))); box.replaceChildren(...(list.length ? list.map(snipCard) : [h("p.soft", {}, "Belə mətn yoxdur.")])); };
  const samples = () => change("4 nümunə əlavə olundu", () => state.snips.push(...SAMPLES.map(([title, tag, text]) => Cal.cleanSnip({ title, tag, text }))));
  if (state.snips.length) draw();
  return [head("Hazır mətnlər", "Bir dəfə yaz, bir kliklə kopyala. Başqa proqramda olanda Ctrl+Alt+V bas.", btn("Yeni mətn", "plus", () => editSnip(), "go")),
    state.snips.length ? [h("div.row.wrap.snipbar", {}, h("input", { value: snipFind, placeholder: "Mətnlərdə axtar", "aria-label": "Mətnlərdə axtar", oninput: (e) => { snipFind = e.target.value; draw(); } }), tags.length > 1 && h("div.seg", { role: "group", "aria-label": "Növ" }, ["", ...tags].map((t) => h("button", { type: "button", "aria-pressed": String(snipTag === t), onclick: () => { snipTag = t; render(); } }, t || "Hamısı")))), box]
      : empty("Hər dəfə yenidən yazdığın nə var?", "AI promptları, həştəqlər, müəllimə məktub, ünvan. Dəyişən yerləri Miyo özü soruşur.", h("div.row.wrap", { style: "justify-content:center;margin-top:14px" }, btn("4 nümunə ilə başla", "layers", samples), btn("Özüm yazım", "plus", () => editSnip(), "go")))];
}
native.onSnips(() => { if (miniOn) setMini(false); fromHotkey = true; snipPalette(); });
function snipPalette() {
  if (!state.snips.length) { fromHotkey = false; if ($("modal").open) $("modal").close(); return go("snips"); }
  palette("snips");
  $("modal").addEventListener("close", () => setTimeout(() => { if (!$("modal").open) fromHotkey = false; }), { once: true });
}
