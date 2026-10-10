import { type CSSProperties, useEffect, useState } from "react";
import { usePrefersReducedMotion } from "../../../ui/usePrefersReducedMotion.ts";
import "./AvatarSwap.css";

const INTERVAL_MS = 3000;
/** Every band of the wipe is fully drawn at this point (see the keyframes in AvatarSwap.css). */
const SWAP_AT_MS = 370;
const BANDS = 10;

interface AvatarSwapProps {
  /** Shown in order, starting with the first; they loop forever. */
  sources: readonly string[];
  alt: string;
  size: number;
}

/**
 * Cycles through photos of the same person. Each change is hidden behind stepped bands in the theme
 * accent, so the swap reads as a pixel-art transition. With reduced motion the photos swap in place.
 */
export function AvatarSwap({ sources, alt, size }: AvatarSwapProps) {
  const reduceMotion = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);
  const [wipe, setWipe] = useState(0);
  const count = sources.length;

  useEffect(() => {
    if (count < 2) return;
    const next = () => setIndex((i) => (i + 1) % count);
    let swap: ReturnType<typeof setTimeout> | undefined;
    const interval = setInterval(() => {
      if (reduceMotion) return next();
      setWipe((w) => w + 1);
      swap = setTimeout(next, SWAP_AT_MS);
    }, INTERVAL_MS);
    return () => {
      clearInterval(interval);
      clearTimeout(swap);
    };
  }, [count, reduceMotion]);

  return (
    <div className="avatar-swap" style={{ width: size, height: size }}>
      {sources.map((src, i) => {
        const active = i === index;
        return (
          // Every photo stays mounted so the next one is already decoded when its turn comes.
          <img
            key={src}
            className="avatar-swap__photo"
            data-active={active}
            src={src}
            alt={active ? alt : ""}
            aria-hidden={active ? undefined : true}
            width={size}
            height={size}
          />
        );
      })}
      {wipe > 0 && !reduceMotion && (
        // A new key restarts the CSS animation on every swap.
        <div key={wipe} className="avatar-swap__wipe" aria-hidden="true">
          {Array.from(
            { length: BANDS },
            (_, i) => (
              <span
                key={i}
                className="avatar-swap__band"
                style={{ "--band": i } as CSSProperties}
              />
            ),
          )}
        </div>
      )}
    </div>
  );
}
