"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadSnapshot = loadSnapshot;
exports.saveSnapshot = saveSnapshot;
exports.loadSettings = loadSettings;
exports.saveSettings = saveSettings;
const electron_1 = require("electron");
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const defaultState = {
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
    return node_path_1.default.join(electron_1.app.getPath("userData"), "pet-state.json");
}
function getSettingsPath() {
    return node_path_1.default.join(electron_1.app.getPath("userData"), "app-settings.json");
}
const defaultActions = {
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
const defaultSettings = {
    aiEnabled: false,
    clickThrough: false,
    actions: defaultActions
};
function clamp(value) {
    return Math.max(0, Math.min(100, value));
}
function applyOfflineProgress(state) {
    const now = Date.now();
    const elapsedMinutes = Math.max(0, Math.floor((now - state.lastUpdatedAt) / 60000));
    if (elapsedMinutes === 0) {
        return state;
    }
    const hungerLoss = elapsedMinutes * 0.8;
    const energyLoss = elapsedMinutes * 0.45;
    const hygieneLoss = elapsedMinutes * 0.35;
    const affectionLoss = elapsedMinutes * 0.25;
    const nextState = {
        ...state,
        needs: {
            hunger: clamp(state.needs.hunger - hungerLoss),
            energy: clamp(state.needs.energy - energyLoss),
            hygiene: clamp(state.needs.hygiene - hygieneLoss),
            affection: clamp(state.needs.affection - affectionLoss)
        },
        lastUpdatedAt: now
    };
    const average = (nextState.needs.hunger +
        nextState.needs.energy +
        nextState.needs.hygiene +
        nextState.needs.affection) /
        4;
    if (average > 75) {
        nextState.mood = "happy";
    }
    else if (average > 45) {
        nextState.mood = "calm";
    }
    else if (nextState.needs.energy < 30) {
        nextState.mood = "sleepy";
    }
    else {
        nextState.mood = "grumpy";
    }
    nextState.behavior =
        nextState.needs.energy < 30 ? "resting" : average < 45 ? "seeking" : "idle";
    return nextState;
}
function loadSnapshot() {
    const storePath = getStorePath();
    try {
        if (!node_fs_1.default.existsSync(storePath)) {
            return { state: defaultState };
        }
        const raw = node_fs_1.default.readFileSync(storePath, "utf-8");
        const parsed = JSON.parse(raw);
        return {
            state: applyOfflineProgress(parsed.state)
        };
    }
    catch {
        return { state: defaultState };
    }
}
function saveSnapshot(snapshot) {
    const storePath = getStorePath();
    node_fs_1.default.mkdirSync(node_path_1.default.dirname(storePath), { recursive: true });
    node_fs_1.default.writeFileSync(storePath, JSON.stringify(snapshot, null, 2), "utf-8");
}
function loadSettings() {
    const settingsPath = getSettingsPath();
    try {
        if (!node_fs_1.default.existsSync(settingsPath)) {
            return defaultSettings;
        }
        const raw = node_fs_1.default.readFileSync(settingsPath, "utf-8");
        const parsed = JSON.parse(raw);
        return {
            ...defaultSettings,
            ...parsed,
            actions: {
                ...defaultActions,
                ...(parsed.actions ?? {})
            }
        };
    }
    catch {
        return defaultSettings;
    }
}
function saveSettings(settings) {
    const settingsPath = getSettingsPath();
    node_fs_1.default.mkdirSync(node_path_1.default.dirname(settingsPath), { recursive: true });
    node_fs_1.default.writeFileSync(settingsPath, JSON.stringify(settings, null, 2), "utf-8");
}
