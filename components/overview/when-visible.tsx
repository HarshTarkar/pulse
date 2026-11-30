"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Renders `fallback` until the box scrolls into view. Used so phones don't
 * download and run the charting library for charts that are off screen.
 */
export function WhenVisible({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setVisible(true);
        observer.disconnect();
      },
      // At least a quarter of the chart should be on screen.
      { threshold: 0.25 },
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="size-full">
      {visible ? children : fallback}
    </div>
  );
}
