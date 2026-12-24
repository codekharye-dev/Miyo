// İnternetdən oxunan hər şey: səhifə başlıqları və GitHub.
const { safeStorage } = require("electron");
const fs = require("fs");
const path = require("path");
const { isWeb, videoId, text } = require("./model.js");
const { dir } = require("./data.js");

const get = (url, headers = {}, ms = 8000) => fetch(url, { headers: { "User-Agent": "Miyo", ...headers }, signal: AbortSignal.timeout(ms) });
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", apos: "'", nbsp: " " };
const decode = (s) => s.replace(/&(#x?[\da-f]+|\w+);/gi, (m, e) => {
  if (ENT[e]) return ENT[e];
  if (e[0] !== "#") return m;
  const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : +e.slice(1);
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m;
});

async function pageTitle(url) {
  if (!isWeb(url)) return "";
  try {
    if (videoId(url)) {
      const r = await get(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`);
      return r.ok ? text((await r.json()).title, 300) : "";
    }
    const r = await get(url);
    if (!r.ok || !/html/.test(r.headers.get("content-type") || "")) return "";
    let html = "";
    const dec = new TextDecoder();
    for await (const chunk of r.body) {
      html += dec.decode(chunk, { stream: true });
      if (html.length > 3e5 || /<\/title>/i.test(html)) break;
    }
    return decode(html.match(/<title[^>]*>([^<]*)/i)?.[1] || "").replace(/\s+/g, " ").trim().slice(0, 300);
  } catch { return ""; }
}

const tokenFile = () => path.join(dir(), "github.token");
const cacheFile = () => path.join(dir(), "github.json");
const hasToken = () => fs.existsSync(tokenFile());
function setToken(token) {
  fs.rmSync(cacheFile(), { force: true });
  if (!token) return fs.rmSync(tokenFile(), { force: true });
  // Açar yalnız əməliyyat sisteminin şifrələməsi ilə saxlanılır, açıq mətn kimi heç vaxt.
  if (!safeStorage.isEncryptionAvailable()) throw new Error("Bu kompüterdə təhlükəsiz saxlama yoxdur, açar yazılmadı.");
  fs.writeFileSync(tokenFile(), safeStorage.encryptString(token));
}
const readToken = () => { try { return safeStorage.decryptString(fs.readFileSync(tokenFile())); } catch { return ""; } };

async function github(user, force) {
  let cache = null;
  try { cache = JSON.parse(fs.readFileSync(cacheFile(), "utf8")); } catch {}
  if (cache && cache.asked !== user) cache = null;
  if (cache && !force && Date.now() - cache.at < 10 * 60e3) return cache;
  const token = readToken();
  const api = async (p) => {
    const r = await get(`https://api.github.com${p}`, { Accept: "application/vnd.github+json", ...(token && { Authorization: `Bearer ${token}` }) }, 12000);
    if (r.ok) return r.json();
    throw new Error(r.status === 404 ? `GitHub-da "${user}" adlı istifadəçi tapılmadı.`
      : r.status === 401 ? "GitHub açarı keçərsizdir. Ayarlardan yenisini yaz."
      : r.status === 403 || r.status === 429 ? "GitHub sorğu limiti doldu. Bir azdan yenilə." : `GitHub cavab vermədi (${r.status}).`);
  };
  try {
    const u = encodeURIComponent(user);
    const profile = await api(`/users/${u}`);
    // Açar başqa hesabındırsa, şəxsi repolar qarışmasın.
    const own = token && (await api("/user")).login.toLowerCase() === profile.login.toLowerCase();
    const [repos, events] = await Promise.all([
      api(own ? "/user/repos?affiliation=owner&sort=pushed&per_page=100" : `/users/${u}/repos?sort=pushed&per_page=100`),
      api(`/users/${u}/events${own ? "" : "/public"}?per_page=30`).catch(() => []),
    ]);
    const data = {
      asked: user, at: Date.now(),
      user: { login: profile.login, name: profile.name || profile.login, avatar: profile.avatar_url, bio: profile.bio || "", followers: profile.followers, url: profile.html_url },
      repos: repos.map((r) => ({ name: r.name, url: r.html_url, about: r.description || "", lang: r.language || "", stars: r.stargazers_count, forks: r.forks_count, issues: r.open_issues_count, private: r.private, pushed: r.pushed_at, home: isWeb(r.homepage) ? r.homepage : "" })),
      events: events.map((e) => ({ type: e.type, repo: e.repo.name, at: e.created_at, ref: e.payload?.ref_type || "", action: e.payload?.action || "" })),
    };
    fs.writeFileSync(cacheFile(), JSON.stringify(data));
    return data;
  } catch (e) {
    const msg = /tapılmadı|GitHub/.test(e.message) ? e.message : "İnternet yoxdur və ya GitHub açılmır.";
    return cache ? { ...cache, stale: msg } : { error: msg };
  }
}

// Mərkəzi Bankın rəsmi məzənnəsi: 1 vahid xarici valyuta neçə manatdır.
const parseRates = (xml) => {
  const rates = { AZN: 1 }, names = { AZN: "Azərbaycan manatı" };
  for (const [, code, inner] of xml.matchAll(/<Valute Code="([A-Z]{3})">([\s\S]*?)<\/Valute>/g)) {
    const pick = (tag) => inner.match(new RegExp(`<${tag}>([^<]*)`))?.[1].trim() || "";
    const value = parseFloat(pick("Value").replace(",", ".")), nominal = parseFloat(pick("Nominal")) || 1;
    if (value > 0) { rates[code] = value / nominal; names[code] = decode(pick("Name")).replace(/^\d+\s*/, ""); }
  }
  return Object.keys(rates).length > 5 ? { rates, names } : null;
};
async function rates() {
  const file = path.join(dir(), "rates.json"), two = (n) => String(n).padStart(2, "0"), d = new Date();
  const today = `${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()}`;
  let cache = null;
  try { cache = JSON.parse(fs.readFileSync(file, "utf8")); } catch {}
  if (cache?.asked === today && Date.now() - cache.at < 6 * 36e5) return cache;
  try {
    const r = await get(`https://www.cbar.az/currencies/${today}.xml`);
    const xml = r.ok ? await r.text() : "", found = parseRates(xml);
    if (!found) throw new Error("boş");
    const data = { asked: today, at: Date.now(), date: xml.match(/Date="([\d.]+)"/)?.[1] || today, ...found };
    fs.writeFileSync(file, JSON.stringify(data));
    return data;
  } catch { return cache ? { ...cache, stale: true } : { error: "Məzənnə yüklənmədi. İnterneti yoxla və yenidən cəhd et." }; }
}

module.exports = { rates, parseRates, pageTitle, github, setToken, hasToken };
