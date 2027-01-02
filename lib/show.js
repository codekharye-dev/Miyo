// Siyahım: film və serialların məntiqi. Baxılan bölümlər bir say kimi saxlanılır (seen), sezon və bölüm nömrəsi ondan hesablanır.
const Show = (() => {
  const str = (x, max) => (typeof x === "string" ? x.replace(/\s+/g, " ").trim().slice(0, max) : ""), int = (x, max) => (Number.isFinite(x) ? Math.max(0, Math.min(max, Math.round(x))) : 0), https = (u) => (/^https:\/\//.test(u || "") ? String(u).slice(0, 1000) : "");
  const isDay = (d) => typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d);
  function clean(d) {
    const eps = Array.isArray(d?.eps) ? d.eps.slice(0, 80).map((n) => int(n, 2000)) : [], total = eps.reduce((a, b) => a + b, 0), kind = d?.kind === "serial" ? "serial" : "film";
    return {
      kind, src: /^(tv:\d+|wiki:\d+)$/.test(d?.src || "") ? d.src : "", poster: https(d?.poster), back: https(d?.back), year: int(d?.year, 2100), genres: Array.isArray(d?.genres) ? d.genres.map((g) => str(g, 30)).filter(Boolean).slice(0, 6) : [],
      mins: int(d?.mins, 1000), about: str(d?.about, 1200), rate: int(d?.rate, 10), on: d?.on === true, drop: d?.drop === true, eps, aired: Math.min(total, int(d?.aired, 1e5)), seen: kind === "serial" ? int(d?.seen, total || 1e4) : 0,
      ended: d?.ended === true, soon: isDay(d?.soon) ? d.soon : "", fresh: d?.fresh === true, last: int(d?.last, 1e14), when: int(d?.when, 1e14), at: int(d?.at, 1e14), where: str(d?.where, 20),
      years: Object.fromEntries(Object.entries(d?.years || {}).filter(([y, n]) => /^20\d\d$/.test(y) && Number.isFinite(n)).map(([y, n]) => [y, int(n, 1e5)])),
    };
  }
  const total = (x) => x.eps.reduce((a, b) => a + b, 0);
  // n-ci bölümün sezonu və nömrəsi.
  function nth(x, n) { let left = n; for (const [k, c] of x.eps.entries()) { if (left <= c) return { s: k + 1, e: left }; left -= c; } return x.eps.length ? null : { s: 0, e: n }; }
  const upTo = (x, s, e) => x.eps.slice(0, s - 1).reduce((a, b) => a + b, 0) + e;
  const code = (p) => (p ? (p.s ? `S${p.s} B${p.e}` : `${p.e}-ci bölüm`) : "");
  const left = (x) => Math.max(0, x.aired - x.seen);
  const next = (x) => (x.kind === "serial" && (left(x) > 0 || !x.eps.length) ? nth(x, x.seen + 1) : null);
  const status = (i) => (i.done ? "done" : i.show.drop ? "drop" : i.show.kind === "serial" && i.show.on && i.show.eps.length && !left(i.show) ? "wait" : i.show.on ? "on" : "want");
  // Bir bölüm və ya film bitdi. Hamısı bitibsə, true qayıdır.
  function tick(i, now = Date.now()) {
    const x = i.show, y = new Date(now).getFullYear();
    x.last = now; x.fresh = false; x.drop = false;
    if (x.kind === "serial") { x.seen += 1; x.on = true; x.years = { ...x.years, [y]: (x.years[y] || 0) + 1 }; if (!(x.ended && x.eps.length && x.seen >= total(x))) return false; }
    i.done = true; i.doneAt = now; x.on = false;
    return true;
  }

  // ---- Mənbələr: seriallar TVmaze, filmlər Vikipediya
  const GENRE = { drama: "Dram", comedy: "Komediya", thriller: "Triller", "science fiction": "Elmi fantastika", "science-fiction": "Elmi fantastika", fantasy: "Fantastika", action: "Döyüş", adventure: "Macəra", horror: "Qorxu", romance: "Romantika", romantic: "Romantika", crime: "Cinayət", animated: "Animasiya", anime: "Anime", mystery: "Sirli", documentary: "Sənədli", family: "Ailə", children: "Uşaq", history: "Tarixi", historical: "Tarixi", war: "Müharibə", music: "Musiqi", musical: "Musiqi", sports: "İdman", western: "Vestern", supernatural: "Mistika", superhero: "Superqəhrəman", espionage: "Casus", spy: "Casus", biographical: "Bioqrafik" };
  const plain = (h) => String(h || "").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
  const uniq = (a) => [...new Set(a.filter(Boolean))];
  const tv = (s) => ({ title: str(s?.name, 300), pop: Number(s?.weight) || 0, show: clean({ kind: "serial", src: `tv:${s?.id}`, poster: s?.image?.original || s?.image?.medium, year: Number(s?.premiered?.slice(0, 4)), genres: uniq((s?.genres || []).map((g) => GENRE[g.toLowerCase()])), mins: s?.averageRuntime || s?.runtime, about: plain(s?.summary), ended: s?.status === "Ended" }) });
  // Bölüm siyahısı ilə tam məlumat.
  function tvMore(s, now = Date.now()) {
    const base = tv(s), list = (s?._embedded?.episodes || []).filter((e) => e.number > 0 && e.season > 0).sort((a, b) => a.season - b.season || a.number - b.number), first = Math.min(...list.map((e) => e.season)), eps = [];
    // Bəzi seriallarda sezon nömrəsi ildir (2019, 2020), onda sıra ilə nömrələnir.
    const seasons = uniq(list.map((e) => e.season)), idx = (n) => (first > 80 ? seasons.indexOf(n) : n - 1);
    for (const e of list) { const k = idx(e.season); while (eps.length <= k) eps.push(0); eps[k] += 1; }
    const time = (e) => Date.parse(e.airstamp || (e.airdate ? `${e.airdate}T20:00:00Z` : "")) || (e.airdate ? 0 : Infinity), aired = list.filter((e) => time(e) <= now).length, soon = list.find((e) => time(e) > now && e.airdate);
    const back = (s?._embedded?.images || []).filter((i) => i.type === "background").sort((a, b) => (b.main === true) - (a.main === true))[0]?.resolutions;
    return { ...base, show: { ...base.show, eps, aired, soon: soon?.airdate || "", back: https(back?.original?.url || back?.medium?.url), at: now }, names: list.map((e) => ({ n: str(e.name, 200), d: e.airdate || "", out: time(e) <= now })) };
  }
  function wiki(json) {
    return Object.values(json?.query?.pages || {}).sort((a, b) => a.index - b.index).filter((p) => /\b(film|movie)\b/i.test(p.description || "") && !/film (series|franchise|director|actor|actress|producer|studio|festival|score)|television|soundtrack|disambiguation|company|character|list of|trilogy/i.test(p.description)).map((p) => {
      const about = plain(p.extract), head = about.slice(0, 420).toLowerCase(), year = Number((p.description.match(/\b(19|20)\d\d\b/) || p.title.match(/\((19|20)\d\d/) || about.match(/\b(19|20)\d\d\b/) || [""])[0].replace(/\D/g, ""));
      const found = Object.keys(GENRE).filter((g) => new RegExp(`\\b${g}\\b`).test(head.split(/\bfilm\b/)[0])).map((g) => GENRE[g]);
      return { title: str(p.title.replace(/\s*\((?:\d{4} )?(?:[\w-]+ )?film\)$/i, ""), 300), pop: 0, q: /^Q\d+$/.test(p.pageprops?.wikibase_item || "") ? p.pageprops.wikibase_item : "", show: clean({ kind: "film", src: `wiki:${p.pageid}`, poster: p.thumbnail?.source, year, genres: uniq(found), about }) };
    });
  }
  const wikiUrl = (q, one) => `https://en.wikipedia.org/w/api.php?action=query&format=json${one ? `&pageids=${one}` : `&generator=search&gsrlimit=10&gsrsearch=${encodeURIComponent(`${q} film`)}`}&prop=pageimages|extracts|description|pageprops&ppprop=wikibase_item&piprop=thumbnail&pithumbsize=500&pilicense=any&pilimit=max&exintro=1&explaintext=1&exlimit=max`;
  const fold = (t) => String(t).toLocaleLowerCase("en").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/['’`.]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/^the /, "");
  // Axtarış nəticələri: adı tam uyğun gələnlər əvvəl.
  function rank(q, series, films, hint = {}) {
    const want = fold(q), score = (r) => { const t = fold(r.title); return (t === want ? 100 : t.startsWith(`${want} `) ? 45 : t.includes(want) ? 25 : 0) + (r.show.kind === "serial" ? r.pop / 4 : 14) + (r.show.poster ? 6 : 0) + (hint.year && r.show.year === hint.year ? 60 : 0) + (hint.kind && r.show.kind === hint.kind ? 80 : 0); };
    return [...series, ...films].map((r, n) => ({ r, s: score(r) - (n >= series.length ? n - series.length : n) })).sort((a, b) => b.s - a.s).map((x) => x.r);
  }

  // ---- Siyahı gətirmək: hər sətirdə bir ad, və ya Netflix-in NetflixViewingHistory.csv faylı
  function lines(t) {
    return String(t).split(/\r?\n/).map((l) => {
      let s = l.replace(/^\s*(?:[-*•]|\d{1,3}[.)])\s+/, "").trim(); const r = { name: "", kind: "", year: 0, rate: 0 };
      s = s.replace(/[\s,:–-]*\b(10|[1-9])\s*\/\s*10\s*$/, (_m, n) => { r.rate = +n; return ""; });
      s = s.replace(/\s*\((serial|series|film|movie|kino)\)/i, (_m, k) => { r.kind = /^seri/i.test(k) ? "serial" : "film"; return ""; }).replace(/\s*\(((?:19|20)\d\d)\)/, (_m, y) => { r.year = +y; return ""; });
      r.name = s.trim().slice(0, 200); return r;
    }).filter((r) => r.name);
  }
  const SEASON = /^(?:(?:season|part|volume|series|book|chapter|staffel|sezon|bölüm|сезон|часть|temporada|saison|collection)\s*(\d+)|(\d+)\.?\s*(?:sezon|staffel|сезон|kısım)|(limited series|mini ?dizi|miniseries|мини-сериал))$/i;
  function netflix(csv) {
    const rows = String(csv).replace(/^\ufeff/, "").split(/\r?\n/).slice(1).map((l) => l.match(/^"((?:[^"]|"")*)","?([^"]*)"?/) || l.match(/^([^,]*),"?([^"]*)"?/)).filter(Boolean).map((m) => ({ t: m[1].replace(/""/g, '"').trim(), d: m[2].trim().split(/[./-]/).map(Number) })).filter((r) => r.t);
    const dmy = rows.some((r) => r.d[0] > 12 && r.d[0] < 32), when = (d) => { if (d.length < 3 || d.some((n) => !n)) return 0; const [y, m, k] = d[0] > 31 ? d : dmy ? [d[2], d[1], d[0]] : [d[2], d[0], d[1]]; return new Date(y < 100 ? 2000 + y : y, m - 1, k, 12).getTime(); };
    const out = new Map();
    for (const r of rows) {
      const seg = r.t.split(/:\s+/); let at = seg.findIndex((s, n) => n > 0 && SEASON.test(s)), season = 0, name = r.t;
      if (at > 0) { const m = seg[at].match(SEASON); season = +(m[1] || m[2]) || 1; name = seg.slice(0, at).join(": "); }
      // "Stranger Things: Stranger Things 4: ..." kimi adlar.
      else if (seg.length > 2 && seg[1].startsWith(seg[0]) && /\s\d+$/.test(seg[1])) { season = +seg[1].match(/\d+$/)[0]; name = seg[0]; }
      else if (seg.length > 1 && /^(episode|bölüm|серия|folge) \d+$/i.test(seg.at(-1))) { season = 1; name = seg.slice(0, -1).join(": "); }
      const kind = season ? "serial" : "film", key = `${kind} ${name}`, had = out.get(key) || { name, kind, year: 0, rate: 0, season: 0, eps: {}, when: 0 };
      if (season) (had.eps[season] ||= new Set()).add(r.t);
      had.season = Math.max(had.season, season); had.when = Math.max(had.when, when(r.d)); out.set(key, had);
    }
    return [...out.values()].map(({ eps, ...r }) => ({ ...r, ep: r.season ? eps[r.season].size : 0 }));
  }
  const isNetflix = (t) => /^\ufeff?"?Title"?,"?Date"?/i.test(String(t));
  return { clean, total, nth, upTo, code, left, next, status, tick, tv, tvMore, wiki, wikiUrl, rank, fold, lines, netflix, isNetflix };
})();
if (typeof module !== "undefined") module.exports = Show;
