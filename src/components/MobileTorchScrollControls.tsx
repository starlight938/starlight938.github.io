import { useEffect, useRef } from 'react';

interface MobileTorchScrollControlsProps {
  lightsOn: boolean;
  studioOpen: boolean;
}

export function MobileTorchScrollControls({
  lightsOn,
  studioOpen,
}: MobileTorchScrollControlsProps) {
  const lockedScrollYRef = useRef(0);

  // Lock mobile scrolling while lights are off (and studio is closed) so finger movement guides the torch,
  // and restore normal scrolling as soon as lights are turned on.
  useEffect(() => {
    if (lightsOn || studioOpen) {
      document.documentElement.classList.remove('torch-scroll-locked');
      return;
    }

    const isMobileViewport = () => window.innerWidth < 768;

    lockedScrollYRef.current = window.scrollY;

    const syncLockClass = () => {
      if (isMobileViewport()) {
        document.documentElement.classList.add('torch-scroll-locked');
      } else {
        document.documentElement.classList.remove('torch-scroll-locked');
      }
    };

    syncLockClass();
    window.addEventListener('resize', syncLockClass);

    const handleTouchMove = (e: TouchEvent) => {
      if (!isMobileViewport()) return;
      e.preventDefault();
    };

    const handleWheel = (e: WheelEvent) => {
      if (!isMobileViewport()) return;
      e.preventDefault();
    };

    const handleScrollGuard = () => {
      if (!isMobileViewport()) return;
      if (Math.abs(window.scrollY - lockedScrollYRef.current) > 1) {
        window.scrollTo(0, lockedScrollYRef.current);
      }
    };

    document.addEventListener('touchmove', handleTouchMove, { passive: false, capture: true });
    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('scroll', handleScrollGuard, { passive: true });

    return () => {
      window.removeEventListener('resize', syncLockClass);
      document.removeEventListener('touchmove', handleTouchMove, { capture: true });
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('scroll', handleScrollGuard);
      document.documentElement.classList.remove('torch-scroll-locked');
    };
  }, [lightsOn, studioOpen]);

  return null;
}
