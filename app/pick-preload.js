const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("picker", { image: () => ipcRenderer.invoke("pick-image"), ready: () => ipcRenderer.send("pick-ready"), done: (r) => ipcRenderer.send("pick-done", r) });
