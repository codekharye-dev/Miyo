// Film və seriallar internetdən: TVmaze və Vikipediya. Açar və hesab lazım deyil.
const Film = (() => {
// Telefonda brauzerdə, kompüterdə əsas prosesdə işləyir.
const node = typeof module !== "undefined", kit = node ? require("./show.js") : Show, AGENT = node ? { "User-Agent": "Miyo (https://github.com/codekharye-dev/Miyo)" } : {}, cors = node ? "" : "&origin=*";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let line = Promise.resolve(), lastTv = 0;
// TVmaze 10 saniyədə 20 sorğu verir, ona görə sorğular növbə ilə gedir.
function tv(path) {
  const job = line.then(async () => {
    for (let n = 0; ; n++) {
      const gap = lastTv + 520 - Date.now(); if (gap > 0) await wait(gap); lastTv = Date.now();
      const r = await fetch(`https://api.tvmaze.com${path}`, { headers: AGENT, signal: AbortSignal.timeout(12e3) });
      if (r.status === 429 && n < 3) { await wait(4000); continue; }
      if (!r.ok) throw new Error(`TVmaze ${r.status}`);
      return r.json();
    }
  });
  line = job.catch(() => {});
  return job;
}
const get = async (url) => { const r = await fetch(url, { headers: AGENT, signal: AbortSignal.timeout(12e3) }); if (!r.ok) throw new Error(`${new URL(url).hostname} ${r.status}`); return r.json(); };
const seen = new Map(), more$ = new Map();
async function search(q, hint) {
  const key = kit.fold(q); if (!key && !String(q).trim()) return { list: [] };
  if (!seen.has(key)) {
    const [a, b] = await Promise.allSettled([tv(`/search/shows?q=${encodeURIComponent(q)}`), get(kit.wikiUrl(q) + cors)]);
    if (a.status === "rejected" && b.status === "rejected") return { list: [], error: "İnternetə çıxmaq olmadı. Adı ilə əlavə edə bilərsən." };
    const got = { series: a.status === "fulfilled" ? a.value.map((x) => ({ ...kit.tv(x.show), pop: Number(x.show.weight) || 0 })) : [], films: b.status === "fulfilled" ? kit.wiki(b.value) : [] };
    if (a.status === "rejected" || b.status === "rejected") return { list: kit.rank(q, got.series, got.films, hint).slice(0, 12) };
    seen.set(key, got); if (seen.size > 200) seen.delete(seen.keys().next().value);
  }
  const g = seen.get(key); return { list: kit.rank(q, g.series, g.films, hint).slice(0, 12) };
}
// Serialın bölümləri, filmin müddəti.
async function more(src, q = "", force = false) {
  const old = more$.get(src); if (old && !force && Date.now() - old.at < 36e5) return old.v;
  const [kind, id] = String(src).split(":"); let v = null;
  if (kind === "tv") v = kit.tvMore(await tv(`/shows/${Number(id)}?embed[]=episodes&embed[]=images`));
  if (kind === "wiki") {
    const wd = /^Q\d+$/.test(q) ? q : kit.wiki(await get(kit.wikiUrl("", Number(id)) + cors))[0]?.q, r = wd ? await get(`https://www.wikidata.org/w/api.php?action=wbgetclaims&format=json&entity=${wd}&property=P2047${cors}`).catch(() => null) : null;
    v = { mins: Math.round(Math.abs(Number(r?.claims?.P2047?.[0]?.mainsnak?.datavalue?.value?.amount))) || 0 };
  }
  if (v) more$.set(src, { at: Date.now(), v });
  return v;
}
return { search, more };
})();
if (typeof module !== "undefined") module.exports = Film;
