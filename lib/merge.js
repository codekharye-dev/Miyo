// İki cihazın məlumatını birləşdirir. Hər qeydin son dəyişmə vaxtı ayrıca jurnalda saxlanılır, sonuncu dəyişiklik qalır, silinmə də yadda qalır.
const Merge = (() => {
  const LISTS = { i: "items", p: "plans", e: "events", s: "snips" };
  const stable = (v) => (Array.isArray(v) ? `[${v.map(stable).join()}]` : v && typeof v === "object" ? `{${Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => `${JSON.stringify(k)}:${stable(v[k])}`).join()}}` : JSON.stringify(v ?? null));
  function hash(t) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
  // Bu günün sətirləri və günlük pəncə sayı da ayrı-ayrı qeyd sayılır ki, iki tərəfdəki dəyişiklik bir-birini silməsin.
  function records(state) {
    const out = new Map();
    for (const [k, name] of Object.entries(LISTS)) for (const x of state[name] || []) if (x?.id) out.set(`${k}:${x.id}`, x);
    for (const r of state.settings?.today?.rows || []) if (r?.id) out.set(`t:${r.id}`, r);
    for (const [d, n] of Object.entries(state.settings?.paws || {})) out.set(`w:${d}`, { n });
    return out;
  }
  // Vəziyyəti jurnalla tutuşdurur, dəyişənlərə vaxt yazır. Dəyişən qeydlərin sayını qaytarır.
  function note(state, log, now = Date.now()) {
    const have = records(state); let n = 0;
    for (const [key, x] of have) { const h = hash(stable(x)), old = log[key]; if (!old || old.x || old.h !== h) { log[key] = { t: Math.max(now, (old?.t || 0) + 1), h }; n++; } }
    for (const [key, l] of Object.entries(log)) if (!l.x && !have.has(key)) { log[key] = { t: Math.max(now, l.t + 1), x: 1 }; n++; }
    for (const [key, l] of Object.entries(log)) if (l.x && now - l.t > 200 * 864e5) delete log[key];
    return n;
  }
  const index = (log) => Object.fromEntries(Object.entries(log).map(([k, l]) => [k, l.t]));
  const want = (log, theirs) => Object.entries(theirs || {}).filter(([k, t]) => /^[ipestw]:.{1,60}$/.test(k) && Number.isFinite(t) && t > (log[k]?.t || 0) && t < Date.now() + 864e5).map(([k]) => k);
  function get(state, log, keys) { const have = records(state); return (Array.isArray(keys) ? keys.slice(0, 500) : []).filter((k) => log[k]).map((k) => (log[k].x ? { k, t: log[k].t, x: 1 } : { k, t: log[k].t, v: have.get(k) })).filter((r) => r.x || r.v); }
  // clean: hər növ üçün təmizləyici. Gələn qeyd yoxlanmadan yazılmır.
  function take(state, log, list, clean) {
    let n = 0;
    for (const r of Array.isArray(list) ? list : []) {
      const [, kind, id] = /^([ipestw]):(.{1,60})$/.exec(r?.k || "") || [];
      if (!kind || !Number.isFinite(r.t) || r.t <= (log[r.k]?.t || 0)) continue;
      const s = (state.settings ||= {}), name = LISTS[kind], rows = name ? (state[name] ||= []) : kind === "t" ? ((s.today ||= { date: "", rows: [] }).rows ||= []) : null;
      if (rows) {
        const at = rows.findIndex((x) => x.id === id);
        if (r.x) { if (at >= 0) rows.splice(at, 1); } else {
          let v; try { v = kind === "t" ? { id, t: String(r.v.t || "").slice(0, 300), item: typeof r.v.item === "string" ? r.v.item : null, done: r.v.done === true, ...(r.v.late === true && { late: true }) } : clean[name]({ ...r.v, id }); } catch { continue; }
          if (at >= 0) rows[at] = v; else if (kind === "t" || kind === "e") rows.push(v); else { const c = v.created || 0, to = rows.findIndex((x) => (x.created || 0) <= c); rows.splice(to < 0 ? rows.length : to, 0, v); }
        }
      } else if (/^\d{4}-\d\d-\d\d$/.test(id)) { const p = (s.paws ||= {}); if (r.x) delete p[id]; else p[id] = Math.max(0, Math.min(999, Number(r.v?.n) || 0)); } else continue;
      const now = records(state).get(r.k); log[r.k] = r.x || !now ? { t: r.t, x: 1 } : { t: r.t, h: hash(stable(now)) }; n++;
    }
    return n;
  }
  return { note, index, want, get, take, records };
})();
if (typeof module !== "undefined") module.exports = Merge;
