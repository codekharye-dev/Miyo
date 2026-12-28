// Yan panel, seçim zolağı, axtarış və dialoqlar.
function closeDrawer() { itemOpen = null; $("drawer").hidden = true; }
function openItem(id, panel) {
  const i = byId(id);
  if (!i) return;
  if (i.type === "show") return film(id);
  const note = i.type === "note";
  if (note && !panel) return openNote(id);
  itemOpen = id;
  const cur = () => byId(id);
  const set = (key, value) => { const x = cur(); if (x) { x[key] = value; commit(); } };
  const redo = () => { commit(); openItem(id, true); };
  const plans = h("select", { onchange: (e) => {
    if (e.target.value !== "new") { cur().planId = e.target.value || null; if (cur().type === "inbox" && cur().planId) cur().type = "link"; else if (cur().type === "link" && !cur().planId) cur().type = "inbox"; return redo(); }
    askPlan((pid) => { cur().planId = pid; if (cur().type === "inbox") cur().type = "link"; redo(); });
  } }, new Option("Qovluqda deyil", ""), state.plans.filter((p) => !p.done || p.id === i.planId).map((p) => new Option(pathOf(p), p.id)), new Option("+ Yeni qovluq", "new"));
  plans.value = i.planId || "";
  const at = (days, hour) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, 0, 0, 0); return d.getTime(); };
  const remind = (t) => { cur().remindAt = t; redo(); };
  const when = h("input", { type: "datetime-local", "aria-label": "Xatırlatma vaxtı", value: i.remindAt ? localStamp(new Date(i.remindAt)) : "", onchange: (e) => remind(e.target.value ? new Date(e.target.value).getTime() : null) });
  const linkIn = h("input", { placeholder: "Başqa link bağla", "aria-label": "Başqa link" });
  $("drawer").hidden = false;
  $("drawer").replaceChildren(
    h("div.row", {}, h("h2.grow", {}, "Təfərrüat"), iconBtn("Bağla", "x", closeDrawer)),
    h("label", {}, "Başlıq", h("input", { value: i.title, onchange: (e) => set("title", e.target.value.trim()) })),
    !note && h("label", {}, "Niyə saxlayıram?", h("textarea", { oninput: (e) => { cur().note = e.target.value; persist(); }, onchange: () => render(), placeholder: "Bununla nə edəcəyəm?" }, i.note)),
    !note && h("div", {}, btn("Metodla geniş yaz", "notebook-pen", () => pickMethod((m) => { const x = cur(); newNote(m, { title: x.title, planId: x.planId, url: x.url, icon: x.icon, linkTitle: x.linkTitle || (x.url ? x.title : ""), links: structuredClone(x.links), body: seed(m, x.note) }); }))),
    !note && i.type !== "file" && h("div.field", {}, "Harada", h("div.seg", {}, [["inbox", "Gələnlər"], ["idea", "İdeya"], ["video", "Video"], ["pin", "Daimi"]].map(([t, n]) =>
      h("button", { type: "button", "aria-pressed": String(i.type === t || (t === "inbox" && i.type === "link" && !i.planId)), onclick: () => { const x = cur(); x.type = t; if (t === "inbox" || t === "pin") x.planId = null; redo(); } }, n)))),
    h("label", {}, "Qovluq", plans),
    h("div.field", {}, "Xatırlat", h("div.row.wrap", {}, new Date().getHours() < 19 && btn("Bu axşam", null, () => remind(at(0, 20))), btn("Sabah", null, () => remind(at(1, 10))), btn("Həftəyə", null, () => remind(at(7, 10))), i.remindAt && btn("Ləğv et", null, () => remind(null))), when),
    h("div.field", {}, "Linklər",
      h("div", {}, allLinks(i).map((l) => h("div.row", {}, fav(l), h("button.cut.grow", { title: l.url, onclick: () => native.open([l.url]) }, label(l)), iconBtn("Telefonda aç (QR)", "qr-code", () => toPhone(l.url, label(l))), iconBtn("Linki çıxar", "x", () => { const x = cur(); if (l.main) x.url = ""; else x.links = x.links.filter((y) => y.url !== l.url); redo(); })))),
      h("form.row", { onsubmit: async (e) => { e.preventDefault(); const url = linkIn.value.trim(); if (!isWeb(url)) return toast("Link https:// ilə başlamalıdır."); const x = cur(); if (!x.url) x.url = url; else x.links.push({ url, title: "", icon: "" }); redo(); const t = await native.title(url); const l = cur()?.links.find((y) => y.url === url); if (l && t) { l.title = t; persist(); } } }, linkIn, h("button.btn", {}, "Bağla"))),
    h("div.gap"),
    h("div.row.wrap", {}, i.url && btn("Aç", "external-link", () => openLinks(allLinks(cur())), "go"), btn(i.done ? "Qaytar" : "Bitdi", "check", () => { toggleDone(cur()); openItem(id, true); }), btn("Sil", "trash-2", () => removeItems([id]), "bad")));
}

function drawBulk() {
  for (const id of picked) if (!byId(id)) picked.delete(id);
  const ids = [...picked];
  $("bulk").hidden = !ids.length;
  if (!ids.length) return;
  $("bulk").replaceChildren(h("strong", { style: "margin-right:8px" }, `${ids.length} seçildi`),
    h("button", { onclick: () => pickPlan((pid) => moveTo(ids, null, pid)) }, ico("folder"), "Qovluğa"),
    h("button", { onclick: () => joinIdea(ids) }, ico("lightbulb"), ids.length > 1 ? "Bir ideyaya" : "İdeyaya"),
    h("button", { onclick: () => moveTo(ids, "video") }, ico("play"), "Video"), h("button", { onclick: () => moveTo(ids, "pin") }, ico("pin"), "Daimi"),
    h("button", { onclick: () => removeItems(ids) }, ico("trash-2"), "Sil"), h("button", { "aria-label": "Seçimi ləğv et", onclick: () => { picked.clear(); render(); } }, ico("x")));
}
// Bir neçə tab bir ideyada birləşir.
function joinIdea(ids) {
  if (ids.length === 1) { moveTo(ids, "idea"); return openItem(ids[0]); }
  askText("Bu tablarla nə edəcəksən?", "İdeyanı bir cümlə ilə yaz", (v) => {
    const all = ids.map(byId);
    change(`${ids.length} tab bir ideyada birləşdi`, () => {
      state.items = state.items.filter((i) => !ids.includes(i.id));
      const [first, ...rest] = all.flatMap(allLinks);
      const notes = all.map((i) => i.note).filter(Boolean).join("\n");
      state.items.unshift(newItem({ type: "idea", title: v, linkTitle: first?.title || "", note: notes, url: first?.url || "", icon: first?.icon || "", links: rest.map(({ url, title, icon }) => ({ url, title, icon })) }));
      picked.clear();
    });
  });
}

function modal(cls, ...kids) {
  const m = $("modal");
  if (m.open) m.close();
  m.className = cls;
  m.onkeydown = null;
  m.replaceChildren(...kids.flat(9).filter(Boolean));
  m.showModal();
  return () => m.close();
}
function askText(title, hint, done) {
  const input = h("input", { placeholder: hint, "aria-label": hint });
  const close = modal("", h("form", { style: "display:grid;gap:16px", onsubmit: (e) => { e.preventDefault(); const v = input.value.trim(); if (!v) return input.focus(); close(); done(v); } }, h("h2", {}, title), input,
    h("div.row", { style: "justify-content:flex-end" }, btn("Ləğv et", null, () => close()), h("button.btn.go", {}, "Saxla"))));
  input.focus();
}
function ask(title, body, yes, done) {
  const close = modal("", h("h2", {}, title), h("p.soft", { style: "margin:8px 0 20px" }, body), h("div.row", { style: "justify-content:flex-end" }, btn("Ləğv et", null, () => close()), btn(yes, null, () => { close(); done(); }, "go")));
}
const askPlan = (done, parent) => askText("Yeni qovluq", "Məsələn: AI ilə video montaj", (name) => { const p = newPlan(name); if (parent) p.parent = parent; state.plans.unshift(p); commit(); done(p.id); });
function pickPlan(done) {
  const plans = state.plans.filter((p) => !p.done);
  if (!plans.length) return askPlan(done);
  const close = modal("", h("h2", { style: "margin-bottom:14px" }, "Hansı qovluğa?"), h("div", { style: "display:grid;gap:8px" }, plans.map((p) => btn(p.name, "folder", () => { close(); done(p.id); })), btn("Yeni plan", "plus", () => { close(); askPlan(done); })));
}

// Ayırma: qutudakıları bir-bir, klaviatura ilə yerbəyer etmək.
function sortInbox() {
  const queue = inbox().map((i) => i.id), total = queue.length;
  const next = () => {
    const i = byId(queue[0]);
    if (!i) { if ($("modal").open) $("modal").close(); render(); if (total) { hop(); toast("Qutu yerbəyerdir."); } return; }
    const note = h("input", { placeholder: "Niyə saxlayıram? (istəsən yaz)", value: i.note, "aria-label": "Qeyd" });
    const put = (type, planId) => { i.note = note.value.trim(); if (type) moveTo([i.id], type); else if (planId) moveTo([i.id], null, planId); queue.shift(); next(); };
    const acts = [["İdeya", "lightbulb", () => put("idea")], ["Qovluğa", "folder", () => { i.note = note.value.trim(); pickPlan((pid) => put(null, pid)); }], ["Video", "play", () => put("video")], ["Daimi", "pin", () => put("pin")], ["Sonraya", "clock", () => put()], ["Sil", "trash-2", () => { removeItems([i.id]); queue.shift(); next(); }]];
    modal("", h("div.sort", {}, h("div.row", {}, h("h2.grow", {}, "Bu hara getsin?"), h("span.soft", {}, `${total - queue.length + 1}/${total}`), iconBtn("Bağla", "x", () => { $("modal").close(); render(); })),
      h("div.what", {}, h("div.row", { style: "margin-bottom:8px" }, fav(i), h("span.soft.cut.grow", {}, hostOf(i.url)), i.url && iconBtn("Brauzerdə bax", "external-link", () => openLinks([i]))), h("strong", {}, label(i))), note,
      h("div.keys", {}, acts.map(([n, ic, fn], k) => { const b = btn(n, ic, fn); b.append(h("kbd", {}, k + 1)); return b; }))));
    $("modal").focus();
    $("modal").onkeydown = (e) => { if (e.target !== note && acts[e.key - 1]) { e.preventDefault(); acts[e.key - 1][2](); } };
  };
  next();
}

function palette(only) {
  const texts = only === "snips", input = h("input", { placeholder: texts ? "Hansı mətn?" : "Axtar və ya hesabla: 80 + 15%", "aria-label": "Axtarış" }), ul = h("ul", { role: "listbox" });
  let hits = [], at = 0;
  loadRates().then(() => draw());
  const mine = sortedSnips().map((x) => ({ n: x.title, q: `${x.title} ${x.tag} ${x.text} mətn`, k: x.tag || "Mətn", el: () => ico("quote"), run: () => useSnip(x) }));
  const all = texts ? mine : [
    ...[["Ev", "house", "home"], ["Gələnlər", "inbox", "inbox"], ["İdeyalar", "lightbulb", "ideas"], ["Qovluqlar", "folder", "plans"], ["Fayllar", "paperclip", "files"], ["Təqvim", "calendar-days", "calendar"], ["Notlar", "notebook-pen", "notes"], ["Hazır mətnlər", "quote", "snips"], ["Yeniliklər", "download", "updates"], ["Videolar", "play", "videos"], ["Siyahım", "clapperboard", "shows"], ["Telefon", "smartphone", "phone"], ["Alətlər", "wrench", "tools"], ["Tab tarixçəsi", "history", "tabs"], ...(state.settings.github ? [["GitHub", "github", "github"]] : [])].map(([n, ic, v]) => ({ n, q: n, k: "Bölmə", el: () => ico(ic), run: () => go(v) })),
    { n: "Yeni qovluq", q: "yeni qovluq plan", k: "Əməliyyat", el: () => ico("plus"), run: () => askPlan((id) => go("plans", id)) }, { n: "Gələnləri ayır", q: "gələnləri ayır", k: "Əməliyyat", el: () => ico("layers"), run: sortInbox }, { n: "Ayarlar", q: "ayarlar tema", k: "Əməliyyat", el: () => ico("settings"), run: settings },
    { n: "Film və ya serial əlavə et", q: "film serial kino əlavə et siyahım netflix", k: "Əməliyyat", el: () => ico("clapperboard"), run: () => addShow() }, { n: "Nə izləyim?", q: "nə izləyim film serial seç", k: "Əməliyyat", el: () => ico("shuffle"), run: pickFilm },
    { n: "Ekran şəkli çək", q: "ekran şəkli çək screenshot", k: "Ctrl Alt X", el: () => ico("camera"), run: () => native.shot() }, { n: "Təqvimə yaz", q: "təqvimə yaz hadisə imtahan dərs", k: "Əməliyyat", el: () => ico("calendar-days"), run: () => eventDialog(null, dayKey()) },
    ...mine, ...state.events.filter((e) => !e.done).map((e) => ({ n: e.title, q: `${e.title} ${e.place} ${e.note} təqvim`, k: Cal.KINDS[e.kind].name, el: () => ico("calendar-days"), run: () => eventDialog(e, Cal.next(e, dayKey(), base()) || e.date) })),
    ...shownTools().map((t) => ({ n: t.name, q: `${t.name} ${t.hint} alət`, k: "Alət", el: () => ico(t.icon), run: () => openTool(t.id) })),
    ...METHODS.map((m) => ({ n: `Yeni not: ${m.name}`, q: `yeni not ${m.name} ${m.tag}`, k: "Metod", el: () => ico(m.icon), run: () => newNote(m.id) })),
    ...state.plans.map((p) => ({ n: p.name, q: [p.name, p.goal, ...p.steps.map((s) => s.text)].join(" "), k: p.done ? "Arxivdə" : "Qovluq", el: () => ico("folder"), run: () => go("plans", p.id) })),
    ...state.items.map((i) => ({ n: label(i), q: [i.title, i.note, i.type === "note" ? plain(i.method, fix(i.method, i.body)) : "", ...allLinks(i).flatMap((l) => [l.url, l.title])].join(" "), k: i.done ? "Bitmiş" : NAMES[i.type], el: () => mark(i), run: () => openItem(i.id) })),
    ...(state.settings.github && gh?.repos || []).map((r) => ({ n: r.name, q: `${r.name} ${r.about} github repo`, k: "Repo", el: () => ico("github"), run: () => native.open([r.url]) })),
  ];
  const low = (s) => s.toLocaleLowerCase("az");
  const draw = () => {
    const words = low(input.value).split(/\s+/).filter(Boolean);
    hits = all.filter((x) => { const q = low(x.q); return words.every((w) => q.includes(w)); }).slice(0, 40);
    const sum = !texts && solve(input.value, money?.rates);
    if (sum) hits.unshift({ n: `= ${sum.text}`, k: "Enter ilə kopyala", el: () => ico("calculator"), run: () => copy(sum.text) });
    at = Math.min(at, Math.max(0, hits.length - 1));
    ul.replaceChildren(...hits.map((x, n) => h("li", { role: "option", "aria-selected": String(n === at), onclick: () => run(n) }, x.el(), h("span.cut", {}, x.n), h("small", {}, x.k))));
    if (!hits.length) ul.append(texts ? h("li", {}, "Belə mətn yoxdur") : h("li", { onclick: () => { close(); capture(input.value); } }, ico("plus"), "Tapılmadı. Yeni fikir kimi saxla"));
    ul.children[at]?.scrollIntoView({ block: "nearest" });
  };
  const run = (n) => { close(); hits[n].run(); };
  const close = modal("find", input, ul);
  input.oninput = () => { at = 0; draw(); };
  input.onkeydown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); at = (at + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % (hits.length || 1); draw(); }
    if (e.key === "Enter") { e.preventDefault(); if (hits.length) run(at); else ul.firstChild.click(); }
  };
  draw(); input.focus();
}

// Notlardakı şəkil və səslər də nüsxənin içinə yazılır.
async function saveBackup() {
  flush();
  const files = await native.packFiles([...filesIn(state.items)]), all = ofType("file"), store = await native.packStore(all.map(({ store, name, size }) => ({ store, name, size }))), left = all.length - Object.keys(store).length;
  if (left > 0) toast(`${left} fayl nüsxəyə sığmadı. Nüsxəyə cəmi 60 MB-a qədər fayl düşür.`);
  const url = URL.createObjectURL(new Blob([JSON.stringify({ items: state.items, plans: state.plans, events: state.events, snips: state.snips, files, store })], { type: "application/json" }));
  h("a", { href: url, download: "miyo-ehtiyat.json" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
function readBackup() {
  const file = h("input", { type: "file", accept: ".json" });
  file.onchange = async () => {
    try {
      const d = JSON.parse(await file.files[0].text());
      const from = Array.isArray(d) ? migrate(d) : { items: d.items.map(cleanItem), plans: d.plans.map(cleanPlan), events: (d.events || []).map(Cal.cleanEvent), snips: (d.snips || []).map(Cal.cleanSnip) };
      const fresh = (list, have) => list.filter((x) => !have.some((y) => y.id === x.id));
      const items = fresh(from.items, state.items);
      await native.unpackStore(d.store); await native.unpackFiles(d.files);
      $("modal").close();
      change(`${items.length} qeyd bərpa olundu`, () => { state.items.push(...items); state.plans.push(...fresh(from.plans, state.plans)); state.events.push(...fresh(from.events || [], state.events)); state.snips.push(...fresh(from.snips || [], state.snips)); });
    } catch { toast("Bu fayl Miyo-nun ehtiyat nüsxəsi deyil."); }
  };
  file.click();
}

async function settings() {
  info = await native.info();
  const s = state.settings;
  const save = () => { persist(); render(); };
  const check = (text, on, fn) => h("label.row", {}, h("input", { type: "checkbox", checked: on, onchange: (e) => fn(e.target.checked) }), text);
  const user = h("input", { value: s.githubUser, placeholder: "GitHub istifadəçi adın", "aria-label": "GitHub istifadəçi adı", spellcheck: "false" });
  const token = h("input", { type: "password", placeholder: info.hasToken ? "Açar saxlanılıb" : "Oxuma açarı (istəyə görə)", "aria-label": "GitHub oxuma açarı", autocomplete: "off" });
  const saveGh = async (e) => {
    e.preventDefault();
    s.githubUser = user.value.trim().replace(/^@|^https:\/\/github\.com\//g, "").replace(/\/.*$/, "");
    save();
    if (token.value.trim()) { const err = await native.setToken(token.value); token.value = ""; if (err) return toast(err); }
    gh = null; await loadGithub(true);
    toast(gh?.error || (gh ? "GitHub qoşuldu" : "İstifadəçi adını yaz"));
  };
  modal("", h("div.row", { style: "margin-bottom:18px" }, h("h1.grow", {}, "Ayarlar"), iconBtn("Bağla", "x", () => $("modal").close())),
    h("div.set", {}, h("h2", {}, "Görünüş"), h("div.seg", { style: "justify-self:start" }, [["system", "Sistem"], ["light", "Açıq"], ["dark", "Tünd"]].map(([v, n]) => h("button", { type: "button", "aria-pressed": String(s.theme === v), onclick: () => { s.theme = v; native.theme(v); save(); settings(); } }, n)))),
    h("div.set", {}, h("h2", {}, "GitHub"), check("Mən developerəm, GitHub bölməsini göstər", s.github, (on) => { s.github = on; save(); settings(); if (on) loadGithub(); }),
      s.github && h("form", { style: "display:grid;gap:9px", onsubmit: saveGh }, user, token,
        h("p.soft.small", {}, "Açıq repolar üçün ad kifayətdir. Şəxsi repoları da görmək üçün GitHub-da yalnız oxuma icazəli (Metadata: read) fine-grained açar yarat. Açar bu kompüterdə şifrələnib saxlanılır."),
        h("div.row.wrap", {}, h("button.btn.go", {}, "Qoş"), btn("Açar yarat", "external-link", () => native.open(["https://github.com/settings/personal-access-tokens/new"])), info.hasToken && btn("Açarı sil", "trash-2", async () => { await native.setToken(""); gh = null; settings(); loadGithub(true); })))),
    h("div.set", {}, h("h2", {}, "Brauzer köməkçisi"), h("p.soft", {}, state.helperSeen ? `Qoşulub, son əlaqə ${ago(state.helperSeen)}.` : "Hələ qoşulmayıb."), check("Açıq tabların siyahısını itməsin deyə yadda saxla", s.history, (on) => { s.history = on; save(); if (!on) native.clearHistory(); }), h("div", {}, btn("Köməkçi qovluğunu aç", "folder-open", native.helperFolder))),
    h("div.set", {}, h("h2", {}, "Claude"), h("p.soft", {}, "Claude masaüstü appında \"bunu Miyo-ya not al\" de: not yazır, link saxlayır, qovluq qurur, qeydlərində axtarır. Heç nə silə bilmir."),
      check("Claude Miyo-ya yaza və qeydlərimi oxuya bilsin", info.claude, async (on) => { await native.claudeAccess(on); settings(); }),
      info.claude && h("p.soft.small", {}, "Claude-un oxuduğu qeyd söhbətinə düşür. Miyo həmin vaxt açıq olmalıdır."),
      info.claude && h("div", {}, btn("Claude-a əlavə et", "puzzle", async () => { const r = await native.claudeInstall(); toast(r === "missing" ? "Miyo.mcpb faylı tapılmadı. Zipi yenidən çıxar." : r ? "Açılan qovluqdakı Miyo.mcpb faylını Claude-un Extensions ayarına sürüşdür." : "Claude açılır, Install bas."); }))),
    h("div.set", {}, h("h2", {}, "Kompüter"), check("Miyo ekranımda gəzsin", s.pet?.on, (on) => { s.pet.on = on; persist(); native.petOn(on); }), h("label.row", { style: "gap:10px" }, "Pişiyin ölçüsü", h("select.petsize", { "aria-label": "Pişiyin ölçüsü", onchange: (e) => { s.pet.size = e.target.value; persist().then(() => native.petRefresh()); } }, [["s", "Balaca"], ["m", "Orta"], ["l", "Böyük"]].map(([v, n]) => h("option", { value: v, selected: (s.pet?.size || "s") === v }, n)))), check("X basanda bağlanmasın, arxada işləsin", s.tray !== false, (on) => { s.tray = on; persist(); }), check("Kompüter açılanda Miyo da başlasın", info.startup, native.startup), info.win && h("div", {}, btn("Masaüstünə qısayol qoy", "monitor-down", async () => toast(await native.shortcut() ? "Qısayol masaüstündədir" : "Qısayol yaradıla bilmədi")))),
    h("div.set", {}, h("h2", {}, "Məlumatların"), h("p.soft", {}, "Hər şey yalnız bu kompüterdədir. Miyo gündə bir dəfə özü ehtiyat nüsxə çıxarır."), h("div.row.wrap", {}, btn("Nüsxə yüklə", "download", saveBackup), btn("Nüsxədən bərpa et", "upload", readBackup), btn("Avtomatik nüsxələr", "folder-open", native.backupFolder)), h("div.row", {}, h("span.soft.small.grow", {}, `Miyo ${info.version}`), btn("Yeniliklər", "download", () => { $("modal").close(); go("updates"); }))));
}

function welcome() {
  const s = state.settings;
  const end = () => { s.welcomed = true; persist(); $("modal").close(); render(); $("capture")?.focus(); };
  const user = h("input", { placeholder: "GitHub istifadəçi adın", "aria-label": "GitHub istifadəçi adı", spellcheck: "false" });
  modal("", h("div", { style: "display:grid;gap:16px" }, h("img", { src: "miyo.svg", alt: "", width: 92 }), h("h1", {}, "Miyo-ya xoş gəldin"),
    h("p", {}, "Tabları açıq saxlamağa ehtiyac yoxdur. Link, ideya, fayl və videolar burada qalır, sən brauzeri rahat bağlayırsan."),
    h("div", {}, h("strong", {}, "GitHub istifadə edirsən?"), h("p.soft", {}, "Edirsənsə, profilin və repoların Miyo-da ayrıca bölmə olur. Sonra ayarlardan da qoşa bilərsən.")),
    h("form.row", { onsubmit: (e) => { e.preventDefault(); const v = user.value.trim(); if (!v) return user.focus(); s.github = true; s.githubUser = v; end(); loadGithub(true); } }, user, h("button.btn.go", {}, "Qoş")),
    h("div", {}, btn("GitHub-sız davam et", null, end))));
  $("modal").addEventListener("close", () => { if (!s.welcomed) { s.welcomed = true; persist(); } }, { once: true });
}
