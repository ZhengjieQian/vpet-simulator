import { useEffect, useState } from "react";
import { builtInSkin } from "./petSprites";
import type { AnimationDefinition, PetSkinManifest, SpriteAnimationName } from "./petSprites";

const animationNames: SpriteAnimationName[] = [
  "idle",
  "walk",
  "sleep",
  "seek",
  "happy",
  "content",
  "look",
  "stretch",
  "yawn",
  "land"
];

interface RawManifest {
  id?: string;
  name?: string;
  animations?: Partial<
    Record<
      SpriteAnimationName,
      {
        fps?: number;
        frames?: string[];
      }
    >
  >;
}

function normalizeAnimation(
  animation: SpriteAnimationName,
  raw: RawManifest["animations"]
): AnimationDefinition {
  const fallback = builtInSkin.animations[animation]!;
  const source = raw?.[animation];

  if (!source?.frames?.length) {
    return fallback;
  }

  return {
    fps: source.fps && source.fps > 0 ? source.fps : fallback.fps,
    frames: source.frames
  };
}

export function usePetSkin(manifestUrl: string) {
  const [skin, setSkin] = useState<PetSkinManifest>(builtInSkin);
  const [skinSource, setSkinSource] = useState<"external" | "builtin">("builtin");

  useEffect(() => {
    let active = true;

    async function loadSkin() {
      try {
        const response = await fetch(manifestUrl, { cache: "no-store" });
        if (!response.ok) {
          throw new Error(`Failed to load manifest: ${response.status}`);
        }

        const raw = (await response.json()) as RawManifest;
        const animations = Object.fromEntries(
          animationNames.map((name) => [name, normalizeAnimation(name, raw.animations)])
        ) as Record<SpriteAnimationName, AnimationDefinition>;

        if (!active) {
          return;
        }

        setSkin({
          id: raw.id ?? "external-skin",
          name: raw.name ?? "External Skin",
          animations
        });
        setSkinSource("external");
      } catch {
        if (!active) {
          return;
        }

        setSkin(builtInSkin);
        setSkinSource("builtin");
      }
    }

    void loadSkin();

    return () => {
      active = false;
    };
  }, [manifestUrl]);

  return { skin, skinSource };
}
