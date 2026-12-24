const $ = (id) => document.getElementById(id);
const API = "http://127.0.0.1:47615";
const TYPES = { inbox: "📥 Gələnlər", idea: "💡 İdeya", plan: "🗺️ Plan", watch: "🎬 Sonra baxılacaq", pinned: "📌 Daimi" };
const isWeb = (url) => /^https?:\/\//i.test(url || "");
let tab;

// App cavab verməsə xəta atılır və tab bağlanmır.
async function send(items) {
  const res = await fetch(API + "/items", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(items) });
  if (!res.ok) throw new Error(res.status);
}
const fail = () => ($("status").textContent = "Miyo appı açıq deyil. Onu açıb yenidən yoxla.");
const current = () => ({
  url: isWeb(tab.url) ? tab.url : "",
  title: $("title").value.trim() || tab.title,
  note: $("note").value.trim(),
  type: $("type").value,
  group: $("group").value.trim(),
});

async function closeTabs(ids) {
  const open = await chrome.tabs.query({ currentWindow: true });
  if (open.every((t) => ids.includes(t.id))) await chrome.tabs.create({});
  await chrome.tabs.remove(ids);
}

(async () => {
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  $("title").value = tab.title || "";
  $("type").append(...Object.entries(TYPES).map(([v, t]) => new Option(t, v)));
  $("note").focus();
  fetch(API + "/groups").then((r) => r.json()).then((g) => $("groups").append(...g.map((n) => new Option(n)))).catch(fail);

  $("form").onsubmit = async (e) => {
    e.preventDefault();
    try { await send([current()]); } catch { return fail(); }
    if (isWeb(tab.url)) await closeTabs([tab.id]);
    window.close();
  };
  $("keep").onclick = async () => { try { await send([current()]); $("status").textContent = "Saxlanıldı ✓"; } catch { fail(); } };
  $("all").onclick = async () => {
    const tabs = (await chrome.tabs.query({ currentWindow: true })).filter((t) => isWeb(t.url) && !t.pinned);
    if (!tabs.length) return ($("status").textContent = "Yığılacaq tab yoxdur.");
    if (!confirm(`${tabs.length} tab Gələnlərə yazılıb bağlanacaq. Davam edək?`)) return;
    try { await send([...tabs].reverse().map((t) => ({ url: t.url, title: t.title, type: "" }))); } catch { return fail(); }
    await closeTabs(tabs.map((t) => t.id));
  };
})();
