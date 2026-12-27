import { LogOut, Menu, RefreshCw, Search, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { clearSearch, searchAssetsGlobal, setSearchQuery } from '../store/assetsSlice.ts';
import { logoutAdmin } from '../store/authSlice.ts';
import { useAppDispatch, useAppSelector } from '../store/hooks.ts';
import { setActiveSection, setPublicPage, setSidebarOpen } from '../store/uiSlice.ts';
import { ThemeSwitcher } from './ThemeSwitcher.tsx';

interface TopBarProps {
  onRefresh: () => void;
  refreshing: boolean;
}

export function TopBar({ onRefresh, refreshing }: TopBarProps) {
  const dispatch = useAppDispatch();
  const username = useAppSelector((state) => state.auth.username);
  const storeQuery = useAppSelector((state) => state.assets.searchQuery);
  const [localInput, setLocalInput] = useState(storeQuery);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = localInput.trim();
    if (!trimmed) return;
    dispatch(setSearchQuery(trimmed));
    dispatch(setActiveSection('search'));
    dispatch(searchAssetsGlobal(trimmed));
  };

  const handleClear = () => {
    setLocalInput('');
    dispatch(clearSearch());
  };

  const handleSignOut = async () => {
    await dispatch(logoutAdmin());
    dispatch(setPublicPage('home'));
  };

  return (
    <header className="relative glass-panel px-4 lg:px-5 h-16 flex items-center justify-between gap-4 shrink-0 overflow-visible">
      {/* Subtle indeterminate top progress bar when refreshing */}
      {refreshing && (
        <progress
          aria-label="Syncing cloud data"
          className="progress progress-primary absolute left-3 right-3 bottom-0 h-[2px] bg-transparent rounded-full"
        />
      )}

      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={() => dispatch(setSidebarOpen(true))}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        <form onSubmit={handleSubmit} className="relative w-full max-w-lg">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={localInput}
            onChange={(e) => setLocalInput(e.target.value)}
            placeholder="Search assets across projects..."
            aria-label="Search assets across projects"
            className="w-full h-10 pl-10 pr-9 rounded-none glass-subtle text-sm text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
          />
          {localInput && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-500 hover:bg-slate-900/10 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </form>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          aria-label="Refresh cloud data"
          title="Refresh projects, assets, and statistics"
          className="btn btn-sm h-9 px-3 rounded-none glass-subtle text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 font-medium normal-case whitespace-nowrap"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Refresh</span>
        </button>

        <ThemeSwitcher />

        <div className="dropdown dropdown-end">
          <button
            type="button"
            tabIndex={0}
            className="flex items-center gap-2 py-1 pl-1 pr-2.5 rounded-none glass-subtle hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Account menu"
          >
            <div className="w-7 h-7 rounded-none accent-gradient-btn text-xs font-semibold flex items-center justify-center shrink-0">
              {(username || 'A').charAt(0).toUpperCase()}
            </div>
            <span className="hidden sm:inline text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap max-w-[110px] truncate">
              {username || 'Admin'}
            </span>
          </button>
          <ul
            tabIndex={0}
            className="dropdown-content menu glass-panel-strong rounded-none w-48 p-1.5 mt-2 z-30"
          >
            <li className="px-3 py-2 text-xs text-slate-500 dark:text-slate-400 border-b border-slate-900/10 dark:border-white/10 mb-1">
              Signed in as{' '}
              <span className="font-medium text-slate-900 dark:text-white">
                {username || 'Admin'}
              </span>
            </li>
            <li>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex items-center gap-2.5 px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-500/10 rounded-xl"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </li>
          </ul>
        </div>
      </div>
    </header>
  );
}
