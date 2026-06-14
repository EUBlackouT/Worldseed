// Worldseed Atelier — desktop wrapper.
// Loads the built game (dist/) in a frameless-friendly window and bridges
// achievements to Steamworks when the optional steamworks.js module and a
// Steam app id are present. Without Steam everything degrades silently.
const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const fs = require("fs");

let steamClient = null;

function tryInitSteam() {
  let appId = process.env.STEAM_APP_ID;
  if (!appId) {
    const idFile = path.join(__dirname, "..", "steam_appid.txt");
    if (fs.existsSync(idFile)) appId = fs.readFileSync(idFile, "utf8").trim();
  }
  if (!appId) return;
  try {
    // Optional dependency: `npm i steamworks.js` and ship with the Steam SDK.
    const steamworks = require("steamworks.js");
    steamClient = steamworks.init(Number(appId));
    console.log("[steam] connected as", steamClient.localplayer.getName());
  } catch (err) {
    console.log("[steam] not available:", err.message);
  }
}

function iconPath(ext) {
  const p = path.join(__dirname, "..", "build", `icon.${ext}`);
  return fs.existsSync(p) ? p : undefined;
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    backgroundColor: "#0a0a14",
    autoHideMenuBar: true,
    title: "Worldseed Atelier",
    icon: iconPath(process.platform === "win32" ? "ico" : "png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.loadFile(path.join(__dirname, "..", "dist", "index.html"));

  win.webContents.on("before-input-event", (event, input) => {
    if (input.type === "keyDown" && input.key === "F11") {
      win.setFullScreen(!win.isFullScreen());
      event.preventDefault();
    }
  });
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.whenReady().then(() => {
    if (process.platform === "win32") {
      app.setAppUserModelId("com.worldseed.atelier");
    }
    tryInitSteam();

    ipcMain.handle("steam:available", () => steamClient !== null);
    ipcMain.on("achievement:unlock", (_ev, id) => {
      if (typeof id !== "string") return;
      try {
        steamClient?.achievement.activate(id);
      } catch (err) {
        console.log("[steam] achievement failed:", err.message);
      }
    });

    createWindow();
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on("window-all-closed", () => app.quit());
}
