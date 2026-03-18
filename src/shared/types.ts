export type PetMood = "happy" | "calm" | "sleepy" | "grumpy";
export type PetBehavior =
  | "idle"
  | "moving"
  | "pausing"
  | "observing"
  | "resting"
  | "seeking";

export interface PetNeeds {
  hunger: number;
  energy: number;
  hygiene: number;
  affection: number;
}

export interface PetState {
  name: string;
  level: number;
  mood: PetMood;
  behavior: PetBehavior;
  needs: PetNeeds;
  coins: number;
  lastUpdatedAt: number;
}

export interface PetSnapshot {
  state: PetState;
}

export type ActionKey =
  | "autoRoam"
  | "idleObserve"
  | "cornerLoiter"
  | "sleepCorner"
  | "lookAround"
  | "stretch"
  | "yawn"
  | "landRecover"
  | "feedReact"
  | "petReact"
  | "restReact"
  | "hoverNotice"
  | "mouseAttention";

export interface AppSettings {
  aiEnabled: boolean;
  clickThrough: boolean;
  actions: Record<ActionKey, boolean>;
}

export interface WindowBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface WorkBuddyTaskRequest {
  prompt: string;
  source: "hover-input" | "menu" | "double-click";
}

export interface WorkBuddyComposerState {
  isOpen: boolean;
  prompt: string;
}

export interface WorkBuddyResult {
  ok: boolean;
  message: string;
}
