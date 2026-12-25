const { contextBridge, ipcRenderer, webUtils } = require("electron");
const on = (name) => (fn) => ipcRenderer.on(name, (_e, ...a) => fn(...a)), tell = (name) => (...a) => ipcRenderer.send(name, ...a);
contextBridge.exposeInMainWorld("pet", {
  ready: tell("pet-ready"), toggle: tell("pet-toggle"), open: tell("pet-open"), close: tell("pet-close"), menu: tell("pet-menu"), show: tell("pet-show"), grab: tell("pet-grab"), drop: tell("pet-drop"), hush: tell("pet-hush"), size: tell("pet-size"), shot: tell("pet-shot"), snips: tell("pet-snips"), run: tell("pet-run"), use: tell("pet-use"), copy: tell("pet-copy"), out: tell("pet-out"),
  clip: () => ipcRenderer.invoke("pet-clip"), undo: () => ipcRenderer.invoke("pet-undo"), keepClip: () => ipcRenderer.invoke("pet-keep", { clip: true }), plan: tell("pet-plan"),
  keepText: (text) => ipcRenderer.invoke("pet-keep", { text }),
  keepFiles: async (files) => ipcRenderer.invoke("pet-keep", { files: await Promise.all([...files].map(async (f) => { const path = webUtils.getPathForFile(f); return { path, name: f.name, bytes: path ? null : new Uint8Array(await f.arrayBuffer()) }; })) }),
  onLook: on("pet-look"), onMode: on("pet-mode"), onSay: on("pet-say"), onLand: on("pet-land"), onShift: on("pet-shift"),
});
