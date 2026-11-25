
"use client";

import { useEffect, useRef } from "react";

type ScrollRevealProps = {
  children: React.ReactNode;
  className?: string;
  direction?: "up" | "left" | "right";
  delay?: 0 | 1 | 2 | 3 | 4 | 5;
};

export default function ScrollReveal({
  children,
  className = "",
  direction = "up",
  delay = 0,
}: ScrollRevealProps) {
  const elementRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = elementRef.current;

    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          element.classList.add("cci-visible");
          observer.unobserve(element);
        }
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  const directionClass = {
    up: "cci-reveal",
    left: "cci-reveal-left",
    right: "cci-reveal-right",
  }[direction];

  const delayClass = delay > 0 ? `cci-delay-${delay}` : "";

  return (
    <div
      ref={elementRef}
      className={`${directionClass} ${delayClass} ${className}`}
    >
      {children}
    </div>
  );
}
