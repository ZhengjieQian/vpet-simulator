import type { ActionKey, AppSettings, PetState } from "../../shared/types";

interface ActionItem {
  key: ActionKey;
  label: string;
  description: string;
}

interface ActionGroup {
  id: string;
  title: string;
  items: ActionItem[];
}

interface SettingsPanelProps {
  isOpen: boolean;
  settings: AppSettings;
  pet: PetState;
  actionGroups: ActionGroup[];
  onClose: () => void;
  onToggleSetting: (key: "aiEnabled" | "clickThrough", value: boolean) => void;
  onToggleAction: (key: ActionKey, value: boolean) => void;
  onQuit: () => void;
}

const detailRows: Array<{ key: keyof PetState["needs"]; label: string }> = [
  { key: "hunger", label: "Hunger" },
  { key: "energy", label: "Energy" },
  { key: "hygiene", label: "Hygiene" },
  { key: "affection", label: "Affection" }
];

const sidebarSections = [
  { id: "overview", label: "Overview" },
  { id: "behavior", label: "Behavior" },
  { id: "actions", label: "Actions" },
  { id: "status", label: "Pet Status" },
  { id: "details", label: "Pet Details" },
  { id: "system", label: "System" }
];

export function SettingsPanel({
  isOpen,
  settings,
  pet,
  actionGroups,
  onClose,
  onToggleSetting,
  onToggleAction,
  onQuit
}: SettingsPanelProps) {
  return (
    <aside className={`settings-panel ${isOpen ? "settings-panel--open" : ""}`}>
      <div className="settings-panel__header">
        <div>
          <p className="eyebrow">Menu</p>
          <h2>Pet Control Center</h2>
          <p className="settings-panel__subtitle">
            Manage behaviors, inspect pet data, and reserve space for future systems.
          </p>
        </div>
        <button onClick={onClose} type="button">
          Close
        </button>
      </div>

      <div className="settings-panel__layout">
        <div className="settings-panel__sidebar">
          <div className="settings-panel__nav-card">
            <p className="eyebrow">Sections</p>
            <div className="settings-panel__nav-list">
              {sidebarSections.map((section) => (
                <a href={`#${section.id}`} key={section.id}>
                  {section.label}
                </a>
              ))}
            </div>
          </div>

          <div className="settings-panel__pet-card">
            <p className="eyebrow">Current Pet</p>
            <h3>{pet.name}</h3>
            <div className="settings-panel__pet-meta">
              <span>Lv. {pet.level}</span>
              <span>{pet.mood}</span>
              <span>{pet.behavior}</span>
            </div>
          </div>
        </div>

        <div className="settings-panel__content">
          <section className="settings-panel__section" id="overview">
            <p className="eyebrow">Overview</p>
            <div className="settings-panel__overview-grid">
              <div className="settings-panel__overview-card">
                <strong>Desktop Presence</strong>
                <p>The pet runs in a dedicated desktop window while this menu stays separate.</p>
              </div>
              <div className="settings-panel__overview-card">
                <strong>Current Status</strong>
                <p>
                  {pet.name} is currently <b>{pet.behavior}</b> with a <b>{pet.mood}</b> mood.
                </p>
              </div>
            </div>
          </section>

          <section className="settings-panel__section" id="behavior">
            <p className="eyebrow">Behavior</p>
            <div className="settings-panel__toggle-list">
              <label className="settings-panel__toggle-card">
                <div>
                  <strong>Auto roam</strong>
                  <p>Let the pet patrol across the desktop edge automatically.</p>
                </div>
                <input
                  checked={settings.aiEnabled}
                  onChange={(event) => onToggleSetting("aiEnabled", event.target.checked)}
                  type="checkbox"
                />
              </label>

              <label className="settings-panel__toggle-card">
                <div>
                  <strong>Click-through</strong>
                  <p>Make the pet window ignore mouse clicks until disabled again.</p>
                </div>
                <input
                  checked={settings.clickThrough}
                  onChange={(event) => onToggleSetting("clickThrough", event.target.checked)}
                  type="checkbox"
                />
              </label>
            </div>
          </section>

          <section className="settings-panel__section" id="actions">
            <p className="eyebrow">Actions</p>
            <div className="settings-panel__action-groups">
              {actionGroups.map((group) => (
                <div className="settings-panel__action-group" key={group.id}>
                  <strong>{group.title}</strong>
                  <div className="settings-panel__toggle-list">
                    {group.items.map((item) => (
                      <label className="settings-panel__toggle-card" key={item.key}>
                        <div>
                          <span>{item.label}</span>
                          <p>{item.description}</p>
                        </div>
                        <input
                          checked={settings.actions[item.key]}
                          onChange={(event) => onToggleAction(item.key, event.target.checked)}
                          type="checkbox"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="settings-panel__section" id="status">
            <p className="eyebrow">Pet Status</p>
            <div className="settings-panel__status-list">
              {detailRows.map((row) => (
                <div className="settings-panel__status-row" key={row.key}>
                  <div className="settings-panel__status-head">
                    <span>{row.label}</span>
                    <span>{Math.round(pet.needs[row.key])}</span>
                  </div>
                  <div className="settings-panel__status-track">
                    <div
                      className="settings-panel__status-fill"
                      style={{ width: `${pet.needs[row.key]}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="settings-panel__section" id="details">
            <p className="eyebrow">Pet Details</p>
            <div className="settings-panel__details-grid">
              <div className="settings-panel__detail-card">
                <strong>Identity</strong>
                <div className="settings-panel__detail-list">
                  <span>Name: {pet.name}</span>
                  <span>Level: {pet.level}</span>
                  <span>Mood: {pet.mood}</span>
                  <span>Behavior: {pet.behavior}</span>
                  <span>Coins: {pet.coins}</span>
                </div>
              </div>

              <div className="settings-panel__detail-card">
                <strong>Runtime</strong>
                <div className="settings-panel__detail-list">
                  <span>Auto roam: {settings.aiEnabled ? "enabled" : "disabled"}</span>
                  <span>Click-through: {settings.clickThrough ? "enabled" : "disabled"}</span>
                  <span>Updated: {new Date(pet.lastUpdatedAt).toLocaleTimeString()}</span>
                </div>
              </div>
            </div>
          </section>

          <section className="settings-panel__section" id="system">
            <p className="eyebrow">System</p>
            <div className="settings-panel__system-card">
              <p>
                This window is structured for future expansion. Inventory, skins, progression, and
                debug tools can all live here without changing the layout model again.
              </p>
              <p>
                WorkBuddy integration is now available at the shell level: double-click the pet to
                try opening WorkBuddy. Task dispatch is reserved for a later hover input workflow.
              </p>
            </div>
          </section>
        </div>
      </div>

      <div className="settings-panel__actions">
        <button className="button-secondary" onClick={onClose} type="button">
          Back
        </button>
        <button className="button-danger" onClick={onQuit} type="button">
          Quit App
        </button>
      </div>
    </aside>
  );
}
