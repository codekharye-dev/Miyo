// Brauzer köməkçisi üçün qapı: yalnız bu kompüterdən və yalnız genişlənmələrdən qəbul edir.
const http = require("http");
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

function serve(getState, changed, onError) {
  const server = http.createServer((req, res) => {
    const origin = req.headers.origin || "";
    const reply = (code, body) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(body)); };
    if (req.headers.host !== `127.0.0.1:${PORT}` || !origin.startsWith("chrome-extension://") || req.method !== "POST") return reply(403, {});
    let body = "";
    req.setEncoding("utf8");
    req.on("data", (c) => { body += c; if (body.length > 2e6) req.destroy(); });
    req.on("end", () => {
      const state = getState();
      try {
        const data = JSON.parse(body || "{}");
        const first = !state.helperSeen;
        state.helperSeen = Date.now();
        if (req.url === "/hello") {
          if (first) changed();
          return reply(200, { plans: state.plans.filter((p) => !p.done).map(({ id, name }) => ({ id, name })) });
        }
        if (req.url === "/items") { const added = addTabs(state, data); changed(added); return reply(200, { added }); }
        if (req.url === "/quote") { const added = addQuote(state, data); changed(added); return reply(200, { added }); }
        if (req.url === "/tabs") { if (state.settings.history && Array.isArray(data.tabs)) snapshot(state, data); changed(); return reply(200, {}); }
        reply(404, {});
      } catch { reply(400, {}); }
    });
  });
  server.on("error", () => onError(PORT));
  server.listen(PORT, "127.0.0.1");
}
module.exports = { serve, snapshot };
