import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(useGSAP, ScrollTrigger, ScrollToPlugin, SplitText);

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Smoothly scroll to a section selector using GSAP ScrollToPlugin,
 * accounting for the sticky 64px navigation bar.
 */
export function scrollToSection(selector, offsetY = 72) {
  if (typeof window === 'undefined') return;
  const target = document.querySelector(selector);
  if (!target) return;

  if (prefersReducedMotion()) {
    target.scrollIntoView();
    return;
  }

  gsap.to(window, {
    duration: 0.75,
    scrollTo: { y: target, offsetY },
    ease: 'power3.inOut',
  });
}

export { gsap, ScrollTrigger, ScrollToPlugin, SplitText, useGSAP };
