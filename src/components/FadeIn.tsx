"use client";

import { useEffect, useRef, useState } from "react";

interface FadeInProps {
  children: React.ReactNode;
  delay?: number;
  direction?: "up" | "left" | "right";
  className?: string;
}

export default function FadeIn({
  children,
  delay = 0,
  direction = "up",
  className = "",
}: FadeInProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let revealTimer: ReturnType<typeof setTimeout> | undefined;
    const node = ref.current;
    const cappedDelay = Math.min(Math.max(delay, 0), 300);

    // Garantia de fallback caso IntersectionObserver não dispare em algum viewport
    const safetyTimer = setTimeout(() => setVisible(true), cappedDelay + 700);

    if (!node || typeof IntersectionObserver === "undefined") {
      revealTimer = setTimeout(() => setVisible(true), cappedDelay);
      return () => {
        clearTimeout(safetyTimer);
        if (revealTimer) clearTimeout(revealTimer);
      };
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          revealTimer = setTimeout(() => setVisible(true), cappedDelay);
          observer.disconnect();
        }
      },
      { threshold: 0.01, rootMargin: "150px 0px" }
    );
    observer.observe(node);

    return () => {
      observer.disconnect();
      clearTimeout(safetyTimer);
      if (revealTimer) clearTimeout(revealTimer);
    };
  }, [delay]);

  const transforms: Record<string, string> = {
    up: "translateY(24px)",
    left: "translateX(-24px)",
    right: "translateX(24px)",
  };

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translate(0,0)" : transforms[direction],
        transition: `opacity 0.55s ease, transform 0.55s ease`,
      }}
    >
      {children}
    </div>
  );
}
