// Telefon qapısı: eyni Wi-Fi-dakı telefon qutuya link, mətn, şəkil və fayl atır, bu günün işlərini görür.
// İstifadəçi açana qədər söndürülüdür. Hər sorğu QR kodun içindəki gizli açarla gəlir.
const http = require("http"), crypto = require("crypto"), os = require("os"), fs = require("fs"), path = require("path");
const PORT = 47616, MAX = 500 * 1024 * 1024;
const same = (a, b) => { const [x, y] = [a, b].map((v) => crypto.createHash("sha256").update(String(v)).digest()); return crypto.timingSafeEqual(x, y); };

// Virtual şəbəkələr (VPN, WSL, Hamachi) telefona görünmür, ona görə axıra keçir.
function addresses(nets = os.networkInterfaces()) {
  const home = (ip) => /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip), odd = /virtual|vethernet|vmware|vbox|wsl|docker|hamachi|radmin|tailscale|zerotier|vpn|tap|tun/i, wifi = /wi-?fi|wlan|wireless/i;
  return Object.entries(nets).flatMap(([name, list]) => (list || []).filter((a) => (a.family === "IPv4" || a.family === 4) && !a.internal && home(a.address)).map((a) => ({ ip: a.address, rank: (odd.test(name) ? 10 : 0) + (wifi.test(name) ? 0 : 1) })))
    .sort((a, b) => a.rank - b.rank).map((a) => a.ip);
}

const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/heic": "heic", "image/heif": "heic", "image/webp": "webp", "image/gif": "gif", "video/mp4": "mp4", "video/quicktime": "mov", "audio/mpeg": "mp3", "audio/x-m4a": "m4a", "audio/mp4": "m4a", "application/pdf": "pdf", "application/zip": "zip" };
const linkIn = (t) => (String(t).match(/https?:\/\/[^\s"'<>\x00-\x1f\\]+/g) || []).find((u) => !/apple\.com\/DTDs/i.test(u)) || "";
// iPhone qısayolu nə göndərsə, başa düşülür: forma, JSON, düz mətn və ya faylın özü.
async function shared(buf, type = "") {
  const kind = type.split(";")[0].trim().toLowerCase(), named = (name, k) => (/\.[a-z0-9]{2,5}$/i.test(name || "") ? name : `${name || "Telefondan"}.${EXT[k] || "bin"}`);
  const textual = (k, name) => /^text\/|json|xml|plist|x-www-form/.test(k) || /\.(webloc|url|txt|html?)$/i.test(name || "");
  if (kind === "multipart/form-data") {
    let form; try { form = await new Response(buf, { headers: { "Content-Type": type } }).formData(); } catch { return {}; }
    const vals = [...form.values()], words = vals.filter((v) => typeof v === "string" && v.trim()).join("\n"), files = vals.filter((v) => typeof v !== "string" && v.size);
    if (linkIn(words)) return { text: /^\s*https?:\S+\s*$/.test(words) ? words.trim() : words.trim() };
    const real = files.filter((f) => !textual(f.type || "", f.name));
    if (real.length) return { files: await Promise.all(real.map(async (f) => ({ name: named(f.name, f.type), bytes: new Uint8Array(await f.arrayBuffer()) }))) };
    if (words.trim()) return { text: words.trim() };
    for (const f of files) { const t = await f.text(); if (t.trim()) return { text: linkIn(t) || t.trim() }; }
    return {};
  }
  if (kind === "application/x-www-form-urlencoded") return { text: [...new URLSearchParams(buf.toString("utf8")).values()].join("\n").trim() };
  if (kind.includes("json")) { try { const j = JSON.parse(buf.toString("utf8")); return { text: String(typeof j === "string" ? j : j.text || j.url || "").trim() }; } catch { return {}; } }
  if (EXT[kind] || /^(image|video|audio)\//.test(kind)) return { files: [{ name: named("", kind), bytes: new Uint8Array(buf) }] };
  const t = buf.toString("utf8");
  if (/^bplist|<plist|^\[InternetShortcut\]/.test(t)) return { text: linkIn(t) };
  if (textual(kind) || (!kind && !t.includes("\ufffd"))) return { text: t.trim() };
  return { files: [{ name: named("", kind), bytes: new Uint8Array(buf) }] };
}

const SECURE = { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "Cache-Control": "no-store" };
const PAGE = { "/": ["phone/index.html", "text/html; charset=utf-8"], "/phone.js": ["phone/phone.js", "text/javascript; charset=utf-8"], "/phone.css": ["phone/phone.css", "text/css; charset=utf-8"], "/icons.js": ["ui/icons.js", "text/javascript; charset=utf-8"], "/fonts.css": ["ui/fonts.css", "text/css; charset=utf-8"], "/miyo.svg": ["ui/miyo.svg", "image/svg+xml"], "/icon.png": ["icons/128.png", "image/png"] };

function createPhone({ root, keyFile, api, onError }) {
  let server = null, key = "", fails = new Map();
  const on = () => !!server;
  const file = (id) => api.file(id);
  function body(req, limit) {
    return new Promise((done, no) => { const parts = []; let n = 0; req.on("data", (c) => { n += c.length; if (n > limit) { no(Object.assign(new Error("big"), { code: 413 })); req.destroy(); } else parts.push(c); }); req.on("end", () => done(Buffer.concat(parts))); req.on("error", no); req.on("aborted", () => no(new Error("aborted"))); });
  }
  async function handle(req, res) {
    const url = new URL(req.url, "http://miyo"), from = req.socket.remoteAddress || "", p = url.pathname;
    const send = (code, data, type = "application/json; charset=utf-8", more = {}) => { res.writeHead(code, { ...SECURE, "Content-Type": type, ...more }); res.end(typeof data === "string" || Buffer.isBuffer(data) ? data : JSON.stringify(data)); };
    if (req.method === "GET" && p === "/ping") return send(200, { miyo: 1 }, undefined, { "Access-Control-Allow-Origin": "*" });
    if (req.method === "GET" && (PAGE[p] || /^\/fonts\/[\w-]+\.woff2$/.test(p))) {
      const [name, type] = PAGE[p] || [`ui${p}`, "font/woff2"];
      try { return send(200, fs.readFileSync(path.join(root, name)), type, { "Content-Security-Policy": "default-src 'self'; img-src 'self' https: data: blob:; connect-src 'self' http:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'" }); } catch { return send(404, {}); }
    }
    // Səhv açar bir dəqiqədə 20 dəfədən çox yoxlana bilməz.
    const bad = fails.get(from), now = Date.now();
    if (bad && now - bad.at < 60e3 && bad.n >= 20) return send(429, { error: "Bir dəqiqə gözlə." });
    const quick = p.match(/^\/at\/([\w-]+)$/), given = quick ? quick[1] : req.headers["x-miyo"] || (req.method === "GET" && p.startsWith("/api/file/") ? url.searchParams.get("k") : "");
    if (!given || !same(given, key)) { fails.set(from, bad && now - bad.at < 60e3 ? { n: bad.n + 1, at: bad.at } : { n: 1, at: now }); return send(403, { error: "Bağlantı köhnəlib. Kompüterdəki QR kodu yenidən oxut." }); }
    if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) return send(403, {});
    if (quick) {
      if (req.method !== "POST") return send(405, "POST lazımdır.", "text/plain; charset=utf-8");
      const got = await shared(await body(req, 100 * 1024 * 1024), req.headers["content-type"]), r = got.text || got.files ? await api.keep(got, "") : { error: "Göndərilən boşdur." };
      return send(r.error ? 422 : 200, r.error || r.message, "text/plain; charset=utf-8");
    }
    if (req.method === "GET" && p === "/api/state") return send(200, api.state());
    if (req.method === "GET" && p.startsWith("/api/file/")) {
      const f = file(p.slice(10)); if (!f) return send(404, { error: "Fayl tapılmadı." });
      res.writeHead(200, { ...SECURE, "Content-Type": "application/octet-stream", "Content-Length": fs.statSync(f).size, "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(path.basename(f))}` });
      return fs.createReadStream(f).on("error", () => res.destroy()).pipe(res);
    }
    if (req.method !== "POST") return send(404, {});
    if (p === "/api/file") {
      const tmp = path.join(os.tmpdir(), `miyo-${crypto.randomUUID()}`), out = fs.createWriteStream(tmp);
      try {
        await new Promise((done, no) => { let n = 0; req.on("data", (c) => { n += c.length; if (n > MAX) { no(Object.assign(new Error("big"), { code: 413 })); req.destroy(); } }); req.on("aborted", () => no(new Error("aborted"))); req.on("error", no); out.on("error", no); out.on("finish", done); req.pipe(out); });
        const r = await api.keep({ files: [{ path: tmp, name: url.searchParams.get("name") || "Telefondan" }] }, url.searchParams.get("plan") || "");
        return send(r.error ? 422 : 200, r);
      } finally { out.destroy(); fs.rm(tmp, { force: true }, () => {}); }
    }
    const data = JSON.parse((await body(req, 2e6)).toString("utf8") || "{}");
    if (p === "/api/text") { const r = await api.keep({ text: String(data.text || "") }, String(data.plan || "")); return send(r.error ? 422 : 200, r); }
    if (p === "/api/do") { const ok = await api.act(String(data.cmd || ""), data.arg); return send(ok === false ? 400 : 200, api.state()); }
    send(404, {});
  }
  const make = () => { key = crypto.randomBytes(18).toString("base64url"); fs.writeFileSync(keyFile(), key, { mode: 0o600 }); };
  function start() {
    if (server) return Promise.resolve("");
    try { key = fs.readFileSync(keyFile(), "utf8").trim(); } catch {}
    if (!/^[\w-]{20,}$/.test(key)) make();
    return new Promise((done) => {
      const s = http.createServer((req, res) => handle(req, res).catch((e) => { if (e?.code !== 413 && e?.message !== "aborted") onError?.(e); if (!res.headersSent && !res.destroyed) { res.writeHead(e?.code === 413 ? 413 : 400, { "Content-Type": "application/json; charset=utf-8" }); res.end(JSON.stringify({ error: e?.code === 413 ? "Fayl çox böyükdür." : "Alınmadı." })); } }));
      s.requestTimeout = 15 * 60e3;
      s.once("error", (e) => { server = null; done(e.code === "EADDRINUSE" ? "Telefon qapısı məşğuldur. Miyo-nu bağlayıb yenidən aç." : "Telefon qapısı açılmadı."); });
      s.listen(PORT, "0.0.0.0", () => { server = s; done(""); });
    });
  }
  function stop() { if (server) { server.close(); server.closeAllConnections?.(); server = null; } fs.rmSync(keyFile(), { force: true }); key = ""; }
  // Yeni açar: köhnə telefonların hamısı ayrılır.
  const renew = () => { make(); fails.clear(); };
  const info = () => ({ on: on(), ips: addresses(), port: PORT, key: server ? key : "", host: os.hostname().toLowerCase() });
  return { start, stop, renew, info, on, wanted: () => fs.existsSync(keyFile()) };
}
module.exports = { createPhone, addresses, shared };
