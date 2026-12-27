import { motion } from 'framer-motion';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Lock, User } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { clearAuthError, loginAdmin } from '../store/authSlice.ts';
import { useAppDispatch, useAppSelector } from '../store/hooks.ts';
import { setPublicPage } from '../store/uiSlice.ts';
import { ProgressBarLoader } from './ProgressBarLoader.tsx';

const LOGIN_VISUAL_IMG = '/src/assets/images/login_split_aerial_1798368779072.jpg';

/**
 * Split-screen login inspired by the editorial reference layout:
 * clean open form field directly on the left surface (no inner box),
 * organic sculpted SVG wave edge dividing left & right, full-bleed aerial visual on right.
 */
export function LoginScreen() {
  const dispatch = useAppDispatch();
  const { configured, submitting, error } = useAppSelector((state) => state.auth);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const displayError = localError || error;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLocalError(null);
    dispatch(clearAuthError());

    const trimmedUser = username.trim();
    if (!trimmedUser || !password) {
      setLocalError('Please enter both username and password.');
      return;
    }

    await dispatch(loginAdmin({ username: trimmedUser, password }));
  }

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="relative z-10 min-h-[calc(100vh-4rem)] w-full grid grid-cols-1 lg:grid-cols-12"
      style={{ backgroundColor: 'var(--surface)' }}
    >
      {/* Left Open Form Field — NO inner card division */}
      <div className="relative z-10 lg:col-span-5 flex flex-col justify-center px-7 sm:px-12 lg:px-16 py-12 lg:py-16">
        <form onSubmit={handleSubmit} className="w-full max-w-sm mx-auto space-y-5" noValidate>
          <div className="space-y-2 mb-6">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white uppercase">
              Sign In
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Access your Personal Cloud DataStore workspace.
            </p>
          </div>

          {!configured && !displayError && (
            <p
              role="note"
              className="text-xs text-amber-800 dark:text-amber-300 border-l-2 border-amber-500 pl-3 leading-relaxed"
            >
              Set <code className="font-mono">ADMIN_USERNAME</code> and{' '}
              <code className="font-mono">ADMIN_PASSWORD</code> in{' '}
              <code className="font-mono">.env</code> or Settings → Secrets before signing in.
            </p>
          )}

          {displayError && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              role="alert"
              className="flex items-start gap-2.5 text-sm text-red-700 dark:text-red-300 bg-red-500/10 border-l-2 border-red-600 px-3 py-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{displayError}</span>
            </motion.div>
          )}

          {/* Username input directly on the open field */}
          <div className="relative">
            <label htmlFor="admin-username" className="sr-only">
              Admin Username
            </label>
            <User
              className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="admin-username"
              type="text"
              autoComplete="username"
              autoFocus
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (localError) setLocalError(null);
              }}
              placeholder="username"
              className="w-full h-12 pl-10 pr-4 rounded-none bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
              required
            />
          </div>

          {/* Password input directly on the open field */}
          <div className="relative">
            <label htmlFor="admin-password" className="sr-only">
              Admin Password
            </label>
            <Lock
              className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="admin-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (localError) setLocalError(null);
              }}
              placeholder="password"
              className="w-full h-12 pl-10 pr-12 rounded-none bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {submitting && <ProgressBarLoader label="Verifying credentials..." compact />}

          {/* Sharp plain rectangular SIGN IN button */}
          <button
            type="submit"
            disabled={submitting}
            className="btn h-12 px-8 rounded-none accent-gradient-btn font-semibold uppercase tracking-wider text-xs w-full sm:w-auto min-w-[168px] mt-1"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>

          <div className="pt-4">
            <button
              type="button"
              onClick={() => dispatch(setPublicPage('home'))}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-primary transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to Home</span>
            </button>
          </div>
        </form>
      </div>

      {/* Right Full-Bleed Editorial Visual with Organic Torn-Wave Seam */}
      <div className="relative lg:col-span-7 min-h-[320px] lg:min-h-full overflow-hidden">
        <img
          src={LOGIN_VISUAL_IMG}
          alt="Serene overhead turquoise ocean water visual"
          className="absolute inset-0 w-full h-full object-cover block"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/20 to-transparent" />

        {/* Organic sculpted left-edge seam matching reference style (desktop) */}
        <svg
          viewBox="0 0 110 800"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="hidden lg:block absolute top-0 -left-[1px] h-full w-20 xl:w-28 pointer-events-none"
        >
          <path
            d="M0,0 L48,0 C62,38 30,68 54,108 C76,144 38,186 58,228 C82,274 28,312 62,362 C88,402 44,444 68,494 C94,544 34,588 64,638 C86,676 38,722 72,764 C84,779 78,791 70,800 L0,800 Z"
            fill="var(--surface)"
          />
        </svg>

        {/* Bold editorial headline overlay on bottom-right */}
        <div className="relative z-10 h-full flex flex-col justify-end items-end text-right p-8 sm:p-12 lg:p-16 text-white">
          <p className="text-3xl sm:text-4xl xl:text-5xl font-bold uppercase tracking-wide leading-tight drop-shadow-md">
            Personal Cloud
          </p>
          <p className="text-lg sm:text-xl xl:text-2xl font-medium uppercase tracking-widest text-white/90 mt-1 drop-shadow">
            Private DataStore
          </p>
        </div>
      </div>
    </motion.section>
  );
}
