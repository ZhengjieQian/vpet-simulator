/// <reference types="vite/client" />

import type {
  AppSettings,
  PetSnapshot,
  ScreenPoint,
  WindowBounds,
  WorkBuddyResult,
  WorkBuddyTaskRequest
} from "../shared/types";

declare global {
  interface Window {
    petApi: {
      loadState: () => Promise<PetSnapshot>;
      saveState: (snapshot: PetSnapshot) => Promise<void>;
      loadSettings: () => Promise<AppSettings>;
      saveSettings: (settings: AppSettings) => Promise<void>;
      toggleIgnoreMouseEvents: (enabled: boolean) => Promise<void>;
      getWindowBounds: () => Promise<WindowBounds | null>;
      getWorkArea: () => Promise<WindowBounds>;
      moveWindowTo: (x: number, y: number) => Promise<void>;
      getCursorPoint: () => Promise<ScreenPoint>;
      showContextMenu: () => Promise<void>;
      openSettingsWindow: () => Promise<void>;
      openWorkBuddy: () => Promise<WorkBuddyResult>;
      dispatchWorkBuddyTask: (request: WorkBuddyTaskRequest) => Promise<WorkBuddyResult>;
      onSettingsChanged: (callback: (settings: AppSettings) => void) => () => void;
      quitApp: () => Promise<void>;
    };
  }
}

export {};
