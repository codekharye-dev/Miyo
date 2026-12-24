// AI ilə imtahan hazırlığı. Açar və ödəniş yoxdur: sorğu ya istifadəçinin öz AI söhbətinə, ya da kompüterindəki modelə gedir.
const CHATS = [["claude", "Claude", "https://claude.ai/new"], ["chatgpt", "ChatGPT", "https://chatgpt.com/"], ["gemini", "Gemini", "https://gemini.google.com/app"]];
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), (n) => n.toString(16).padStart(2, "0")).join("");

// Sorğunu göndərir, cavab oxunanda done(cavab) çağırır.
async function askAI(title, kind, data, done) {
  const local = data.file ? [] : await native.aiModels();
  // Əvvəlki pəncərənin "close" hadisəsi yenisini bağlanmış saymasın.
  if ($("modal").open) await new Promise((r) => { $("modal").addEventListener("close", r, { once: true }); $("modal").close(); });
  const code = newCode(), prompt = promptFor(kind, code, data), box = h("div", { style: "display:grid;gap:14px" });
  let open = true, waiting = false;
  const saved = state.settings.ai || "claude";
  let to = local.includes(saved.replace(/^local:/, "")) && saved.startsWith("local:") ? saved : CHATS.some(([id]) => id === saved) ? saved : "claude";
  const finish = (r) => { if (!open) return; $("modal").close(); done(r); hop(); };
  const problem = h("p.warn", { role: "alert", hidden: true });
  const fail = (t) => { problem.textContent = t; problem.hidden = false; };
  // Cavab kopyalananda özü tutulur. Kod uyğun gəlməyən mətnə toxunulmur.
  async function wait() {
    if (waiting) return;
    waiting = true;
    for (let skip = prompt; open;) {
      const text = await native.aiWait(code, skip);
      if (!open || !text) break;
      const r = readAnswer(kind, text, code);
      if (r) return finish(r);
      skip = text;
      fail("Cavab yarımçıq kopyalandı. AI yazıb bitirəndən sonra kod blokunun öz \"Copy\" düyməsini bas.");
    }
    waiting = false;
  }
  function draw() {
    const chat = CHATS.find(([id]) => id === to);
    const start = async () => {
      state.settings.ai = to; persist();
      problem.hidden = true;
      if (chat) { await native.clipCopy(prompt); native.open([chat[2]]); wait(); return steps(chat); }
      box.replaceChildren(h("div.row", {}, h("img.think", { src: "miyo.svg", alt: "", width: 54 }), h("p", { role: "status" }, "Model kompüterində düşünür. Kompüterdən asılı olaraq bir neçə dəqiqə çəkə bilər.")), problem, h("div.row", { style: "justify-content:flex-end" }, btn("Dayandır", "x", () => native.aiStop().then(draw))));
      const r = await native.aiRun(to.slice(6), prompt, schemaFor(kind));
      if (!open || r.stopped) return;
      const answer = readAnswer(kind, r.text);
      if (answer) return finish(answer);
      draw();
      fail(r.error ? `Model cavab vermədi: ${r.error}` : "Model bu işi bacarmadı. Daha böyük model və ya AI söhbəti ilə yoxla.");
    };
    box.replaceChildren(h("div.seg", { role: "group", "aria-label": "AI seç" }, [...CHATS.map(([id, n]) => [id, n]), ...local.map((m) => [`local:${m}`, m])].map(([id, n]) => h("button", { type: "button", "aria-pressed": String(to === id), onclick: () => { to = id; draw(); } }, n))),
      h("p.soft", {}, chat ? `${data.file ? "Mühazirə faylını" : "Sorğunu"} ${chat[1]} söhbətinə özün göndərirsən, öz hesabınla. Ayrıca açar və ödəniş lazım deyil.` : "Heç nə internetə çıxmır. Kiçik modellər Azərbaycan dilində səhv edə bilər."),
      problem, h("div.row", { style: "justify-content:flex-end" }, btn("Ləğv et", null, () => $("modal").close()), btn(chat ? `${chat[1]} aç` : "Başla", chat ? "external-link" : "arrow-right", start, "go")));
    box.querySelector(".go").focus();
  }
  function steps(chat) {
    const by = h("textarea", { placeholder: "Özü tutmasa, cavabı bura yapışdır", "aria-label": "AI cavabı", oninput: (e) => { if (!e.target.value.trim()) return; const r = readAnswer(kind, e.target.value, code); if (r) finish(r); else fail("Burada bu sorğunun cavabı görünmür. AI-ın bütün cavabını kopyala."); } });
    box.replaceChildren(h("ol.send", {}, [`Sorğu artıq kopyalanıb. ${chat[1]} söhbətində Ctrl+V bas${data.file ? ", mühazirə faylını da ora at" : ""} və göndər.`, "Cavab bitəndə kod blokunun \"Copy\" düyməsini bas.", "Bura qayıtmağa ehtiyac yoxdur, Miyo cavabı özü götürür."].map((t, n) => h("li", {}, h("b", {}, n + 1), t))),
      h("div.row", {}, h("img.think", { src: "miyo.svg", alt: "", width: 54 }), h("p.soft", { role: "status" }, "Miyo cavabı gözləyir")), problem, by,
      h("div.row.wrap", { style: "justify-content:flex-end" }, btn("Başqa AI", "chevron-left", draw), btn("Sorğunu yenidən kopyala", "copy", () => { native.clipCopy(prompt); toast("Sorğu kopyalandı"); }), btn("Ləğv et", null, () => $("modal").close())));
  }
  modal("", h("div", { style: "display:grid;gap:14px" }, h("h1", {}, title), box));
  $("modal").addEventListener("close", () => { open = false; native.aiStop(); }, { once: true });
  draw();
}

// AI cavabı gələnədək not dəyişə bilər, ona görə hər dəfə təzəsi tapılır.
function applyAI(id, message, fn) {
  const i = byId(id);
  if (!i) return;
  change(message, () => { i.body = fix("cornell", i.body); fn(i.body); i.edited = Date.now(); });
}
const isBlank = (r) => !r.q.trim() && !r.a.trim();
function makeCards(id, source = "") {
  const text = h("textarea", { value: source, placeholder: "Mühazirənin mətnini yapışdır və ya yalnız mövzunu yaz. Məsələn: Python-da siyahılar", "aria-label": "Mühazirə və ya mövzu", style: "min-height:170px;max-height:44vh", maxlength: "60000" });
  const file = h("input", { type: "checkbox" });
  let count = 10;
  const pick = h("div.seg", { role: "group", "aria-label": "Sual sayı" }, [5, 10, 20].map((n) => h("button", { type: "button", "aria-pressed": String(n === count), onclick: (e) => { count = n; for (const x of pick.children) x.setAttribute("aria-pressed", String(x === e.currentTarget)); } }, `${n} sual`)));
  modal("", h("form", { style: "display:grid;gap:14px", onsubmit: (e) => {
    e.preventDefault();
    if (!text.value.trim() && !file.checked) return text.focus();
    askAI("Sual-cavab hazırla", "cards", { source: text.value.trim(), file: file.checked, count }, (r) => applyAI(id, `${r.rows.length} sual hazırdır. AI səhv edə bilər, bir dəfə oxu.`, (b) => { b.rows = [...b.rows.filter((x) => !isBlank(x)), ...r.rows]; if (!b.sum.trim()) b.sum = r.sum; }));
  } }, h("h1", {}, "Nədən imtahan verirsən?"), text, h("label.row", {}, file, "Mühazirə fayldadır (PDF, Word), söhbətə özüm atacağam"), pick,
    h("div.row", { style: "justify-content:flex-end" }, btn("Ləğv et", null, () => $("modal").close()), h("button.btn.go", {}, "Davam et"))));
  text.focus();
}
const halves = (b) => b.rows.filter((r) => !r.q.trim() !== !r.a.trim());
function fillCards(id, b) {
  const list = halves(b);
  askAI("Boşları doldur", "fill", { rows: list.map((r, k) => ({ q: r.q, a: r.a, n: k + 1 })) }, (res) => {
    const ready = res.rows.filter((x) => list[x.n - 1] && (list[x.n - 1].q.trim() ? x.a : x.q));
    if (!ready.length) return toast("AI boşları doldura bilmədi. Yenidən yoxla.");
    applyAI(id, `${ready.length} boş yer dolduruldu. AI səhv edə bilər, bir dəfə oxu.`, () => { for (const x of ready) { const r = list[x.n - 1]; if (!r.q.trim()) r.q = x.q; else if (!r.a.trim()) r.a = x.a; } });
  });
}

// ---- Özünü yoxla
const MARKS = ["Bilmədim", "Yarımçıq", "Bildim"], VERDICT = ["Səhv", "Yarımçıq", "Doğru"];
let quizOnly = null, quizShown = new Set();
const resetQuiz = () => { quizOnly = null; quizShown = new Set(); };
const clearTry = (r) => { delete r.mine; delete r.mark; delete r.say; quizShown.delete(r); };
function quizPage(b, saved, redraw, i) {
  const rows = b.rows.filter((r) => r.q.trim() && (!quizOnly || quizOnly.has(r))), marked = rows.filter((r) => r.mark >= 0), right = rows.filter((r) => r.mark === 2).length, weak = rows.filter((r) => r.mark < 2);
  const back = btn("Yazmağa qayıt", "pen-line", () => { quiz = false; resetQuiz(); redraw(); });
  if (!rows.length) return [h("div.empty", {}, h("strong", {}, "Hələ sual yoxdur"), "Sol tərəfə sual yaz və ya AI ilə hazırla.", h("div.row", { style: "justify-content:center;margin-top:12px" }, back))];
  const check = () => {
    const list = rows.map((r, n) => ({ q: r.q, a: r.a, mine: (r.mine || "").trim(), n: n + 1 })), answered = list.filter((r) => r.mine);
    if (!answered.length) { toast("Əvvəl ən azı bir suala cavab yaz"); return ed.querySelector("[data-m]")?.focus(); }
    askAI(`${answered.length} cavabı yoxla`, "grade", { rows: answered }, (res) => {
      for (const x of res.rows) { const r = rows[x.n - 1]; if (!r || !answered.some((y) => y.n === x.n)) continue; r.mark = x.mark; r.say = x.say; if (!r.a.trim()) r.a = x.a; quizShown.add(r); }
      for (const r of rows) if (!(r.mine || "").trim()) { r.mark = 0; r.say = "Cavab yazılmayıb."; quizShown.add(r); }
      saved(); redraw();
    });
  };
  const ed = $("ed") || document;
  const again = (list, only) => { quizOnly = only ? new Set(list) : null; for (const r of list) clearTry(r); saved(); redraw("[data-m='0']"); };
  return [h("div.row.wrap", { style: "margin-bottom:12px" }, h("p.grow", { role: "status" }, marked.length ? h("strong", {}, `Doğru: ${right} / ${rows.length}`) : h("span.soft", {}, "Əvvəl özün cavab yaz, sonra yoxla.")),
      weak.length > 0 && marked.length === rows.length && btn(`Zəifləri təkrar et (${weak.length})`, "refresh-cw", () => again(weak, true)), marked.length > 0 && btn("Hamısını yenidən", "undo-2", () => again(b.rows.filter((r) => r.q.trim()), false)), back),
    h("div.cornell.quiz", {}, rows.map((r, n) => h("div.pair", { class: r.mark >= 0 ? `m${r.mark}` : "" }, h("p.q", {}, r.q),
      h("div", {}, area(r, "mine", saved, { placeholder: "Cavabını yaz", "aria-label": `Cavabın: ${r.q}`, "data-m": String(n) }),
        quizShown.has(r) ? h("div.shown", {}, r.say && h("p", {}, h("b", {}, `${VERDICT[r.mark]}. `), r.say), h("p", {}, h("span.soft", {}, "Düzgün cavab: "), r.a || "qeyd yoxdur"),
          !r.say && h("div.seg", { role: "group", "aria-label": "Özünü qiymətləndir" }, MARKS.map((t, m) => h("button", { type: "button", "aria-pressed": String(r.mark === m), onclick: () => { r.mark = m; saved(); redraw(); } }, t))))
        : h("button.hide", { type: "button", onclick: () => { quizShown.add(r); redraw(); } }, "Cavabı göstər"))))),
    h("div.row.foot", { style: "justify-content:flex-end" }, btn("AI yoxlasın", "graduation-cap", check, "go"))];
}
