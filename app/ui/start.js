native.onState((next, added, claude, rev) => {
  seenRev = rev;
  // Hazırda yazılan not və plan pəncərədəki nüsxəsi ilə qalır ki, yazı itməsin.
  // Claude açıq nota və ya plana yazıbsa, onun nüsxəsi keçərlidir.
  const theirs = claude?.edited, note = theirs !== noteOpen && byId(noteOpen), plan = theirs !== planOpen && planOf(planOpen);
  state = next;
  if (note) state.items = state.items.map((i) => { if (i.id !== note.id) return i; note.remindAt = i.remindAt; return note; });
  if (plan) state.plans = state.plans.map((p) => (p.id === plan.id ? plan : p));
  if (note || plan) later();
  if (theirs && [noteOpen, planOpen].includes(theirs) && !$("modal").open) render();
  else if (typing() || noteOpen || toolOpen) { drawSide(); drawBulk(); } else render();
  if (claude?.pet) { hop(); return toast(`Miyo qutusuna saldı: ${claude.pet}`); }
  if (claude) { hop(); const i = byId(claude.added || theirs), n = claude.event || (i ? label(i) : planOf(theirs)?.name || ""); return toast(`Claude ${claude.added || claude.event ? "əlavə etdi" : "yenilədi"}: ${n}`, claude.added && (() => { state.items = state.items.filter((x) => x.id !== claude.added); if (noteOpen === claude.added) noteOpen = null; commit(); })); }
  if (added) { hop(); toast(`Brauzerdən ${added} şey gəldi`); }
});
native.onQuickAdd((url) => {
  if (miniOn) setMini(false);
  if ($("modal").open) $("modal").close(); go("home"); $("capture").value = url; $("capture").focus(); });
native.onPetRun((cmd, arg) => {
  if (cmd === "focus") startFocus(Math.max(1, Math.min(180, +arg || 25)), false, planOf(state.settings.pet?.planId)?.id || null);
  if (cmd === "rest") startFocus(+arg || 5, true);
  if (cmd === "focus-stop") stopFocus();
  if (cmd === "focus-pause") pauseFocus();
  if (cmd === "show-tick") { const i = byId(arg); if (i?.show && !i.done) { Show.tick(i); commit(); } }
  if (cmd === "today-add") addToday(String(arg).trim().slice(0, 200));
  if (cmd === "today-tick") { const r = today().find((x) => x.id === arg); if (r) tickToday(r); }
});
native.onClip((list) => clipDraw(list));
native.onShowItem((id) => { if (id === "calendar") { if ($("modal").open) $("modal").close(); return go("calendar"); } if (byId(id)) openItem(id); });

addEventListener("keydown", (e) => {
  if (!(e.ctrlKey || e.metaKey)) { if (e.key === "Escape" && itemOpen && !$("modal").open) closeDrawer(); return; }
  if (e.code === "KeyK") { e.preventDefault(); palette(); }
  if (e.code === "KeyN") { e.preventDefault(); if ($("modal").open) $("modal").close(); go("home"); $("capture").focus(); }
});
// Brauzerdən sürüşdürülən link və ya mətn qutuya düşür.
addEventListener("dragover", (e) => { e.preventDefault(); document.querySelector(".catch")?.classList.add("over"); });
addEventListener("dragleave", () => document.querySelector(".catch")?.classList.remove("over"));
const accept = (files) => { const tool = view === "tools" && TOOLS.find((t) => t.id === toolOpen)?.accept; return tool ? tool(files) : paste(files); };
addEventListener("paste", (e) => { const files = [...e.clipboardData.files]; if (!files.length || $("modal").open) return; if (!noteOpen && view !== "tools") { e.preventDefault(); return dropFiles(files); } if (!files.some((f) => f.type.startsWith("image/"))) return; e.preventDefault(); accept(files); });
addEventListener("paste", (e) => { if (e.defaultPrevented || !planOpen || noteOpen || $("modal").open || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; const t = e.clipboardData.getData("text/plain").trim(); if (!t) return; e.preventDefault(); capture(t, { planId: planOpen, ...(/^https?:\/\/\S+$/i.test(t) && { type: videoId(t) ? "video" : "link" }) }); });
addEventListener("blur", flush);
document.addEventListener("visibilitychange", flush);
addEventListener("drop", (e) => {
  // Mətn sahəsinə sürüşdürülən mətn öz yerinə düşsün.
  if (!e.dataTransfer.files.length && e.target.closest?.("textarea,input")) return;
  e.preventDefault();
  document.querySelector(".catch")?.classList.remove("over");
  const files = [...e.dataTransfer.files];
  if (files.length && !noteOpen && view !== "tools") return dropFiles(files, e);
  if (files.length) { if (!files.some((f) => f.type.startsWith("image/")) && !(view === "tools" && toolOpen === "pdf")) return toast("PDF üçün Alətlər > PDF yığ səhifəsini aç."); return accept(files); }
  if (noteOpen) return;
  capture(e.dataTransfer.getData("text/uri-list").split("\n").find(isWeb) || e.dataTransfer.getData("text/plain"), planOpen ? { planId: planOpen, type: "link" } : {});
});

(async () => {
  [state, info] = await Promise.all([native.load(), native.info()]);
  render();
  if (!state.settings.welcomed) welcome();
  loadGithub();
  startUpdates();
})();
