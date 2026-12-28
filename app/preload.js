const { contextBridge, ipcRenderer, webUtils } = require("electron");
const call = (name) => (...args) => ipcRenderer.invoke(name, ...args);
const on = (name) => (fn) => ipcRenderer.on(name, (_e, ...args) => fn(...args));
contextBridge.exposeInMainWorld("native", {
  load: call("load"), save: call("save"), open: call("open"), title: call("title"),
  github: call("github"), setToken: call("set-token"), info: call("info"),
  claudeAccess: call("claude-access"), claudeInstall: call("claude-install"),
  helperFolder: call("helper-folder"), backupFolder: call("backup-folder"), shortcut: call("shortcut"),
  startup: call("startup"), clearHistory: call("clear-history"), dropSession: call("drop-session"), theme: call("theme"),
  saveFile: call("save-file"), saveAs: call("save-as"), saveMany: call("save-many"), packFiles: call("pack-files"), unpackFiles: call("unpack-files"),
  mini: call("mini"), printNote: call("print-note"), notify: call("notify"), rates: call("rates"), mic: call("mic"),
  clip: call("clip"), clipCopy: call("clip-copy"), clipClear: call("clip-clear"), copySecret: call("copy-secret"),
  aiModels: call("ai-models"), aiRun: call("ai-run"), aiWait: call("ai-wait"), aiStop: call("ai-stop"),
  updateState: call("update-state"), updateCheck: call("update-check"), updateLoad: call("update-load"), updateCancel: call("update-cancel"), updateApply: call("update-apply"), onUpdate: on("update"),
  // Fayl Windows qovluğundandırsa yolu, kopyalanmış şəkildirsə özü göndərilir.
  storeFiles: async (files) => ipcRenderer.invoke("store-files", await Promise.all([...files].map(async (f) => { const path = webUtils.getPathForFile(f); return { path, name: f.name, bytes: path ? null : new Uint8Array(await f.arrayBuffer()) }; }))),
  pickFiles: call("pick-files"), openFile: call("open-file"), showFile: call("show-file"), copyOut: call("copy-out"), packStore: call("pack-store"), unpackStore: call("unpack-store"),
  shot: call("shot"), hide: call("hide"), petOn: call("pet-on"), petRefresh: call("pet-look-again"), focusNow: call("focus-now"), pair: call("pair"), pairOn: call("pair-on"), pairOff: call("pair-off"), onPair: on("pair-info"), showSearch: call("show-search"), showMore: call("show-more"), phone: call("phone"), phoneSet: call("phone-set"), phoneNew: call("phone-new"), onPetRun: on("pet-run"), quit: call("quit"), onShot: on("shot"), onSnips: on("snips"),
  onClip: on("clip"), onState: on("state"), onQuickAdd: on("quick-add"), onShowItem: on("show-item"),
});
