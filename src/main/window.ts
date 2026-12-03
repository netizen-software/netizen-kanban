import { BrowserWindow } from "electron";
import { join } from "node:path";

export function createMainWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 760,
    minHeight: 500,
    title: "Netizen Kanban Board",
    backgroundColor: "#171717",
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, "../preload/index.mjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (!process.env.ELECTRON_RENDERER_URL) {
    window.loadFile(join(__dirname, "../renderer/index.html"));
  } else {
    window.loadURL(process.env.ELECTRON_RENDERER_URL);
  }

  return window;
}
