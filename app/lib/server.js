// Brauzer köməkçisi üçün qapı: yalnız bu kompüterdən və yalnız genişlənmələrdən qəbul edir.
const http = require("http");
const crypto = require("crypto");
const claude = require("./claude.js");
const { cleanLink, addTabs, addQuote, uid } = require("./model.js");
const PORT = 47615;

// Tabların son vəziyyəti saxlanılır. Brauzer yenidən açılanda və ya 3+ tab birdən itəndə köhnəsi tarixçəyə düşür.
function snapshot(state, { session, tabs }) {
  const next = tabs.map(cleanLink).filter((t) => t.url).slice(0, 300);
  const prev = state.live;
  if (prev?.tabs.length > 1 && (prev.session !== session || prev.tabs.length - next.length >= 3)) {
    state.sessions.unshift({ id: uid(), at: prev.at, tabs: prev.tabs });
    state.sessions.length = Math.min(state.sessions.length, 30);
  }
  state.live = { session: String(session).slice(0, 60), at: Date.now(), tabs: next };
}

const same = (a, b) => { const [x, y] = [a, b].map((v) => crypto.createHash("sha256").update(String(v)).digest()); return crypto.timingSafeEqual(x, y); };

function serve(getState, changed, onError, claudeKey, version = "") {
  const server = http.createServer((req, res) => {
    const origin = req.headers.origin || "";
    const reply = (code, body) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(body)); };
    if (req.method === "GET" && req.url === "/version" && !origin && req.headers.host === `127.0.0.1:${PORT}`) return reply(200, { version });
    // Claude qoşması açarla gəlir, saytlar isə həmişə Origin göndərir, ona görə bu qapıdan keçə bilmir.
    const key = claudeKey(), byClaude = req.url === "/claude" && !origin && !!key && same(req.headers.authorization, `Bearer ${key}`);
    if (req.headers.host !== `127.0.0.1:${PORT}` || req.method !== "POST" || !(byClaude || (req.url !== "/claude" && origin.startsWith("chrome-extension://")))) return reply(403, {});
    let body = "";
    req.setEncoding("utf8");
    req.on("data", (c) => { body += c; if (body.length > 2e6) req.destroy(); });
    req.on("end", () => {
      const state = getState();
      try {
        const data = JSON.parse(body || "{}");
        if (byClaude) {
          try { const r = claude.run(state, data.name, data.args); if (r.added || r.edited || r.event) changed(r.added ? 1 : 0, r); return reply(200, r.data); }
          catch (e) { return reply(422, { error: e.message }); }
        }
        const first = !state.helperSeen;
        state.helperSeen = Date.now();
        if (req.url === "/hello") {
          if (first) changed();
          return reply(200, { version, plans: state.plans.filter((p) => !p.done).map(({ id, name }) => ({ id, name })) });
        }
        if (req.url === "/items") { const added = addTabs(state, data); changed(added); return reply(200, { added }); }
        if (req.url === "/quote") { const added = addQuote(state, data); changed(added); return reply(200, { added }); }
        if (req.url === "/tabs") { if (state.settings.history && Array.isArray(data.tabs)) snapshot(state, data); changed(); return reply(200, { version }); }
        reply(404, {});
      } catch { reply(400, {}); }
    });
  });
  server.on("error", () => onError(PORT));
  server.listen(PORT, "127.0.0.1");
}
module.exports = { serve, snapshot };
