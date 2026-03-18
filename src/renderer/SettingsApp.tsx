import { useEffect, useState } from "react";
import type { ActionKey, AppSettings, PetState } from "../shared/types";
import { SettingsPanel } from "./components/SettingsPanel";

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

const defaultPet: PetState = {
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

const actionGroups = [
  {
    id: "movement",
    title: "Locomotion",
    items: [
      { key: "autoRoam" as ActionKey, label: "Auto roam", description: "Allow autonomous floor-edge movement." },
      { key: "idleObserve" as ActionKey, label: "Idle observe", description: "Pause and look around between routes." },
      { key: "cornerLoiter" as ActionKey, label: "Corner loiter", description: "Stay and observe at screen corners." },
      { key: "sleepCorner" as ActionKey, label: "Sleep corner", description: "Go to a corner when energy gets low." }
    ]
  },
  {
    id: "micro",
    title: "Micro Actions",
    items: [
      { key: "lookAround" as ActionKey, label: "Look around", description: "Use small glance and attention motions." },
      { key: "stretch" as ActionKey, label: "Stretch", description: "Trigger stretch animations while idle." },
      { key: "yawn" as ActionKey, label: "Yawn", description: "Trigger yawn motions when low on energy." },
      { key: "landRecover" as ActionKey, label: "Land recover", description: "Play a recovery animation after drag release." }
    ]
  },
  {
    id: "interaction",
    title: "Interaction",
    items: [
      { key: "feedReact" as ActionKey, label: "Feed react", description: "Show a stronger satisfied reaction after feeding." },
      { key: "petReact" as ActionKey, label: "Pet react", description: "Show a positive reaction when petted." },
      { key: "restReact" as ActionKey, label: "Rest react", description: "Play a rest transition when manually resting." },
      { key: "hoverNotice" as ActionKey, label: "Hover notice", description: "Notice the cursor when hovering over the pet." },
      { key: "mouseAttention" as ActionKey, label: "Mouse attention", description: "React to nearby mouse movement along the floor band." }
    ]
  }
];

export function SettingsApp() {
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [pet, setPet] = useState<PetState>(defaultPet);

  useEffect(() => {
    let mounted = true;

    void window.petApi.loadSettings().then((next) => mounted && setSettings(next));
    void window.petApi.loadState().then((snapshot) => mounted && setPet(snapshot.state));

    const unsubscribe = window.petApi.onSettingsChanged((next) => {
      setSettings(next);
    });

    const timer = window.setInterval(() => {
      void window.petApi.loadState().then((snapshot) => setPet(snapshot.state));
    }, 5000);

    return () => {
      mounted = false;
      unsubscribe();
      window.clearInterval(timer);
    };
  }, []);

  const saveSettings = async (next: AppSettings) => {
    setSettings(next);
    await window.petApi.saveSettings(next);
  };

  return (
    <div className="settings-window-shell">
      <SettingsPanel
        actionGroups={actionGroups}
        isOpen
        settings={settings}
        pet={pet}
        onClose={() => window.close()}
        onQuit={() => {
          void window.petApi.quitApp();
        }}
        onToggleSetting={(key, value) => {
          void saveSettings({ ...settings, [key]: value });
        }}
        onToggleAction={(key, value) => {
          const next = {
            ...settings,
            aiEnabled: key === "autoRoam" ? value : settings.aiEnabled,
            actions: { ...settings.actions, [key]: value }
          };
          void saveSettings(next);
        }}
      />
    </div>
  );
}
