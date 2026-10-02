import { domAnimation, LazyMotion, m } from "motion/react";
import type { ReactNode } from "react";
import { steppedEase } from "./stepped-ease.ts";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion.ts";

const OFFSET_PX = 8;
const DURATION_S = 0.4;
const STEPS = 4;
const ease = steppedEase(STEPS);

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Seconds to wait once the element is in view; used to stagger siblings. */
  delay?: number;
}

/**
 * Fades and lifts its content in once when it scrolls into view, in a few hard steps. The offset is
 * a transform, so nothing shifts layout. With reduced motion it renders a plain element, already
 * in its final state.
 */
export function Reveal({ children, className, delay = 0 }: RevealProps) {
  const reduceMotion = usePrefersReducedMotion();
  if (reduceMotion) return <div className={className}>{children}</div>;
  return (
    // `m` plus the synchronous `domAnimation` bundle keeps motion's footprint well below `motion`.
    <LazyMotion features={domAnimation} strict>
      <m.div
        className={className}
        initial={{ opacity: 0, y: OFFSET_PX }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: DURATION_S, delay, ease }}
      >
        {children}
      </m.div>
    </LazyMotion>
  );
}
