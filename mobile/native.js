// Android appının içində telefonun öz imkanları. Brauzerdə N yoxdur, hər şey adi yolla gedir.
const N = (() => {
  const port = window.MiyoNative; if (!port) return null;
  const wait = new Map(), on = {}; let n = 0;
  port.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.id) { wait.get(m.id)?.(m.ok); wait.delete(m.id); } else if (m.on) on[m.on]?.(m); };
  const call = (what, data = {}) => new Promise((ok) => { const id = String(++n); wait.set(id, ok); port.postMessage(JSON.stringify({ ...data, id, do: what })); });
  // Fayl hissə-hissə keçir ki, böyük şəkil yaddaşı doldurmasın.
  async function file(f, view) {
    const id = crypto.randomUUID(); if (!(await call("file-start", { file: id, name: f.name }))) return false;
    for (let at = 0; at < f.size; at += 393216) { const b = new Uint8Array(await f.slice(at, at + 393216).arrayBuffer()); let s = ""; for (let k = 0; k < b.length; k += 8192) s += String.fromCharCode(...b.subarray(k, k + 8192)); if (!(await call("file-part", { file: id, data: btoa(s) }))) return false; }
    return call("file-end", { file: id, type: f.type || "application/octet-stream", view: !!view });
  }
  return { call, on, file, notify: true, version: "", code: 0 };
})();
