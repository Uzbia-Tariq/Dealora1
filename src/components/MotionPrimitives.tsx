"use client";

import React, { useEffect, useState } from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
} from "framer-motion";

const LUXE_EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Global MotionConfig honoring user reduced-motion preferences.
 */
export function MotionRoot({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ ease: LUXE_EASE, duration: 0.65 }}>
      {children}
    </MotionConfig>
  );
}

/**
 * Thin emerald-to-champagne reading progress hairline anchored below the viewport top.
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      style={{ scaleX, transformOrigin: "0% 50%" }}
      className="fixed top-0 left-0 right-0 z-50 h-[2.5px] bg-gradient-to-r from-[#0B5D47] via-[#137A5E] to-[#C79A3E] pointer-events-none"
      aria-hidden="true"
    />
  );
}

/**
 * Cinematic opening brand curtain for first visit per session (~1.15s total).
 * Clean editorial split-wipe reveal so it feels like a luxury flagship opening — never sluggish.
 */
export function OpeningSplashCurtain() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const seen = sessionStorage.getItem("dealora_intro_seen_v2");
      if (seen) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      setVisible(true);
      sessionStorage.setItem("dealora_intro_seen_v2", "1");
      const timer = window.setTimeout(() => setVisible(false), 1250);
      return () => window.clearTimeout(timer);
    } catch {
      // Ignore storage errors
    }
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="dealora-splash"
          initial={{ y: "0%" }}
          exit={{ y: "-100%" }}
          transition={{ duration: 0.72, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0C0D10] text-white"
          aria-hidden="true"
        >
          {/* Ambient radial glow */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(11,93,71,0.38),transparent_58%)]" />

          <div className="relative flex flex-col items-center overflow-hidden px-6 text-center">
            <motion.div
              initial={{ scale: 0.75, opacity: 0, rotate: -6 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ duration: 0.52, ease: LUXE_EASE }}
              className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0B5D47] to-[#137A5E] font-serif text-2xl font-bold text-white shadow-[0_0_40px_rgba(19,122,94,0.45)] ring-1 ring-white/20"
            >
              D
            </motion.div>

            <div className="overflow-hidden">
              <motion.p
                initial={{ y: "105%" }}
                animate={{ y: "0%" }}
                transition={{ duration: 0.58, delay: 0.12, ease: LUXE_EASE }}
                className="font-serif text-4xl font-semibold tracking-[0.14em] text-white sm:text-5xl"
              >
                DEALORA
              </motion.p>
            </div>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.34, ease: LUXE_EASE }}
              className="mt-2.5 text-[11px] font-medium uppercase tracking-[0.32em] text-[#D4AE5E]"
            >
              Pakistan&apos;s Shopping Intelligence
            </motion.p>

            {/* Sleek progress hairline */}
            <div className="mt-7 h-[1.5px] w-44 overflow-hidden rounded-full bg-white/15">
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: "0%" }}
                transition={{ duration: 0.9, delay: 0.1, ease: [0.65, 0, 0.35, 1] }}
                className="h-full w-full bg-gradient-to-r from-[#137A5E] via-[#D4AE5E] to-[#137A5E]"
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Masked editorial text reveal for hero display headlines.
 */
export function RevealLine({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <span className={`block overflow-hidden ${className}`}>
      <motion.span
        initial={{ y: "108%", opacity: 0 }}
        animate={{ y: "0%", opacity: 1 }}
        transition={{ duration: 0.78, delay, ease: LUXE_EASE }}
        className="block"
      >
        {children}
      </motion.span>
    </span>
  );
}

/**
 * Below-the-fold scroll reveal with crisp GPU-composited translate + opacity.
 */
export function ScrollReveal({
  children,
  delay = 0,
  y = 24,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.65, delay, ease: LUXE_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Staggered grid wrapper for product cards & category tiles.
 */
export function StaggerGrid({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.08 }}
      variants={{
        hidden: {},
        show: {
          transition: { staggerChildren: 0.065, delayChildren: 0.04 },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 20, scale: 0.985 },
        show: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.56, ease: LUXE_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Interactive cursor-tracked spotlight wrapper for hero editorial showcase.
 */
export function SpotlightCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const background = useMotionTemplate`radial-gradient(280px circle at ${mouseX}px ${mouseY}px, rgba(19, 122, 94, 0.12), transparent 70%)`;

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const { left, top } = e.currentTarget.getBoundingClientRect();
    mouseX.set(e.clientX - left);
    mouseY.set(e.clientY - top);
  }

  return (
    <div onMouseMove={handleMouseMove} className={`group relative overflow-hidden ${className}`}>
      <motion.div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

/**
 * Floating kinetic entrance wrapper for hero collage cards.
 */
export function HeroFloatCard({
  children,
  delay = 0.2,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 36, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.85, delay, ease: LUXE_EASE }}
      whileHover={{ y: -6, scale: 1.02, transition: { duration: 0.28, ease: LUXE_EASE } }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
