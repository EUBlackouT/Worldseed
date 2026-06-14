const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("steamBridge", {
  unlockAchievement: (id) => ipcRenderer.send("achievement:unlock", id),
  isAvailable: () => ipcRenderer.invoke("steam:available"),
});
