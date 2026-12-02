"use client";
// motion.tsx — small animation building blocks used across the site.
// Everything respects the "reduce motion" setting on the visitor's device.
import { useEffect, useRef, useState } from "react";
import { MotionConfig, animate, motion, useInView, useReducedMotion } from "motion/react";
import type { HTMLMotionProps, Variants } from "motion/react";
import { cn } from "@/lib/utils";

/** Wrap the app once: follows the device's "reduce motion" setting. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

export const EASE = [0.22, 1, 0.36, 1] as const;

/** Fades and lifts content into view as you scroll to it. */
export function Reveal({
  children,
  delay = 0,
  y = 18,
  className,
  ...rest
}: { children: React.ReactNode; delay?: number; y?: number; className?: string } & Omit<HTMLMotionProps<"div">, "children">) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay, ease: EASE }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

const staggerParent: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const staggerChild: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};

/** A list whose children appear one after another. */
export function Stagger({ children, className, as = "div" }: { children: React.ReactNode; className?: string; as?: "div" | "ul" | "ol" }) {
  const Comp = as === "ul" ? motion.ul : as === "ol" ? motion.ol : motion.div;
  return (
    <Comp variants={staggerParent} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-40px" }} className={className}>
      {children}
    </Comp>
  );
}
export function StaggerItem({ children, className, as = "div" }: { children: React.ReactNode; className?: string; as?: "div" | "li" }) {
  const Comp = as === "li" ? motion.li : motion.div;
  return (
    <Comp variants={staggerChild} className={className}>
      {children}
    </Comp>
  );
}

/** A number that counts up to its value when it comes into view (and when it changes). */
export function CountUp({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  duration = 1.2,
  className,
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-20px" });
  const reduce = useReducedMotion();
  const last = useRef(0);
  const fmt = (n: number) =>
    `${prefix}${n.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;

  useEffect(() => {
    const el = ref.current;
    if (!el || !inView) return;
    if (reduce) {
      el.textContent = fmt(value);
      last.current = value;
      return;
    }
    const controls = animate(last.current, value, {
      duration,
      ease: EASE,
      onUpdate: (v) => {
        el.textContent = fmt(v);
      },
    });
    last.current = value;
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, inView, reduce]);

  return (
    <span ref={ref} className={cn("tabular", className)}>
      {fmt(reduce ? value : 0)}
    </span>
  );
}

/** A bar that grows to `pct` (0–100) when it comes into view. */
export function GrowBar({ pct, className, barClassName, delay = 0 }: { pct: number; className?: string; barClassName?: string; delay?: number }) {
  return (
    <div className={cn("h-2 overflow-hidden rounded-full bg-secondary", className)}>
      <motion.div
        className={cn("h-full rounded-full", barClassName)}
        initial={{ width: 0 }}
        whileInView={{ width: `${Math.max(1.5, Math.min(100, pct))}%` }}
        animate={{ width: `${Math.max(1.5, Math.min(100, pct))}%` }}
        viewport={{ once: true }}
        transition={{ duration: 1.1, delay, ease: EASE }}
      />
    </div>
  );
}

/** True after the component has been on screen for `ms` (for small entrance cues). */
export function useAfter(ms: number) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setDone(true), ms);
    return () => clearTimeout(t);
  }, [ms]);
  return done;
}
