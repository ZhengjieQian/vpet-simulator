"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
electron_1.contextBridge.exposeInMainWorld("petApi", {
    loadState: () => electron_1.ipcRenderer.invoke("pet:load"),
    saveState: (snapshot) => electron_1.ipcRenderer.invoke("pet:save", snapshot),
    loadSettings: () => electron_1.ipcRenderer.invoke("settings:load"),
    saveSettings: (settings) => electron_1.ipcRenderer.invoke("settings:save", settings),
    toggleIgnoreMouseEvents: (enabled) => electron_1.ipcRenderer.invoke("window:set-ignore-mouse", enabled),
    getWindowBounds: () => electron_1.ipcRenderer.invoke("window:get-bounds"),
    getWorkArea: () => electron_1.ipcRenderer.invoke("window:get-work-area"),
    moveWindowTo: (x, y) => electron_1.ipcRenderer.invoke("window:move-to", { x, y }),
    getCursorPoint: () => electron_1.ipcRenderer.invoke("system:get-cursor-point"),
    showContextMenu: () => electron_1.ipcRenderer.invoke("window:show-context-menu"),
    openSettingsWindow: () => electron_1.ipcRenderer.invoke("window:open-settings"),
    openWorkBuddy: () => electron_1.ipcRenderer.invoke("workbuddy:open"),
    dispatchWorkBuddyTask: (request) => electron_1.ipcRenderer.invoke("workbuddy:dispatch-task", request),
    onSettingsChanged: (callback) => {
        const listener = (_event, settings) => callback(settings);
        electron_1.ipcRenderer.on("settings:changed", listener);
        return () => electron_1.ipcRenderer.removeListener("settings:changed", listener);
    },
    quitApp: () => electron_1.ipcRenderer.invoke("app:quit")
});
