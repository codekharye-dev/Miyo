const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("miyo", {
  load: () => ipcRenderer.invoke("load"),
  save: (items) => ipcRenderer.invoke("save", items),
  onChange: (fn) => ipcRenderer.on("changed", (_e, items) => fn(items)),
  onQuickAdd: (fn) => ipcRenderer.on("quick-add", (_e, url) => fn(url)),
});
