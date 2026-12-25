// Ekran şəkli: Ctrl+Alt+X, sahəni seç, üstündə göstər, sonra kopyala və ya nota qoy.
async function openShot(bytes) {
  if (!bytes) return toast("Ekran şəkli alınmadı. Kompüterin ekran icazəsini yoxla.");
  if (miniOn) setMini(false);
  const blob = new Blob([bytes], { type: "image/png" });
  let b;
  try { b = { ...await importImage(blob), strokes: [], cap: "" }; } catch { return toast("Ekran şəkli açılmadı."); }
  const here = byId(noteOpen), can = here && ["free", "steps"].includes(here.method);
  const png = async () => blobOf(await createImageBitmap(await flatten(b)).then((m) => { const c = h("canvas", { width: m.width, height: m.height }); c.getContext("2d").drawImage(m, 0, 0); return c; }), "image/png");
  const toClip = async () => { try { await navigator.clipboard.write([new ClipboardItem({ "image/png": await png() })]); $("modal").close(); toast("Şəkil kopyalandı, istədiyin yerə yapışdır"); } catch { toast("Şəkil kopyalanmadı. PNG kimi saxla."); } };
  const toNote = () => {
    $("modal").close();
    const img = { ...b };
    if (!can) return newNote("free", { title: `Ekran şəkli, ${stamp(Date.now())}`, body: { blocks: [{ k: "img", ...img }, { k: "text", v: "" }] } });
    if (here.method === "steps") here.body.cards.push(img); else here.body.blocks.push({ k: "img", ...img }, { k: "text", v: "" });
    here.edited = Date.now(); persist(); render(); toast("Şəkil nota qoyuldu");
  };
  modal("wide shotbox", h("div.row.wrap", { style: "margin-bottom:12px" }, h("h2.grow", {}, "Ekran şəkli"), btn("PNG kimi saxla", "download", async () => { if (await native.saveAs(`Ekran ${stamp(Date.now()).replace(/[:,]/g, "-")}.png`, await bytesOf(await png()))) toast("Şəkil saxlanıldı"); }), btn(can ? "Açıq nota qoy" : "Nota qoy", "notebook-pen", toNote), btn("Kopyala", "copy", toClip, "go"), iconBtn("Bağla", "x", () => $("modal").close())), drawPad(b, () => {}));
}
native.onShot(openShot);
