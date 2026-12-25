// Pəncərə bütün məlumatı birdən yazır. O yazarkən pişik, brauzer köməkçisi və ya Claude nəsə əlavə edibsə, köhnə nüsxə onu silməsin.
// Əsas proses öz dəyişikliklərini nömrələyir, pəncərə isə gördüyü son nömrəni göndərir. Görmədikləri yenidən üstünə qoyulur.
const KINDS = ["items", "plans", "events"];
function createSync() {
  let rev = 0, known = new Map(), own = [], pet = "";
  const scan = (state) => new Map(KINDS.flatMap((k) => (state[k] || []).map((x) => [`${k} ${x.id}`, JSON.stringify(x)])));
  return {
    rev: () => rev,
    start(state) { known = scan(state); pet = JSON.stringify(state.settings.pet); },
    // Əsas proses vəziyyəti dəyişdi.
    touched(state) {
      rev += 1;
      const now = scan(state);
      for (const [key, text] of now) if (known.get(key) !== text) own.push({ rev, key, text });
      const p = JSON.stringify(state.settings.pet);
      if (p !== pet) own.push({ rev, key: "pet", text: p });
      own = own.slice(-400); known = now; pet = p;
      return rev;
    },
    // Pəncərədən gələn nüsxə. true: pəncərə geridə idi, ona yeni vəziyyət göndərilməlidir.
    merge(state, next, seen) {
      const missed = own.filter((o) => o.rev > (Number(seen) || 0));
      for (const { key, text } of missed) {
        if (key === "pet") { next.settings.pet = JSON.parse(text); continue; }
        const [kind, id] = key.split(" "), list = next[kind], at = list.findIndex((x) => x.id === id);
        if (at < 0) list.unshift(JSON.parse(text)); else list[at] = JSON.parse(text);
      }
      Object.assign(state, next);
      own = missed; known = scan(state); pet = JSON.stringify(state.settings.pet);
      return missed.length > 0;
    },
  };
}
module.exports = { createSync };
