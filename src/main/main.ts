import { app, BrowserWindow, ipcMain, Menu, nativeImage, screen, Tray } from "electron";
import { execFile } from "node:child_process";
import path from "node:path";
import { loadSettings, loadSnapshot, saveSettings, saveSnapshot } from "./store";
import type {
  AppSettings,
  PetSnapshot,
  ScreenPoint,
  WindowBounds,
  WorkBuddyResult,
  WorkBuddyTaskRequest
} from "../shared/types";

let mainWindow: BrowserWindow | null = null;
let settingsWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;

const isDev = Boolean(process.env.VITE_DEV_SERVER_URL);
const workBuddyAppNames = ["WorkBuddy", "workbuddy", "Claw", "Claw.app"];

function execFilePromise(command: string, args: string[]) {
  return new Promise<void>((resolve, reject) => {
    execFile(command, args, (error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
}

async function openWorkBuddy(): Promise<WorkBuddyResult> {
  const customPath = process.env.WORKBUDDY_PATH;

  try {
    if (customPath) {
      if (process.platform === "darwin") {
        await execFilePromise("open", [customPath]);
      } else if (process.platform === "win32") {
        await execFilePromise("cmd", ["/c", "start", "", customPath]);
      } else {
        await execFilePromise(customPath, []);
      }
      return { ok: true, message: "Opened WorkBuddy using WORKBUDDY_PATH." };
    }

    if (process.platform === "darwin") {
      for (const appName of workBuddyAppNames) {
        try {
          await execFilePromise("open", ["-a", appName]);
          return { ok: true, message: `Opened ${appName}.` };
        } catch {
          // Try the next known app name.
        }
      }
    }

    return {
      ok: false,
      message:
        "WorkBuddy could not be opened automatically. Set WORKBUDDY_PATH or adjust the known app name list."
    };
  } catch {
    return {
      ok: false,
      message:
        "WorkBuddy launch failed. Verify that WorkBuddy is installed or set WORKBUDDY_PATH to the app path."
    };
  }
}

function dispatchWorkBuddyTask(_request: WorkBuddyTaskRequest): WorkBuddyResult {
  return {
    ok: false,
    message:
      "WorkBuddy task dispatch is not wired yet. The IPC is reserved for the future hover input workflow."
  };
}

function getRendererEntry(view?: string) {
  if (isDev) {
    return view
      ? `${process.env.VITE_DEV_SERVER_URL!}?view=${view}`
      : process.env.VITE_DEV_SERVER_URL!;
  }
  return path.join(__dirname, "../renderer/index.html");
}

function loadWindow(window: BrowserWindow, view?: string) {
  if (isDev) {
    void window.loadURL(getRendererEntry(view));
    return;
  }
  void window.loadFile(getRendererEntry(), view ? { search: `view=${view}` } : undefined);
}

function broadcastSettings(settings: AppSettings) {
  BrowserWindow.getAllWindows().forEach((window) => {
    window.webContents.send("settings:changed", settings);
  });
}

function createMainWindow() {
  const workArea = screen.getPrimaryDisplay().workArea;
  mainWindow = new BrowserWindow({
    x: workArea.x + workArea.width - 400,
    y: workArea.y + workArea.height - 460,
    width: 360,
    height: 420,
    frame: false,
    transparent: true,
    resizable: false,
    alwaysOnTop: true,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  mainWindow.setAlwaysOnTop(true, "screen-saver");
  mainWindow.setMenuBarVisibility(false);
  loadWindow(mainWindow);

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  mainWindow.on("close", (event) => {
    if (isQuitting) {
      return;
    }
    event.preventDefault();
    mainWindow?.hide();
  });
}

function openSettingsWindow() {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.show();
    settingsWindow.focus();
    return;
  }

  settingsWindow = new BrowserWindow({
    width: 920,
    height: 760,
    minWidth: 760,
    minHeight: 620,
    title: "VPet Simulator Settings",
    backgroundColor: "#f6eee4",
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  loadWindow(settingsWindow, "settings");

  settingsWindow.once("ready-to-show", () => {
    settingsWindow?.show();
  });

  settingsWindow.on("closed", () => {
    settingsWindow = null;
  });
}

function createTray() {
  const icon = nativeImage.createFromDataURL(
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAQAAAC1+jfqAAAAQElEQVR4AWP4//8/Azbw////J4aGhoYGRrAGJmYGBkYGLA4MDAwMDAx4eHhYWRgYGLA4ODg4GBiYgJhGAAAz2woi1SRrNwAAAABJRU5ErkJggg=="
  );
  tray = new Tray(icon);
  tray.setToolTip("VPet Simulator");
  tray.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: "Show Pet",
        click: () => {
          mainWindow?.show();
        }
      },
      {
        label: "Settings",
        click: () => {
          openSettingsWindow();
        }
      },
      {
        label: "Disable Click-through",
        click: () => {
          const settings = { ...loadSettings(), clickThrough: false };
          saveSettings(settings);
          mainWindow?.setIgnoreMouseEvents(false);
          broadcastSettings(settings);
        }
      },
      {
        label: "Quit",
        click: () => {
          isQuitting = true;
          app.quit();
        }
      }
    ])
  );
}

app.whenReady().then(() => {
  createMainWindow();
  createTray();

  ipcMain.handle("pet:load", () => loadSnapshot());
  ipcMain.handle("pet:save", (_, snapshot: PetSnapshot) => saveSnapshot(snapshot));
  ipcMain.handle("settings:load", () => loadSettings());
  ipcMain.handle("settings:save", (_, settings: AppSettings) => {
    saveSettings(settings);
    mainWindow?.setIgnoreMouseEvents(settings.clickThrough, { forward: true });
    broadcastSettings(settings);
  });
  ipcMain.handle("window:set-ignore-mouse", (_, enabled: boolean) => {
    mainWindow?.setIgnoreMouseEvents(enabled, { forward: true });
  });
  ipcMain.handle("window:get-bounds", (): WindowBounds | null => {
    return mainWindow?.getBounds() ?? null;
  });
  ipcMain.handle("window:get-work-area", (): WindowBounds => {
    const area = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea;
    return { x: area.x, y: area.y, width: area.width, height: area.height };
  });
  ipcMain.handle("window:move-to", (_, next: Pick<WindowBounds, "x" | "y">) => {
    if (!mainWindow) {
      return;
    }
    mainWindow.setPosition(Math.round(next.x), Math.round(next.y));
  });
  ipcMain.handle("system:get-cursor-point", (): ScreenPoint => {
    const point = screen.getCursorScreenPoint();
    return { x: point.x, y: point.y };
  });
  ipcMain.handle("window:show-context-menu", () => {
    if (!mainWindow) {
      return;
    }

    const menu = Menu.buildFromTemplate([
      {
        label: "Open Settings",
        click: () => {
          openSettingsWindow();
        }
      },
      {
        label: "Open WorkBuddy",
        click: () => {
          void openWorkBuddy();
        }
      },
      {
        label: "Show Pet",
        click: () => {
          mainWindow?.show();
        }
      },
      {
        label: "Disable Click-through",
        click: () => {
          const settings = { ...loadSettings(), clickThrough: false };
          saveSettings(settings);
          mainWindow?.setIgnoreMouseEvents(false);
          broadcastSettings(settings);
        }
      },
      { type: "separator" },
      {
        label: "Quit",
        click: () => {
          isQuitting = true;
          app.quit();
        }
      }
    ]);

    menu.popup({ window: mainWindow });
  });
  ipcMain.handle("window:open-settings", () => {
    openSettingsWindow();
  });
  ipcMain.handle("workbuddy:open", async () => openWorkBuddy());
  ipcMain.handle("workbuddy:dispatch-task", (_event, request: WorkBuddyTaskRequest) =>
    dispatchWorkBuddyTask(request)
  );
  ipcMain.handle("app:quit", () => {
    isQuitting = true;
    app.quit();
  });

  const settings = loadSettings();
  mainWindow?.setIgnoreMouseEvents(settings.clickThrough, { forward: true });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on("before-quit", () => {
  isQuitting = true;
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
