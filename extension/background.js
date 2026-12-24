importScripts("api.js");
// Açıq tabların siyahısını appa yazır ki, brauzer bağlananda itməsin. Gizli pəncərələr daxil deyil.
let timer;
async function report() {
  let { session } = await chrome.storage.session.get("session");
  if (!session) await chrome.storage.session.set({ session: (session = crypto.randomUUID()) });
  const tabs = (await chrome.tabs.query({})).filter((t) => isWeb(t.url) && !t.incognito).map(slim);
  await send("/tabs", { session, tabs }).catch(() => {});
}
const soon = () => { clearTimeout(timer); timer = setTimeout(report, 1500); };
chrome.tabs.onRemoved.addListener(soon);
chrome.tabs.onUpdated.addListener((_id, change) => { if (change.url || change.title) soon(); });
chrome.runtime.onStartup.addListener(soon);
chrome.runtime.onInstalled.addListener(soon);
