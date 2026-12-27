import { Check, Moon, Palette, Sun } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store/hooks.ts';
import { setThemeColor, setThemeMode, toggleThemeMode } from '../store/uiSlice.ts';
import { THEME_COLORS } from '../types/cloud.ts';

export function ThemeSwitcher() {
  const dispatch = useAppDispatch();
  const themeColor = useAppSelector((state) => state.ui.themeColor);
  const themeMode = useAppSelector((state) => state.ui.themeMode);
  const current = THEME_COLORS.find((c) => c.id === themeColor) ?? THEME_COLORS[2];
  const isDark = themeMode === 'dark';

  return (
    <div className="flex items-center gap-1.5 shrink-0">
      {/* One-click Light / Dark mode toggle */}
      <button
        type="button"
        onClick={() => dispatch(toggleThemeMode())}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        className="h-9 w-9 rounded-none glass-subtle flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
      >
        {isDark ? (
          <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
        ) : (
          <Moon className="w-4 h-4 text-slate-600" aria-hidden="true" />
        )}
      </button>

      {/* Color accent & mode picker */}
      <div className="dropdown dropdown-end">
        <button
          type="button"
          tabIndex={0}
          aria-label={`Switch theme color (current: ${current.label} ${themeMode})`}
          className="h-9 px-3 rounded-none glass-subtle flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <span
            className="w-3 h-3 rounded-full shrink-0 border border-black/10 dark:border-white/25"
            style={{ background: current.swatch }}
            aria-hidden="true"
          />
          <span className="hidden sm:inline">{current.label}</span>
          <Palette className="w-3.5 h-3.5 opacity-70 sm:hidden" aria-hidden="true" />
        </button>

        <div
          tabIndex={0}
          className="dropdown-content glass-panel-strong rounded-none w-60 p-3 mt-2 z-50 space-y-3"
        >
          {/* Mode segmented switch */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-none glass-subtle" role="group" aria-label="Theme mode">
            <button
              type="button"
              onClick={() => dispatch(setThemeMode('light'))}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-none text-xs font-medium transition-all cursor-pointer ${
                !isDark
                  ? 'accent-gradient-btn shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Light</span>
            </button>
            <button
              type="button"
              onClick={() => dispatch(setThemeMode('dark'))}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-none text-xs font-medium transition-all cursor-pointer ${
                isDark
                  ? 'accent-gradient-btn shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Moon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Dark</span>
            </button>
          </div>

          {/* 6 Color Swatches */}
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 px-1 mb-2">
              Accent color
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {THEME_COLORS.map((option) => {
                const isSelected = option.id === themeColor;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => dispatch(setThemeColor(option.id))}
                    className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-none text-xs font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-primary/15 text-primary ring-1 ring-primary/35'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-black/10 dark:border-white/25 shrink-0"
                        style={{ background: option.swatch }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{option.label}</span>
                    </span>
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

