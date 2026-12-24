// Bir sətirlik hesablayıcı: "150*1.18", "80 + 15%", "12 inch cm", "100 usd azn".
const UNITS = {
  uzunluq: { mm: 0.001, sm: 0.01, cm: 0.01, m: 1, km: 1000, inch: 0.0254, düym: 0.0254, ft: 0.3048, fut: 0.3048, yard: 0.9144, mil: 1609.344, mile: 1609.344 },
  çəki: { mg: 1e-6, q: 0.001, g: 0.001, kq: 1, kg: 1, ton: 1000, lb: 0.45359237, funt: 0.45359237, oz: 0.028349523125 },
  həcm: { ml: 0.001, l: 1, litr: 1, gal: 3.785411784, qallon: 3.785411784 },
  sahə: { m2: 1, km2: 1e6, ha: 1e4, hektar: 1e4, sot: 100, akr: 4046.8564224 },
  sürət: { "km/s": 1 / 3.6, "km/h": 1 / 3.6, "m/s": 1, mph: 0.44704 },
  məlumat: { bit: 0.125, b: 1, kb: 1024, mb: 1024 ** 2, gb: 1024 ** 3, tb: 1024 ** 4 },
  vaxt: { san: 1, dəq: 60, saat: 3600, gün: 86400, həftə: 604800 },
};
const TEMP = { c: [(x) => x, (x) => x], f: [(x) => (x - 32) / 1.8, (x) => x * 1.8 + 32], k: [(x) => x - 273.15, (x) => x + 273.15] };

// Sadə riyazi ifadə. eval istifadə olunmur, yalnız rəqəm və əməllər oxunur.
function evaluate(src) {
  const s = src.replace(/\s+/g, "").replace(/×/g, "*").replace(/[÷:]/g, "/").replace(/−/g, "-").replace(/(\d),(\d)/g, "$1.$2");
  let i = 0;
  const fail = () => { throw new Error("ifadə"); };
  // Qaytarılan [dəyər, faizdirmi]
  const atom = () => {
    if (s[i] === "-") { i++; const [v, p] = power(); return [-v, p]; }
    if (s[i] === "+") { i++; return power(); }
    let v;
    if (s[i] === "(") { i++; v = sum(); if (s[i++] !== ")") fail(); }
    else if (s[i] === "√") { i++; v = Math.sqrt(power()[0]); }
    else { const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i)); if (!m) fail(); i += m[0].length; v = parseFloat(m[0]); }
    if (s[i] === "%") { i++; return [v / 100, true]; }
    return [v, false];
  };
  const power = () => { const a = atom(); if (s[i] !== "^") return a; i++; return [a[0] ** power()[0], false]; };
  const product = () => {
    let a = power();
    while (s[i] === "*" || s[i] === "/") { const op = s[i++], b = power()[0]; a = [op === "*" ? a[0] * b : a[0] / b, false]; }
    return a;
  };
  // "80 + 15%" 80-in üstünə 15 faiz gəlmək deməkdir.
  const sum = () => {
    let v = product()[0];
    while (s[i] === "+" || s[i] === "-") { const sign = s[i++] === "+" ? 1 : -1, [b, pct] = product(); v += sign * (pct ? v * b : b); }
    return v;
  };
  const out = sum();
  if (i !== s.length || !Number.isFinite(out)) fail();
  return out;
}

const show = (n) => {
  const a = Math.abs(n);
  const r = a !== 0 && (a < 0.001 || a >= 1e15) ? Number(n.toPrecision(6)) : Math.round(n * 1e6) / 1e6;
  const [int, frac] = String(r).split(".");
  return /e/.test(int) ? String(r) : int.replace(/\B(?=(\d{3})+$)/g, " ") + (frac ? `.${frac}` : "");
};

// Nəticə: { value, text } və ya null.
function solve(input, money) {
  const s = String(input || "").trim().toLocaleLowerCase("az").replace(/²/g, "2").replace(/°/g, "");
  if (!/\d/.test(s) || s.length > 200) return null;
  const m = /^(.*[\d)%])\s*([a-zəğıöşüç/]+2?)\s+(?:(?:to|in|=|->|→|neçə)\s+)?([a-zəğıöşüç/]+2?)$/.exec(s);
  try {
    if (m) {
      const x = evaluate(m[1]), [, , a, b] = m;
      for (const table of Object.values(UNITS)) if (Object.hasOwn(table, a) && Object.hasOwn(table, b)) { const v = (x * table[a]) / table[b]; return { value: v, text: `${show(v)} ${b}` }; }
      if (Object.hasOwn(TEMP, a) && Object.hasOwn(TEMP, b)) { const v = TEMP[b][1](TEMP[a][0](x)); return { value: v, text: `${show(v)} °${b.toUpperCase()}` }; }
      const from = money?.[a.toUpperCase().replace("İ", "I")], to = money?.[b.toUpperCase().replace("İ", "I")];
      if (from && to) { const v = (x * from) / to; return { value: v, text: `${show(Math.round(v * 100) / 100)} ${b.toUpperCase().replace("İ", "I")}` }; }
      return null;
    }
    if (!/[+\-*/^%√×÷:()]/.test(s.slice(1)) && !/^√/.test(s)) return null;
    const v = evaluate(s);
    return { value: v, text: show(v) };
  } catch { return null; }
}

if (typeof module !== "undefined") module.exports = { evaluate, solve, UNITS };
