"use client";

import { useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface MotionSceneProps {
  children: ReactNode;
}

export default function MotionScene({ children }: MotionSceneProps) {
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = scope.current;
      if (!root) return;

      const motion = gsap.matchMedia();

      motion.add("(prefers-reduced-motion: no-preference)", () => {
        const nav = root.querySelector<HTMLElement>('[data-motion="nav"]');
        if (nav) {
          gsap.from(nav, {
            autoAlpha: 0,
            y: -16,
            duration: 0.65,
            ease: "power2.out",
          });
        }

        const heroElements = gsap.utils.toArray<HTMLElement>(
          '[data-motion="hero"]',
          root
        );
        if (heroElements.length) {
          gsap.from(heroElements, {
            autoAlpha: 0,
            y: 24,
            duration: 0.85,
            stagger: 0.12,
            delay: 0.05,
            ease: "power3.out",
          });
        }

        gsap
          .utils.toArray<HTMLElement>('[data-motion="reveal"]', root)
          .forEach((element) => {
            gsap.from(element, {
              autoAlpha: 0,
              y: 26,
              duration: 0.72,
              ease: "power2.out",
              scrollTrigger: {
                trigger: element,
                start: "top 88%",
                once: true,
              },
            });
          });

        gsap
          .utils.toArray<HTMLElement>('[data-motion="stagger"]', root)
          .forEach((group) => {
            const items = group.querySelectorAll<HTMLElement>(
              "[data-motion-item]"
            );
            if (!items.length) return;

            gsap.from(items, {
              autoAlpha: 0,
              y: 20,
              duration: 0.62,
              stagger: 0.09,
              ease: "power2.out",
              scrollTrigger: {
                trigger: group,
                start: "top 90%",
                once: true,
              },
            });
          });
      });

      return () => motion.revert();
    },
    { scope }
  );

  return (
    <div ref={scope} className="contents">
      {children}
    </div>
  );
}
