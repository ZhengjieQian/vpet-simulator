import { app } from "electron";
import fs from "node:fs";
import path from "node:path";
import type { ActionKey, AppSettings, PetSnapshot, PetState } from "../shared/types";

const defaultState: PetState = {
  name: "Mochi",
  level: 1,
  mood: "calm",
  behavior: "idle",
  needs: {
    hunger: 78,
    energy: 74,
    hygiene: 80,
    affection: 65
  },
  coins: 120,
  lastUpdatedAt: Date.now()
};

function getStorePath() {
  return path.join(app.getPath("userData"), "pet-state.json");
}

function getSettingsPath() {
  return path.join(app.getPath("userData"), "app-settings.json");
}

const defaultActions: Record<ActionKey, boolean> = {
  autoRoam: false,
  idleObserve: true,
  cornerLoiter: true,
  sleepCorner: true,
  lookAround: true,
  stretch: true,
  yawn: true,
  landRecover: true,
  feedReact: true,
  petReact: true,
  restReact: true,
  hoverNotice: true,
  mouseAttention: true
};

const defaultSettings: AppSettings = {
  aiEnabled: false,
  clickThrough: false,
  actions: defaultActions
};

function clamp(value: number) {
  return Math.max(0, Math.min(100, value));
}

function applyOfflineProgress(state: PetState): PetState {
  const now = Date.now();
  const elapsedMinutes = Math.max(0, Math.floor((now - state.lastUpdatedAt) / 60000));
  if (elapsedMinutes === 0) {
    return state;
  }

  const hungerLoss = elapsedMinutes * 0.8;
  const energyLoss = elapsedMinutes * 0.45;
  const hygieneLoss = elapsedMinutes * 0.35;
  const affectionLoss = elapsedMinutes * 0.25;

  const nextState: PetState = {
    ...state,
    needs: {
      hunger: clamp(state.needs.hunger - hungerLoss),
      energy: clamp(state.needs.energy - energyLoss),
      hygiene: clamp(state.needs.hygiene - hygieneLoss),
      affection: clamp(state.needs.affection - affectionLoss)
    },
    lastUpdatedAt: now
  };

  const average =
    (nextState.needs.hunger +
      nextState.needs.energy +
      nextState.needs.hygiene +
      nextState.needs.affection) /
    4;

  if (average > 75) {
    nextState.mood = "happy";
  } else if (average > 45) {
    nextState.mood = "calm";
  } else if (nextState.needs.energy < 30) {
    nextState.mood = "sleepy";
  } else {
    nextState.mood = "grumpy";
  }

  nextState.behavior =
    nextState.needs.energy < 30 ? "resting" : average < 45 ? "seeking" : "idle";

  return nextState;
}

export function loadSnapshot(): PetSnapshot {
  const storePath = getStorePath();

  try {
    if (!fs.existsSync(storePath)) {
      return { state: defaultState };
    }

    const raw = fs.readFileSync(storePath, "utf-8");
    const parsed = JSON.parse(raw) as PetSnapshot;
    return {
      state: applyOfflineProgress(parsed.state)
    };
  } catch {
    return { state: defaultState };
  }
}

export function saveSnapshot(snapshot: PetSnapshot) {
  const storePath = getStorePath();
  fs.mkdirSync(path.dirname(storePath), { recursive: true });
  fs.writeFileSync(storePath, JSON.stringify(snapshot, null, 2), "utf-8");
}

export function loadSettings(): AppSettings {
  const settingsPath = getSettingsPath();

  try {
    if (!fs.existsSync(settingsPath)) {
      return defaultSettings;
    }

    const raw = fs.readFileSync(settingsPath, "utf-8");
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...defaultSettings,
      ...parsed,
      actions: {
        ...defaultActions,
        ...(parsed.actions ?? {})
      }
    };
  } catch {
    return defaultSettings;
  }
}

export function saveSettings(settings: AppSettings) {
  const settingsPath = getSettingsPath();
  fs.mkdirSync(path.dirname(settingsPath), { recursive: true });
  fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2), "utf-8");
}
