// Telefon versiyasını dist/mobile qovluğuna yığır. Məntiq kompüterdəki app ilə eyni fayllardan gəlir.
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto";
const out = "dist/mobile"; fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(`${out}/lib`, { recursive: true });
fs.cpSync("mobile", out, { recursive: true });
for (const f of ["show", "model", "calendar", "notes", "film", "merge", "link"]) fs.copyFileSync(`app/lib/${f}.js`, `${out}/lib/${f}.js`);
for (const [a, b] of [["app/ui/icons.js", "lib/icons.js"], ["app/ui/fonts.css", "fonts.css"], ["app/ui/miyo.svg", "miyo.svg"], ["app/ui/vendor/trystero.js", "vendor/trystero.js"], ["app/ui/vendor/trystero-LICENSE.txt", "vendor/trystero-LICENSE.txt"], ["LICENSE", "LICENSE.txt"]]) fs.copyFileSync(a, `${out}/${b}`);
fs.cpSync("app/ui/fonts", `${out}/fonts`, { recursive: true }); fs.writeFileSync(`${out}/.nojekyll`, "");
const version = JSON.parse(fs.readFileSync("app/package.json", "utf8")).version;
fs.writeFileSync(`${out}/app.js`, fs.readFileSync(`${out}/app.js`, "utf8").replace("__VERSION__", version));
const files = fs.readdirSync(out, { recursive: true }).map((f) => String(f).replaceAll(path.sep, "/")).filter((f) => fs.statSync(`${out}/${f}`).isFile() && !/^(sw\.js|\.nojekyll|android\.json|Miyo\.apk)$|txt$/.test(f)).sort();
const sum = crypto.createHash("sha256"); for (const f of files) sum.update(f).update(fs.readFileSync(`${out}/${f}`));
fs.writeFileSync(`${out}/sw.js`, fs.readFileSync(`${out}/sw.js`, "utf8").replace("__VERSION__", `miyo-${version}-${sum.digest("hex").slice(0, 10)}`).replace("/*__FILES__*/", ["./", ...files.filter((f) => f !== "index.html")].map((f) => JSON.stringify(f)).join(",")));
// Android APK-nın içindəki nüsxə
fs.rmSync("dist/android", { recursive: true, force: true }); fs.cpSync(out, "dist/android/www", { recursive: true }); fs.rmSync("dist/android/www/Miyo.apk", { force: true });
console.log(`${files.length} fayl, ${version}`);
