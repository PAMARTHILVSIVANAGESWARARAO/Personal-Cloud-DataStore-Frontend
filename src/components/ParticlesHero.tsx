import { tsParticles, type Container, type ISourceOptions } from '@tsparticles/engine';
import { loadSlim } from '@tsparticles/slim';
import { useEffect, useId, useRef } from 'react';
import { THEME_COLORS, type ThemeColor, type ThemeMode } from '../types/cloud.ts';

interface ParticlesHeroProps {
  themeColor: ThemeColor;
  themeMode: ThemeMode;
  className?: string;
}

let slimInitPromise: Promise<void> | null = null;

function ensureSlimLoaded(): Promise<void> {
  if (!slimInitPromise) {
    slimInitPromise = loadSlim(tsParticles).catch((err) => {
      slimInitPromise = null;
      throw err;
    });
  }
  return slimInitPromise;
}

const SOFT_BACKGROUNDS: Record<ThemeColor, { light: string; dark: string }> = {
  red: {
    light: 'radial-gradient(circle at 28% 25%, rgba(244,63,94,0.12), transparent 58%), radial-gradient(circle at 75% 75%, rgba(220,38,38,0.09), transparent 55%), linear-gradient(135deg, #fffafa 0%, #fff1f2 100%)',
    dark: 'radial-gradient(circle at 28% 25%, rgba(248,113,113,0.16), transparent 58%), radial-gradient(circle at 75% 75%, rgba(251,113,133,0.12), transparent 55%), linear-gradient(135deg, #160c0f 0%, #241218 100%)',
  },
  orange: {
    light: 'radial-gradient(circle at 28% 25%, rgba(249,115,22,0.12), transparent 58%), radial-gradient(circle at 75% 75%, rgba(245,158,11,0.10), transparent 55%), linear-gradient(135deg, #fffbf6 0%, #fff1e4 100%)',
    dark: 'radial-gradient(circle at 28% 25%, rgba(251,146,60,0.16), transparent 58%), radial-gradient(circle at 75% 75%, rgba(251,191,36,0.11), transparent 55%), linear-gradient(135deg, #150e08 0%, #24180e 100%)',
  },
  blue: {
    light: 'radial-gradient(circle at 28% 25%, rgba(37,99,235,0.12), transparent 58%), radial-gradient(circle at 75% 75%, rgba(14,165,233,0.10), transparent 55%), linear-gradient(135deg, #f8fbff 0%, #edf4ff 100%)',
    dark: 'radial-gradient(circle at 28% 25%, rgba(96,165,250,0.17), transparent 58%), radial-gradient(circle at 75% 75%, rgba(56,189,248,0.12), transparent 55%), linear-gradient(135deg, #0b1222 0%, #111d36 100%)',
  },
  green: {
    light: 'radial-gradient(circle at 28% 25%, rgba(22,163,74,0.12), transparent 58%), radial-gradient(circle at 75% 75%, rgba(16,185,129,0.10), transparent 55%), linear-gradient(135deg, #f6fdf9 0%, #e9fbf0 100%)',
    dark: 'radial-gradient(circle at 28% 25%, rgba(74,222,128,0.15), transparent 58%), radial-gradient(circle at 75% 75%, rgba(52,211,153,0.11), transparent 55%), linear-gradient(135deg, #08150f 0%, #10251c 100%)',
  },
  purple: {
    light: 'radial-gradient(circle at 28% 25%, rgba(124,58,237,0.12), transparent 58%), radial-gradient(circle at 75% 75%, rgba(192,38,211,0.10), transparent 55%), linear-gradient(135deg, #faf8ff 0%, #f1ebff 100%)',
    dark: 'radial-gradient(circle at 28% 25%, rgba(167,139,250,0.17), transparent 58%), radial-gradient(circle at 75% 75%, rgba(232,121,249,0.11), transparent 55%), linear-gradient(135deg, #100b20 0%, #1c1336 100%)',
  },
  gold: {
    light: 'radial-gradient(circle at 28% 25%, rgba(217,119,6,0.12), transparent 58%), radial-gradient(circle at 75% 75%, rgba(234,179,8,0.11), transparent 55%), linear-gradient(135deg, #fffdf4 0%, #fcf4d6 100%)',
    dark: 'radial-gradient(circle at 28% 25%, rgba(251,191,36,0.16), transparent 58%), radial-gradient(circle at 75% 75%, rgba(250,204,21,0.10), transparent 55%), linear-gradient(135deg, #141006 0%, #241d0c 100%)',
  },
};

export function ParticlesHero({ themeColor, themeMode, className = '' }: ParticlesHeroProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const containerId = `pcd-particles-${reactId}`;

  useEffect(() => {
    let cancelled = false;
    let activeContainer: Container | undefined;

    const palette = THEME_COLORS.find((c) => c.id === themeColor) ?? THEME_COLORS[2];
    const isDark = themeMode === 'dark';
    const primary = isDark ? palette.darkPrimary : palette.lightPrimary;
    const secondary = isDark ? palette.darkSecondary : palette.lightSecondary;
    const neutralDot = isDark ? '#cbd5e1' : '#64748b';

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const options: ISourceOptions = {
      fullScreen: { enable: false },
      detectRetina: true,
      fpsLimit: 60,
      background: {
        color: { value: 'transparent' },
      },
      interactivity: {
        detectsOn: 'canvas',
        events: {
          onHover: {
            enable: !reducedMotion,
            mode: 'grab',
          },
          onClick: {
            enable: !reducedMotion,
            mode: 'push',
          },
          resize: {
            enable: true,
          },
        },
        modes: {
          grab: {
            distance: 155,
            links: {
              opacity: isDark ? 0.65 : 0.45,
            },
          },
          push: {
            quantity: 3,
          },
        },
      },
      particles: {
        number: {
          value: 64,
          density: {
            enable: true,
            width: 560,
            height: 440,
          },
        },
        color: {
          value: [primary, secondary, neutralDot],
        },
        shape: {
          type: ['circle', 'triangle'],
        },
        opacity: {
          value: { min: isDark ? 0.35 : 0.3, max: isDark ? 0.85 : 0.72 },
        },
        size: {
          value: { min: 1.8, max: 4.5 },
        },
        links: {
          enable: true,
          distance: 132,
          color: primary,
          opacity: isDark ? 0.28 : 0.22,
          width: 1.2,
        },
        move: {
          enable: !reducedMotion,
          speed: 1.15,
          direction: 'none',
          random: false,
          straight: false,
          outModes: {
            default: 'bounce',
          },
        },
      },
    };

    const mount = async () => {
      const element = hostRef.current;
      if (!element) return;
      try {
        await ensureSlimLoaded();
        if (cancelled || !hostRef.current) return;
        const container = await tsParticles.load({
          id: containerId,
          element: hostRef.current,
          options,
        });
        if (cancelled) {
          container?.destroy();
          return;
        }
        activeContainer = container;
      } catch {
        // Ignore transient init cancellation during fast theme switches
      }
    };

    void mount();

    return () => {
      cancelled = true;
      activeContainer?.destroy();
    };
  }, [themeColor, themeMode, containerId]);

  const bg = SOFT_BACKGROUNDS[themeColor]?.[themeMode] ?? SOFT_BACKGROUNDS.blue.light;

  return (
    <div
      className={`relative w-full h-full overflow-hidden ${className}`}
      style={{ background: bg }}
      aria-label="Interactive particle network visualization"
    >
      <div ref={hostRef} id={containerId} className="absolute inset-0 w-full h-full" />
    </div>
  );
}
