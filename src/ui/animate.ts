/**
 * Smooth, reduced-motion-aware UI animation helpers.
 */

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Smoothly roll a numeric counter from `from` to `to` using requestAnimationFrame.
 * Returns a cancel function. Skips immediately when prefers-reduced-motion is enabled.
 */
export function animateCountUp(
  el: HTMLElement | null,
  from: number,
  to: number,
  durationMs: number,
  format: (value: number) => string
): () => void {
  if (!el) return () => {};
  if (prefersReducedMotion() || durationMs <= 0 || from === to) {
    el.textContent = format(to);
    return () => {};
  }

  let rafId = 0;
  let cancelled = false;
  const start = performance.now();

  const step = (now: number) => {
    if (cancelled) return;
    const t = Math.min(1, (now - start) / durationMs);
    // Ease-out cubic
    const eased = 1 - Math.pow(1 - t, 3);
    const val = Math.round(from + (to - from) * eased);
    el.textContent = format(val);
    if (t < 1) {
      rafId = window.requestAnimationFrame(step);
    } else {
      el.textContent = format(to);
    }
  };

  el.textContent = format(from);
  rafId = window.requestAnimationFrame(step);

  return () => {
    cancelled = true;
    if (rafId) window.cancelAnimationFrame(rafId);
  };
}

/**
 * Subtle interactive 3D tilt & sunset specular glare on desktop fine-pointer devices.
 * Automatically disabled on touch devices, active inputs, and prefers-reduced-motion.
 */
export function bindCardTilt(container: HTMLElement): () => void {
  if (typeof window === 'undefined' || prefersReducedMotion()) return () => {};
  if (typeof window.matchMedia === 'function' && !window.matchMedia('(pointer: fine)').matches) {
    return () => {};
  }

  const card = container.querySelector<HTMLElement>('.dispatch-slip:not(.slip-round)');
  if (!card) return () => {};

  const onMove = (e: PointerEvent) => {
    const rect = card.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const rx = (0.5 - py) * 5; // +-2.5deg
    const ry = (px - 0.5) * 6; // +-3deg
    card.style.setProperty('--tilt-rx', `${rx.toFixed(2)}deg`);
    card.style.setProperty('--tilt-ry', `${ry.toFixed(2)}deg`);
    card.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`);
    card.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`);
    card.classList.add('is-tilting');
  };

  const onLeave = () => {
    card.style.setProperty('--tilt-rx', '0deg');
    card.style.setProperty('--tilt-ry', '0deg');
    card.classList.remove('is-tilting');
  };

  card.addEventListener('pointermove', onMove);
  card.addEventListener('pointerleave', onLeave);

  return () => {
    card.removeEventListener('pointermove', onMove);
    card.removeEventListener('pointerleave', onLeave);
  };
}

/**
 * Format time remaining until local midnight as HH:MM:SS.
 */
export function formatCountdownToMidnight(now: Date = new Date()): string {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0
  );
  const diffSec = Math.max(0, Math.floor((nextMidnight.getTime() - now.getTime()) / 1000));
  const hrs = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const mins = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const secs = String(diffSec % 60).padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
}
