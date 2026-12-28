// Siyahım: filmlər və seriallar afişa ilə, qaldığın yer, yeni bölümlər, "Nə izləyim?".
const showText = { kind: "", q: "" };
const PLACES = [["netflix", "Netflix", "https://www.netflix.com/search?q="], ["youtube", "YouTube", "https://www.youtube.com/results?search_query="], ["prime", "Prime Video", "https://www.primevideo.com/search?phrase="], ["hbo", "HBO Max", "https://play.hbomax.com/search?q="], ["kinopoisk", "Kinopoisk", "https://www.kinopoisk.ru/index.php?kp_query="], ["google", "Google", "https://www.google.com/search?q="]];
const placeOf = (i) => PLACES.find(([id]) => id === (i.show.where || state.settings.showWhere)) || PLACES[0];
const playName = (i) => (i.url ? hostOf(i.url) : placeOf(i)[1]);
function play(i) { native.open([i.url || placeOf(i)[2] + encodeURIComponent(i.title)]); if (!i.show.on && !i.done) { i.show.on = true; i.show.last = Date.now(); commit(); } }
const mins = (n) => (n >= 60 ? `${Math.floor(n / 60)} saat${n % 60 ? ` ${n % 60} dəq` : ""}` : `${n} dəq`);
const shows = () => ofType("show");
function poster(i, big) {
  const x = i.show, box = h("span.poster", { style: `--pc:${hue(i.title)}` }, h("b", {}, i.title));
  if (x.poster) box.append(h("img", { src: big ? x.poster : x.poster.replace("/original_untouched/", "/medium_portrait/"), alt: "", loading: "lazy", draggable: false, referrerpolicy: "no-referrer", onerror: (e) => e.target.remove() }));
  return box;
}
const whereAt = (i) => {
  const x = i.show, s = Show.status(i), n = Show.next(x);
  if (s === "wait") return x.soon ? `Yeni bölüm ${dayName(x.soon)}` : "Yeni bölüm gözlənilir";
  if (x.kind === "serial" && x.seen > 0 && !i.done) return n ? `${Show.code(n)}${Show.left(x) ? `, qalıb ${Show.left(x)}` : ""}` : `${x.seen} bölüm`;
  if (i.done) return x.rate ? `${x.rate} / 10` : "Baxmısan";
  return [x.year || "", x.kind === "serial" ? (x.eps.length ? `${x.eps.length} sezon` : "Serial") : x.mins ? mins(x.mins) : "Film"].filter(Boolean).join(", ");
};
function saw(i) {
  const at = Show.next(i.show), name = i.title; let end = false;
  change(i.show.kind === "serial" ? `${name}: ${Show.code(at) || "bölüm"} baxıldı` : `${name} baxdıqlarına keçdi`, () => { end = Show.tick(i); if (end) i.remindAt = null; });
  hop(); if (end) film(i.id);
}
function setStatus(i, to) {
  const x = i.show; x.drop = to === "drop"; x.fresh = false;
  if (to === "done") { i.done = true; i.doneAt = i.doneAt || Date.now(); x.on = false; if (x.eps.length) x.seen = x.ended ? Show.total(x) : x.aired; } else { i.done = false; i.doneAt = null; x.on = to === "on"; if (to === "on") x.last = Date.now(); if (to === "want") x.seen = 0; }
}

// ---- Səhifə
function card(i, tickable) {
  const x = i.show, all = x.aired || Show.total(x);
  return h("article.card2", { ...drags(i) }, h("button.face", { onclick: () => film(i.id), "aria-label": i.title }, poster(i), x.fresh && h("span.newep", {}, "Yeni bölüm"), i.done && x.rate > 0 && h("span.score", {}, x.rate), x.kind === "serial" && x.seen > 0 && !i.done && all > 0 && h("span.meter", {}, h("i", { style: `width:${Math.min(100, (x.seen / all) * 100)}%` }))),
    h("div.under", {}, h("div.grow", {}, h("strong.cut", { title: i.title }, i.title), h("small.cut", {}, whereAt(i))), tickable && iconBtn(x.kind === "serial" ? `${Show.code(Show.next(x)) || "Bölüm"} baxdım` : "Baxdım", "check", () => saw(i))));
}
function row(title, list, tickable, more) {
  if (!list.length) return null;
  const rail = h("div.rail", {}, list.map((x) => (x.show ? card(x, tickable) : x))), move = (d) => rail.scrollBy({ left: d * rail.clientWidth * 0.85, behavior: "smooth" });
  const back = iconBtn("Geri sürüşdür", "chevron-left", () => move(-1)), on = iconBtn("İrəli sürüşdür", "chevron-right", () => move(1)), see = () => { const over = rail.scrollWidth > rail.clientWidth + 4; back.hidden = on.hidden = !over; back.disabled = rail.scrollLeft < 4; on.disabled = rail.scrollLeft + rail.clientWidth > rail.scrollWidth - 4; };
  rail.onscroll = see; requestAnimationFrame(see);
  return h("section.reel", {}, h("div.row", {}, h("h2", {}, title), h("span.soft.small", {}, list.length), h("span.grow"), more, back, on), rail);
}
const SEAT = '<svg viewBox="0 0 230 150" aria-hidden="true"><path class="tail" d="M176 146q44 0 36-42q-4-20 10-30" fill="none" stroke="#0C0A12" stroke-width="13" stroke-linecap="round"/><path d="M58 150V44L50 4l37 25q20-6 40 0L164 4l-8 40v106Z" fill="#0C0A12"/><path d="M58 60V44L50 4l37 25q20-6 40 0L164 4l-8 40v16" fill="none" stroke="#8C7FB8" stroke-width="2.5" stroke-linejoin="round"/><path d="M8 150l8-46h56l8 46Z" fill="#B57F48"/><path d="M27 150l4-46h9l-2 46ZM51 150l-2-46h9l5 46Z" fill="#F1E4D2"/><g fill="#F7E3A6"><circle cx="24" cy="99" r="10"/><circle cx="40" cy="93" r="11"/><circle cx="57" cy="98" r="10"/><circle cx="33" cy="87" r="8"/><circle cx="50" cy="87" r="8"/></g></svg>';
function stage(i) {
  const x = i.show, s = Show.status(i), n = Show.next(x), cat = h("div.seat"); cat.innerHTML = SEAT;
  const pic = x.back || x.poster;
  return h("section.stage", { class: x.back ? "wide" : "" }, pic && h("img.back", { src: pic, alt: "", referrerpolicy: "no-referrer", onerror: (e) => e.target.remove() }), h("div.beam"),
    h("div.words", {}, h("p", {}, x.fresh ? "Yeni bölüm çıxıb" : s === "on" ? "Qaldığın yerdən" : "Növbədə bu var"), h("h2", {}, i.title), h("p.meta", {}, [x.year, ...x.genres.slice(0, 2), s === "on" && x.kind === "serial" && x.seen > 0 ? whereAt(i) : x.mins && x.kind === "film" ? mins(x.mins) : ""].filter(Boolean).join(", ")), x.about && h("p.about", {}, x.about),
      h("div.row.wrap", {}, btn(`${n && x.seen ? `${Show.code(n)}: ` : ""}${playName(i)}`, "play", () => play(i), "lit"), btn("Baxdım", "check", () => saw(i)), btn("Ətraflı", null, () => film(i.id)))), cat);
}
function showsPage() {
  const all = shows(), q = Show.fold(showText.q), hit = (i) => (!showText.kind || i.show.kind === showText.kind) && (!q || Show.fold(`${i.title} ${i.show.genres.join(" ")}`).includes(q)), list = all.filter(hit), of = (s) => list.filter((i) => Show.status(i) === s), late = (a, b) => (b.show.last || b.created) - (a.show.last || a.created);
  const tools = [btn("Nə izləyim?", "shuffle", pickFilm), btn("Əlavə et", "plus", () => addShow(), "go")];
  if (!all.length) {
    const cat = h("div.seat"); cat.innerHTML = SEAT;
    return [head("Siyahım", "Filmlər, seriallar və qaldığın bölümlər."), h("section.stage.first", {}, h("div.beam"), h("div.words", {}, h("h2", {}, "Bu axşam nəyə baxırıq?"), h("p.about", {}, "Film və ya serial əlavə et. Miyo afişasını tapır, qaldığın bölümü yadda saxlayır, yenisi çıxanda deyir."), h("div.row.wrap", {}, btn("Film və ya serial əlavə et", "plus", () => addShow(), "lit"), btn("Siyahımı və ya Netflix tarixçəmi gətir", "upload", bringList))), cat)];
  }
  const on = of("on").sort((a, b) => b.show.fresh - a.show.fresh || late(a, b)), want = of("want").sort((a, b) => b.created - a.created), wait = of("wait").sort((a, b) => (a.show.soon || "9").localeCompare(b.show.soon || "9")), done = of("done").sort((a, b) => (b.doneAt || b.show.when || 0) - (a.doneAt || a.show.when || 0) || b.show.rate - a.show.rate), star = on[0] || want.at(-1);
  const videos = !showText.kind && !q ? [...ofType("video").filter((i) => !i.done)].reverse().slice(0, 20) : [];
  const search = h("input", { id: "show-q", type: "search", placeholder: "Siyahımda axtar", "aria-label": "Siyahımda axtar", value: showText.q, oninput: (e) => { showText.q = e.target.value; const at = e.target.selectionStart; render(); const n = $("show-q"); n.focus(); n.setSelectionRange(at, at); } });
  // Çox yığılan janrlar öz sırasını alır.
  const byGenre = {}; for (const i of want) for (const g of i.show.genres.slice(0, 2)) (byGenre[g] ||= []).push(i);
  const genres = Object.entries(byGenre).filter(([, l]) => l.length >= 4 && l.length < want.length).sort((a, b) => b[1].length - a[1].length).slice(0, 3);
  return [head("Siyahım", [on.length && `${on.length} yarımçıq`, want.length && `${want.length} növbədə`, done.length && `${done.length} baxılıb`].filter(Boolean).join(", "), ...tools),
    star && !q && stage(star),
    h("div.row.wrap.showbar", {}, h("div.seg", {}, [["", "Hamısı"], ["film", "Filmlər"], ["serial", "Seriallar"]].map(([v, n]) => h("button", { type: "button", "aria-pressed": String(showText.kind === v), onclick: () => { showText.kind = v; render(); } }, n))), search, h("span.grow"), btn("Siyahı gətir", "upload", bringList)),
    !list.length && h("p.soft", {}, "Siyahında belə şey yoxdur."),
    row("Davam et", on, true), row("İzləyəcəklərim", want), row("Yeni bölüm gözləyirsən", wait),
    row("YouTube növbən", videos.map((i) => h("article.card2.yt", { ...drags(i) }, h("button.face", { "aria-label": label(i), onclick: () => openLinks([i]) }, h("span.poster", { style: `--pc:${hue(label(i))}` }, thumb(i))), h("div.under", {}, h("div.grow", {}, h("strong.cut", { title: label(i) }, label(i)), h("small.cut", {}, ago(i.created))), iconBtn("Baxdım", "check", () => toggleDone(i))))), false, videos.length > 0 && h("button.link", { onclick: () => go("videos") }, "Hamısı")),
    ...genres.map(([g, l]) => row(g, l)), row("Sevimlilərin", done.filter((i) => i.show.rate >= 9)), row("Baxdıqların", done), row("Yarımçıq qoydun", of("drop")), !q && yearCard(all),
    h("p.soft.small", {}, "Serial məlumatı TVmaze-dən (CC BY-SA), film məlumatı Vikipediyadandır.")];
}
function yearCard(all) {
  const y = new Date().getFullYear(), inYear = (i) => { const t = i.show.when || i.doneAt; return i.done && t && new Date(t).getFullYear() === y; }, films = all.filter((i) => i.show.kind === "film" && inYear(i)), series = all.filter((i) => i.show.kind === "serial" && inYear(i)), eps = all.reduce((n, i) => n + (i.show.years[y] || 0), 0);
  const time = films.reduce((n, i) => n + (i.show.mins || 110), 0) + all.reduce((n, i) => n + (i.show.years[y] || 0) * (i.show.mins || 45), 0), done = all.filter((i) => i.done), rated = done.filter((i) => i.show.rate), count = {};
  for (const i of done) for (const g of i.show.genres) count[g] = (count[g] || 0) + 1;
  const top = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 4), max = top[0]?.[1] || 1;
  if (!done.length) return null;
  return h("section.yearcard", {}, h("div", {}, h("h2", {}, films.length + series.length + eps ? `${y}-cı ildə` : "İndiyə qədər"),
    h("p", {}, films.length + series.length + eps ? [films.length && `${films.length} film`, series.length && `${series.length} serial bitirmisən`, eps && `${eps} bölüm`].filter(Boolean).join(", ") : `${done.length} şey baxmısan`), time > 0 && h("p", {}, `Təxminən ${mins(time)}`), rated.length > 0 && h("p", {}, `Orta qiymətin ${(rated.reduce((n, i) => n + i.show.rate, 0) / rated.length).toFixed(1).replace(".", ",")}`)),
    top.length > 1 && h("div.tops", {}, h("h3", {}, "Ən çox baxdığın janrlar"), top.map(([g, n]) => h("div", {}, h("span", {}, g), h("i", { style: `width:${(n / max) * 100}%` }), h("b", {}, n)))));
}

// ---- Əlavə etmək
const mineOf = (r) => shows().find((i) => (r.show.src && i.show.src === r.show.src) || (Show.fold(i.title) === Show.fold(r.title) && i.show.kind === r.show.kind && (!i.show.year || !r.show.year || i.show.year === r.show.year)));
const makeShow = (r) => addItem(state, { type: "show", title: r.title, show: Show.clean(r.show) });
// Bölüm sayı və müddət arxada gəlir.
async function fill(i, q) {
  if (!i.show.src) return;
  const m = await native.showMore(i.show.src, q || "").catch(() => null), now = byId(i.id);
  if (!m || !now) return;
  if (m.show) { const { eps, aired, soon, back, ended, at } = m.show; Object.assign(now.show, { eps, aired, soon, back, ended, at }); if (now.done) now.show.seen = ended ? Show.total(now.show) : aired; } else if (m.mins) now.show.mins = m.mins;
  persist(); if (view === "shows" && !typing()) render();
}
function putShow(r, to) {
  let i; change(`${r.title} siyahına düşdü`, () => { i = makeShow(r); if (to !== "want") setStatus(i, to); }); hop(); fill(i, r.q); return i;
}
function addShow(first = "") {
  const input = h("input.bigin", { placeholder: "Film və ya serialın adı", "aria-label": "Film və ya serialın adı", value: first }), out = h("div.found", { "aria-live": "polite" }); let turn = 0, timer;
  const draw = (list, note) => out.replaceChildren(...list.map((r) => {
    const mine = mineOf(r), acts = h("div.acts", {}, mine ? h("span.soft", {}, "Siyahındadır") : [["want", "İzləyəcəyəm"], ["on", r.show.kind === "serial" ? "İzləyirəm" : "Yarımçıqdır"], ["done", "Baxmışam"]].map(([to, n], k) => btn(n, null, () => { putShow(r, to); acts.replaceChildren(h("span.soft", {}, "Əlavə olundu")); }, k ? "" : "go")));
    return h("article.hit", {}, poster(r), h("div.grow", {}, h("strong", {}, r.title), h("p.soft.small", {}, [r.show.kind === "serial" ? "Serial" : "Film", r.show.year, ...r.show.genres.slice(0, 3)].filter(Boolean).join(", ")), r.show.about && h("p.small.two", {}, r.show.about), acts));
  }), ...(note ? [h("p.soft", {}, note)] : []), ...(input.value.trim() ? [h("div.row.wrap.byname", {}, h("span.soft.grow", {}, "Axtardığın yoxdur?"), btn(`"${input.value.trim().slice(0, 40)}" film kimi`, "film", () => { putShow({ title: input.value.trim(), show: { kind: "film" } }, "want"); close(); }), btn("Serial kimi", "tv", () => { putShow({ title: input.value.trim(), show: { kind: "serial" } }, "want"); close(); }))] : []));
  const run = async () => {
    const q = input.value.trim(), mine = (turn += 1); if (q.length < 2) return out.replaceChildren(h("p.soft", {}, "İngiliscə adı ilə daha tez tapılır."));
    out.replaceChildren(h("p.soft", {}, "Axtarıram..."));
    const r = await native.showSearch(q).catch(() => ({ list: [], error: "Axtarış alınmadı." })); if (mine !== turn) return;
    draw(r.list, r.error || (r.list.length ? "" : "Tapılmadı. İngiliscə adını yoxla və ya adı ilə əlavə et."));
  };
  const close = modal("film", h("div.row", {}, h("h1.grow", {}, "Nə əlavə edirik?"), iconBtn("Bağla", "x", () => close())), input, out);
  input.oninput = () => { clearTimeout(timer); timer = setTimeout(run, 400); }; input.onkeydown = (e) => { if (e.key === "Enter") { clearTimeout(timer); run(); } };
  run(); input.focus();
}

// ---- Bir filmin və ya serialın pəncərəsi
let seasonAt = {};
function film(id) {
  const i = byId(id); if (!i?.show) return;
  const x = i.show, s = Show.status(i), again = () => { commit(); film(id); }, n = Show.next(x); if (x.fresh) { x.fresh = false; persist(); render(); }
  const rate = h("div.paws", { role: "radiogroup", "aria-label": "Qiymətin" }, Array.from({ length: 10 }, (_v, k) => h("button", { type: "button", role: "radio", "aria-checked": String(x.rate === k + 1), "aria-label": `${k + 1} / 10`, class: x.rate > k ? "lit" : "", onclick: () => { x.rate = x.rate === k + 1 ? 0 : k + 1; again(); } }, ico("paw-print"))), h("b", {}, x.rate ? `${x.rate} / 10` : ""));
  const cur = Math.min(x.eps.length, Math.max(1, seasonAt[id] || n?.s || x.eps.length)), before = Show.upTo(x, cur, 0);
  const names = h("p.soft.small.epname", {}, ""), grid = x.eps.length > 0 && h("div.eps", {}, Array.from({ length: x.eps[cur - 1] }, (_v, k) => { const at = before + k + 1, out = at <= x.aired; return h("button", { type: "button", class: at <= x.seen ? "seen" : at === x.seen + 1 && out ? "nextep" : "", disabled: !out, "data-at": at, "aria-label": `Bölüm ${k + 1}${at <= x.seen ? ", baxılıb" : ""}`, onclick: () => { change("", () => { x.seen = at === x.seen ? at - 1 : at; x.last = Date.now(); x.drop = false; i.done = false; i.doneAt = null; x.on = x.seen > 0; if (x.ended && x.seen >= Show.total(x)) { i.done = true; i.doneAt = Date.now(); x.on = false; } }); film(id); } }, k + 1); }));
  const url = h("input", { value: i.url, placeholder: "Öz linkin (istəyə görə)", "aria-label": "İzlədiyin link", onchange: (e) => { const v = e.target.value.trim(); i.url = /^https?:\/\//i.test(v) ? v : ""; if (v && !i.url) toast("Link https:// ilə başlamalıdır"); again(); } });
  const close = modal("film", h("div.filmtop", {}, poster(i, true), h("div", {}, h("div.row", { style: "align-items:flex-start" }, h("h1.grow", {}, i.title), iconBtn("Bağla", "x", () => close())),
    h("p.soft", {}, [x.kind === "serial" ? "Serial" : "Film", x.year, x.mins && (x.kind === "serial" ? `bölümü ${x.mins} dəq` : mins(x.mins)), ...x.genres].filter(Boolean).join(", ")), h("div.seg", {}, [["want", "İzləyəcəyəm"], ["on", "İzləyirəm"], ["done", "Baxmışam"], ["drop", "Yarımçıq qoydum"]].map(([v, t]) => h("button", { type: "button", "aria-pressed": String(s === v || (v === "on" && s === "wait")), onclick: () => { setStatus(i, v); again(); } }, t))), rate,
    h("div.row.wrap", {}, btn(`Aç: ${playName(i)}`, "play", () => play(i), "go"), !i.done && btn(x.kind === "serial" ? `${Show.code(n) || "Bölüm"} baxdım` : "Baxdım", "check", () => { if (x.kind === "serial" && x.eps.length && !n) return toast("Hələ yeni bölüm çıxmayıb"); saw(i); film(id); }), btn(planOf(i.planId)?.name || "Qovluğa qoy", "folder", () => pickPlan((p) => { i.planId = p; again(); }))))),
    x.about && h("p.aboutfull", {}, x.about),
    x.kind === "serial" && x.eps.length > 0 && h("section.epbox", {}, h("div.row.wrap", {}, h("div.seg", {}, x.eps.map((c, k) => h("button", { type: "button", "aria-pressed": String(cur === k + 1), title: `${c} bölüm`, onclick: () => { seasonAt[id] = k + 1; film(id); } }, x.eps.length > 8 ? k + 1 : `Sezon ${k + 1}`))), h("span.grow"), before + x.eps[cur - 1] <= x.aired && x.seen < before + x.eps[cur - 1] && btn("Sezonu bitir", "check", () => { change("", () => { x.seen = before + x.eps[cur - 1]; x.on = true; x.drop = false; x.last = Date.now(); if (x.ended && x.seen >= Show.total(x)) { i.done = true; i.doneAt = Date.now(); x.on = false; } }); film(id); })), grid, names, x.soon && h("p", {}, `Növbəti yeni bölüm: ${dayName(x.soon)}`)),
    h("div.two2", {}, h("label.field", {}, "Harada izləyirsən", h("select", { onchange: (e) => { x.where = state.settings.showWhere = e.target.value; again(); } }, PLACES.map(([v, t]) => h("option", { value: v, selected: placeOf(i)[0] === v }, t)))), h("label.field", {}, "Link", url)),
    h("label.field", {}, "Qeydin", h("textarea", { rows: 2, style: "min-height:64px", placeholder: "Kim məsləhət gördü, harada qaldın", onchange: (e) => { i.note = e.target.value.slice(0, 5000); persist(); } }, i.note)),
    h("div.row", {}, h("span.grow"), btn("Siyahıdan sil", "trash-2", () => { close(); removeItems([i.id]); })));
  // Bölümlərin adı üstünə gələndə görünür.
  if (x.kind === "serial" && x.src) native.showMore(x.src, "").then((m) => { if (!m?.names || !grid) return; const say = (at) => { const e = m.names[at - 1]; names.textContent = e ? `${Show.code(Show.nth(x, at))}: ${e.n}${e.d ? `, ${dayName(e.d)}` : ""}` : ""; }; say(x.seen + 1); grid.onpointerover = grid.onfocusin = (e) => { const at = +e.target.dataset?.at; if (at) say(at); }; }).catch(() => {});
}

// ---- Nə izləyim?
let taste = { kind: "", time: 0, genre: "" };
function pickFilm() {
  const pool = () => shows().filter((i) => ["want", "on"].includes(Show.status(i)) && (i.show.kind !== "serial" || !i.show.eps.length || Show.left(i.show)) && (!taste.kind || i.show.kind === taste.kind) && (!taste.genre || i.show.genres.includes(taste.genre)) && (!taste.time || (i.show.mins || (i.show.kind === "film" ? 110 : 45)) <= taste.time));
  const genres = [...new Set(shows().filter((i) => Show.status(i) === "want").flatMap((i) => i.show.genres))].sort((a, b) => a.localeCompare(b, "az")), body = h("div.spin"); let last = "", busy = false;
  const chips = (key, list) => h("div.seg", {}, list.map(([v, t]) => h("button", { type: "button", "aria-pressed": String(taste[key] === v), onclick: () => { taste[key] = v; draw(); } }, t)));
  const show = (i, done) => body.replaceChildren(poster(i, true), h("div", {}, h("h2", {}, i.title), done && h("p.soft", {}, [whereAt(i), ...i.show.genres.slice(0, 2)].filter(Boolean).join(", ")), done && i.show.about && h("p.small.two", {}, i.show.about), done && h("div.row.wrap", {}, btn("Bunu izləyirəm", "play", () => { close(); play(i); }, "go"), btn("Başqası", "shuffle", spin))));
  const spin = () => {
    const all = pool(); if (busy || !all.length) return; busy = true;
    const old = all.length > 1 ? all.filter((i) => i.id !== last) : all, pick = old[Math.floor(Math.random() * old.length)]; last = pick.id;
    const quick = matchMedia("(prefers-reduced-motion:reduce)").matches ? 0 : 11; let n = 0;
    const turn = () => { if (n >= quick || all.length < 3) { busy = false; return show(pick, true); } show(all[Math.floor(Math.random() * all.length)]); n += 1; setTimeout(turn, 50 + n * n * 1.6); }; turn();
  };
  const bar = h("div.moods"), draw = () => {
    bar.replaceChildren(chips("kind", [["", "Fərqi yoxdur"], ["film", "Film"], ["serial", "Serial"]]), chips("time", [[0, "Vaxtım çoxdur"], [120, "2 saat"], [60, "1 saat"], [30, "Yarım saat"]]), ...(genres.length > 1 ? [h("select", { "aria-label": "Janr", onchange: (e) => { taste.genre = e.target.value; draw(); } }, h("option", { value: "" }, "Hər janr"), genres.map((g) => h("option", { value: g, selected: taste.genre === g }, g)))] : []));
    const n = pool().length; body.replaceChildren(n ? btn(`${n} şeydən birini seç`, "shuffle", spin, "go") : h("p.soft", {}, shows().length ? "Bu seçimə uyğun heç nə yoxdur. Vaxtı və ya janrı dəyiş." : "Əvvəl siyahına film və ya serial əlavə et."));
  };
  if (taste.genre && !genres.includes(taste.genre)) taste.genre = "";
  const close = modal("film", h("div.row", {}, h("h1.grow", {}, "Nə izləyim?"), iconBtn("Bağla", "x", () => close())), bar, body); draw();
}

// ---- Siyahı gətirmək
function bringList() {
  const area = h("textarea", { rows: 8, placeholder: "The 100 (serial)\nEnola Holmes\nStar Wars: Episode III 10/10", "aria-label": "Filmlərin və serialların siyahısı" }), to = h("select", { "aria-label": "Hara düşsün" }, h("option", { value: "done" }, "Baxdıqlarım"), h("option", { value: "want" }, "İzləyəcəklərim"));
  const file = h("input", { type: "file", accept: ".csv,.txt", hidden: true, onchange: async () => { const f = file.files[0]; if (!f) return; const t = await f.text(); if (Show.isNetflix(t)) run(Show.netflix(t).sort((a, b) => b.when - a.when), "netflix"); else area.value = t.slice(0, 60000); } });
  const box = h("div", { style: "display:grid;gap:14px" }, h("p", {}, "Hər sətirdə bir ad yaz və ya yapışdır. İngiliscə adlar dəqiq tapılır. Sonuna 8/10 yazsan, qiymətin də düşür."), area, h("div.row.wrap", {}, to, btn("Gətir", "check", () => { const l = Show.lines(area.value); if (l.length) run(l, to.value); else area.focus(); }, "go")),
    h("div.netflix", {}, h("div.grow", {}, h("strong", {}, "Netflix-də baxdıqların"), h("p.soft.small", {}, "Netflix-də Account, Profiles, Viewing activity aç, aşağıda Download all bas. Yüklənən CSV faylını bura ver.")), btn("Faylı seç", "upload", () => file.click())), file);
  const close = modal("film", h("div.row", {}, h("h1.grow", {}, "Siyahı gətir"), iconBtn("Bağla", "x", () => close())), box);
  async function run(list, dest) {
    const all = list.slice(0, 200), bar = h("i"), now = h("p.soft", {}, ""), before = structuredClone({ items: state.items, plans: state.plans, events: state.events, snips: state.snips }), missed = []; let n = 0, added = 0, stop = false;
    box.replaceChildren(h("div.bar2", {}, bar), now, h("div", {}, btn("Dayandır", "x", () => { stop = true; })));
    for (const r of all) {
      if (stop || !$("modal").open) break;
      now.textContent = `${n + 1} / ${all.length}: ${r.name}`; bar.style.width = `${(n / all.length) * 100}%`; n += 1;
      const got = await native.showSearch(r.name, { kind: r.kind, year: r.year }).catch(() => ({ list: [] })), same = got.list.find((x) => Show.fold(x.title) === Show.fold(r.name) && (!r.kind || x.show.kind === r.kind) && (!r.year || !x.show.year || Math.abs(x.show.year - r.year) < 2)), top = same || (got.list[0] && (Show.fold(got.list[0].title).includes(Show.fold(r.name)) || Show.fold(r.name).includes(Show.fold(got.list[0].title))) && (!r.kind || got.list[0].show.kind === r.kind) ? got.list[0] : null);
      const pick = top || { title: r.name, show: { kind: r.kind || "film" } }; if (!top) missed.push(r.name);
      const old = mineOf(pick); if (old) { if (r.rate && !old.show.rate) old.show.rate = r.rate; continue; }
      const i = makeShow(pick), x = i.show, more = x.src ? await native.showMore(x.src, pick.q || "").catch(() => null) : null;
      if (more?.show) { const { eps, aired, soon, back, ended, at } = more.show; Object.assign(x, { eps, aired, soon, back, ended, at }); } else if (more?.mins) x.mins = more.mins;
      x.rate = r.rate; x.when = r.when || 0; x.last = r.when || 0; added += 1;
      if (dest === "netflix" && x.kind === "serial") { x.seen = x.eps.length ? Math.min(x.aired, Show.upTo(x, Math.min(r.season, x.eps.length), Math.min(r.ep, x.eps[Math.min(r.season, x.eps.length) - 1]))) : r.ep; x.on = true; if (x.ended && x.seen >= Show.total(x)) { i.done = true; x.on = false; } else if (!x.ended && x.seen >= x.aired) x.on = true; }
      else if (dest !== "want") { i.done = true; x.seen = x.ended ? Show.total(x) : x.aired; }
      if (n % 5 === 0) persist();
    }
    commit(); close();
    toast(`${added} şey siyahına düşdü${missed.length ? `, ${missed.length} ad afişasız qaldı` : ""}${list.length > all.length ? `. İlk ${all.length} götürüldü` : ""}`, () => { Object.assign(state, before); commit(); });
  }
}
