// Ümumi məntiq: həm app pəncərəsi, həm də əsas proses istifadə edir.
const TYPES = { inbox: "📥 Gələnlər", idea: "💡 İdeya", plan: "🗺️ Plan", watch: "🎬 Sonra baxılacaq", pinned: "📌 Daimi" };
const load = () => window.miyo.load();
const save = (items) => window.miyo.save(items);
const isWeb = (url) => /^https?:\/\//i.test(url || "");
const newItem = (data) => ({ id: globalThis.crypto.randomUUID(), url: "", title: "", note: "", type: "inbox", group: "", done: false, created: Date.now(), ...data });
// Eyni link ikinci dəfə saxlanılanda köhnə qeyd yenilənir.
function upsert(items, data) {
  const old = data.url && items.find((i) => i.url === data.url);
  if (!old) items.unshift(newItem(data));
  else Object.assign(old, { title: data.title || old.title, note: data.note || old.note, type: data.type || old.type, group: data.group || old.group, done: false });
}
if (typeof module !== "undefined") module.exports = { TYPES, isWeb, newItem, upsert };
