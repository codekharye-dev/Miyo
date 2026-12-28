// Əsl mənbələrin cavabı dəyişməyib? İnternet lazımdır, ona görə buraxılışı dayandırmır.
import { createRequire } from "node:module";
const { search, more } = createRequire(import.meta.url)("../app/lib/film.js");
const names = [["The 100", "serial"], ["Wednesday", "serial"], ["A Good Girl's Guide to Murder", "serial"], ["Teen Wolf", "serial"], ["Stranger Things", "serial"], ["Obi-Wan Kenobi", "serial"], ["The Maze Runner", "film"], ["Maze Runner: The Scorch Trials", "film"], ["Furious 7", "film"], ["Fast & Furious 6", "film"], ["2 Fast 2 Furious", "film"], ["American Assassin", "film"], ["Love and Monsters", "film"], ["Enola Holmes 2", "film"], ["A Minecraft Movie", "film"], ["Star Wars: Episode III – Revenge of the Sith", "film"], ["Interstellar", "film"]];
let bad = 0;
for (const [q, kind] of names) {
  const r = await search(q), t = r.list[0], m = t && (await more(t.show.src, t.q)), fine = t?.show.kind === kind && !!t.show.poster && (kind === "film" || m?.show?.eps.length > 0);
  if (!fine) bad++;
  console.log(`CANLI ${fine ? "OK  " : "XƏTA"} ${q} | ${r.error || ""} ${t?.title} ${t?.show.kind} ${t?.show.year} [${t?.show.genres}] ${t?.show.poster ? "afişa" : "AFİŞASIZ"} ${m?.show ? `${m.show.eps} çıxıb ${m.show.aired} ${m.show.ended} fon ${!!m.show.back}` : `${m?.mins} dəq`}`);
}
console.log(`CANLI ${bad} səhv`);
