importScripts("api.js");
// Açıq tabların siyahısını appa yazır ki, brauzer bağlananda itməsin. Gizli pəncərələr daxil deyil.
let timer;
async function report() {
  let { session } = await chrome.storage.session.get("session");
  if (!session) await chrome.storage.session.set({ session: (session = crypto.randomUUID()) });
  const tabs = (await chrome.tabs.query({})).filter((t) => isWeb(t.url) && !t.incognito).map(slim);
  const app = await send("/tabs", { session, tabs }).catch(() => null);
  // Miyo yenilənəndə köməkçinin faylları da dəyişir. Hər versiya üçün bir dəfə yenidən yüklənir.
  const mine = chrome.runtime.getManifest().version, { tried } = await chrome.storage.local.get("tried");
  if (app?.version && app.version !== mine && tried !== app.version) { await chrome.storage.local.set({ tried: app.version }); chrome.runtime.reload(); }
}
const soon = () => { clearTimeout(timer); timer = setTimeout(report, 1500); };
chrome.tabs.onRemoved.addListener(soon);
chrome.tabs.onUpdated.addListener((_id, change) => { if (change.url || change.title) soon(); });
chrome.runtime.onStartup.addListener(soon);
chrome.runtime.onInstalled.addListener(soon);

// Sağ klik: seçilmiş mətn mənbə linki ilə birlikdə nota, link isə qutuya düşür.
chrome.runtime.onInstalled.addListener(() => chrome.contextMenus.removeAll(() => {
  chrome.contextMenus.create({ id: "quote", title: "Seçdiyimi Miyo-ya not et", contexts: ["selection"] });
  chrome.contextMenus.create({ id: "link", title: "Linki Miyo-nun qutusuna at", contexts: ["link"] });
}));
async function flash(text, color) {
  await chrome.action.setBadgeBackgroundColor({ color });
  await chrome.action.setBadgeText({ text });
  setTimeout(() => chrome.action.setBadgeText({ text: "" }), 2500);
}
async function fromMenu(info, tab) {
  try {
    if (info.menuItemId === "quote") await send("/quote", { ...slim(tab), quote: info.selectionText });
    else await send("/items", { items: [{ url: info.linkUrl, title: info.selectionText || "", icon: "" }], dest: { type: "inbox" } });
    await flash("✓", "#2F7F73");
  } catch { await flash("!", "#B3324E"); }
}
chrome.contextMenus.onClicked.addListener(fromMenu);
