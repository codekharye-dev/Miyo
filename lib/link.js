// Telefonla kompüter arasında birbaşa, şifrəli bağlantı (WebRTC). Tanışlıq açıq relelərdən keçir, məlumat isə yalnız iki cihazın arasında gedir.
// me: { index(), want(theirs), get(keys), take(list), file(id) } hamısı Promise qaytara bilər.
const Link = (() => {
  const LETTERS = "ABCDEFGHJKMNPQRSTVWXYZ23456789";
  const makeCode = () => { const out = []; while (out.length < 20) for (const b of globalThis.crypto.getRandomValues(new Uint8Array(32))) if (b < 240 && out.length < 20) out.push(LETTERS[b % 30]); return out.join(""); };
  const cleanCode = (t) => { const s = String(t || "").replace(/^.*#k=/s, "").toUpperCase().replace(/[^A-Z0-9]/g, ""); return s.length === 20 && [...s].every((c) => LETTERS.includes(c)) ? s : ""; };
  const showCode = (c) => c.match(/.{1,5}/g).join("-");
  function open({ join, code, me, urls, onState = () => {}, onTake = () => {} }) {
    const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
    let room = null, ask = null, recs = null, blob = null, nudge = null, shut = false, peers = new Set(), last = 0, timer = null; const busy = new Map();
    const say = (extra) => onState({ on: peers.size > 0, peers: peers.size, last, ...extra });
    async function pull(target) {
      if (busy.has(target)) { busy.set(target, 2); return; }
      busy.set(target, 1);
      try {
        const theirs = await ask.request(null, { target, timeoutMs: 20000 }), keys = await me.want(theirs); let n = 0;
        for (let k = 0; k < keys.length; k += 150) n += await me.take(await recs.request(keys.slice(k, k + 150), { target, timeoutMs: 60000 }));
        last = Date.now(); say(); onTake(n, target);
      } catch (e) { say({ error: String(e?.message || e).slice(0, 200) }); }
      const again = busy.get(target) === 2; busy.delete(target); if (again && peers.has(target)) pull(target);
    }
    (async () => {
      const id = hex(await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(`miyo-otaq:${code}`))).slice(0, 32);
      if (shut) return;
      room = join({ appId: "codekharye-dev.miyo", password: code, identity: "none", maxReceiveBytes: 130e6, relayConfig: { warnOnRelayFailure: false, ...(urls?.length ? { urls } : { redundancy: 8 }) } }, id);
      ask = room.makeAction("idx", { kind: "request" }); recs = room.makeAction("recs", { kind: "request" }); blob = room.makeAction("blob", { kind: "request" }); nudge = room.makeAction("nudge");
      ask.onRequest(() => me.index()); recs.onRequest((keys) => me.get(keys)); blob.onRequest(async (id) => (await me.file(String(id || ""))) || new Uint8Array(0)); nudge.onMessage((_d, c) => pull(c.peerId));
      room.onPeerJoin(({ peerId }) => { peers.add(peerId); say(); pull(peerId); }); room.onPeerLeave(({ peerId }) => { peers.delete(peerId); say(); });
      room.onError?.((e) => say({ error: String(e?.message || e?.code || e).slice(0, 200) }));
      say();
    })().catch((e) => say({ error: String(e?.message || e) }));
    return {
      // Bu tərəfdə nəsə dəyişdi: o biri gəlib götürsün.
      changed() { clearTimeout(timer); timer = setTimeout(() => { if (peers.size) nudge?.send(1).catch(() => {}); }, 400); },
      pull: () => { for (const p of peers) pull(p); },
      async file(id) { for (const p of peers) { const b = await blob.request(id, { target: p, timeoutMs: 180000 }).catch(() => null); if (b?.byteLength) return b instanceof Uint8Array ? b : new Uint8Array(b); } return null; },
      state: () => ({ on: peers.size > 0, peers: peers.size, last }),
      async close() { shut = true; clearTimeout(timer); peers = new Set(); await room?.leave().catch(() => {}); },
    };
  }
  return { open, makeCode, cleanCode, showCode };
})();
if (typeof module !== "undefined") module.exports = Link;
