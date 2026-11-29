"use client";

import { useLayoutEffect, useRef } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";

const format = (n: number) => Math.round(n).toLocaleString("en-GB");

/**
 * A number that counts up from zero when it first appears, and tweens when it changes later.
 * The server renders the final value, so it is correct before JavaScript loads and for
 * anyone who prefers reduced motion.
 */
export function CountUp({ value, suffix = "" }: { value: number; suffix?: string }) {
  const reduce = useReducedMotion();
  const current = useMotionValue(value);
  const text = useTransform(current, (v) => `${format(v)}${suffix}`);
  const mounted = useRef(false);

  // Layout effect: on a client-side mount the 0 is in place before the first paint.
  useLayoutEffect(() => {
    if (reduce) {
      current.set(value);
      return;
    }
    if (!mounted.current) {
      mounted.current = true;
      current.set(0);
    }
    const controls = animate(current, value, { duration: 0.9, ease: [0.16, 1, 0.3, 1] });
    return () => controls.stop();
  }, [value, reduce, current]);

  return <motion.span>{text}</motion.span>;
}
