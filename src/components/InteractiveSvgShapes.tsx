import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { useEffect } from 'react';

export function InteractiveSvgShapes() {
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const smoothX = useSpring(rawX, { stiffness: 70, damping: 24, mass: 0.6 });
  const smoothY = useSpring(rawY, { stiffness: 70, damping: 24, mass: 0.6 });

  const xSlow = useTransform(smoothX, [-1, 1], [-18, 18]);
  const ySlow = useTransform(smoothY, [-1, 1], [-14, 14]);
  const xFast = useTransform(smoothX, [-1, 1], [24, -24]);
  const yFast = useTransform(smoothY, [-1, 1], [18, -18]);
  const rotateRing = useTransform(smoothX, [-1, 1], [-8, 8]);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      rawX.set(nx);
      rawY.set(ny);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [rawX, rawY]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none"
    >
      {/* Top-right geometric curved arc */}
      <motion.svg
        style={{ x: xSlow, y: ySlow, rotate: rotateRing }}
        className="absolute -top-24 -right-24 w-[480px] h-[480px] opacity-35 dark:opacity-25"
        viewBox="0 0 400 400"
        fill="none"
      >
        <defs>
          <linearGradient id="pcd-arc-grad-1" x1="0" y1="0" x2="400" y2="400" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.65" />
            <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#818cf8" stopOpacity="0.1" />
          </linearGradient>
        </defs>
        <circle cx="200" cy="200" r="150" stroke="url(#pcd-arc-grad-1)" strokeWidth="2" strokeDasharray="10 14" />
        <circle cx="200" cy="200" r="108" stroke="url(#pcd-arc-grad-1)" strokeWidth="1.5" />
        <path
          d="M90 220 C140 120, 260 120, 310 220"
          stroke="url(#pcd-arc-grad-1)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="148" cy="158" r="5" fill="#38bdf8" opacity="0.65" />
        <circle cx="264" cy="166" r="4" fill="#6366f1" opacity="0.65" />
      </motion.svg>

      {/* Bottom-left rounded prism vector */}
      <motion.svg
        style={{ x: xFast, y: yFast }}
        className="absolute -bottom-20 -left-20 w-[420px] h-[420px] opacity-30 dark:opacity-20"
        viewBox="0 0 400 400"
        fill="none"
      >
        <defs>
          <linearGradient id="pcd-poly-grad" x1="0" y1="400" x2="400" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.15" />
          </linearGradient>
        </defs>
        <polygon
          points="200,48 334,126 334,274 200,352 66,274 66,126"
          stroke="url(#pcd-poly-grad)"
          strokeWidth="2"
          fill="url(#pcd-poly-grad)"
          fillOpacity="0.14"
        />
        <polygon
          points="200,98 292,150 292,250 200,302 108,250 108,150"
          stroke="url(#pcd-poly-grad)"
          strokeWidth="1.5"
          strokeDasharray="6 8"
        />
      </motion.svg>

      {/* Subtle architectural dot matrix */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.18] dark:opacity-[0.12]">
        <defs>
          <pattern id="pcd-dot-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill="currentColor" className="text-slate-500 dark:text-slate-300" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#pcd-dot-grid)" />
      </svg>
    </div>
  );
}
