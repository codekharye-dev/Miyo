// Not metodları: boş məzmun və düz mətnə çevirmə (axtarış, kopyalama, Markdown).
const FIVE = [["Nə?", "Nə baş verir, mövzu nədir?"], ["Niyə?", "Bu niyə vacibdir?"], ["Kim?", "Kimə aiddir, kim iştirak edir?"], ["Harada?", "Harada baş verir, harada istifadə olunur?"], ["Nə vaxt?", "Tarix, müddət, ardıcıllıq"], ["Necə?", "Necə işləyir, addımlar nədir?"]];
const FEYN = [["Mövzu", "Nəyi öyrənirəm? Bir cümlə."], ["Uşağa izah et", "Termin işlətmədən, 10 yaşlı uşağa danışır kimi yaz."], ["Harada ilişdim?", "İzah edərkən dayandığın yerləri yaz. Məhz onları yenidən oxu."], ["Sadə və tam izah", "İndi təmizini yaz. Bənzətmə tapsan, əla."]];
const QUADS = [["İndi et", "Təcili və vacib"], ["Vaxt ayır", "Vacib, təcili deyil"], ["Tez bitir və ya tapşır", "Təcili, vacib deyil"], ["Burax getsin", "Nə təcili, nə vacib"]];

const BLANK = {
  free: () => ({ blocks: [{ k: "text", v: "" }] }),
  list: () => ({ rows: [{ t: "", done: false }] }),
  cornell: () => ({ rows: [{ q: "", a: "" }], sum: "" }),
  map: () => ({ root: { t: "", kids: [] } }),
  steps: () => ({ cards: [] }),
  sketch: () => ({ strokes: [] }),
  video: () => ({ rows: [] }),
  voice: () => ({ clips: [], text: "" }),
  feynman: () => ({ a: ["", "", "", ""] }),
  five: () => ({ a: ["", "", "", "", "", ""] }),
  matrix: () => ({ q: [[], [], [], []] }),
  compare: () => ({ cols: ["", ""], rows: [{ t: "", cells: [{ t: "", s: 0 }, { t: "", s: 0 }] }] }),
};
const clock = (sec) => { const s = Math.max(0, Math.round(sec)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, "0"); return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`; };
const total = (b, n) => b.rows.reduce((sum, r) => sum + (r.cells[n]?.s || 0), 0);

// Köhnə və ya əskik məzmun redaktoru sındırmasın.
function fix(method, body) {
  const base = (BLANK[method] || BLANK.free)(), b = body && typeof body === "object" ? body : {};
  for (const [k, v] of Object.entries(base)) if (Array.isArray(v) ? !Array.isArray(b[k]) : typeof b[k] !== typeof v || b[k] === null) b[k] = v;
  if (method === "free" && !b.blocks.some((x) => x?.k === "text")) b.blocks.push({ k: "text", v: "" });
  if (method === "cornell") for (const r of b.rows) { r.q = String(r.q || ""); r.a = String(r.a || ""); }
  if (method === "matrix") b.q = [0, 1, 2, 3].map((n) => (Array.isArray(b.q[n]) ? b.q[n] : []));
  return b;
}

function toMarkdown(method, b) {
  const lines = [], put = (...x) => lines.push(...x), qa = (list) => list.forEach(([q], n) => b.a[n]?.trim() && put(`## ${q}`, b.a[n].trim(), ""));
  if (method === "free") for (const x of b.blocks) put(x.k === "img" ? `[Şəkil${x.cap ? `: ${x.cap}` : ""}]` : x.v, "");
  if (method === "list") for (const r of b.rows) if (r.t) put(`- [${r.done ? "x" : " "}] ${r.t}`);
  if (method === "cornell") { for (const r of b.rows) if (r.q || r.a) put(`**${r.q}**`, r.a, ""); if (b.sum) put("## Xülasə", b.sum); }
  if (method === "map") { const walk = (n, d) => { put(`${"  ".repeat(d)}- ${n.t}`); (n.kids || []).forEach((k) => walk(k, d + 1)); }; walk(b.root, 0); }
  if (method === "steps") b.cards.forEach((c, n) => put(`${n + 1}. ${c.cap || "Şəkil"}`));
  if (method === "video") for (const r of b.rows) put(`- ${clock(r.at)} ${r.t}`);
  if (method === "voice") { if (b.text) put(b.text, ""); for (const c of b.clips) put(`- ${c.name || "Səs"} (${clock(c.dur)})`); }
  if (method === "feynman") qa(FEYN);
  if (method === "five") qa(FIVE);
  if (method === "matrix") QUADS.forEach(([n], k) => { if (b.q[k].length) put(`## ${n}`, ...b.q[k].map((x) => `- [${x.done ? "x" : " "}] ${x.t}`), ""); });
  if (method === "compare") {
    put(`| | ${b.cols.map((c) => c || "?").join(" | ")} |`, `|---|${b.cols.map(() => "---").join("|")}|`);
    for (const r of b.rows) put(`| ${r.t} | ${b.cols.map((_c, n) => [r.cells[n]?.t, r.cells[n]?.s ? `(${r.cells[n].s}/5)` : ""].filter(Boolean).join(" ")).join(" | ")} |`);
  }
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
// Markdown işarələri olmadan: siyahıdakı önizləmə, axtarış və başlıqsız notun adı üçün.
const bare = (l) => l.replace(/^\s*(?:#{1,6}\s+|- \[[ x]\]\s|- |\d+\.\s)/, "").replace(/\*\*/g, "").replace(/^\[Şəkil(?:: (.*))?\]$/, (_m, c) => c || "").replace(/\|/g, " ").replace(/\s+/g, " ").trim();
const useful = (method, b) => toMarkdown(method, b).split("\n").filter((l) => !/^\|[-|]+\|$/.test(l));
const plain = (method, b) => useful(method, b).map(bare).filter(Boolean).join(" ");
const nameFrom = (method, b) => (method === "compare" ? b.cols.filter(Boolean).join(" / ") : useful(method, b).filter((l) => !l.startsWith("#")).map(bare).find(Boolean) || "").slice(0, 70);

// Artıq yazılmış fikir metoda köçürüləndə itməsin.
function seed(method, note) {
  const b = BLANK[method]();
  if (!note) return b;
  const rows = note.split("\n").map((x) => x.trim()).filter(Boolean);
  if (method === "free") b.blocks[0].v = note;
  if (method === "list") b.rows = rows.map((t) => ({ t, done: false }));
  if (method === "cornell") b.rows = [{ q: "", a: note }];
  if (method === "map") b.root = { t: rows[0], kids: rows.slice(1).map((t) => ({ t, kids: [] })) };
  if (method === "voice") b.text = note;
  if (method === "feynman") b.a[1] = note;
  if (method === "five") b.a[0] = note;
  if (method === "matrix") b.q[1] = rows.map((t) => ({ t, done: false }));
  if (method === "video") b.rows = rows.map((t) => ({ at: 0, t }));
  return b;
}

if (typeof module !== "undefined") module.exports = { BLANK, toMarkdown, plain, nameFrom, seed, fix, clock, total };
