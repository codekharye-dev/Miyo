const $ = (id) => document.getElementById(id);
const form = $("edit");
let items = [], view = "all", editing = null;

// Mətn həmişə textContent ilə yazılır: səhifə başlıqları kod kimi işləyə bilməz.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}
const commit = async () => { await save(items); render(); };

function card(item) {
  const head = isWeb(item.url)
    ? el("a", { href: item.url, target: "_blank", rel: "noreferrer", textContent: item.title || item.url })
    : el("strong", { textContent: item.title });
  const move = el("select", { onchange: () => { item.type = move.value; commit(); } },
    ...Object.entries(TYPES).map(([v, t]) => new Option(t, v)));
  move.value = item.type;
  return el("div", { className: "card" + (item.done ? " done" : "") },
    head,
    el("div", { className: "note", textContent: item.note }),
    el("div", { className: "meta" },
      el("span", { textContent: new Date(item.created).toLocaleDateString("az") }),
      move,
      el("button", { textContent: item.done ? "Qaytar" : "✓ Bitdi", onclick: () => { item.done = !item.done; commit(); } }),
      el("button", { textContent: "Düzəlt", onclick: () => openDialog(item) }),
      el("button", { textContent: "Sil", onclick: () => { if (confirm("Silinsin?")) { items = items.filter((i) => i !== item); commit(); } } })));
}

// Miyo vəziyyətə baxıb bir cümlə deyir; yeni qeyd gələndə tullanır.
let count = null;
function mascot() {
  const active = items.filter((i) => !i.done);
  const added = count !== null && items.length > count;
  count = items.length;
  const inbox = active.filter((i) => i.type === "inbox").length;
  const old = active.find((i) => i.type === "idea" && Date.now() - i.created > 7 * 864e5);
  $("say").textContent = added ? "Miyo! Qutuma qoydum, tabı rahat bağla."
    : !active.length ? "Salam, mən Miyo! Tabı bağla, qorxma, mən saxlayıram."
    : inbox > 5 ? `Gələnlərdə ${inbox} şey var. 2 dəqiqəyə səliqəyə salaq?`
    : old ? `"${old.title}" ideyası yadındadır?`
    : "Hər şey qutudadır. Miyo.";
  if (added) { $("cat").classList.remove("jump"); void $("cat").offsetWidth; $("cat").classList.add("jump"); }
}

function render() {
  const views = { all: "🗂️ Hamısı", ...TYPES, done: "✅ Bitənlər" };
  const inView = (i, v) => (v === "done" ? i.done : !i.done && (v === "all" || i.type === v));
  $("nav").replaceChildren(...Object.entries(views).map(([v, t]) =>
    el("button", { className: v === view ? "active" : "", onclick: () => { view = v; render(); } },
      el("span", { textContent: t }), el("span", { textContent: items.filter((i) => inView(i, v)).length }))));

  mascot();
  const q = $("search").value.trim().toLocaleLowerCase("az");
  // Axtarış zamanı bütün bölmələrdə, bitənlər daxil, axtarılır.
  const shown = items.filter((i) => q
    ? [i.title, i.note, i.group, i.url].join(" ").toLocaleLowerCase("az").includes(q)
    : inView(i, view));

  const groups = Map.groupBy(shown, (i) => i.group);
  const nodes = [...groups].sort(([a], [b]) => !a - !b || a.localeCompare(b, "az"))
    .flatMap(([name, list]) => [el("h2", { textContent: name || "Qrupsuz" }), ...list.map(card)]);
  $("list").replaceChildren(...(nodes.length ? nodes : [el("div", { className: "empty", textContent: "Burada hələ heç nə yoxdur." })]));
}

function openDialog(item) {
  editing = item;
  form.reset();
  const data = item || { type: TYPES[view] ? view : "idea" };
  for (const key of ["title", "url", "note", "type", "group"]) form.elements[key].value = data[key] || "";
  $("dialog").returnValue = "";
  $("dialog").showModal();
}

form.elements.type.append(...Object.entries(TYPES).map(([v, t]) => new Option(t, v)));
$("dialog").onclose = () => {
  if ($("dialog").returnValue !== "ok") return;
  const data = Object.fromEntries(new FormData(form));
  if (editing) Object.assign(editing, data);
  else items.unshift(newItem(data));
  commit();
};
$("add").onclick = () => openDialog(null);
$("search").oninput = render;

$("export").onclick = () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(items, null, 2)], { type: "application/json" }));
  el("a", { href: url, download: "miyo-ehtiyat.json" }).click();
  URL.revokeObjectURL(url);
};
$("import").onclick = () => $("file").click();
$("file").onchange = async () => {
  try {
    const data = JSON.parse(await $("file").files[0].text());
    if (!Array.isArray(data)) throw new Error();
    const known = new Set(items.map((i) => i.id));
    const added = data.filter((i) => i && typeof i.title === "string" && !known.has(i.id))
      .map((i) => newItem({ ...i, type: Object.hasOwn(TYPES, i.type) ? i.type : "inbox" }));
    items.push(...added);
    await commit();
    alert(`${added.length} qeyd əlavə olundu.`);
  } catch { alert("Fayl oxunmadı."); }
  $("file").value = "";
};

window.miyo.onChange((data) => { items = data; render(); });
window.miyo.onQuickAdd((url) => { openDialog(null); form.elements.url.value = url; form.elements.title.focus(); });
load().then((data) => { items = data; render(); });
