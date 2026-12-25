const $ = (id) => document.getElementById(id);
let tabs = [], dest = "inbox";
const picked = new Set();
const say = (t) => ($("status").textContent = t);

function draw() {
  $("count").textContent = tabs.length ? `${picked.size}/${tabs.length} tab seçilib` : "Saxlanılacaq tab yoxdur";
  $("all").textContent = picked.size === tabs.length ? "Heç birini" : "Hamısını seç";
  $("tabs").replaceChildren(...tabs.map((t) => {
    const row = document.createElement("label"), box = document.createElement("input"), name = document.createElement("span");
    box.type = "checkbox"; box.checked = picked.has(t.id);
    box.onchange = () => { box.checked ? picked.add(t.id) : picked.delete(t.id); draw(); };
    name.textContent = t.title || t.url; name.title = t.url;
    row.append(box);
    if (slim(t).icon) { const i = new Image(); i.src = slim(t).icon; i.onerror = () => i.remove(); row.append(i); }
    row.append(name);
    return row;
  }));
}
function drawDest() {
  $("dest").replaceChildren(...[["inbox", "Gələnlər"], ["idea", "İdeya"], ["plan", "Qovluq"], ["video", "Video"], ["pin", "Daimi"]].map(([v, n]) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = n; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", dest === v);
    b.onclick = () => { dest = v; drawDest(); };
    return b;
  }));
  $("plan").hidden = dest !== "plan";
  $("name").hidden = dest !== "plan" || $("plan").value !== "";
}
function setPlans(plans, keep) {
  $("plan").replaceChildren(...plans.map((p) => new Option(p.name, p.id)), new Option("+ Yeni qovluq", ""));
  if (keep) $("plan").value = keep;
  drawDest();
}

async function save(close) {
  const chosen = tabs.filter((t) => picked.has(t.id));
  if (!chosen.length) return say("Əvvəlcə tab seç.");
  const newPlan = dest === "plan" && !$("plan").value ? $("name").value.trim() : "";
  if (dest === "plan" && !$("plan").value && !newPlan) { $("name").focus(); return say("Qovluğun adını yaz."); }
  try {
    // App cavab verməsə, heç bir tab bağlanmır.
    await send("/items", { items: chosen.map(slim), note: $("note").value, dest: dest === "plan" ? { planId: $("plan").value, newPlan } : { type: dest } });
  } catch { return say("Miyo açıq deyil. Appı açıb yenidən yoxla, tabların yerindədir."); }
  const { plans } = await send("/hello").catch(() => ({ plans: [] }));
  setPlans(plans, newPlan ? plans.find((p) => p.name === newPlan)?.id : $("plan").value);
  if (close) {
    const ids = chosen.map((t) => t.id);
    // Pəncərədə başqa tab qalmasa, boş tab açılır ki, brauzer bağlanmasın.
    if ((await chrome.tabs.query({ currentWindow: true })).every((t) => ids.includes(t.id))) await chrome.tabs.create({ active: false });
    await chrome.tabs.remove(ids);
    tabs = tabs.filter((t) => !picked.has(t.id));
  }
  picked.clear(); $("note").value = ""; $("name").value = "";
  draw();
  say(`${chosen.length} tab saxlanıldı.${tabs.length ? " Qalanlardan da seçə bilərsən." : ""}`);
}

(async () => {
  tabs = (await chrome.tabs.query({ currentWindow: true })).filter((t) => isWeb(t.url));
  const active = tabs.find((t) => t.active);
  if (active) { picked.add(active.id); if (/youtube\.com\/(watch|shorts)|youtu\.be\//.test(active.url)) dest = "video"; }
  draw(); drawDest();
  $("all").onclick = () => { if (picked.size === tabs.length) picked.clear(); else tabs.forEach((t) => picked.add(t.id)); draw(); };
  $("plan").onchange = drawDest;
  $("keep").onclick = () => save(false);
  $("form").onsubmit = (e) => { e.preventDefault(); save(true); };
  try { setPlans((await send("/hello")).plans); } catch { say("Miyo açıq deyil. Saxlamaq üçün appı aç."); }
  $("note").focus();
})();
