import { useEffect, useRef, useState } from "react";
import type {
  MouseEvent as ReactMouseEvent,
  MutableRefObject,
  PointerEvent as ReactPointerEvent
} from "react";
import type {
  AppSettings,
  PetBehavior,
  PetMood,
  PetState,
  ScreenPoint,
  WindowBounds
} from "../shared/types";
import { PetCard } from "./components/PetCard";
import type { Facing, SpriteAnimationName } from "./petSprites";
import { usePetSkin } from "./usePetSkin";
import { openWorkBuddyApp } from "./workbuddyBridge";

const defaultState: PetState = {
  name: "Mochi",
  level: 1,
  mood: "calm",
  behavior: "idle",
  needs: { hunger: 78, energy: 74, hygiene: 80, affection: 65 },
  coins: 120,
  lastUpdatedAt: Date.now()
};

const defaultSettings: AppSettings = {
  aiEnabled: false,
  clickThrough: false,
  actions: {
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
  }
};

type TimedAnimationOverride = { animation: SpriteAnimationName; until: number };
type BehaviorController = {
  roamUntil: number;
  pauseUntil: number;
  observeUntil: number;
  sleepUntil: number;
  nextDecisionAt: number;
  lastMouseNoticeAt: number;
  cornerLoiterUntil: number;
  recentReleaseUntil: number;
  lastIdleReactionAt: number;
};

function clamp(value: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

function deriveMood(state: PetState): PetMood {
  const average =
    (state.needs.hunger + state.needs.energy + state.needs.hygiene + state.needs.affection) / 4;
  if (average > 75) return "happy";
  if (average < 35 && state.needs.energy < 45) return "sleepy";
  if (average < 45) return "grumpy";
  return "calm";
}

function mutateNeeds(
  state: PetState,
  updates: Partial<PetState["needs"]>,
  extra: Partial<Pick<PetState, "coins" | "behavior">> = {}
) {
  const nextState: PetState = {
    ...state,
    ...extra,
    needs: {
      hunger: clamp(updates.hunger ?? state.needs.hunger),
      energy: clamp(updates.energy ?? state.needs.energy),
      hygiene: clamp(updates.hygiene ?? state.needs.hygiene),
      affection: clamp(updates.affection ?? state.needs.affection)
    },
    lastUpdatedAt: Date.now()
  };
  nextState.mood = deriveMood(nextState);
  nextState.behavior = extra.behavior ?? state.behavior;
  return nextState;
}

async function syncBounds(
  workAreaRef: MutableRefObject<WindowBounds | null>,
  boundsRef: MutableRefObject<WindowBounds | null>
) {
  const [workArea, bounds] = await Promise.all([
    window.petApi.getWorkArea(),
    window.petApi.getWindowBounds()
  ]);
  workAreaRef.current = workArea;
  boundsRef.current = bounds;
}

const floorYFor = (workArea: WindowBounds, bounds: WindowBounds) =>
  workArea.y + workArea.height - bounds.height;
const isNearCorner = (bounds: WindowBounds, workArea: WindowBounds) =>
  Math.abs(bounds.x - (workArea.x + 8)) < 24 ||
  Math.abs(bounds.x - (workArea.x + workArea.width - bounds.width - 8)) < 24;
const distanceToCursor = (bounds: WindowBounds, cursor: ScreenPoint) =>
  Math.hypot(cursor.x - (bounds.x + bounds.width / 2), cursor.y - (bounds.y + bounds.height / 2));
const detectMouseInterest = (bounds: WindowBounds, cursor: ScreenPoint, workArea: WindowBounds) =>
  cursor.y > workArea.y + workArea.height - 260 && distanceToCursor(bounds, cursor) < 220;

function animationFor(pet: PetState, override: TimedAnimationOverride | null) {
  if (override && Date.now() < override.until) return override.animation;
  switch (pet.behavior) {
    case "moving":
      return "walk";
    case "resting":
      return "sleep";
    case "seeking":
      return "seek";
    case "observing":
      return "look";
    default:
      return pet.mood === "happy" ? "content" : "idle";
  }
}

export function App() {
  const [pet, setPet] = useState<PetState>(defaultState);
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [facing, setFacing] = useState<Facing>("left");
  const [workBuddyStatus, setWorkBuddyStatus] = useState<string | null>(null);
  const { skin } = usePetSkin("/pets/mochi/manifest.json");
  const petRef = useRef(pet);
  const workAreaRef = useRef<WindowBounds | null>(null);
  const boundsRef = useRef<WindowBounds | null>(null);
  const draggingRef = useRef<{ offsetX: number; offsetY: number } | null>(null);
  const animationOverrideRef = useRef<TimedAnimationOverride | null>(null);
  const controllerRef = useRef<BehaviorController>({
    roamUntil: 0,
    pauseUntil: 0,
    observeUntil: 0,
    sleepUntil: 0,
    nextDecisionAt: 0,
    lastMouseNoticeAt: 0,
    cornerLoiterUntil: 0,
    recentReleaseUntil: 0,
    lastIdleReactionAt: 0
  });

  useEffect(() => {
    petRef.current = pet;
  }, [pet]);

  useEffect(() => {
    let mounted = true;
    void syncBounds(workAreaRef, boundsRef);
    void window.petApi.loadState().then((snapshot) => mounted && setPet(snapshot.state)).catch(() => undefined);
    void window.petApi.loadSettings().then((next) => mounted && setSettings(next)).catch(() => undefined);
    const unsubscribe = window.petApi.onSettingsChanged((next) => setSettings(next));
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setPet((current) =>
        mutateNeeds(current, {
          hunger: current.needs.hunger - 0.8,
          energy: current.needs.energy - 0.35,
          hygiene: current.needs.hygiene - 0.2,
          affection: current.needs.affection - 0.15
        })
      );
    }, 12000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void window.petApi.saveState({ state: petRef.current });
    }, 15000);
    const flush = () => void window.petApi.saveState({ state: petRef.current });
    window.addEventListener("beforeunload", flush);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("beforeunload", flush);
    };
  }, []);

  useEffect(() => {
    void window.petApi.toggleIgnoreMouseEvents(settings.clickThrough);
  }, [settings.clickThrough]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (animationOverrideRef.current && Date.now() > animationOverrideRef.current.until) {
        animationOverrideRef.current = null;
      }
    }, 120);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!settings.aiEnabled || !settings.actions.autoRoam) {
      controllerRef.current.roamUntil = 0;
      controllerRef.current.observeUntil = 0;
      controllerRef.current.sleepUntil = 0;
      controllerRef.current.cornerLoiterUntil = 0;
      setPet((current) => ({ ...current, behavior: draggingRef.current ? current.behavior : "idle" }));
      return;
    }

    let cancelled = false;
    const timer = window.setInterval(async () => {
      if (cancelled || draggingRef.current) return;
      if (!boundsRef.current || !workAreaRef.current) await syncBounds(workAreaRef, boundsRef);
      const bounds = boundsRef.current;
      const workArea = workAreaRef.current;
      if (!bounds || !workArea) return;

      const now = Date.now();
      const controller = controllerRef.current;
      const floorY = floorYFor(workArea, bounds);
      const petState = petRef.current;
      const cursor = await window.petApi.getCursorPoint();
      const mouseInteresting = detectMouseInterest(bounds, cursor, workArea);

      if (mouseInteresting) setFacing(cursor.x < bounds.x + bounds.width / 2 ? "left" : "right");

      if (
        now > controller.lastIdleReactionAt + 7000 &&
        !mouseInteresting &&
        now > controller.roamUntil &&
        now > controller.pauseUntil &&
        Math.random() < 0.015
      ) {
        controller.lastIdleReactionAt = now;
        const lowEnergy = petState.needs.energy < 34;
        const available: SpriteAnimationName[] = [];
        if (settings.actions.lookAround) available.push("look");
        if (settings.actions.stretch) available.push("stretch");
        if (settings.actions.yawn) available.push("yawn");
        if (available.length === 0) {
          controller.lastIdleReactionAt = now + 2000;
        } else {
          const animation: SpriteAnimationName = lowEnergy
            ? settings.actions.yawn && Math.random() < 0.6
              ? "yawn"
              : settings.actions.stretch
                ? "stretch"
                : "look"
            : available[Math.floor(Math.random() * available.length)];
          const duration = animation === "look" ? 900 : 1300;
          controller.observeUntil = now + duration;
          controller.pauseUntil = controller.observeUntil;
          animationOverrideRef.current = { animation, until: now + duration };
          setFacing(Math.random() > 0.5 ? "left" : "right");
          setPet((current) => ({ ...current, behavior: "observing" }));
          return;
        }
      }

      if (petState.needs.energy < 24 && settings.actions.sleepCorner) {
        controller.roamUntil = 0;
        controller.sleepUntil = Math.max(controller.sleepUntil, now + 3200);
        controller.pauseUntil = controller.sleepUntil;
        setPet((current) => (current.behavior === "resting" ? current : { ...current, behavior: "resting" }));
        return;
      } else {
        controller.sleepUntil = 0;
      }

      if (
        settings.actions.mouseAttention &&
        mouseInteresting &&
        petState.needs.energy >= 24 &&
        now - controller.lastMouseNoticeAt > 5000 &&
        now > controller.recentReleaseUntil
      ) {
        controller.lastMouseNoticeAt = now;
        controller.observeUntil = now + 1400;
        controller.pauseUntil = now + 900;
        controller.roamUntil = Math.max(controller.roamUntil, now + 500);
        animationOverrideRef.current = { animation: "look", until: now + 950 };
        setPet((current) => ({ ...current, behavior: "observing" }));
        return;
      }

      if (now < controller.observeUntil) {
        setPet((current) => ({ ...current, behavior: "observing" }));
        return;
      }
      if (settings.actions.cornerLoiter && now < controller.cornerLoiterUntil && isNearCorner(bounds, workArea)) {
        setPet((current) => ({ ...current, behavior: "observing" }));
        return;
      }
      if (now < controller.pauseUntil) {
        setPet((current) => ({ ...current, behavior: petState.needs.energy < 24 ? "resting" : "pausing" }));
        return;
      }

      if (now < controller.roamUntil) {
        if (Math.random() < 0.03) {
          setFacing((current) => (current === "left" ? "right" : "left"));
        }
        setPet((current) => ({
          ...current,
          behavior: petState.needs.energy < 24 || mouseInteresting ? "seeking" : "moving"
        }));
        return;
      }

      if (now >= controller.nextDecisionAt) {
        if (settings.actions.idleObserve && Math.random() < 0.28) {
          controller.observeUntil = now + 900 + Math.random() * 1400;
          controller.pauseUntil = controller.observeUntil;
          controller.nextDecisionAt = controller.observeUntil + 500;
          setFacing(Math.random() > 0.5 ? "left" : "right");
          setPet((current) => ({ ...current, behavior: "observing" }));
          return;
        }
        controller.roamUntil = now + 1200 + Math.random() * 1800;
        controller.pauseUntil = controller.roamUntil;
        controller.nextDecisionAt = controller.pauseUntil + 900 + Math.random() * 1500;
        controller.cornerLoiterUntil =
          settings.actions.cornerLoiter && isNearCorner(bounds, workArea)
            ? controller.pauseUntil + 1200 + Math.random() * 1600
            : 0;
        if (Math.random() < 0.72) {
          setFacing(Math.random() > 0.5 ? "left" : "right");
        }
        setPet((current) => ({
          ...current,
          behavior: petState.needs.energy < 24 || mouseInteresting ? "seeking" : "moving"
        }));
        return;
      }

      if (bounds.y !== floorY) {
        boundsRef.current = { ...bounds, y: floorY };
        await window.petApi.moveWindowTo(bounds.x, floorY);
      }
      setPet((current) => ({ ...current, behavior: "idle" }));
    }, 48);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [settings]);

  useEffect(() => {
    const handleMove = async (event: PointerEvent) => {
      const drag = draggingRef.current;
      if (!drag) return;
      if (!boundsRef.current || !workAreaRef.current) await syncBounds(workAreaRef, boundsRef);
      const bounds = boundsRef.current;
      const workArea = workAreaRef.current;
      if (!bounds || !workArea) return;
      const x = Math.min(workArea.x + workArea.width - bounds.width, Math.max(workArea.x, event.screenX - drag.offsetX));
      const y = Math.min(workArea.y + workArea.height - bounds.height, Math.max(workArea.y, event.screenY - drag.offsetY));
      if (event.movementX !== 0) setFacing(event.movementX < 0 ? "left" : "right");
      controllerRef.current.roamUntil = 0;
      controllerRef.current.pauseUntil = 0;
      controllerRef.current.cornerLoiterUntil = 0;
      boundsRef.current = { ...bounds, x, y };
      await window.petApi.moveWindowTo(x, y);
    };

    const handleUp = () => {
      if (!draggingRef.current) return;
      draggingRef.current = null;
      controllerRef.current.pauseUntil = Date.now() + 800;
      controllerRef.current.observeUntil = Date.now() + 800;
      controllerRef.current.recentReleaseUntil = Date.now() + 1800;
      animationOverrideRef.current = { animation: "land", until: Date.now() + 520 };
      setPet((current) => ({ ...current, behavior: "observing" }));
    };
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };
  }, []);

  useEffect(() => {
    if (!workBuddyStatus) {
      return;
    }
    const timer = window.setTimeout(() => {
      setWorkBuddyStatus(null);
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [workBuddyStatus]);

  const saveSettings = async (next: AppSettings) => {
    setSettings(next);
    await window.petApi.saveSettings(next);
  };

  const handleOpenWorkBuddy = async () => {
    const result = await openWorkBuddyApp();
    setWorkBuddyStatus(result.message);
  };

  return (
    <main className="app-shell">
      <PetCard
        animation={animationFor(pet, animationOverrideRef.current)}
        mood={pet.mood}
        behavior={pet.behavior}
        facing={facing}
        skin={skin}
        name={pet.name}
        level={pet.level}
        workBuddyStatus={workBuddyStatus}
        onFeed={() => {
          if (settings.actions.feedReact) {
            animationOverrideRef.current = { animation: "content", until: Date.now() + 1100 };
          }
          controllerRef.current.pauseUntil = Date.now() + 1000;
          setPet((current) =>
            mutateNeeds(current, { hunger: current.needs.hunger + 18, affection: current.needs.affection + 4 }, { coins: Math.max(0, current.coins - 6), behavior: "observing" })
          );
        }}
        onPet={() => {
          if (settings.actions.petReact) {
            animationOverrideRef.current = { animation: "happy", until: Date.now() + 700 };
          }
          controllerRef.current.pauseUntil = Date.now() + 700;
          setPet((current) => mutateNeeds(current, { affection: current.needs.affection + 12, energy: current.needs.energy - 3 }));
        }}
        onRest={() => {
          if (settings.actions.restReact) {
            animationOverrideRef.current = { animation: "sleep", until: Date.now() + 1600 };
          }
          controllerRef.current.pauseUntil = Date.now() + 1600;
          controllerRef.current.sleepUntil = Date.now() + 1600;
          setPet((current) => mutateNeeds(current, { energy: current.needs.energy + 20, hygiene: current.needs.hygiene - 5 }, { behavior: "resting" }));
        }}
        onHoverStart={() => {
          if (!settings.actions.hoverNotice) {
            return;
          }
          if (draggingRef.current) return;
          const current = petRef.current;
          if (current.behavior === "moving" || current.behavior === "resting") return;
          animationOverrideRef.current = { animation: "look", until: Date.now() + 650 };
          controllerRef.current.observeUntil = Math.max(controllerRef.current.observeUntil, Date.now() + 650);
          setPet((state) => ({ ...state, behavior: "observing" }));
        }}
        onPointerDown={async (event: ReactPointerEvent<HTMLDivElement>) => {
          const bounds = await window.petApi.getWindowBounds();
          if (!bounds) return;
          boundsRef.current = bounds;
          draggingRef.current = { offsetX: event.screenX - bounds.x, offsetY: event.screenY - bounds.y };
          controllerRef.current.roamUntil = 0;
          animationOverrideRef.current = { animation: "seek", until: Date.now() + 500 };
          setPet((current) => ({ ...current, behavior: "seeking" }));
        }}
        onContextMenu={(event: ReactMouseEvent<HTMLDivElement>) => {
          event.preventDefault();
          void window.petApi.showContextMenu();
        }}
        onOpenSettings={() => {
          void window.petApi.openSettingsWindow();
        }}
        onOpenWorkBuddy={() => {
          void handleOpenWorkBuddy();
        }}
      />
    </main>
  );
}
