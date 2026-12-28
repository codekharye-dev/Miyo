// Görünməz sinxron pəncərəsi: bağlantını qurur, telefonda çəkilən faylları gətirir.
let link = null, fetching = false;
async function files() {
  if (fetching || !link) return; fetching = true;
  try { for (const id of await pc.lacks()) { const b = await link.file(id); if (b) await pc.put(id, b); } } finally { fetching = false; }
}
(async () => {
  const { code, urls } = await pc.start();
  link = Link.open({ join: Trystero.joinRoom, code, urls, me: pc, onState: pc.state, onTake: files });
  pc.onChanged(() => link.changed());
})();
