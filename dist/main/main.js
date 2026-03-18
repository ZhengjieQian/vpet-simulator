"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const node_child_process_1 = require("node:child_process");
const node_path_1 = __importDefault(require("node:path"));
const store_1 = require("./store");
let mainWindow = null;
let settingsWindow = null;
let tray = null;
let isQuitting = false;
const isDev = Boolean(process.env.VITE_DEV_SERVER_URL);
const workBuddyAppNames = ["WorkBuddy", "workbuddy", "Claw", "Claw.app"];
function execFilePromise(command, args) {
    return new Promise((resolve, reject) => {
        (0, node_child_process_1.execFile)(command, args, (error) => {
            if (error) {
                reject(error);
                return;
            }
            resolve();
        });
    });
}
async function openWorkBuddy() {
    const customPath = process.env.WORKBUDDY_PATH;
    try {
        if (customPath) {
            if (process.platform === "darwin") {
                await execFilePromise("open", [customPath]);
            }
            else if (process.platform === "win32") {
                await execFilePromise("cmd", ["/c", "start", "", customPath]);
            }
            else {
                await execFilePromise(customPath, []);
            }
            return { ok: true, message: "Opened WorkBuddy using WORKBUDDY_PATH." };
        }
        if (process.platform === "darwin") {
            for (const appName of workBuddyAppNames) {
                try {
                    await execFilePromise("open", ["-a", appName]);
                    return { ok: true, message: `Opened ${appName}.` };
                }
                catch {
                    // Try the next known app name.
                }
            }
        }
        return {
            ok: false,
            message: "WorkBuddy could not be opened automatically. Set WORKBUDDY_PATH or adjust the known app name list."
        };
    }
    catch {
        return {
            ok: false,
            message: "WorkBuddy launch failed. Verify that WorkBuddy is installed or set WORKBUDDY_PATH to the app path."
        };
    }
}
function dispatchWorkBuddyTask(_request) {
    return {
        ok: false,
        message: "WorkBuddy task dispatch is not wired yet. The IPC is reserved for the future hover input workflow."
    };
}
function getRendererEntry(view) {
    if (isDev) {
        return view
            ? `${process.env.VITE_DEV_SERVER_URL}?view=${view}`
            : process.env.VITE_DEV_SERVER_URL;
    }
    return node_path_1.default.join(__dirname, "../renderer/index.html");
}
function loadWindow(window, view) {
    if (isDev) {
        void window.loadURL(getRendererEntry(view));
        return;
    }
    void window.loadFile(getRendererEntry(), view ? { search: `view=${view}` } : undefined);
}
function broadcastSettings(settings) {
    electron_1.BrowserWindow.getAllWindows().forEach((window) => {
        window.webContents.send("settings:changed", settings);
    });
}
function createMainWindow() {
    const workArea = electron_1.screen.getPrimaryDisplay().workArea;
    mainWindow = new electron_1.BrowserWindow({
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
            preload: node_path_1.default.join(__dirname, "preload.js"),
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
    settingsWindow = new electron_1.BrowserWindow({
        width: 920,
        height: 760,
        minWidth: 760,
        minHeight: 620,
        title: "VPet Simulator Settings",
        backgroundColor: "#f6eee4",
        autoHideMenuBar: true,
        show: false,
        webPreferences: {
            preload: node_path_1.default.join(__dirname, "preload.js"),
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
    const icon = electron_1.nativeImage.createFromDataURL("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAQAAAC1+jfqAAAAQElEQVR4AWP4//8/Azbw////J4aGhoYGRrAGJmYGBkYGLA4MDAwMDAx4eHhYWRgYGLA4ODg4GBiYgJhGAAAz2woi1SRrNwAAAABJRU5ErkJggg==");
    tray = new electron_1.Tray(icon);
    tray.setToolTip("VPet Simulator");
    tray.setContextMenu(electron_1.Menu.buildFromTemplate([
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
                const settings = { ...(0, store_1.loadSettings)(), clickThrough: false };
                (0, store_1.saveSettings)(settings);
                mainWindow?.setIgnoreMouseEvents(false);
                broadcastSettings(settings);
            }
        },
        {
            label: "Quit",
            click: () => {
                isQuitting = true;
                electron_1.app.quit();
            }
        }
    ]));
}
electron_1.app.whenReady().then(() => {
    createMainWindow();
    createTray();
    electron_1.ipcMain.handle("pet:load", () => (0, store_1.loadSnapshot)());
    electron_1.ipcMain.handle("pet:save", (_, snapshot) => (0, store_1.saveSnapshot)(snapshot));
    electron_1.ipcMain.handle("settings:load", () => (0, store_1.loadSettings)());
    electron_1.ipcMain.handle("settings:save", (_, settings) => {
        (0, store_1.saveSettings)(settings);
        mainWindow?.setIgnoreMouseEvents(settings.clickThrough, { forward: true });
        broadcastSettings(settings);
    });
    electron_1.ipcMain.handle("window:set-ignore-mouse", (_, enabled) => {
        mainWindow?.setIgnoreMouseEvents(enabled, { forward: true });
    });
    electron_1.ipcMain.handle("window:get-bounds", () => {
        return mainWindow?.getBounds() ?? null;
    });
    electron_1.ipcMain.handle("window:get-work-area", () => {
        const area = electron_1.screen.getDisplayNearestPoint(electron_1.screen.getCursorScreenPoint()).workArea;
        return { x: area.x, y: area.y, width: area.width, height: area.height };
    });
    electron_1.ipcMain.handle("window:move-to", (_, next) => {
        if (!mainWindow) {
            return;
        }
        mainWindow.setPosition(Math.round(next.x), Math.round(next.y));
    });
    electron_1.ipcMain.handle("system:get-cursor-point", () => {
        const point = electron_1.screen.getCursorScreenPoint();
        return { x: point.x, y: point.y };
    });
    electron_1.ipcMain.handle("window:show-context-menu", () => {
        if (!mainWindow) {
            return;
        }
        const menu = electron_1.Menu.buildFromTemplate([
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
                    const settings = { ...(0, store_1.loadSettings)(), clickThrough: false };
                    (0, store_1.saveSettings)(settings);
                    mainWindow?.setIgnoreMouseEvents(false);
                    broadcastSettings(settings);
                }
            },
            { type: "separator" },
            {
                label: "Quit",
                click: () => {
                    isQuitting = true;
                    electron_1.app.quit();
                }
            }
        ]);
        menu.popup({ window: mainWindow });
    });
    electron_1.ipcMain.handle("window:open-settings", () => {
        openSettingsWindow();
    });
    electron_1.ipcMain.handle("workbuddy:open", async () => openWorkBuddy());
    electron_1.ipcMain.handle("workbuddy:dispatch-task", (_event, request) => dispatchWorkBuddyTask(request));
    electron_1.ipcMain.handle("app:quit", () => {
        isQuitting = true;
        electron_1.app.quit();
    });
    const settings = (0, store_1.loadSettings)();
    mainWindow?.setIgnoreMouseEvents(settings.clickThrough, { forward: true });
    electron_1.app.on("activate", () => {
        if (electron_1.BrowserWindow.getAllWindows().length === 0) {
            createMainWindow();
        }
    });
});
electron_1.app.on("before-quit", () => {
    isQuitting = true;
});
electron_1.app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
        electron_1.app.quit();
    }
});
