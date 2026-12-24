const isWeb = (url) => /^https?:\/\//i.test(url || "");
const slim = (t) => ({ url: t.url, title: t.title || "", icon: /^https:/.test(t.favIconUrl || "") ? t.favIconUrl : "" });
// Yalnız bu kompüterdəki Miyo appına göndərilir.
async function send(path, body = {}) {
  const r = await fetch(`http://127.0.0.1:47615${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}
