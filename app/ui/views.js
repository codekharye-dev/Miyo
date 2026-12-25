// Səhifələr. Hər funksiya səhifənin elementlərini qaytarır.

const head = (title, sub, ...actions) => h("div.head", {}, h("div", {}, h("h1", {}, title), sub && h("p.soft", {}, sub)), actions);
const part = (title, action, ...kids) => h("section.part", {}, h("div.row", {}, h("h2", {}, title), action), kids);
const empty = (title, body, action) => h("div.empty", {}, h("img", { src: "miyo.svg", alt: "", width: 88 }), h("strong", {}, title), body, action && h("div", {}, action));

function itemRow(i, select, sort) {
  const meta = [i.type === "note" && methodOf(i.method).name, i.url && hostOf(i.url), i.links.length && `+${i.links.length} link`, i.planId && view !== "plans" && planOf(i.planId)?.name].filter(Boolean).join(", ");
  return h("div.item", { ...drags(i), class: i.done ? "done" : "" },
    select && h("input", { type: "checkbox", checked: picked.has(i.id), "aria-label": `Seç: ${label(i)}`, onchange: (e) => { e.target.checked ? picked.add(i.id) : picked.delete(i.id); drawBulk(); } }),
    mark(i),
    h("button.open", { onclick: () => openItem(i.id) }, h("strong.cut", {}, label(i)), h("span.soft.small.cut", { style: "display:block" }, i.note.split("\n")[0] || meta || ago(i.created))),
    i.remindAt && h("span.tag", {}, ico("bell"), stamp(i.remindAt)),
    sort && h("div.sendto", {}, [["İdeya", "lightbulb", () => moveTo([i.id], "idea")], ["Plan", "package", () => choosePlan([i.id])], ["Daimi", "pin", () => moveTo([i.id], "pin")]].map(([t, ic, fn]) => h("button", { type: "button", onclick: fn }, ico(ic), t))),
    h("div.acts", {}, i.url && iconBtn("Brauzerdə aç", "external-link", () => openLinks(allLinks(i))), iconBtn(i.done ? "Qaytar" : "Bitdi", i.done ? "undo-2" : "check", () => toggleDone(i))));
}
const mark = (i) => (i.type === "note" ? h("span.fav.mi", {}, ico(methodOf(i.method).icon)) : fav(i));
const list = (items, select, sort) => h("div.list", {}, items.map((i) => itemRow(i, select, sort)));

function planBox(p) {
  const inside = inPlan(p), notes = inside.filter((i) => i.type === "note"), links = inside.filter((i) => i.type !== "note").flatMap(allLinks);
  const done = p.steps.filter((s) => s.done).length;
  return h("button.box", { ...drops({ planId: p.id }), class: p.done ? "done" : "", style: `--pc:${hue(p.name)}`, onclick: () => go("plans", p.id) },
    h("div.peek", {}, [...notes.slice(0, 2).map(mark), ...links.map(fav)].slice(0, 5)), h("div.lip"),
    h("div.front", {}, h("strong.label", {}, p.name),
      h("small", {}, [p.steps.length && `${done}/${p.steps.length} addım`, `${links.length} link`, notes.length && `${notes.length} not`].filter(Boolean).join(", ")),
      p.steps.length > 0 && h("div.bar", {}, h("i", { style: `width:${(done / p.steps.length) * 100}%` }))));
}
const newBox = () => h("button.box.new", { onclick: () => askPlan((id) => go("plans", id)) }, h("div.lip"), h("div.front", {}, ico("plus"), "Yeni plan"));

function home() {
  const plans = state.plans.filter((p) => !p.done).slice(0, 4), video = ofType("video").filter((i) => !i.done).at(-1), waiting = inbox();
  const old = ofType("idea").filter((i) => !i.done && !i.remindAt && Date.now() - i.created > 5 * DAY);
  return [
    room(), h("div.day", {}, todayCard(), weekCard()),
    part("İki dəqiqəyə", btn("Bütün alətlər", null, () => go("tools")), h("div.quick", {}, [["Sərbəst not", "file-text", () => newNote("free")], ["Səs yaz", "mic", () => newNote("voice")], ["Eskiz çək", "pen-line", () => newNote("sketch")], ["Ekran şəkli", "camera", () => native.shot()], ["Fokus", "timer", () => openTool("focus")], ["Hesabla", "calculator", () => openTool("calc")], ["PDF yığ", "file-stack", () => openTool("pdf")], ["QR kod", "qr-code", () => openTool("qr")]].map(([n, ic, fn]) => h("button", { type: "button", onclick: fn }, ico(ic), n)))),
    waiting.length > 0 && part("Ayrılmağı gözləyir", btn(`${waiting.length} şeyi ayır`, "layers", sortInbox, "go"), list(waiting.slice(0, 3), false, true)),
    part("Açıq planlar", state.plans.length > 4 && btn("Hamısı", null, () => go("plans")), h("div.boxes", {}, plans.map(planBox), plans.length < 4 && newBox())),
    video && part("Növbədəki video", null, nextVideo(video)),
    ofType("note").some((i) => !i.done) && part("Son notlar", btn("Hamısı", null, () => go("notes")), h("div.notes", {}, notesSorted().filter((i) => !i.done).slice(0, 3).map(noteCard))),
    old.length > 0 && part("Yadından çıxmasın", null, h("div.ideas", {}, old.slice(-3).reverse().map(ideaCard))),
  ];
}
const nextVideo = (v) => h("div.next", drags(v), h("button.thumb", { "aria-label": "Videonu aç", style: `--fc:${hue(label(v))}`, onclick: () => openLinks([v]) }, thumb(v), h("span.playb", {}, ico("play"))),
  h("div", {}, h("strong", { style: "font-size:17px" }, label(v)), h("p.soft", { style: "margin:4px 0 16px" }, v.note || `${ago(v.created)} saxlanılıb`), h("div.row.wrap", {}, btn("Aç", "play", () => openLinks([v]), "go"), btn("Not ala-ala bax", "notebook-pen", () => videoNote(v)), btn("Baxdım", "check", () => toggleDone(v)))));
const ideaCard = (i) => h("button.idea", { ...drags(i), class: `s${[...i.id].reduce((n, c) => n + c.charCodeAt(0), 0) % 4}${i.done ? " done" : ""}`, onclick: () => openItem(i.id) },
  h("strong", {}, label(i)), i.note && i.note !== i.title && h("p", {}, i.note),
  h("div.row", {}, allLinks(i).slice(0, 6).map(fav), i.planId && h("span.tag", {}, ico("package"), planOf(i.planId)?.name), i.remindAt && h("span.tag", {}, ico("bell"), stamp(i.remindAt)), !i.url && !i.planId && h("span.tag", {}, ago(i.created))));

const doneToggle = (n) => n > 0 && btn(showDone ? "Bitənləri gizlət" : `Bitənlər (${n})`, null, () => { showDone = !showDone; render(); });
const split = (items) => [items.filter((i) => !i.done), items.filter((i) => i.done)];

const pages = {
  calendar: () => calendarPage(), snips: () => snipsPage(), updates: () => updatesPage(),
  home,
  inbox() {
    const items = inbox();
    return [head("Gələnlər", "Tələsik atdıqların. Seç və ya bir-bir ayır.", items.length > 0 && btn("Hamısını seç", null, () => { items.forEach((i) => picked.add(i.id)); render(); }), items.length > 0 && btn("Bir-bir ayır", "layers", sortInbox, "go")),
      items.length ? list(items, true, true) : empty("Qutu boşdur", "Brauzerdə Alt+Shift+S basanda tablar bura düşür.")];
  },
  ideas() {
    const [open, done] = split(ofType("idea"));
    return [head("İdeyalar", "Bir ideyaya bir neçə link bağlaya bilərsən.", doneToggle(done.length), btn("Yeni ideya", "plus", () => askText("Yeni ideya", "Nə fikirləşirsən?", (v) => capture(v, { type: "idea" })), "go")),
      open.length || showDone ? h("div.ideas", {}, [...open, ...(showDone ? done : [])].map(ideaCard))
        : empty("Hələ ideya yoxdur", "Yeni AI alət gördün? Onunla nə edəcəyini bir cümlə ilə yaz.")];
  },
  plans() {
    const plan = planOf(planOpen);
    if (plan) return planPage(plan);
    const [open, done] = split(state.plans);
    return [head("Planlar", "Hər plan bir qutudur: linklər, videolar və addımlar bir yerdə.", doneToggle(done.length)), h("div.boxes", {}, open.map(planBox), newBox(), showDone && done.map(planBox))];
  },
  videos() {
    const [open, done] = split(ofType("video"));
    const items = [...open].reverse().concat(showDone ? done : []);
    return [head("Videolar", open.length ? `${open.length} video növbədədir, ən köhnəsi birincidir.` : "Sonra baxacaqların.", doneToggle(done.length), btn("Video əlavə et", "plus", () => askText("Video əlavə et", "YouTube linki", (v) => capture(v, { type: "video" })), "go")),
      items.length ? [open.length > 0 && nextVideo(items[0]), h("div.videos", {}, items.slice(open.length ? 1 : 0).map((i) => h("article.video", { ...drags(i), class: i.done ? "done" : "" },
        h("button.thumb", { "aria-label": `Aç: ${label(i)}`, style: `--fc:${hue(label(i))}`, onclick: () => openLinks([i]) }, thumb(i), h("span.playb", {}, ico("play"))),
        h("button.open", { onclick: () => openItem(i.id) }, label(i)),
        h("div.row", {}, h("span.soft.small.cut.grow", {}, i.note.split("\n")[0] || planOf(i.planId)?.name || ago(i.created)), iconBtn("Video notu aç", "notebook-pen", () => videoNote(i)), btn(i.done ? "Qaytar" : "Baxdım", i.done ? "undo-2" : "check", () => toggleDone(i))))))]
        : empty("Növbə boşdur", "YouTube linkini hara atsan da, Miyo onu özü bura qoyur.")];
  },
  tabs() {
    const live = state.live, on = state.helperSeen > 0;
    return [head("Tab tarixçəsi", "Brauzer bağlansa da, açıq tabların siyahısı burada qalır. Yalnız bu kompüterdə saxlanılır.", state.sessions.length > 0 && btn("Tarixçəni təmizlə", "trash-2", () => native.clearHistory())),
      !on ? helperCard() : !state.settings.history ? empty("Tarixçə söndürülüb", "Ayarlardan yandıra bilərsən.", btn("Ayarları aç", "settings", settings)) : [
        live?.tabs.length > 0 && part("İndi açıq olanlar", btn("Hamısını Gələnlərə yaz", "inbox", () => keepTabs(live.tabs)), tabList(live.tabs)),
        part("Əvvəlki vəziyyətlər", null, state.sessions.length ? state.sessions.map((s) => h("details", {},
          h("summary", {}, h("div.grow", {}, h("strong", {}, `${s.tabs.length} tab`), h("div.soft.small", {}, `${stamp(s.at)}, ${ago(s.at)}`)), h("span.favs", {}, s.tabs.slice(0, 7).map(fav)),
            btn("Bərpa et", "undo-2", (e) => { e.preventDefault(); openMany(s.tabs); }), btn("Gələnlərə yaz", null, (e) => { e.preventDefault(); keepTabs(s.tabs); }), iconBtn("Siyahını sil", "trash-2", (e) => { e.preventDefault(); native.dropSession(s.id); })),
          tabList(s.tabs))) : empty("Hələ itən tab olmayıb", "Brauzer yenidən açılanda və ya 3+ tab birdən bağlananda köhnə siyahı bura düşəcək."))]];
  },
  github() {
    const again = btn("Yenilə", "refresh-cw", () => { gh = null; render(); loadGithub(true); });
    if (!gh) return [head("GitHub", "Yüklənir…")];
    if (gh.error) return [head("GitHub", null, again), empty("GitHub açılmadı", gh.error, btn("Ayarları aç", "settings", settings))];
    const box = h("div.repos"), find = h("input", { type: "search", placeholder: "Repo axtar", "aria-label": "Repo axtar", style: "max-width:230px" });
    const draw = () => {
      const q = find.value.toLowerCase();
      const hits = gh.repos.filter((r) => `${r.name} ${r.about} ${r.lang}`.toLowerCase().includes(q));
      box.replaceChildren(...hits.map(repoCard));
      if (!hits.length) box.append(h("p.soft", {}, "Uyğun repo yoxdur."));
    };
    find.oninput = draw; draw();
    const act = gh.events.map((e) => [eventText(e), e]).filter(([t]) => t).slice(0, 8);
    return [h("div.gh", {}, h("img", { src: gh.user.avatar, alt: "" }), h("div.grow", {}, h("h1", {}, gh.user.name), h("p.soft", {}, `@${gh.user.login}, ${gh.repos.length} repo, ${gh.user.followers} izləyici`), gh.user.bio && h("p", {}, gh.user.bio)),
      again, btn("Yeni repo", "plus", () => native.open(["https://github.com/new"])), btn("Profili aç", "external-link", () => native.open([gh.user.url]))),
      gh.stale && h("p.soft", {}, `${gh.stale} Son yüklənən məlumat göstərilir (${ago(gh.at)}).`),
      part("Repolar", find, box),
      act.length > 0 && part("Son hərəkətlər", null, h("div.list", {}, act.map(([t, e]) => h("div.item", {}, h("span.grow", {}, t), h("span.soft.small", {}, ago(e.at))))))];
  },
};

const LANG = { JavaScript: "#E3C93C", TypeScript: "#3178C6", Python: "#3572A5", HTML: "#E34C26", CSS: "#8A5CC2", GDScript: "#355570", Dart: "#00B4AB", Java: "#B07219", "C#": "#178600", "C++": "#F34B7D" };
function repoCard(r) {
  const saved = state.items.find((i) => i.url === r.url);
  return h("article.repo", {},
    h("div.row", {}, h("button.name.cut.grow", { onclick: () => native.open([r.url]) }, r.name), r.private && h("span.tag", {}, ico("lock"), "Şəxsi")),
    h("p.about", {}, saved?.note || r.about || "Təsviri yoxdur"),
    h("div.row", {}, r.lang && h("span.tag.lang", { style: `--lc:${LANG[r.lang] || "#8E8A9E"}` }, r.lang), r.stars > 0 && h("span.tag", {}, ico("star"), r.stars), r.forks > 0 && h("span.tag", {}, ico("git-fork"), r.forks), h("span.tag.grow", {}, ago(r.pushed)),
      r.home && iconBtn("Saytını aç", "external-link", () => native.open([r.home])),
      iconBtn("Qeyd yaz və ya plana qoy", "package", () => { let i = saved; if (!i) { i = addItem(state, { url: r.url, title: r.name, type: "link", icon: "https://github.com/favicon.ico" }); persist(); } openItem(i.id); })));
}
function eventText(e) {
  const repo = e.repo.split("/")[1];
  return { PushEvent: `${repo}: kod göndərildi`, CreateEvent: e.ref === "repository" ? `${repo} yaradıldı` : `${repo}: yeni ${e.ref === "tag" ? "versiya" : "budaq"}`, WatchEvent: `${e.repo} ulduzlandı`, ForkEvent: `${e.repo} kopyalandı`, ReleaseEvent: `${repo}: yeni buraxılış`, IssuesEvent: `${repo}: məsələ ${e.action === "closed" ? "bağlandı" : "yeniləndi"}`, PullRequestEvent: `${repo}: pull request ${e.action === "closed" ? "bağlandı" : "yeniləndi"}` }[e.type];
}

const tabList = (tabs) => h("div.list", {}, tabs.map((t) => h("div.item", {}, fav(t), h("button.open", { onclick: () => native.open([t.url]) }, h("strong.cut", {}, label(t)), h("span.soft.small", {}, hostOf(t.url))), iconBtn("Gələnlərə yaz", "inbox", () => keepTabs([t])))));
const keepTabs = (tabs) => change(`${tabs.length} tab Gələnlərə yazıldı`, () => addTabs(state, { items: tabs, dest: { type: "inbox" } }));
function openMany(links) {
  if (links.length <= 12) return openLinks(links);
  ask(`${links.length} tab açılsın?`, "Hamısı birdən açılanda brauzer bir az yavaşlaya bilər.", "Hamısını aç", () => openLinks(links));
}
const helperCard = () => h("div.empty", {}, h("strong", {}, "Brauzer köməkçisi qoşulmayıb"),
  h("p", { style: "max-width:520px;margin:auto" }, "Köməkçi tabları bir kliklə qutuya qoyub bağlayır və itən tabları yadda saxlayır. Brauzerdə genişlənmələr səhifəsini aç (Brave: brave://extensions, Chrome: chrome://extensions), Developer mode-u yandır, Load unpacked bas və köməkçi qovluğunu seç."),
  btn("Köməkçi qovluğunu aç", "folder-open", native.helperFolder));

// Videonun notu varsa, onu açır; yoxdursa, vaxtlı not yaradır.
function videoNote(v) {
  const had = state.items.find((i) => i.type === "note" && i.method === "video" && i.url === v.url);
  if (had) return openNote(had.id);
  newNote("video", { url: v.url, icon: v.icon, linkTitle: v.linkTitle || v.title, title: v.title, planId: v.planId });
}

function planPage(p) {
  const items = inPlan(p), links = items.filter((i) => !i.done && i.type !== "note").flatMap(allLinks), done = p.steps.filter((s) => s.done).length;
  const stepIn = h("input", { placeholder: "Növbəti addım", id: "step-in" }), linkIn = h("input", { placeholder: "Link və ya qeyd əlavə et", id: "link-in" });
  const submit = (input, fn) => (e) => { e.preventDefault(); const v = input.value.trim(); if (!v) return; input.value = ""; fn(v); $(input.id)?.focus(); };
  return [
    h("div.row", { style: "margin-bottom:12px" }, btn("Planlar", "chevron-left", () => go("plans")), h("span.grow"),
      links.length > 0 && btn(`${links.length} linki aç`, "external-link", () => openMany(links), "go"),
      !p.done && btn("Fokuslan", "timer", () => { focus.planId = p.id; openTool("focus"); }), btn("Not aç", "notebook-pen", () => pickMethod((m) => newNote(m, { planId: p.id }))),
      btn(p.done ? "Yenidən aç" : "Plan bitdi", p.done ? "undo-2" : "circle-check", () => change(p.done ? "Plan yenidən açıldı" : "Plan bitdi", () => { p.done = !p.done; })),
      iconBtn("Planı sil", "trash-2", () => { change("Plan silindi, içindəkilər Gələnlərə qayıtdı", () => { for (const i of items) { i.planId = null; if (i.type === "link") i.type = "inbox"; } state.plans = state.plans.filter((x) => x !== p); planOpen = null; }); })),
    h("input.title", { value: p.name, "aria-label": "Planın adı", onchange: (e) => { p.name = e.target.value.trim() || p.name; commit(); } }),
    h("textarea", { placeholder: "Məqsəd: bu plan bitəndə nə hazır olacaq?", style: "min-height:62px;margin:10px 0 24px", "aria-label": "Məqsəd", onchange: (e) => { p.goal = e.target.value; persist(); } }, p.goal),
    h("div.plan", {},
      h("section", {}, h("div.row", { style: "margin-bottom:10px" }, h("h2", {}, "Addımlar"), h("span.soft", {}, [p.steps.length && `${done}/${p.steps.length}`, p.focus && `${spent(p.focus)} fokus`].filter(Boolean).join(", "))),
        p.steps.length > 0 && h("div.list", {}, p.steps.map((s) => h("div.step", { class: s.done ? "done" : "" },
          h("input", { type: "checkbox", checked: s.done, "aria-label": s.text, onchange: () => { s.done = !s.done; s.doneAt = s.done ? Date.now() : null; if (s.done && p.steps.every((x) => x.done)) toast("Bütün addımlar bitdi. Miyo fəxr edir!"); commit(); } }),
          h("input", { type: "text", value: s.text, "aria-label": "Addım", onchange: (e) => { s.text = e.target.value.trim() || s.text; persist(); } }),
          iconBtn("Addımı sil", "x", () => change("Addım silindi", () => { p.steps = p.steps.filter((x) => x !== s); }))))),
        h("form.addline", { onsubmit: submit(stepIn, (v) => { p.steps.push({ id: uid(), text: v, done: false }); commit(); }) }, stepIn, h("button.btn", {}, "Əlavə et"))),
      h("section", {}, h("h2", { style: "margin-bottom:10px" }, "Qutunun içi"),
        items.length > 0 && list(items),
        h("form.addline", { onsubmit: submit(linkIn, (v) => { const web = /https?:\/\/|^\S+\.\S+$/.test(v); capture(v, { planId: p.id, type: videoId(v) ? "video" : web ? "link" : "idea" }); }) }, linkIn, h("button.btn", {}, "Əlavə et")))),
  ];
}

function render() { document.documentElement.dataset.room = state.settings.room || "lavanda"; drawSide(); $("main").replaceChildren(...[(pages[view] || pages.home)()].flat(9).filter(Boolean)); drawBulk(); }
function drawSide() {
  if (view === "github" && !state.settings.github) view = "home";
  const nav = (id, text, icon, n, hot) => h("button.nav", { ...(DROP[id] && drops({ type: DROP[id] })), "aria-current": view === id ? "page" : null, onclick: () => go(id) }, ico(icon), text, n > 0 && h("b", { class: hot ? "hot" : "" }, n));
  const open = (t) => ofType(t).filter((i) => !i.done).length;
  $("side").replaceChildren(...[
    h("button.brand", { type: "button", title: "Miyo-nun otağı", onclick: wardrobe }, h("img", { src: "miyo.svg", alt: "" }), "Miyo"),
    nav("home", "Ev", "house"), h("div.split"),
    nav("inbox", "Gələnlər", "inbox", inbox().length, true), nav("ideas", "İdeyalar", "lightbulb", open("idea")), nav("videos", "Videolar", "play", open("video")), h("div.split"),
    nav("calendar", "Təqvim", "calendar-days", soonList(1).length), nav("plans", "Planlar", "package", state.plans.filter((p) => !p.done).length),
    ...state.plans.filter((p) => !p.done).slice(0, 6).map((p) => h("button.nav.drop-plan", { ...drops({ planId: p.id }), style: `--pc:${hue(p.name)}`, onclick: () => go("plans", p.id) }, h("span.cut", {}, p.name))),
    nav("notes", "Notlar", "notebook-pen", open("note")), h("div.split"),
    nav("snips", "Hazır mətnlər", "quote"), nav("tools", "Alətlər", "wrench"), nav("tabs", "Tab tarixçəsi", "history"),
    ...(state.settings.github ? [nav("github", "GitHub", "github")] : []),
    h("div.gap"), focus.total > 0 && h("button.nav.run", { onclick: () => openTool("focus") }, ico("timer"), focus.rest ? "Fasilə" : "Fokus", h("b", { "data-focus": "1" }, clock(Math.ceil(focusLeft() / 1000)))),
    h("button.nav", { onclick: palette }, ico("search"), "Axtar", h("kbd", {}, "Ctrl K")), h("button.nav", { onclick: wardrobe }, ico("palette"), "Otaq və geyim"), h("button.nav", { onclick: () => go("updates"), "aria-current": view === "updates" ? "page" : null }, ico("download"), "Yeniliklər", hasUpdate() && h("span.fresh", {}, upd.up.version)), h("button.nav", { onclick: settings }, ico("settings"), "Ayarlar")].filter(Boolean));
}
