native.onState((next, added) => {
  state = next;
  if (typing()) return drawBulk();
  render();
  if (added) { hop(); toast(`${added} tab qutuya düşdü`); }
});
native.onQuickAdd((url) => { if ($("modal").open) $("modal").close(); go("home"); $("capture").value = url; $("capture").focus(); });
native.onShowItem((id) => { if (byId(id)) openItem(id); });

addEventListener("keydown", (e) => {
  if (!(e.ctrlKey || e.metaKey)) { if (e.key === "Escape" && itemOpen && !$("modal").open) closeDrawer(); return; }
  if (e.code === "KeyK") { e.preventDefault(); palette(); }
  if (e.code === "KeyN") { e.preventDefault(); if ($("modal").open) $("modal").close(); go("home"); $("capture").focus(); }
});
// Brauzerdən sürüşdürülən link və ya mətn qutuya düşür.
addEventListener("dragover", (e) => { e.preventDefault(); document.querySelector(".catch")?.classList.add("over"); });
addEventListener("dragleave", () => document.querySelector(".catch")?.classList.remove("over"));
addEventListener("drop", (e) => {
  e.preventDefault();
  document.querySelector(".catch")?.classList.remove("over");
  capture(e.dataTransfer.getData("text/uri-list").split("\n").find(isWeb) || e.dataTransfer.getData("text/plain"), planOpen ? { planId: planOpen, type: "link" } : {});
});

(async () => {
  [state, info] = await Promise.all([native.load(), native.info()]);
  render();
  if (!state.settings.welcomed) welcome();
  loadGithub();
})();
