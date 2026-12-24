// Not metodlarının şəkilli izahı. Hər səhnə üç addımdan ibarətdir, Miyo pəncəsi ilə o anda vacib olan yeri göstərir.
const INK = "#2A2438", SOFT = "#A9A2BD", GO = "#5B5BD6", TEAL = "#2F7F73", ROSE = "#B3324E", KRAFT = "#C9955C", WASH = "#E4E1F5";
const T = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.z || 9.5}" font-weight="${o.b || 500}" fill="${o.c || INK}" text-anchor="${o.a || "start"}">${s}</text>`;
const L = (x, y, w, c = SOFT) => `<path d="M${x} ${y}h${w}" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;
const R = (x, y, w, h2, f, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h2}" rx="${o.r ?? 4}" fill="${f}"${o.s ? ` stroke="${o.s}" stroke-width="${o.w || 1.5}"${o.d ? ` stroke-dasharray="${o.d}"` : ""}` : ""}/>`;
const P = (d, c = INK, w = 2, extra = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const tick = (x, y) => R(x, y, 11, 11, GO, { r: 3 }) + P(`M${x + 2.8} ${y + 5.8}l2.2 2.4l3.6-4.6`, "#fff", 1.7);
const pic = (x, y, w, h2) => `${R(x, y, w, h2, "#CFE3E0", { r: 3 })}<circle cx="${x + w * 0.76}" cy="${y + h2 * 0.28}" r="${h2 * 0.11}" fill="${KRAFT}"/><path d="M${x + 2} ${y + h2 - 2}l${w * 0.3} ${-h2 * 0.5}l${w * 0.22} ${h2 * 0.3}l${w * 0.14} ${-h2 * 0.18}l${w * 0.28} ${h2 * 0.38}z" fill="${TEAL}"/>`;
const pill = (x, y, w, s, f, c = "#fff") => R(x, y, w, 19, f, { r: 9.5 }) + T(x + w / 2, y + 13, s, { a: "middle", c });
const star = (x, y, on) => `<circle cx="${x}" cy="${y}" r="3" fill="${on ? KRAFT : "#DAD6E6"}"/>`;

const SCENES = {
  free: [
    [[96, 52], T(30, 36, "Bu gün öyrəndim", { z: 12, b: 600 }) + L(30, 50, 118) + L(30, 60, 96)],
    [[62, 92], pic(30, 71, 62, 42)],
    [[140, 104], L(100, 76, 60) + L(100, 86, 48) + L(100, 96, 56) + L(30, 126, 110) + L(30, 136, 72)],
  ],
  list: [
    [[120, 44], ["Ssenarini yaz", "Səsi yaz", "Videonu paylaş"].map((s, n) => R(30, 28 + n * 26, 11, 11, "none", { r: 3, s: INK }) + T(49, 37 + n * 26, s, { z: 11 })).join("")],
    [[104, 60], tick(30, 28) + tick(30, 54)],
    [[112, 124], R(30, 118, 130, 7, "#DAD6E6", { r: 3.5 }) + R(30, 118, 87, 7, GO, { r: 3.5 }) + T(30, 110, "3-dən 2-si bitdi", { c: "#645D78" })],
  ],
  cornell: [
    [[150, 62], P("M74 22V108", SOFT, 1.5) + T(82, 34, "Dərsdə eşitdiklərin", { z: 8.5, c: "#645D78" }) + L(82, 46, 78) + L(82, 57, 62) + L(82, 74, 74) + L(82, 85, 52)],
    [[56, 92], R(24, 40, 45, 17, WASH, { r: 3 }) + T(28, 52, "API nədir?", { z: 8, c: GO, b: 600 }) + R(24, 69, 45, 17, WASH, { r: 3 }) + T(28, 81, "Niyə lazım?", { z: 8, c: GO, b: 600 })],
    [[136, 134], P("M24 108H172", SOFT, 1.5) + T(28, 122, "Xülasə", { z: 9, b: 600, c: ROSE }) + L(28, 131, 116, ROSE) + L(28, 139, 64, ROSE)],
  ],
  map: [
    [[114, 92], pill(68, 70, 58, "Səyahət", INK)],
    [[152, 52], P("M97 70C97 50 110 40 122 40M97 89C97 108 108 116 118 116M68 80C58 80 58 44 54 44", SOFT, 2) + pill(120, 31, 44, "Bilet", GO) + pill(116, 107, 44, "Otel", TEAL) + pill(26, 34, 46, "Yemək", ROSE)],
    [[156, 22], P("M40 53C32 66 36 84 36 92M56 53C56 72 58 100 58 108", ROSE, 1.5) + T(24, 103, "plov", { c: ROSE }) + T(46, 120, "çay evi", { c: ROSE }) + P("M142 31V25", GO, 1.5) + T(142, 23, "aprel", { a: "middle", c: GO, z: 8.5 })],
  ],
  steps: [
    [[88, 70], R(28, 24, 74, 50, "#F1EFF6", { s: SOFT }) + R(28, 24, 74, 9, SOFT, { r: 3 }) + L(35, 43, 34) + R(72, 56, 24, 11, GO, { r: 3 })],
    [[100, 66], P("M54 44L68 57M68 57l-1-8M68 57l-8 0", ROSE, 2.6) + `<circle cx="48" cy="38" r="8" fill="${ROSE}"/>` + T(48, 41.5, "1", { a: "middle", c: "#fff", b: 700 }) + R(69, 53, 30, 17, "none", { s: ROSE, w: 2, r: 4 })],
    [[152, 110], T(110, 38, "Mavi düyməni bas", { z: 7.2, b: 600 }) + L(110, 48, 54) + L(110, 57, 40) + R(28, 84, 74, 48, "#F1EFF6", { s: SOFT }) + pic(34, 90, 62, 36) + T(110, 98, "Şəkli yüklə", { z: 7.6, b: 600 }) + L(110, 108, 46)],
  ],
  sketch: [
    [[72, 60], P("M34 52q-3-20 4-22q24-3 34 0q5 14 2 24q-20 3-40-2", INK, 2.4) + P("M44 40h20M44 46h12", INK, 2) + P("M122 34q-2 22 1 38q14 3 24 0q3-20 0-39q-12-3-25 1M130 66h9", INK, 2.4)],
    [[62, 44], P("M40 43h30", "#E3C93C", 11, 'opacity=".5"')],
    [[104, 98], P("M80 44q18-8 34 4M114 48l-9-1M114 48l-4-8", ROSE, 2.6) + P("M40 104q14-14 24 0t24 0t24 0", TEAL, 2.4) + T(40, 128, "qutu telefona gedir", { z: 10, c: "#645D78" })],
  ],
  video: [
    [[88, 62], R(28, 24, 92, 54, "#3A3450", { r: 5 }) + `<circle cx="74" cy="51" r="12" fill="#FBFAFD"/><path d="M70 45l10 6l-10 6z" fill="${INK}"/>`],
    [[152, 92], R(28, 88, 28, 14, WASH) + T(42, 98.5, "2:14", { a: "middle", c: GO, b: 600, z: 9 }) + T(62, 98.5, "effekt belə qoyulur", { z: 9 }) + R(28, 107, 28, 14, WASH) + T(42, 117.5, "5:40", { a: "middle", c: GO, b: 600, z: 9 }) + T(62, 117.5, "səsi təmizləmək", { z: 9 })],
    [[44, 126], R(28, 72, 92, 4, "#6E6A80", { r: 2 }) + R(28, 72, 58, 4, KRAFT, { r: 2 }) + `<circle cx="86" cy="74" r="4.5" fill="${KRAFT}"/>` + P("M42 105C44 90 70 92 84 82M84 82l-7 1M84 82l-3 7", GO, 1.8)],
  ],
  voice: [
    [[72, 62], `<circle cx="50" cy="50" r="22" fill="${ROSE}"/>` + R(45, 37, 10, 18, "#fff", { r: 5 }) + P("M40 50a10 10 0 0 0 20 0M50 60v5", "#fff", 2.2)],
    [[156, 66], [8, 18, 30, 14, 24, 36, 20, 10, 26, 16, 8].map((v, n) => P(`M${84 + n * 8} ${50 - v / 2}v${v}`, GO, 3.6)).join("")],
    [[146, 116], T(30, 98, "0:42", { b: 600, c: GO }) + T(56, 98, "Yolda gələn fikir") + L(30, 112, 122) + L(30, 122, 90)],
  ],
  feynman: [
    [[108, 34], pill(28, 22, 78, "Bulud nədir?", INK)],
    [[152, 72], `<path d="M34 50h108q7 0 7 7v20q0 7-7 7H60l-11 10v-10H34q-7 0-7-7V57q0-7 7-7z" fill="${WASH}"/>` + T(35, 64, "Faylların başqasının", { z: 9 }) + T(35, 76, "kompüterində qalır, sən baxırsan", { z: 7.4 })],
    [[64, 138], R(28, 104, 70, 30, "none", { s: ROSE, d: "4 3" }) + T(34, 117, "Ora necə çatır?", { z: 8, c: ROSE, b: 600 }) + T(34, 128, "bunu yenidən oxu", { z: 7.4, c: ROSE }) + P("M101 119h9M110 119l-4-3M110 119l-4 3", SOFT, 2) + T(114, 116, "Sadə", { b: 600, c: TEAL }) + T(114, 128, "izah", { b: 600, c: TEAL })],
  ],
  five: [
    [[130, 58], R(28, 24, 64, 32, WASH) + T(35, 37, "Nə?", { z: 11, b: 600, c: GO }) + L(35, 47, 44) + R(100, 24, 64, 32, WASH) + T(107, 37, "Niyə?", { z: 11, b: 600, c: GO }) + L(107, 47, 40)],
    [[112, 98], R(28, 62, 40, 32, "#DCEBE8") + T(33, 75, "Kim?", { b: 600, c: TEAL }) + L(33, 85, 24, TEAL) + R(74, 62, 44, 32, "#DCEBE8") + T(79, 75, "Harada?", { b: 600, c: TEAL, z: 8.6 }) + L(79, 85, 28, TEAL) + R(124, 62, 40, 32, "#DCEBE8") + T(128, 75, "Nə vaxt?", { b: 600, c: TEAL, z: 7.8 }) + L(129, 85, 22, TEAL)],
    [[120, 132], R(28, 100, 136, 34, "#F3E2CD") + T(35, 114, "Necə?", { z: 11, b: 600, c: "#7C522C" }) + L(35, 125, 100, KRAFT)],
  ],
  matrix: [
    [[96, 104], P("M96 22V134M26 78H166", SOFT, 1.5) + T(30, 32, "İndi et", { b: 600, z: 8.4, c: ROSE }) + T(101, 32, "Vaxt ayır", { b: 600, z: 8.4, c: GO }) + T(30, 89, "Tez bitir", { b: 600, z: 8.4, c: "#7C522C" }) + T(101, 89, "Burax getsin", { b: 600, z: 8.4, c: "#645D78" })],
    [[161, 50], R(30, 39, 56, 14, "#F7DFE5") + T(34, 49, "imtahan sabah", { z: 7.6 }) + R(101, 39, 58, 14, WASH) + T(105, 49, "ingilis dili", { z: 7.6 }) + R(30, 96, 54, 14, "#F3E2CD") + T(34, 106, "zəngə cavab", { z: 7.6 }) + R(101, 96, 56, 14, "#EAE7F0") + T(105, 106, "sonsuz reels", { z: 7.6 })],
    [[152, 114], R(26, 22, 66, 52, "none", { s: ROSE, w: 2.4, r: 6 }) + P("M101 103h54", INK, 1.4)],
  ],
  compare: [
    [[164, 32], T(82, 34, "Kurs A", { b: 600, z: 10 }) + T(128, 34, "Kurs B", { b: 600, z: 10 }) + P("M26 42H168M76 24V120M122 24V120", SOFT, 1.3)],
    [[164, 62], ["Qiymət", "Vaxt", "Müəllim"].map((s, n) => T(28, 59 + n * 24, s, { c: "#645D78" })).join("") + [[4, 2], [2, 4], [5, 3]].map((r, n) => r.map((v, c) => [0, 1, 2, 3, 4].map((k) => star(84 + c * 46 + k * 8, 56 + n * 24, k < v)).join("")).join("")).join("")],
    [[108, 134], R(78, 112, 42, 19, GO, { r: 5 }) + T(99, 125, "11 bal", { a: "middle", c: "#fff", b: 700 }) + T(145, 125, "9 bal", { a: "middle", c: "#645D78" }) + R(77, 22, 44, 22, "none", { s: GO, w: 2 })],
  ],
};

const METHODS = [
  { id: "free", name: "Sərbəst", icon: "file-text", tag: "Yaz, şəkil yapışdır, davam et", when: "Fikir hələ dağınıqdırsa və sadəcə yazmaq istəyirsənsə.", steps: ["Başlıq qoy və ağlına gələni yaz.", "Ekran şəklini Ctrl+V ilə yazının arasına yapışdır.", "Şəklin altından yazmağa davam et. Üstündə ox və nömrə də çəkə bilərsən."] },
  { id: "steps", name: "Şəkilli izah", icon: "images", tag: "Hər addım bir şəkil və bir cümlə", when: "Bir şeyi necə etdiyini yadda saxlamaq və ya başqasına öyrətmək istəyəndə.", steps: ["Ekran şəklini çək və Ctrl+V bas.", "Üstündə ox, çərçivə və nömrə ilə vacib yeri göstər.", "Yanına bir cümlə yaz və növbəti addıma keç."] },
  { id: "cornell", name: "Cornell", icon: "columns-2", tag: "Dərs üçün: qeyd, sual, xülasə", when: "Dərsə və ya imtahana hazırlaşanda. Sonra suallarla özünü yoxlaya bilirsən.", steps: ["Dərs zamanı sağ tərəfə qısa qeydlər yaz.", "Dərsdən sonra sola hər qeydin cavab verdiyi sualı yaz.", "Aşağıda hamısını iki cümlə ilə yekunlaşdır. Sonra \"Özünü yoxla\" bas. Sualları AI da hazırlaya bilər."] },
  { id: "map", name: "Fikir xəritəsi", icon: "network", tag: "Bir fikirdən budaqlar çıxar", when: "Mövzunun hissələri çoxdursa və aralarındakı əlaqəni görmək lazımdırsa.", steps: ["Ortaya əsas fikri yaz.", "Enter ilə əsas budaqları əlavə et.", "Tab ilə budağın içinə keç və xırdala."] },
  { id: "video", name: "Video notu", icon: "video", tag: "Saniyəsi ilə qeyd, bir kliklə o yerə qayıt", when: "YouTube-dan öyrənəndə. Videonu təkrar axtarmağa ehtiyac qalmır.", steps: ["\"Videonu aç\" bas, saat videonla birlikdə işə düşür.", "Vacib yer gələndə yaz, vaxtı Miyo özü qoyur.", "Sonra vaxta kliklə, video düz o saniyədən açılsın."] },
  { id: "sketch", name: "Eskiz", icon: "pen-line", tag: "Sözlə olmur, çək", when: "Ekran quruluşu, sxem və ya loqo fikri olanda.", steps: ["Qələmlə kobud formasını çək.", "Markerlə vacib yeri rənglə.", "Ox və nömrələrlə nəyin hara getdiyini göstər."] },
  { id: "list", name: "Siyahı", icon: "list-checks", tag: "Yaz, işarələ, bitir", when: "Nə edəcəyin aydındırsa və heç nəyi unutmaq istəmirsənsə.", steps: ["Hər sətrə bir iş yaz, Enter ilə növbətisinə keç.", "Bitirdikcə işarələ.", "Nə qədər qaldığını zolaqdan gör."] },
  { id: "voice", name: "Səsli not", icon: "mic", tag: "Yazmağa vaxt yoxdur, danış", when: "Əlin doludursa və ya fikir yazmaqdan tez qaçırsa.", steps: ["Mikrofona bas.", "Fikrini de və dayandır.", "Səsə ad ver, istəsən altına qısa mətn yaz."] },
  { id: "feynman", name: "Feynman", icon: "graduation-cap", tag: "Uşağa izah edə bilirsənsə, bilirsən", when: "Mövzunu başa düşdüyünü düşünürsən, amma əmin deyilsən.", steps: ["Mövzunu bir cümlə ilə yaz.", "Termin işlətmədən, uşağa danışır kimi izah et.", "İlişdiyin yeri tap, onu yenidən oxu və izahı təmizlə."] },
  { id: "five", name: "6 sual", icon: "circle-question-mark", tag: "Mövzunu boşluqsuz topla", when: "Təqdimat, xəbər və ya layihə üçün məlumat yığanda.", steps: ["Nə baş verir və niyə vacibdir?", "Kimə aiddir, harada və nə vaxt?", "Necə işləyir? Boş qalan sual hələ bilmədiyin yerdir."] },
  { id: "matrix", name: "Vacib və təcili", icon: "grid-2x2", tag: "Nədən başlayacağını tap", when: "İş çoxdur və hamısı vacib görünür.", steps: ["Dörd xanaya bax: vacibdir, yoxsa sadəcə təcili?", "Hər işi öz xanasına yaz, sürüşdürüb yerini dəyiş.", "Birinci xanadan başla, sonuncunu rahatca burax."] },
  { id: "compare", name: "Müqayisə", icon: "scale", tag: "Bal ver, qərar aydın olsun", when: "İki kurs, iki telefon və ya iki AI alət arasında qalanda.", steps: ["Seçimləri yuxarıya yaz.", "Sənə vacib olanları sola yaz və hər birinə 1–5 bal ver.", "Miyo balları toplayır və qabaqda olanı göstərir."] },
];
const methodOf = (id) => METHODS.find((m) => m.id === id) || METHODS[0];

// step verilməsə, bütün səhnə birdən görünür.
function scene(id, step) {
  const layers = SCENES[id], last = step ?? 3;
  const [tx, ty] = layers[last - 1][0], body = layers.slice(0, last).map(([, s], n) => `<g${step && n < last - 1 ? ' opacity=".5"' : ""}>${s}</g>`).join("");
  const happy = last === 3 ? '<path d="M31 68q9-9 18 0M75 68q9-9 18 0" fill="none" stroke="#2A2438" stroke-width="4.5" stroke-linecap="round"/>' : '<circle cx="40" cy="66" r="10" fill="#2A2438"/><circle cx="84" cy="66" r="10" fill="#2A2438"/><circle cx="44" cy="62" r="3.6" fill="#fff"/><circle cx="88" cy="62" r="3.6" fill="#fff"/>';
  const t = document.createElement("template");
  t.innerHTML = `<svg class="scene" viewBox="0 0 240 160" aria-hidden="true">${R(18, 12, 158, 134, "#FBFAFD", { r: 6 })}${body}
<g transform="translate(174 74) scale(.5)"><path d="M8 118L6 8L42 33Q62 25 82 33L118 8L116 118Z" fill="#8E8A9E"/><path d="M15 23L34 37L17 49ZM109 23L90 37L107 49Z" fill="#C48FA6"/>${happy}<path d="M50 81q6 8 12 0q6 8 12 0" fill="none" stroke="#2A2438" stroke-width="4" stroke-linecap="round"/></g>
${step ? `<path d="M186 132Q${(186 + tx) / 2 + 8} ${Math.max(ty, 110) + 16} ${tx + 4} ${ty + 5}" fill="none" stroke="#6E6A80" stroke-width="9.6" stroke-linecap="round"/><path d="M186 132Q${(186 + tx) / 2 + 8} ${Math.max(ty, 110) + 16} ${tx + 4} ${ty + 5}" fill="none" stroke="#8E8A9E" stroke-width="7.6" stroke-linecap="round"/><circle cx="${tx + 3}" cy="${ty + 4}" r="6" fill="#F4F2F8" stroke="#6E6A80" stroke-width="1"/>` : ""}
<path d="M172 128h66v25q0 3-3 3h-60q-3 0-3-3z" fill="#C9955C"/><path d="M172 128h66v5h-66z" fill="#B57F48"/><path d="M172 128l-7 11h13l6-11zM238 128l2 9h-9l-6-9z" fill="#B57F48"/></svg>`;
  return t.content.firstChild;
}
