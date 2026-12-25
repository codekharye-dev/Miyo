// Ekrandakı Miyo. Sol klik: qutusunu uzadır. İki klik: app açılır. Sağ klik: menyu. Tutub çəkmək: yerini dəyişir.
const $ = (id) => document.getElementById(id), body = document.body, cat = $("cat");
let isOpen = false, wear = null, planId = "", pressed = null, dragged = false, clickTimer = null, mode = "sit";
// Gövdə başla eyni endədir, qutunu kəmər kimi geyinib. Baş 124x118-lik əsas şəkildəki kimidir, 30,34 qədər sürüşdürülüb.
const draw = (w) => `<svg viewBox="0 0 184 211" aria-hidden="true"><g class="all">
<path d="M150 168q26-4 22-34q-2-13 7-16" fill="none" stroke="#7D798E" stroke-width="13" stroke-linecap="round"/>
<g class="foot"><rect x="56" y="182" width="32" height="26" rx="12" fill="#7D798E"/></g><g class="foot b"><rect x="96" y="182" width="32" height="26" rx="12" fill="#7D798E"/></g>
<g class="cat"><g transform="translate(30 34)"><path d="M8 118 L6 8 L42 33 Q62 25 82 33 L118 8 L116 118 Q118 160 92 160 L32 160 Q6 160 8 118Z" fill="#8E8A9E"/><path d="M15 23 L34 37 L17 49Z M109 23 L90 37 L107 49Z" fill="#C48FA6"/><ellipse cx="62" cy="128" rx="34" ry="30" fill="#A5A1B4"/>
<g class="eyes" style="transform-origin:62px 66px"><circle cx="40" cy="66" r="10" fill="#2A2438"/><circle cx="84" cy="66" r="10" fill="#2A2438"/><g class="look"><circle cx="42" cy="64" r="3.6" fill="#fff"/><circle cx="86" cy="64" r="3.6" fill="#fff"/></g></g>
<g class="lids" fill="none" stroke="#2A2438" stroke-width="3.5" stroke-linecap="round"><path d="M31 66q9 7 18 0M75 66q9 7 18 0"/></g>
<path class="smile" d="M50 81q6 8 12 0q6 8 12 0" fill="none" stroke="#2A2438" stroke-width="3" stroke-linecap="round"/><ellipse class="wow" cx="62" cy="85" rx="5" ry="6" fill="#2A2438"/>
<path d="M4 74l18 3M4 86l18-2M120 74l-18 3M120 86l-18-2" stroke="#6E6A80" stroke-width="2" stroke-linecap="round"/>${w}</g></g>
<g class="boxed"><path d="M36 150h112v36q0 7-7 7H43q-7 0-7-7Z" fill="#C9955C"/><path d="M83 150h18v43H83Z" fill="#D9AC78"/><path d="M34 141h116v11H34Z" fill="#B37F48" class="rim"/><path d="M34 141l-15 17 9 5 13-15ZM150 141l15 17-9 5-13-15Z" fill="#B37F48"/>
<g class="inside"><path d="M36 152L48 126h88l12 26Z" fill="#B37F48"/><path d="M44 150l9-20h78l9 20Z" fill="#5E3E20"/><path d="M36 150h112v6H36Z" fill="#C9955C"/><path d="M48 126l-24-7-9 14 21 19ZM136 126l24-7 9 14-21 19Z" fill="#D9AC78"/></g>
<g class="paws" fill="#A5A1B4"><rect x="50" y="131" width="24" height="21" rx="10"/><rect x="110" y="131" width="24" height="21" rx="10"/></g>
<g class="reach"><path d="M38 128Q16 142 30 166M146 128Q168 142 154 166" fill="none" stroke="#8E8A9E" stroke-width="15" stroke-linecap="round"/><circle cx="33" cy="168" r="11" fill="#A5A1B4"/><circle cx="151" cy="168" r="11" fill="#A5A1B4"/></g></g></g></svg>`;
function pose() {
  cat.className = [isOpen ? "open" : "", mode, ["happy", "eat", "beat"].filter((c) => cat.classList.contains(c)).join(" ")].join(" ");
  document.querySelector(".zz")?.remove();
  if (mode === "sleep" && !isOpen) { const z = document.createElement("span"); z.className = "zz"; z.textContent = "z"; cat.append(z); }
}
pet.onLook((s) => {
  if (wear !== s.wear) { wear = s.wear; cat.innerHTML = draw(wearSvg(wear)); }
  body.classList.toggle("top", s.edge === "top"); mode = s.mode;
  const was = isOpen; isOpen = s.open; planId = s.planId;
  $("ask").hidden = !isOpen; if (isOpen) $("bubble").hidden = true;
  $("to").replaceChildren(new Option("Miyo özü seçsin", ""), ...s.plans.map((p) => new Option(p.name, p.id))); $("to").value = s.plans.some((p) => p.id === planId) ? planId : "";
  if (isOpen && !was) { $("q").textContent = "Qutuma nə qoyum?"; $("in").value = ""; setTimeout(() => $("in").focus(), 60); }
  if (!isOpen) body.style.setProperty("--shift", "0px");
  pose();
});
pet.onShift((n) => body.style.setProperty("--shift", `${n}px`));
pet.onMode((s) => { mode = s.mode; if (mode === "walk") { cat.style.setProperty("--ex", `${s.dir * 4}px`); cat.style.setProperty("--ey", "0px"); } pose(); });
pet.onSay((t) => { $("bubble").textContent = t; $("bubble").hidden = !t || isOpen; if (!t) body.style.setProperty("--shift", "0px"); });
pet.onLand(() => { cat.animate([{ transform: "scale(1.1,.86)" }, { transform: "scale(.97,1.04)" }, { transform: "none" }], { duration: 260 }); });
$("to").onchange = (e) => { planId = e.target.value; pet.plan(planId); $("in").focus(); };

function eat() {
  const p = document.createElement("i"); p.className = "drop"; cat.append(p); setTimeout(() => p.remove(), 560);
  cat.classList.add("happy"); setTimeout(() => cat.classList.add("eat"), 380); setTimeout(() => cat.classList.remove("eat"), 900); setTimeout(() => cat.classList.remove("happy"), 1900);
}
let busy = false;
async function keep(job) {
  if (busy) return;
  busy = true; $("q").textContent = "Qoyuram...";
  const r = await job.catch(() => ({ error: "Saxlamaq alınmadı." }));
  busy = false;
  if (r.error) { $("q").textContent = r.error; return; }
  eat(); $("q").textContent = r.message; $("in").value = "";
  clearTimeout(keep.t); keep.t = setTimeout(() => { if (isOpen && !$("in").value) pet.close(); }, 2600);
}
// Fayl, şəkil, link və mətn eyni yerdən keçir.
function take(data) {
  const files = [...(data?.files || [])];
  if (files.length) return keep(pet.keepFiles(files));
  const text = (data?.getData("text/uri-list") || "").split("\n").find((l) => /^https?:/i.test(l)) || data?.getData("text/plain") || "";
  if (text.trim()) return keep(pet.keepText(text));
  $("q").textContent = "Kopyalanmış heç nə yoxdur.";
}
addEventListener("paste", (e) => { e.preventDefault(); if (isOpen) take(e.clipboardData); });
$("ask").onsubmit = (e) => { e.preventDefault(); const v = $("in").value.trim(); if (v) keep(pet.keepText(v)); };
addEventListener("keydown", (e) => { if (e.key === "Escape") pet.close(); if (e.key === "Enter" && !isOpen) pet.toggle(); clearTimeout(keep.t); });

cat.addEventListener("pointerdown", (e) => { if (e.button !== 0) return; pressed = [e.screenX, e.screenY]; dragged = false; cat.setPointerCapture(e.pointerId); });
cat.addEventListener("pointermove", (e) => {
  if (!pressed) { const r = cat.getBoundingClientRect(), dx = e.clientX - r.left - 75, dy = e.clientY - r.top - 80, d = Math.hypot(dx, dy) || 1, k = Math.min(4.5, d / 14); cat.style.setProperty("--ex", `${(dx / d) * k}px`); cat.style.setProperty("--ey", `${(dy / d) * k}px`); return; }
  if (!dragged && Math.hypot(e.screenX - pressed[0], e.screenY - pressed[1]) > 6) { dragged = true; if (isOpen) pet.close(); pet.grab(...pressed); }
});
const release = () => { if (pressed && dragged) pet.drop(); else if (pressed) { clearTimeout(clickTimer); clickTimer = setTimeout(() => pet.toggle(), 230); } pressed = null; };
cat.addEventListener("pointerup", release);
cat.addEventListener("pointercancel", () => { if (dragged) pet.drop(); pressed = null; });
cat.addEventListener("dblclick", () => { clearTimeout(clickTimer); pet.show(); });
addEventListener("contextmenu", (e) => { e.preventDefault(); if (!/^(INPUT|SELECT)$/.test(e.target.tagName)) pet.menu(); });
// Fayl üstünə gətiriləndə qutunu özü açır.
addEventListener("dragover", (e) => { e.preventDefault(); body.classList.add("over"); if (!isOpen) pet.open(); });
addEventListener("dragleave", (e) => { if (!e.relatedTarget) body.classList.remove("over"); });
addEventListener("drop", (e) => { e.preventDefault(); body.classList.remove("over"); if (!isOpen) pet.open(); take(e.dataTransfer); });
// Dayananda prosessoru yormasın: göz qırpma və nəfəs daim yox, arabir oynayır.
setInterval(() => { cat.classList.add("beat"); setTimeout(() => cat.classList.remove("beat"), mode === "sleep" ? 2700 : 320); }, 4600);
pet.ready();
