const { contextBridge, ipcRenderer } = require("electron");
const call = (name) => (...args) => ipcRenderer.invoke(name, ...args);
const on = (name) => (fn) => ipcRenderer.on(name, (_e, ...args) => fn(...args));
contextBridge.exposeInMainWorld("native", {
  load: call("load"), save: call("save"), open: call("open"), title: call("title"),
  github: call("github"), setToken: call("set-token"), info: call("info"),
  helperFolder: call("helper-folder"), backupFolder: call("backup-folder"), shortcut: call("shortcut"),
  startup: call("startup"), clearHistory: call("clear-history"), dropSession: call("drop-session"), theme: call("theme"),
  onState: on("state"), onQuickAdd: on("quick-add"), onShowItem: on("show-item"),
});
