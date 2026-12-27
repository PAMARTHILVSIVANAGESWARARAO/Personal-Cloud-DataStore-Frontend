import { motion } from 'framer-motion';
import { LogIn, LayoutDashboard } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store/hooks.ts';
import { setPublicPage } from '../store/uiSlice.ts';
import type { PublicPage } from '../types/cloud.ts';
import { ThemeSwitcher } from './ThemeSwitcher.tsx';

const PUBLIC_LINKS: Array<{ id: PublicPage; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
];

export function PublicNavbar({ onEnterDashboard }: { onEnterDashboard?: () => void }) {
  const dispatch = useAppDispatch();
  const activePage = useAppSelector((state) => state.ui.publicPage);
  const authenticated = useAppSelector((state) => state.auth.authenticated);

  return (
    <header className="sticky top-0 z-30 w-full glass-panel border-x-0 border-t-0">
      <div className="max-w-7xl mx-auto h-16 px-5 sm:px-6 lg:px-10 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => dispatch(setPublicPage('home'))}
          className="text-[15px] sm:text-base font-semibold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Personal Cloud DataStore
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Site navigation">
          {PUBLIC_LINKS.map((link) => {
            const isActive = activePage === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => dispatch(setPublicPage(link.id))}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-primary'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {link.label}
                {isActive && (
                  <motion.span
                    layoutId="public-nav-underline"
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-primary"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme Switcher + sharp rectangular Login CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          <ThemeSwitcher />
          {authenticated && onEnterDashboard ? (
            <button
              type="button"
              onClick={onEnterDashboard}
              className="btn btn-sm h-9 px-4 rounded-none accent-gradient-btn font-medium normal-case whitespace-nowrap shrink-0"
            >
              <LayoutDashboard className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Dashboard</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => dispatch(setPublicPage('login'))}
              className="btn btn-sm h-9 px-4 rounded-none accent-gradient-btn font-medium normal-case whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Login</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile inline nav strip */}
      <nav
        className="flex md:hidden items-center justify-center gap-6 py-2 px-4 border-t border-slate-200 dark:border-slate-800"
        aria-label="Mobile navigation"
      >
        {PUBLIC_LINKS.map((link) => {
          const isActive = activePage === link.id;
          return (
            <button
              key={link.id}
              type="button"
              onClick={() => dispatch(setPublicPage(link.id))}
              className={`text-xs font-medium whitespace-nowrap cursor-pointer ${
                isActive ? 'text-primary' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {link.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

