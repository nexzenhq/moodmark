import { useId } from "react";
import { cn } from "@/lib/utils";

const NOISE = {
  // Grain scale: higher is finer, lower is coarser.
  size: 1.1,
  // Layered detail. Keep between 1 and 4.
  detail: 2,
  // Changes the random pattern without changing its character.
  seed: 2,
  // Contrast of the grain, from 0 to 1.
  density: 0.83,
  // Strength of the complete effect, from 0 to 1.
  opacity: 0.25,
  // "multi" produces RGB grain; "mono" produces grayscale grain.
  colorMode: "multi" as "multi" | "mono",
};

type NoiseProps = {
  className?: string;
};

export function Noise({ className }: NoiseProps) {
  const filterId = useId();
  const densityOffset = (1 - NOISE.density) / 2;

  return (
    <svg
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 h-full w-full",
        className,
      )}
      preserveAspectRatio="none"
      style={{ opacity: NOISE.opacity }}
    >
      <filter
        id={filterId}
        x="0"
        y="0"
        width="100%"
        height="100%"
        colorInterpolationFilters="sRGB"
      >
        <feTurbulence
          type="fractalNoise"
          baseFrequency={`${NOISE.size} ${NOISE.size}`}
          numOctaves={NOISE.detail}
          seed={NOISE.seed}
          stitchTiles="stitch"
          result="noise"
        />
        {NOISE.colorMode === "mono" && (
          <feColorMatrix
            in="noise"
            type="saturate"
            values="0"
            result="coloredNoise"
          />
        )}
        <feComponentTransfer
          in={NOISE.colorMode === "mono" ? "coloredNoise" : "noise"}
        >
          <feFuncR
            type="linear"
            slope={NOISE.density}
            intercept={densityOffset}
          />
          <feFuncG
            type="linear"
            slope={NOISE.density}
            intercept={densityOffset}
          />
          <feFuncB
            type="linear"
            slope={NOISE.density}
            intercept={densityOffset}
          />
        </feComponentTransfer>
      </filter>
      <rect width="100%" height="100%" filter={`url(#${filterId})`} />
    </svg>
  );
}
