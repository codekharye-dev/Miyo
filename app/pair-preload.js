const { contextBridge, ipcRenderer } = require("electron");
const call = (name) => (...a) => ipcRenderer.invoke(name, ...a);
contextBridge.exposeInMainWorld("pc", { start: call("pair-start"), index: call("pair-index"), want: call("pair-want"), get: call("pair-get"), take: call("pair-take"), lacks: call("pair-lacks"), file: call("pair-file"), put: call("pair-put"), state: call("pair-state"), onChanged: (fn) => ipcRenderer.on("pair-changed", () => fn()) });
