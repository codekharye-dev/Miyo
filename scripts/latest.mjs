// latest.json: Miyo yeni versiyanı buradan öyrənir. GitHub API-sindən fərqli olaraq adi fayldır, sorğu limiti yoxdur.
// İşlətmək: node scripts/latest.mjs <çıxış> <paket.zip>...
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto";
const [out, ...zips] = process.argv.slice(2), log = JSON.parse(fs.readFileSync("app/changelog.json", "utf8"));
fs.writeFileSync(out, JSON.stringify(log.map((r, n) => ({
  tag_name: `v${r.version}`, body: r.items.map((x) => `- ${x}`).join("\n"),
  assets: n ? [] : zips.map((f) => { const b = fs.readFileSync(f), name = path.basename(f); return { name, size: b.length, digest: `sha256:${crypto.createHash("sha256").update(b).digest("hex")}`, browser_download_url: `https://github.com/codekharye-dev/Miyo/releases/download/v${r.version}/${name}` }; }),
}))));
