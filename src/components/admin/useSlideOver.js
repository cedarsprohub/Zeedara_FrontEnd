import { useCallback, useEffect, useRef, useState } from "react";

const SLIDE_MS = 300;

// Drives a panel that slides in from the right on mount and back out before
// it's removed. `onClosed` runs once the exit animation has finished (it
// usually navigates away from the panel's route).
export function useSlideOver(onClosed) {
  const [isShown, setIsShown] = useState(false);
  const timer = useRef(null);

  // The first frame renders off-screen so the browser has a start position
  // to animate from.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setIsShown(true));
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer.current);
    };
  }, []);

  const close = useCallback(() => {
    if (timer.current) return;
    setIsShown(false);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    timer.current = setTimeout(() => {
      timer.current = null;
      onClosed();
    }, reduced ? 0 : SLIDE_MS);
  }, [onClosed]);

  return { isShown, close };
}
