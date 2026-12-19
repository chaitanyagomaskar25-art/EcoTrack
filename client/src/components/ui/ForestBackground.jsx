import { useEffect, useRef } from 'react';

/**
 * Full-viewport forest backdrop with a subtle scroll-driven zoom-in/zoom-out
 * depth effect shared across all EcoTrack pages.
 * Uses direct DOM refs inside rAF to avoid React re-renders on scroll.
 */
export default function ForestBackground() {
  const imgRef = useRef(null);
  const overlayRef = useRef(null);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }

    let frameId = null;
    const updateScroll = () => {
      frameId = null;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      const scale = 1 + progress * 0.45;
      const translateY = -progress * 2.5;
      const overlayOpacity = 0.24 + progress * 0.16;

      if (imgRef.current) {
        imgRef.current.style.transform = `scale(${scale}) translate3d(0, ${translateY}%, 0)`;
      }
      if (overlayRef.current) {
        overlayRef.current.style.opacity = String(overlayOpacity);
      }
    };

    const handleScroll = () => {
      if (frameId === null) {
        frameId = window.requestAnimationFrame(updateScroll);
      }
    };

    updateScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (frameId !== null) window.cancelAnimationFrame(frameId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#031d0f]"
    >
      <img
        ref={imgRef}
        src="/images/hero-forest-aerial.jpg"
        alt=""
        className="h-full w-full object-cover object-center transition-transform duration-150 ease-out will-change-transform"
      />
      <div
        ref={overlayRef}
        style={{ opacity: 0.24 }}
        className="absolute inset-0 bg-[#031d0f] transition-opacity duration-150"
      />
    </div>
  );
}
