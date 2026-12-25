// Təqvim: ay, dərs cədvəli, yaxınlaşanlar. Bir sətir yazırsan, vaxtı Miyo özü oxuyur.
let calMonth = null, calDay = null, calTab = "month";
const MON = Cal.MONTHS.map((m) => m[0].toLocaleUpperCase("az") + m.slice(1)), MON3 = Cal.MONTHS.map((m) => m.slice(0, 3));
const WDAYS = ["Bazar ertəsi", "Çərşənbə axşamı", "Çərşənbə", "Cümə axşamı", "Cümə", "Şənbə", "Bazar"];
const HALF = { ust: "Üst həftə", alt: "Alt həftə" };
const base = () => state.settings.weekA;
const evOf = (id) => state.events.find((e) => e.id === id);
const dayName = (key) => { const n = Cal.num(key) - Cal.num(dayKey()); return n === 0 ? "Bu gün" : n === 1 ? "Sabah" : `${+key.slice(8)} ${Cal.MONTHS[+key.slice(5, 7) - 1]}, ${WDAYS[Cal.weekday(key)].toLocaleLowerCase("az")}`; };
const leftText = (key) => { const n = Cal.num(key) - Cal.num(dayKey()); return n === 0 ? "bu gün" : n === 1 ? "sabah" : `${n} gün qalıb`; };
const isPast = (e, key) => key < dayKey() || (key === dayKey() && !!e.time && Cal.at(key, e.end || e.time) < Date.now() - (e.end ? 0 : 36e5));
const timeText = (e) => (e.time ? e.time + (e.end ? ` - ${e.end}` : "") : "");
const repeatText = (e) => ({ day: "hər gün", week: e.half ? HALF[e.half].toLocaleLowerCase("az") : "hər həftə", month: "hər ay", year: "hər il" })[e.repeat] || "";
const kindTag = (e) => h("span.ktag", { class: `k-${e.kind}` }, Cal.KINDS[e.kind].name);
// Qeydlərin xatırlatmaları da təqvimdə görünür.
const bellsOn = (key) => state.items.filter((i) => i.remindAt && dayKey(i.remindAt) === key);
function soonList(days, lessons = true) {
  const now = Date.now();
  const list = Cal.agenda(state.events, dayKey(), days, base()).filter(({ e, key }) => !e.done && !isPast(e, key) && (lessons || e.kind !== "lesson")).map(({ e, key }) => ({ at: Cal.at(key, e.time || "00:00"), key, e, title: e.title, open: () => eventDialog(e, key) }));
  for (const i of state.items) if (i.remindAt && i.remindAt < now + days * DAY) list.push({ at: i.remindAt, key: dayKey(i.remindAt), title: label(i), time: localStamp(new Date(i.remindAt)).slice(11), open: () => openItem(i.id) });
  return list.sort((a, b) => a.at - b.at);
}

function addEvent(data, message) {
  const e = Cal.cleanEvent(data);
  change(message || `Təqvimə yazıldı: ${dayName(e.date)}${e.time ? `, ${e.time}` : ""}`, () => { state.events.push(e); });
  hop();
  return e;
}
function addEventFrom(id, data) {
  const e = Cal.cleanEvent(data);
  change(`Təqvimə keçdi: ${dayName(e.date)}`, () => { state.items = state.items.filter((i) => i.id !== id); state.events.push(e); });
}
const setBase = (half) => { const m = Cal.monday(dayKey()); state.settings.weekA = half === "ust" ? m : Cal.add(m, -7); };
function quickLine() {
  const hint = h("div.reads", { role: "status" }), input = h("input", { id: "cal-in", placeholder: "Sabah 14:00 Python lab", "aria-label": "Təqvimə yaz", maxlength: 300 });
  const read = () => { const r = Cal.parse(input.value); if (!r.found && calDay) r.date = calDay; return r; };
  const draw = () => {
    if (!input.value.trim()) return hint.replaceChildren(h("span.soft", {}, "Məsələn: "), ...["Hər cümə axşamı 09:00-10:20 Şəbəkələr", "12.01 sərbəst iş təhvil", "CapCut sınaq müddəti 7 gün sonra"].map((t) => h("button", { type: "button", onclick: () => { input.value = t; draw(); input.focus(); } }, t)));
    const r = read();
    hint.replaceChildren(kindTag(r), h("strong", {}, r.title), h("span", {}, dayName(r.date)), r.time && h("span", {}, timeText(r)), r.repeat && h("span", {}, repeatText(r)));
  };
  input.oninput = draw; draw();
  return h("form.calin", { onsubmit: (e) => { e.preventDefault(); if (!input.value.trim()) return; const r = read(); calDay = r.date; calMonth = r.date.slice(0, 7); addEvent(r); $("cal-in")?.focus(); } }, h("div.row", {}, input, h("button.btn.go", {}, ico("plus"), "Yaz")), hint);
}

function monthCard() {
  const today = dayKey(), m = (calMonth ||= today.slice(0, 7)), first = `${m}-01`, start = Cal.monday(first), last = Cal.add(start, 41) , rows = Cal.add(start, 35).slice(0, 7) === m ? 42 : Cal.add(start, 28).slice(0, 7) === m ? 35 : 28;
  const step = (n) => { const d = new Date(+m.slice(0, 4), +m.slice(5) - 1 + n, 1); calMonth = dayKey(d).slice(0, 7); render(); document.querySelector(`[data-step="${n}"]`)?.focus(); };
  const map = {};
  for (const x of Cal.agenda(state.events, start, rows, base())) (map[x.key] ||= []).push(x.e);
  const cat = h("div.cat.peeker", { "aria-hidden": "true" });
  cat.innerHTML = catSvg(state.settings.wear);
  const arrow = (n, text, ic) => { const b = iconBtn(text, ic, () => step(n)); b.dataset.step = n; return b; };
  return h("div.wallcal", {}, cat, h("div.caltop", {}, h("i.ring"), h("i.ring"), h("h2", {}, MON[+m.slice(5) - 1], h("span", {}, m.slice(0, 4))), h("div.row", {}, m !== today.slice(0, 7) && h("button.tonow", { onclick: () => { calMonth = null; calDay = null; render(); } }, "Bu gün"), arrow(-1, "Əvvəlki ay", "chevron-left"), arrow(1, "Növbəti ay", "arrow-right"))),
    h("div.calgrid", {}, WEEK.map((w) => h("span.wd", {}, w)), Array.from({ length: rows }, (_x, n) => {
      const key = Cal.add(start, n), evs = map[key] || [], bells = bellsOn(key), all = [...evs.map((e) => h("span.chip", { class: `k-${e.kind}${e.done ? " done" : ""}` }, e.title)), ...bells.map((i) => h("span.chip.k-bell", {}, label(i)))];
      return h("button.cell", { type: "button", "data-day": key, class: `${key.slice(0, 7) === m ? "" : "out"} ${key === today ? "now" : ""} ${key < today ? "past" : ""}`, "aria-pressed": String(key === (calDay || today)), "aria-label": `${dayName(key)}, ${all.length} şey`, onclick: () => { calDay = key; render(); document.querySelector(`[data-day="${key}"]`)?.focus(); }, ondblclick: () => eventDialog(null, key) },
        h("span.dn", {}, +key.slice(8)), all.slice(0, all.length > 3 ? 2 : 3), all.length > 3 && h("span.moreof", {}, `daha ${all.length - 2}`));
    })));
}
function dayPanel() {
  const key = calDay || dayKey(), evs = Cal.agenda(state.events, key, 1, base()), bells = bellsOn(key);
  return h("section.daybox", {}, h("div.row", {}, h("h2.grow", {}, dayName(key)), iconBtn("Bu günə əlavə et", "plus", () => eventDialog(null, key))),
    evs.map(({ e }) => eventRow(e, key)), bells.map((i) => h("button.evrow.k-bell", { onclick: () => openItem(i.id) }, h("span.when", {}, localStamp(new Date(i.remindAt)).slice(11)), h("span.grow", {}, h("strong", {}, label(i)), h("small", {}, "Xatırlatma")))),
    !evs.length && !bells.length && h("p.soft", {}, "Boş gündür."));
}
function eventRow(e, key) {
  return h("div.evrow", { class: `k-${e.kind}${e.done ? " done" : ""}` }, h("button.grow", { onclick: () => eventDialog(e, key) }, h("span.when", {}, e.time || "gün boyu", e.end && h("small", {}, e.end)), h("span.grow", {}, h("strong", {}, e.title), h("small", {}, [e.place, e.price, repeatText(e)].filter(Boolean).join(", ") || Cal.KINDS[e.kind].name))),
    e.url && iconBtn("Linki aç", "external-link", () => native.open([e.url])), !e.repeat && iconBtn(e.done ? "Qaytar" : "Bitdi", e.done ? "undo-2" : "check", () => change(e.done ? "Geri qaytarıldı" : "Bitdi", () => { const x = evOf(e.id); x.done = !x.done; x.doneAt = x.done ? Date.now() : null; })));
}
const leaf = (key, kind) => h("span.leaf", { class: kind ? `k-${kind}` : "k-bell", "aria-hidden": "true" }, h("i", {}, MON3[+key.slice(5, 7) - 1]), h("b", {}, +key.slice(8)));
function comingPanel() {
  // Hər həftə təkrarlanan dərslər siyahını doldurmasın, təkrarlananın yalnız növbətisi görünür.
  const seen = new Set(), list = soonList(120, false).filter((x) => !x.e || (!seen.has(x.e.id) && seen.add(x.e.id))).slice(0, 7);
  return h("section.coming", {}, h("h2", {}, "Yaxınlaşır"), list.map((x) => h("button.comerow", { onclick: x.open }, leaf(x.key, x.e?.kind), h("span.grow", {}, h("strong", {}, x.title), h("small", {}, [leftText(x.key), x.e ? x.e.time : x.time, x.e?.price].filter(Boolean).join(", "))))),
    !list.length && h("p.soft", {}, "İmtahan, təhvil və ya sınaq müddəti yaz, neçə gün qaldığını burada görəcəksən."));
}

function timetable() {
  const mon = Cal.monday(dayKey()), show = h("div"), half = state.events.some((e) => e.half);
  let shift = 0;
  const draw = () => {
    const from = Cal.add(mon, shift * 7), all = Cal.agenda(state.events.filter((e) => e.kind === "lesson"), from, 7, base()), days = all.some((x) => Cal.weekday(x.key) === 6) ? 7 : 6, now = new Date(), hm = localStamp(now).slice(11);
    show.replaceChildren(h("div.row.wrap.tthead", {}, h("div.seg", { role: "group", "aria-label": "Həftə" }, ["Bu həftə", "Gələn həftə"].map((n, k) => h("button", { type: "button", "aria-pressed": String(shift === k), onclick: () => { shift = k; draw(); } }, n))),
      half && h("strong", {}, HALF[Cal.halfOf(from, base())]), half && h("button.swap", { type: "button", onclick: () => { const h2 = Cal.halfOf(mon, base()) === "ust" ? "alt" : "ust"; setBase(h2); persist(); draw(); toast(`Bu həftə ${HALF[h2].toLocaleLowerCase("az")} sayılır`); } }, "Səhvdir, dəyiş"), h("span.grow"), btn("Dərs əlavə et", "plus", () => eventDialog({ kind: "lesson", repeat: "week", date: from }, from, true), "go")),
      h("div.tt", { style: `--days:${days}` }, Array.from({ length: days }, (_x, k) => { const key = Cal.add(from, k), list = all.filter((x) => x.key === key); return h("div.ttday", { class: key === dayKey() ? "now" : "" }, h("h3", {}, WDAYS[k]),
        list.map(({ e }) => h("button.lesson", { class: key === dayKey() && e.time && e.time <= hm && hm < (e.end || "00:00") ? "live" : "", style: `--lc:${hue(e.title)}`, onclick: () => eventDialog(e, key) }, h("span.t", {}, timeText(e) || "vaxtsız"), h("strong", {}, e.title), e.place && h("small", {}, e.place), e.half && h("small.half", {}, HALF[e.half]))),
        h("button.addles", { type: "button", "aria-label": `${WDAYS[k]}: dərs əlavə et`, title: "Dərs əlavə et", onclick: () => eventDialog({ kind: "lesson", repeat: "week", date: key }, key, true) }, ico("plus"))); })));
  };
  draw();
  return show;
}

function calendarPage() {
  const tab = (id, n) => h("button", { type: "button", "aria-pressed": String(calTab === id), onclick: () => { calTab = id; render(); } }, n);
  return [head("Təqvim", "Dərs, imtahan, təhvil, abunə. Vaxtı gələndə Miyo xəbər verir.", h("div.seg", { role: "group", "aria-label": "Görünüş" }, tab("month", "Ay"), tab("lessons", "Dərs cədvəli")), state.events.length > 0 && btn("Telefona köçür", "download", calToPhone)),
    calTab === "lessons" ? timetable() : [quickLine(), h("div.calpage", {}, monthCard(), h("div.calside", {}, dayPanel(), comingPanel()))]];
}
function calToPhone() {
  const list = state.events.filter((e) => !e.done);
  const close = modal("", h("h2", {}, "Telefona köçür"), h("p.soft", { style: "margin:8px 0 18px" }, `${list.length} hadisə bir təqvim faylına yazılır. Faylı özünə e-poçtla göndər və telefonda aç: iPhone və Google təqvimi onu qəbul edir. Sonradan etdiyin dəyişikliklər telefona özü keçmir.`),
    h("div.row", { style: "justify-content:flex-end" }, btn("Ləğv et", null, () => close()), btn("Faylı saxla", "download", async () => { close(); if (await native.saveAs("Miyo təqvimi.ics", new TextEncoder().encode(Cal.ics(list, base())))) toast("Fayl saxlanıldı"); }, "go")));
}

// "9", "930" və "9.30" yazmaq kifayətdir.
const toTime = (v) => { const m = v.trim().match(/^(\d{1,2})(?:[:.\s]?([0-5]\d))?$/); return m && +m[1] < 24 ? `${two(+m[1])}:${m[2] || "00"}` : ""; };
const clockIn = (v) => h("input", { value: v, placeholder: "14:00", inputmode: "numeric", maxlength: 5, onchange: (e) => { const t = toTime(e.target.value); if (e.target.value.trim() && !t) toast("Saatı 14:00 kimi yaz"); e.target.value = t; } });
const REMIND = [[-1, "Xatırlatma"], [0, "Vaxtında"], [15, "15 dəqiqə əvvəl"], [30, "30 dəqiqə əvvəl"], [60, "1 saat əvvəl"], [1440, "1 gün əvvəl"], [4320, "3 gün əvvəl"], [10080, "1 həftə əvvəl"]];
function eventDialog(src, key, fresh = !src) {
  const e = Cal.cleanEvent(fresh ? { date: key, ...src } : { ...src, ...(!src.repeat && { date: src.date }) }), old = fresh ? null : src.id;
  if (fresh && !src?.title) e.title = "";
  let half = e.half, nowHalf = Cal.halfOf(key || dayKey(), base());
  const sel = (name, list, value) => h("select", { "aria-label": name }, list.map(([v, n]) => h("option", { value: String(v), selected: String(v) === String(value) }, n)));
  const f = (text, node) => h("label.field", {}, h("span", {}, text), node);
  const title = h("input", { value: e.title, placeholder: "Nə var?", "aria-label": "Ad", class: "big", maxlength: 200 }), date = h("input", { type: "date", value: e.date, required: true }), time = clockIn(e.time), end = clockIn(e.end);
  const repeat = sel("Təkrar", [["", "Bir dəfə"], ["day", "Hər gün"], ["week", "Hər həftə"], ["ust", "Üst həftələr"], ["alt", "Alt həftələr"], ["month", "Hər ay"], ["year", "Hər il"]], half || e.repeat), remind = sel("Xatırlatma", REMIND.map(([v, n]) => [v, v < 0 ? "Xatırlatma" : n]), REMIND.some(([v]) => v === e.remind) ? e.remind : 30);
  remind.options[0].textContent = "Lazım deyil";
  const until = h("input", { type: "date", value: e.until }), place = h("input", { value: e.place, placeholder: "Otaq, ünvan" }), url = h("input", { value: e.url, placeholder: "https://" }), price = h("input", { value: e.price, placeholder: "20 $" }), note = h("textarea", { value: e.note, style: "min-height:64px" });
  const untilF = f("Nə vaxta qədər", until), priceF = f("Qiymət", price), wk = h("p.soft.small"), kinds = h("div.kinds", { role: "group", "aria-label": "Növ" });
  const sync = () => {
    untilF.hidden = !repeat.value; priceF.hidden = e.kind !== "pay"; wk.hidden = !["ust", "alt"].includes(repeat.value);
    wk.replaceChildren(`Bu həftə ${HALF[Cal.halfOf(dayKey(), base())].toLocaleLowerCase("az")} sayılır. Dərs cədvəlində dəyişmək olur.`);
    kinds.replaceChildren(...Object.entries(Cal.KINDS).map(([k, v]) => h("button", { type: "button", class: `k-${k}`, "aria-pressed": String(e.kind === k), onclick: () => { if (Number(remind.value) === Cal.KINDS[e.kind].remind) remind.value = String(v.remind); e.kind = k; sync(); } }, v.name)));
  };
  repeat.onchange = sync; sync();
  const save = (ev) => {
    ev.preventDefault();
    if (toTime(end.value) && toTime(time.value) && toTime(end.value) <= toTime(time.value)) { end.focus(); return toast("Bitmə vaxtı başlama vaxtından sonra olmalıdır"); }
    if (url.value.trim() && !isWeb(url.value.trim())) { url.focus(); return toast("Link https:// ilə başlamalıdır"); }
    const r = repeat.value, isHalf = r === "ust" || r === "alt";
    const next = { ...e, title: title.value, date: date.value, time: toTime(time.value), end: toTime(end.value), repeat: isHalf ? "week" : r, half: isHalf ? r : "", until: until.value, place: place.value, url: url.value.trim(), price: e.kind === "pay" ? price.value : "", note: note.value, remind: Number(remind.value) };
    if (!title.value.trim() && fresh) next.title = "";
    if (old && (next.date !== src.date || next.time !== src.time || next.remind !== src.remind)) next.sent = "";
    $("modal").close();
    if (fresh) { calDay = next.date; calMonth = next.date.slice(0, 7); return addEvent(next); }
    change("Saxlanıldı", () => { state.events = state.events.map((x) => (x.id === old ? Cal.cleanEvent(next) : x)); });
  };
  modal("", h("form.evform", { onsubmit: save }, title, kinds, h("div.fields", {}, f(e.repeat && old ? "İlk gün" : "Gün", date), f("Başlayır", time), f("Bitir", end), f("Təkrar", repeat), untilF, f("Xatırlatma", remind), f("Yer", place), priceF, f("Link", url)), wk, f("Qeyd", note),
    h("div.row.wrap", {}, old && btn("Sil", "trash-2", () => { $("modal").close(); change("Təqvimdən silindi", () => { state.events = state.events.filter((x) => x.id !== old); }); }, "bad"), old && e.repeat && btn("Bu dəfə yoxdur", "x", () => { $("modal").close(); change(`${dayName(key)}: ləğv olundu`, () => { evOf(old).skip.push(key); }); }), h("span.grow"), btn("Ləğv et", null, () => $("modal").close()), h("button.btn.go", {}, "Saxla"))));
  (fresh ? title : $("modal")).focus();
}
