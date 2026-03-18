import { contextBridge, ipcRenderer } from "electron";
import type {
  AppSettings,
  PetSnapshot,
  ScreenPoint,
  WindowBounds,
  WorkBuddyResult,
  WorkBuddyTaskRequest
} from "../shared/types";

contextBridge.exposeInMainWorld("petApi", {
  loadState: (): Promise<PetSnapshot> => ipcRenderer.invoke("pet:load"),
  saveState: (snapshot: PetSnapshot): Promise<void> => ipcRenderer.invoke("pet:save", snapshot),
  loadSettings: (): Promise<AppSettings> => ipcRenderer.invoke("settings:load"),
  saveSettings: (settings: AppSettings): Promise<void> => ipcRenderer.invoke("settings:save", settings),
  toggleIgnoreMouseEvents: (enabled: boolean): Promise<void> =>
    ipcRenderer.invoke("window:set-ignore-mouse", enabled),
  getWindowBounds: (): Promise<WindowBounds | null> => ipcRenderer.invoke("window:get-bounds"),
  getWorkArea: (): Promise<WindowBounds> => ipcRenderer.invoke("window:get-work-area"),
  moveWindowTo: (x: number, y: number): Promise<void> => ipcRenderer.invoke("window:move-to", { x, y }),
  getCursorPoint: (): Promise<ScreenPoint> => ipcRenderer.invoke("system:get-cursor-point"),
  showContextMenu: (): Promise<void> => ipcRenderer.invoke("window:show-context-menu"),
  openSettingsWindow: (): Promise<void> => ipcRenderer.invoke("window:open-settings"),
  openWorkBuddy: (): Promise<WorkBuddyResult> => ipcRenderer.invoke("workbuddy:open"),
  dispatchWorkBuddyTask: (request: WorkBuddyTaskRequest): Promise<WorkBuddyResult> =>
    ipcRenderer.invoke("workbuddy:dispatch-task", request),
  onSettingsChanged: (callback: (settings: AppSettings) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, settings: AppSettings) => callback(settings);
    ipcRenderer.on("settings:changed", listener);
    return () => ipcRenderer.removeListener("settings:changed", listener);
  },
  quitApp: (): Promise<void> => ipcRenderer.invoke("app:quit")
});
