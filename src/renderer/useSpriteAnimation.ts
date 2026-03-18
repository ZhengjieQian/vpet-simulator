import { useEffect, useState } from "react";
import { builtInSkin } from "./petSprites";
import type { AnimationDefinition, PetSkinManifest, SpriteAnimationName } from "./petSprites";

function resolveAnimation(skin: PetSkinManifest, animation: SpriteAnimationName): AnimationDefinition {
  return skin.animations[animation] ?? builtInSkin.animations[animation]!;
}

export function useSpriteAnimation(animation: SpriteAnimationName, skin: PetSkinManifest = builtInSkin) {
  const config = resolveAnimation(skin, animation);
  const [frameIndex, setFrameIndex] = useState(0);

  useEffect(() => {
    setFrameIndex(0);
    const timer = window.setInterval(() => {
      setFrameIndex((current) => (current + 1) % config.frames.length);
    }, 1000 / config.fps);

    return () => {
      window.clearInterval(timer);
    };
  }, [animation, config.fps, config.frames.length]);

  return config.frames[frameIndex];
}
