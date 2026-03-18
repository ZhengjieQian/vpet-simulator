export type SpriteAnimationName =
  | "idle"
  | "walk"
  | "sleep"
  | "seek"
  | "happy"
  | "content"
  | "look"
  | "stretch"
  | "yawn"
  | "land";
export type Facing = "left" | "right";

export interface AnimationDefinition {
  fps: number;
  frames: string[];
}

export interface PetSkinManifest {
  id: string;
  name: string;
  animations: Partial<Record<SpriteAnimationName, AnimationDefinition>>;
}

interface FrameOptions {
  bodyOffsetY: number;
  eyeScaleY: number;
  mouthCurve: number;
  shadowScale: number;
  blushOpacity: number;
  earRotate: number;
  accent: string;
  outline: string;
}

function encodeSvg(svg: string) {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function createFrame({
  bodyOffsetY,
  eyeScaleY,
  mouthCurve,
  shadowScale,
  blushOpacity,
  earRotate,
  accent,
  outline
}: FrameOptions) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192">
      <defs>
        <linearGradient id="fur" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stop-color="#ffe7ae" />
          <stop offset="60%" stop-color="#ffcb72" />
          <stop offset="100%" stop-color="#f2a250" />
        </linearGradient>
        <linearGradient id="belly" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stop-color="#fff3db" />
          <stop offset="100%" stop-color="#ffe5ba" />
        </linearGradient>
        <filter id="shadow" x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow dx="0" dy="8" stdDeviation="6" flood-color="#6d4824" flood-opacity="0.22"/>
        </filter>
      </defs>
      <ellipse cx="96" cy="170" rx="${48 * shadowScale}" ry="${8 * shadowScale}" fill="rgba(125,84,46,0.2)"/>
      <g filter="url(#shadow)" transform="translate(0 ${bodyOffsetY})">
        <g transform="rotate(${-18 + earRotate} 58 48)">
          <path d="M43 78 C38 50 42 24 62 18 C75 16 84 25 83 42 C82 60 72 72 58 80 Z" fill="#f6b05f" stroke="${outline}" stroke-width="3"/>
          <path d="M54 72 C50 52 53 35 65 30 C72 29 76 35 75 46 C74 58 68 67 58 73 Z" fill="#ffb1b2"/>
        </g>
        <g transform="rotate(${18 - earRotate} 134 48)">
          <path d="M149 78 C154 50 150 24 130 18 C117 16 108 25 109 42 C110 60 120 72 134 80 Z" fill="#f6b05f" stroke="${outline}" stroke-width="3"/>
          <path d="M138 72 C142 52 139 35 127 30 C120 29 116 35 117 46 C118 58 124 67 134 73 Z" fill="#ffb1b2"/>
        </g>
        <path d="M44 108 C44 66 69 40 96 40 C123 40 148 66 148 108 C148 142 126 162 96 162 C66 162 44 142 44 108 Z" fill="url(#fur)" stroke="${outline}" stroke-width="4"/>
        <ellipse cx="96" cy="129" rx="30" ry="24" fill="url(#belly)"/>
        <ellipse cx="76" cy="89" rx="6" ry="${9 * eyeScaleY}" fill="#4d2c14"/>
        <ellipse cx="116" cy="89" rx="6" ry="${9 * eyeScaleY}" fill="#4d2c14"/>
        <ellipse cx="68" cy="105" rx="10" ry="5" fill="rgba(255,135,129,${blushOpacity})"/>
        <ellipse cx="124" cy="105" rx="10" ry="5" fill="rgba(255,135,129,${blushOpacity})"/>
        <path d="M88 108 Q96 ${108 + mouthCurve} 104 108" fill="none" stroke="#7c3e20" stroke-width="4" stroke-linecap="round"/>
        <path d="M75 58 C82 48 94 46 96 46 C98 46 110 48 117 58" fill="none" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>
      </g>
    </svg>
  `;

  return encodeSvg(svg);
}

function buildAnimation(frames: FrameOptions[], fps: number): AnimationDefinition {
  return {
    fps,
    frames: frames.map(createFrame)
  };
}

export const spriteAnimations: Record<SpriteAnimationName, AnimationDefinition> = {
  idle: buildAnimation(
    [
      { bodyOffsetY: 0, eyeScaleY: 1, mouthCurve: 6, shadowScale: 1, blushOpacity: 0.45, earRotate: 0, accent: "#ffffff", outline: "#9e6231" },
      { bodyOffsetY: -2, eyeScaleY: 1, mouthCurve: 5, shadowScale: 1.02, blushOpacity: 0.42, earRotate: 2, accent: "#fff8df", outline: "#9e6231" },
      { bodyOffsetY: 0, eyeScaleY: 0.2, mouthCurve: 5, shadowScale: 1, blushOpacity: 0.45, earRotate: -1, accent: "#ffffff", outline: "#9e6231" },
      { bodyOffsetY: 1, eyeScaleY: 1, mouthCurve: 6, shadowScale: 0.98, blushOpacity: 0.48, earRotate: -2, accent: "#fff1cb", outline: "#9e6231" }
    ],
    4
  ),
  walk: buildAnimation(
    [
      { bodyOffsetY: 0, eyeScaleY: 1, mouthCurve: 5, shadowScale: 0.98, blushOpacity: 0.35, earRotate: -4, accent: "#fff2c6", outline: "#9e6231" },
      { bodyOffsetY: -4, eyeScaleY: 1, mouthCurve: 7, shadowScale: 1.06, blushOpacity: 0.4, earRotate: 3, accent: "#ffffff", outline: "#9e6231" },
      { bodyOffsetY: 0, eyeScaleY: 1, mouthCurve: 5, shadowScale: 0.98, blushOpacity: 0.35, earRotate: 4, accent: "#fff2c6", outline: "#9e6231" },
      { bodyOffsetY: -3, eyeScaleY: 1, mouthCurve: 7, shadowScale: 1.05, blushOpacity: 0.4, earRotate: -3, accent: "#ffffff", outline: "#9e6231" }
    ],
    8
  ),
  sleep: buildAnimation(
    [
      { bodyOffsetY: 2, eyeScaleY: 0.15, mouthCurve: 2, shadowScale: 1.04, blushOpacity: 0.25, earRotate: -1, accent: "#b7dcff", outline: "#8e6f4f" },
      { bodyOffsetY: 5, eyeScaleY: 0.15, mouthCurve: 1, shadowScale: 1.08, blushOpacity: 0.22, earRotate: 0, accent: "#b7dcff", outline: "#8e6f4f" },
      { bodyOffsetY: 2, eyeScaleY: 0.15, mouthCurve: 2, shadowScale: 1.04, blushOpacity: 0.25, earRotate: 1, accent: "#b7dcff", outline: "#8e6f4f" },
      { bodyOffsetY: 0, eyeScaleY: 0.15, mouthCurve: 2, shadowScale: 1.01, blushOpacity: 0.2, earRotate: 0, accent: "#b7dcff", outline: "#8e6f4f" }
    ],
    3
  ),
  seek: buildAnimation(
    [
      { bodyOffsetY: -1, eyeScaleY: 1.1, mouthCurve: 8, shadowScale: 1.01, blushOpacity: 0.55, earRotate: -5, accent: "#ff8d8a", outline: "#9e6231" },
      { bodyOffsetY: -3, eyeScaleY: 1.1, mouthCurve: 9, shadowScale: 1.05, blushOpacity: 0.58, earRotate: 3, accent: "#ff8d8a", outline: "#9e6231" },
      { bodyOffsetY: -1, eyeScaleY: 1.1, mouthCurve: 8, shadowScale: 1.01, blushOpacity: 0.55, earRotate: 5, accent: "#ff8d8a", outline: "#9e6231" },
      { bodyOffsetY: 0, eyeScaleY: 1.1, mouthCurve: 8, shadowScale: 0.99, blushOpacity: 0.52, earRotate: -3, accent: "#ff8d8a", outline: "#9e6231" }
    ],
    7
  ),
  happy: buildAnimation(
    [
      { bodyOffsetY: -2, eyeScaleY: 1, mouthCurve: 10, shadowScale: 1, blushOpacity: 0.5, earRotate: -3, accent: "#fff9ff", outline: "#9e6231" },
      { bodyOffsetY: -5, eyeScaleY: 0.2, mouthCurve: 12, shadowScale: 1.08, blushOpacity: 0.58, earRotate: 2, accent: "#fff9ff", outline: "#9e6231" },
      { bodyOffsetY: -2, eyeScaleY: 1, mouthCurve: 10, shadowScale: 1, blushOpacity: 0.5, earRotate: 3, accent: "#fff9ff", outline: "#9e6231" },
      { bodyOffsetY: 0, eyeScaleY: 1, mouthCurve: 9, shadowScale: 0.97, blushOpacity: 0.48, earRotate: -2, accent: "#fff9ff", outline: "#9e6231" }
    ],
    6
  ),
  content: buildAnimation(
    [
      { bodyOffsetY: -1, eyeScaleY: 0.85, mouthCurve: 8, shadowScale: 1, blushOpacity: 0.52, earRotate: -2, accent: "#fff9ff", outline: "#9e6231" },
      { bodyOffsetY: -2, eyeScaleY: 0.75, mouthCurve: 10, shadowScale: 1.03, blushOpacity: 0.56, earRotate: 2, accent: "#fff9ff", outline: "#9e6231" },
      { bodyOffsetY: 0, eyeScaleY: 0.85, mouthCurve: 8, shadowScale: 0.99, blushOpacity: 0.5, earRotate: -1, accent: "#fff9ff", outline: "#9e6231" }
    ],
    4
  ),
  look: buildAnimation(
    [
      { bodyOffsetY: 0, eyeScaleY: 1, mouthCurve: 4, shadowScale: 1, blushOpacity: 0.4, earRotate: -4, accent: "#fff8df", outline: "#9e6231" },
      { bodyOffsetY: -1, eyeScaleY: 1, mouthCurve: 4, shadowScale: 1.01, blushOpacity: 0.4, earRotate: 5, accent: "#fff8df", outline: "#9e6231" },
      { bodyOffsetY: 0, eyeScaleY: 1, mouthCurve: 5, shadowScale: 1, blushOpacity: 0.42, earRotate: -3, accent: "#fff8df", outline: "#9e6231" }
    ],
    4
  ),
  stretch: buildAnimation(
    [
      { bodyOffsetY: 2, eyeScaleY: 0.25, mouthCurve: 6, shadowScale: 1.06, blushOpacity: 0.38, earRotate: -2, accent: "#fff4d4", outline: "#9e6231" },
      { bodyOffsetY: -6, eyeScaleY: 0.25, mouthCurve: 7, shadowScale: 1.14, blushOpacity: 0.36, earRotate: 6, accent: "#fff4d4", outline: "#9e6231" },
      { bodyOffsetY: -3, eyeScaleY: 1, mouthCurve: 6, shadowScale: 1.08, blushOpacity: 0.4, earRotate: 2, accent: "#fff4d4", outline: "#9e6231" },
      { bodyOffsetY: 1, eyeScaleY: 1, mouthCurve: 5, shadowScale: 1, blushOpacity: 0.38, earRotate: -2, accent: "#fff4d4", outline: "#9e6231" }
    ],
    5
  ),
  yawn: buildAnimation(
    [
      { bodyOffsetY: 1, eyeScaleY: 0.2, mouthCurve: 8, shadowScale: 1.02, blushOpacity: 0.28, earRotate: -1, accent: "#d3e8ff", outline: "#8e6f4f" },
      { bodyOffsetY: 2, eyeScaleY: 0.2, mouthCurve: 16, shadowScale: 1.06, blushOpacity: 0.24, earRotate: 1, accent: "#d3e8ff", outline: "#8e6f4f" },
      { bodyOffsetY: 1, eyeScaleY: 0.2, mouthCurve: 14, shadowScale: 1.04, blushOpacity: 0.24, earRotate: 0, accent: "#d3e8ff", outline: "#8e6f4f" },
      { bodyOffsetY: 0, eyeScaleY: 0.4, mouthCurve: 6, shadowScale: 1, blushOpacity: 0.22, earRotate: -1, accent: "#d3e8ff", outline: "#8e6f4f" }
    ],
    4
  ),
  land: buildAnimation(
    [
      { bodyOffsetY: 6, eyeScaleY: 1.1, mouthCurve: 3, shadowScale: 1.2, blushOpacity: 0.45, earRotate: 7, accent: "#ffffff", outline: "#9e6231" },
      { bodyOffsetY: -2, eyeScaleY: 0.8, mouthCurve: 4, shadowScale: 0.96, blushOpacity: 0.4, earRotate: -4, accent: "#ffffff", outline: "#9e6231" },
      { bodyOffsetY: 1, eyeScaleY: 1, mouthCurve: 5, shadowScale: 1.02, blushOpacity: 0.42, earRotate: 2, accent: "#ffffff", outline: "#9e6231" }
    ],
    8
  )
};

export const builtInSkin: PetSkinManifest = {
  id: "builtin-mochi",
  name: "Built-in Mochi",
  animations: spriteAnimations
};
