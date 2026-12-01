'use client';

import React, { useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  /** Animate direct children one after another instead of the block as a whole. */
  stagger?: boolean;
  as?: 'div' | 'section' | 'ul';
}

/** Fades content up as it scrolls into view. Static for reduced-motion users. */
export function Reveal({ children, className = '', stagger = false, as = 'div' }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const el = ref.current;
        if (!el) return;
        const targets = stagger ? Array.from(el.children) : [el];
        gsap.from(targets, {
          opacity: 0,
          y: 40,
          duration: 1,
          ease: 'power3.out',
          stagger: stagger ? 0.1 : 0,
          scrollTrigger: { trigger: el, start: 'top 85%', once: true },
        });
      });
      return () => mm.revert();
    },
    { scope: ref }
  );

  const Tag = as as React.ElementType;
  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}
