// Təqvim və hazır mətnlərin məntiqi. Tarixlər "2027-01-05" kimi yerli gün, saatlar "14:00" kimi saxlanılır.
const Cal = (() => {
  const p2 = (n) => String(n).padStart(2, "0"), str = (x, max) => (typeof x === "string" ? x.slice(0, max) : "");
  const keyOf = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  // Gün nömrəsi UTC ilə hesablanır ki, saat dəyişməsi günü sürüşdürməsin.
  const num = (key) => { const [y, m, d] = key.split("-").map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
  const fromNum = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
  const add = (key, n) => fromNum(num(key) + n);
  const weekday = (key) => (num(key) + 3) % 7; // 0 = bazar ertəsi
  const monday = (key) => add(key, -weekday(key));
  const isKey = (k) => typeof k === "string" && /^\d{4}-\d\d-\d\d$/.test(k) && Number.isFinite(num(k)) && fromNum(num(k)) === k;
  const isTime = (t) => typeof t === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
  const at = (key, time) => { const [y, m, d] = key.split("-").map(Number), [h, n] = (time || "00:00").split(":").map(Number); return new Date(y, m - 1, d, h, n).getTime(); };

  const KINDS = {
    lesson: { name: "Dərs", remind: 15 }, exam: { name: "İmtahan", remind: 1440 }, due: { name: "Təhvil", remind: 1440 },
    pay: { name: "Ödəniş", remind: 1440 }, other: { name: "Digər", remind: 30 },
  };
  function cleanEvent(e) {
    const kind = Object.hasOwn(KINDS, e?.kind) ? e.kind : "other", repeat = ["day", "week", "month", "year"].includes(e?.repeat) ? e.repeat : "";
    return {
      id: str(e?.id, 60) || globalThis.crypto.randomUUID(), title: str(e?.title, 200).trim() || KINDS[kind].name, kind, date: isKey(e?.date) ? e.date : keyOf(new Date()),
      time: isTime(e?.time) ? e.time : "", end: isTime(e?.time) && isTime(e?.end) && e.end > e.time ? e.end : "", repeat, half: repeat === "week" && ["ust", "alt"].includes(e?.half) ? e.half : "",
      until: repeat && isKey(e?.until) ? e.until : "", skip: Array.isArray(e?.skip) ? e.skip.filter(isKey).slice(-200) : [], place: str(e?.place, 200), price: str(e?.price, 60), note: str(e?.note, 5000),
      url: /^https?:\/\//i.test(e?.url || "") ? str(e.url, 4000) : "", remind: Number.isFinite(e?.remind) ? Math.max(-1, Math.min(10080, Math.round(e.remind))) : KINDS[kind].remind,
      done: !repeat && e?.done === true, ...(!repeat && e?.done === true && Number.isFinite(e.doneAt) && { doneAt: e.doneAt }), sent: isKey(e?.sent) ? e.sent : "", created: Number.isFinite(e?.created) ? e.created : Date.now(),
    };
  }

  // base: "üst həftə" sayılan hər hansı bazar ertəsi.
  const halfOf = (key, base) => (Math.abs(num(monday(key)) - num(isKey(base) ? monday(base) : "2026-09-14")) / 7) % 2 ? "alt" : "ust";
  const monthEnd = (key) => new Date(Date.UTC(+key.slice(0, 4), +key.slice(5, 7), 0)).getUTCDate();
  function occurs(e, key, base) {
    if (key < e.date || (e.until && key > e.until) || e.skip.includes(key)) return false;
    if (!e.repeat) return key === e.date;
    if (e.repeat === "day") return true;
    if (e.repeat === "week") return weekday(key) === weekday(e.date) && (!e.half || halfOf(key, base) === e.half);
    const day = Math.min(+e.date.slice(8), monthEnd(key)) === +key.slice(8);
    return day && (e.repeat === "month" || key.slice(5, 7) === e.date.slice(5, 7));
  }
  function agenda(events, from, days, base) {
    const out = [];
    for (let n = 0; n < days; n++) { const key = add(from, n); for (const e of events) if (occurs(e, key, base)) out.push({ e, key }); }
    return out.sort((a, b) => a.key.localeCompare(b.key) || (a.e.time || "").localeCompare(b.e.time || ""));
  }
  function next(e, from, base) { for (let n = 0; n < 800; n++) { const key = add(from > e.date ? from : e.date, n); if (occurs(e, key, base)) return key; if (!e.repeat) break; } return null; }

  // Vaxtı çatan xatırlatmalar. Eyni gün üçün iki dəfə göstərilmir, keçib getmiş hadisə xatırladılmır.
  function alerts(events, now, base) {
    const today = keyOf(new Date(now)), out = [];
    for (const e of events) {
      if (e.done || e.remind < 0) continue;
      for (let n = 0; n <= 8; n++) {
        const key = add(today, n), start = at(key, e.time || "09:00");
        if (key <= e.sent || !occurs(e, key, base) || now < start - e.remind * 6e4 || now > (e.time ? start : at(key, "23:59"))) continue;
        out.push({ e, key }); e.sent = key; break;
      }
    }
    return out;
  }

  // ---- "Cümə axşamı 14:00 Python lab, hər həftə" kimi yazını oxumaq
  const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avqust", "sentyabr", "oktyabr", "noyabr", "dekabr"];
  const DAYS = [["bazar ertesi", 0], ["cersenbe axsami", 1], ["cersenbe", 2], ["cume axsami", 3], ["cume", 4], ["senbe", 5], ["bazar", 6]];
  const FOLD = { "ə": "e", "ı": "i", "ş": "s", "ç": "c", "ğ": "g", "ö": "o", "ü": "u" };
  const fold = (t) => t.toLocaleLowerCase("az").replace(/[əışçğöü]/g, (c) => FOLD[c]);
  const GUESS = [["exam", /imtahan|kollokvium|quiz|yoxlama|final|midterm|test\b/], ["due", /tehvil|serbest is|deadline|son gun|teqdimat|kurs isi|referat|tapsiriq/], ["pay", /abun|odenis|ode\b|sinaq muddeti|trial|kredit|icare/], ["lesson", /\bders|muhazire|seminar|mesgele|\blab\b|laborator/]];
  function parse(input, now = new Date()) {
    let raw = String(input || "").replace(/\s+/g, " ").trim(), f = fold(raw);
    if (f.length !== raw.length) raw = f;
    const today = keyOf(now), r = { title: "", kind: "other", date: "", time: "", end: "", repeat: "", half: "" };
    const kind = GUESS.find(([, re]) => re.test(f));
    if (kind) r.kind = kind[0];
    const take = (re) => { const m = f.match(re); if (m) { f = f.slice(0, m.index) + " " + f.slice(m.index + m[0].length); raw = raw.slice(0, m.index) + " " + raw.slice(m.index + m[0].length); } return m; };
    let m;
    if ((m = take(/\b(ust|alt) hefte(?:de|nin|ler)?\b/))) { r.repeat = "week"; r.half = m[1]; }
    if ((m = take(/\bher (hefte|ay|il|gun)\b/))) r.repeat = { hefte: "week", ay: "month", il: "year", gun: "day" }[m[1]];
    const later = take(/\bgelen hefte\b/) ? 7 : 0;
    let day = -1;
    for (const [name, n] of DAYS) if ((m = take(new RegExp(`\\b(her )?${name}(?: gunu)?(?:leri|ye)?\\b`)))) { day = n; if (m[1]) r.repeat = "week"; break; }
    if ((m = take(/\b(\d{2})[./](0[1-9]|1[0-2])(?:[./](20\d\d))?\b(?!:)/)) || (m = take(new RegExp(`\\b(\\d{1,2}) (${MONTHS.join("|")})(?:in|un|da|de|a|e)?(?: (20\\d\\d))?\\b`)))) {
      const mon = Number(m[2]) || MONTHS.indexOf(m[2]) + 1, make = (y) => `${y}-${p2(mon)}-${p2(+m[1])}`;
      let k = make(m[3] || now.getFullYear());
      if (!m[3] && isKey(k) && k < today) k = make(now.getFullYear() + 1);
      if (isKey(k)) r.date = k;
    }
    if (!r.date && (m = take(/\b(\d{1,3}) (gun|hefte) sonra\b/))) r.date = add(today, m[1] * (m[2] === "gun" ? 1 : 7));
    if (!r.date && take(/\b(?:birisi|o biri) gun\b/)) r.date = add(today, 2);
    if (!r.date && take(/\bsabah\b/)) r.date = add(today, 1);
    if (!r.date && take(/\bbu ?gun\b/)) r.date = today;
    if ((m = take(/\b(?:saat )?([01]?\d|2[0-3]):([0-5]\d)(?:-?d[ae]n)?(?:\s*[-–]\s*([01]?\d|2[0-3]):([0-5]\d))?(?:-?[dty][ae]k?)?(?![\d:])/))) { r.time = `${p2(+m[1])}:${m[2]}`; if (m[3]) r.end = `${p2(+m[3])}:${m[4]}`; }
    else if ((m = take(/\b(axsam |gece )?(?:saat )?([01]?\d|2[0-3])(?:\.([0-5]\d))?-?d[ae]\b/)) || (m = take(/\b(axsam )?saat ([01]?\d|2[0-3])(?:\.([0-5]\d))?\b/))) { const h = +m[2] + (m[1] === "axsam " && +m[2] < 12 ? 12 : 0); r.time = `${p2(h)}:${m[3] || "00"}`; }
    if (day >= 0 && !r.date) {
      let n = (day - weekday(today) + 7) % 7;
      if (!n && !later && r.time && at(today, r.time) < now.getTime()) n = 7;
      r.date = later ? add(monday(today), 7 + day) : add(today, n);
    }
    if (!r.date && later) r.date = add(today, 7);
    r.found = !!(r.date || r.time || r.repeat);
    if (!r.date) r.date = r.time && at(today, r.time) < now.getTime() ? add(today, 1) : today;
    r.title = raw.replace(/\s+([,.;])/g, "$1").replace(/([,;])[\s,;]*(?=[,;])/g, "").replace(/\s+/g, " ").replace(/^[\s,.;:–-]+|[\s,;:–-]+$/g, "") || KINDS[r.kind].name;
    return r;
  }

  // "20 dəq çay" və ya "çay 1 saat sonra": neçə dəqiqədən sonra nəyi xatırlatmaq.
  function timer(input) {
    const raw = String(input || "").replace(/\s+/g, " ").trim(), f = fold(raw), unit = "(deqiqe|deq|dk|min|saat)(?:den)?";
    if (!raw || f.length !== raw.length || raw.length > 200) return null;
    const a = f.match(new RegExp(`^(\\d{1,3})(?:[.,](5))? ?${unit}(?: sonra)?(?= |,|:|$)[ ,:]*`)), b = !a && f.match(new RegExp(`[ ,]+(\\d{1,3})(?:[.,](5))? ?${unit} sonra$`)), m = a || b;
    if (!m) return null;
    const min = Math.round((+m[1] + (m[2] ? 0.5 : 0)) * (m[3] === "saat" ? 60 : 1));
    if (min < 1 || min > 1440) return null;
    return { min, title: (a ? raw.slice(a[0].length) : raw.slice(0, b.index)).trim() || "Vaxt bitdi" };
  }

  // ---- Telefon təqvimi üçün fayl (iPhone, Google, Outlook)
  function ics(events, base) {
    const esc = (t) => String(t).replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n"), d = (k) => k.replace(/-/g, ""), t = (x) => `${x.replace(":", "")}00`;
    const out = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Miyo//AZ", "CALSCALE:GREGORIAN"], stampNow = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
    for (const e of events) {
      const k = next(e, e.date, base);
      if (!k || e.done) continue;
      const end = e.end || (e.time < "23:00" ? `${p2(+e.time.slice(0, 2) + 1)}${e.time.slice(2)}` : "23:59"), days = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"], dom = +e.date.slice(8);
      out.push("BEGIN:VEVENT", `UID:${e.id}@miyo`, `DTSTAMP:${stampNow}`, ...(e.time ? [`DTSTART:${d(k)}T${t(e.time)}`, `DTEND:${d(k)}T${t(end)}`] : [`DTSTART;VALUE=DATE:${d(k)}`, `DTEND;VALUE=DATE:${d(add(k, 1))}`]), `SUMMARY:${esc(e.title)}`);
      const until = e.until ? `;UNTIL=${d(e.until)}${e.time ? "T235959" : ""}` : "";
      if (e.repeat === "week") out.push(`RRULE:FREQ=WEEKLY;${e.half ? "INTERVAL=2;" : ""}BYDAY=${days[weekday(k)]}${until}`);
      else if (e.repeat === "month") out.push(`RRULE:FREQ=MONTHLY${dom > 28 ? `;BYMONTHDAY=${Array.from({ length: dom - 27 }, (_x, n) => 28 + n).join(",")};BYSETPOS=-1` : ""}${until}`);
      else if (e.repeat) out.push(`RRULE:FREQ=${e.repeat === "day" ? "DAILY" : "YEARLY"}${until}`);
      for (const x of e.skip) out.push(e.time ? `EXDATE:${d(x)}T${t(e.time)}` : `EXDATE;VALUE=DATE:${d(x)}`);
      if (e.place) out.push(`LOCATION:${esc(e.place)}`);
      if (e.note || e.price) out.push(`DESCRIPTION:${esc([e.price, e.note].filter(Boolean).join("\n"))}`);
      if (e.url) out.push(`URL:${e.url}`);
      if (e.remind >= 0) out.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(e.title)}`, e.time ? `TRIGGER:-PT${e.remind}M` : `TRIGGER:${540 - e.remind < 0 ? "-" : ""}PT${Math.abs(540 - e.remind)}M`, "END:VALARM");
      out.push("END:VEVENT");
    }
    // Standarta görə sətir 75 baytdan uzun olmur.
    const wrap = (l) => { const parts = []; let cur = "", size = 0; for (const c of l) { const n = new TextEncoder().encode(c).length; if (size + n > 73) { parts.push(cur); cur = " "; size = 1; } cur += c; size += n; } return [...parts, cur].join("\r\n"); };
    return `${[...out, "END:VCALENDAR"].map(wrap).join("\r\n")}\r\n`;
  }

  // ---- Hazır mətnlər: {mövzu} kimi yerlər kopyalayanda soruşulur
  const cleanSnip = (s) => ({ id: str(s?.id, 60) || globalThis.crypto.randomUUID(), title: str(s?.title, 200).trim() || str(s?.text, 60).split("\n")[0].trim() || "Adsız", text: str(s?.text, 50000), tag: str(s?.tag, 40).trim(), used: Number.isFinite(s?.used) ? s.used : 0, created: Number.isFinite(s?.created) ? s.created : Date.now() });
  const HOLE = /\{([\p{L}][\p{L}\d ,?-]{0,39})\}/gu;
  const holes = (t) => [...new Set([...t.matchAll(HOLE)].map((m) => m[1].trim()))];
  const fillIn = (t, map) => t.replace(HOLE, (all, k) => map[k.trim()] || all);
  return { KINDS, MONTHS, keyOf, add, num, weekday, monday, isKey, isTime, at, cleanEvent, cleanSnip, halfOf, occurs, agenda, next, alerts, parse, timer, ics, holes, fillIn };
})();
if (typeof module !== "undefined") module.exports = Cal;
