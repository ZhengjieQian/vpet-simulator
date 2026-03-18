import { useState } from "react";
import type { MouseEvent, PointerEvent } from "react";
import type { PetBehavior, PetMood } from "../../shared/types";
import type { Facing, PetSkinManifest, SpriteAnimationName } from "../petSprites";
import { useSpriteAnimation } from "../useSpriteAnimation";

interface PetCardProps {
  mood: PetMood;
  behavior: PetBehavior;
  animation: SpriteAnimationName;
  facing: Facing;
  skin: PetSkinManifest;
  name: string;
  level: number;
  workBuddyStatus: string | null;
  onFeed: () => void;
  onPet: () => void;
  onRest: () => void;
  onOpenSettings: () => void;
  onOpenWorkBuddy: () => void;
  onHoverStart: () => void;
  onPointerDown: (event: PointerEvent<HTMLDivElement>) => void;
  onContextMenu: (event: MouseEvent<HTMLDivElement>) => void;
}

const moodLabelMap: Record<PetMood, string> = {
  happy: "Happy bounce",
  calm: "Idle sway",
  sleepy: "Sleep drift",
  grumpy: "Storm cloud"
};

export function PetCard({
  mood,
  behavior,
  animation,
  facing,
  skin,
  name,
  level,
  workBuddyStatus,
  onFeed,
  onPet,
  onRest,
  onOpenSettings,
  onOpenWorkBuddy,
  onHoverStart,
  onPointerDown,
  onContextMenu
}: PetCardProps) {
  const frameSrc = useSpriteAnimation(animation, skin);
  const [hovered, setHovered] = useState(false);
  const summary = `${name} · ${moodLabelMap[mood]} · ${skin.name}`;

  return (
    <section
      className={`pet-card ${hovered ? "pet-card--hovered" : ""}`}
      onMouseEnter={() => {
        setHovered(true);
        onHoverStart();
      }}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="pet-card__meta">
        <span className="pet-card__chip">{name}</span>
        <span className="pet-card__chip">Lv. {level}</span>
        <span className="pet-card__chip">{skin.name}</span>
      </div>

      {workBuddyStatus ? <div className="pet-card__bubble">{workBuddyStatus}</div> : null}

      <div
        className={`pet-avatar pet-avatar--${mood} pet-avatar--behavior-${behavior}`}
        onContextMenu={onContextMenu}
        onDoubleClick={onOpenWorkBuddy}
        onPointerDown={onPointerDown}
        title={summary}
      >
        <div className={`pet-sprite pet-sprite--${facing}`}>
          <img alt={`${name} sprite`} className="pet-sprite__image" draggable={false} src={frameSrc} />
        </div>
      </div>

      <div className="pet-actions pet-actions--left">
        <button className="pet-action pet-action--secondary" onClick={onOpenSettings} type="button">
          Menu
        </button>
      </div>

      <div className="pet-actions pet-actions--bottom">
        <button className="pet-action" onClick={onFeed} type="button">
          Feed
        </button>
        <button className="pet-action" onClick={onPet} type="button">
          Pet
        </button>
        <button className="pet-action" onClick={onRest} type="button">
          Rest
        </button>
      </div>
    </section>
  );
}
