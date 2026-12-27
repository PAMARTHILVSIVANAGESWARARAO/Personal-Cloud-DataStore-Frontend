import { motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowRight,
  BarChart3,
  FileCode2,
  FolderKanban,
  Lock,
  Upload,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store/hooks.ts';
import { setPublicPage } from '../store/uiSlice.ts';
import { ParticlesHero } from './ParticlesHero.tsx';

const HERO_SERVERS_IMG = '/src/assets/images/cloud_hero_servers_1798368779167.jpg';
const ARCH_PREVIEW_IMG = '/src/assets/images/about_architecture_1798368779725.jpg';

export function HomePage() {
  const dispatch = useAppDispatch();
  const themeColor = useAppSelector((state) => state.ui.themeColor);
  const themeMode = useAppSelector((state) => state.ui.themeMode);

  const scrollToStorage = () => {
    document.getElementById('home-storage-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="relative z-10 w-full"
    >
      {/* Sweeping Gradient Wave Hero inspired by the reference layout */}
      <section className="relative w-full hero-gradient-surface text-white overflow-hidden">
        {/* Subtle interactive particles.js constellation layered inside hero */}
        <div className="absolute inset-0 opacity-45 pointer-events-auto">
          <ParticlesHero themeColor={themeColor} themeMode="dark" className="!bg-none" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 pt-14 lg:pt-20 pb-36 lg:pb-44">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left headline stack */}
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs sm:text-sm font-medium tracking-wide text-white/80">
                Personal Cloud DataStore
              </p>

              <h1
                className="text-4xl sm:text-5xl lg:text-[56px] font-semibold tracking-tight leading-[1.06] text-white"
                style={{ textWrap: 'balance' }}
              >
                Cloud services for your private files
              </h1>

              <p className="text-base sm:text-lg text-white/85 leading-relaxed max-w-xl">
                Organize files into clean folders, upload assets up to 10 MB, view decoded Base64
                previews right on your dashboard, and inspect live storage analytics—all protected
                by single-admin server authentication.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => dispatch(setPublicPage('login'))}
                  className="btn h-12 px-7 rounded-none bg-white text-slate-900 hover:bg-slate-100 border-none font-semibold normal-case text-sm gap-2 whitespace-nowrap shadow-lg"
                >
                  <span>Try it now</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => dispatch(setPublicPage('about'))}
                  className="btn h-12 px-7 rounded-none bg-transparent border border-white/60 text-white hover:bg-white/15 font-medium normal-case text-sm whitespace-nowrap"
                >
                  Explore architecture
                </button>
              </div>
            </div>

            {/* Right bespoke isometric cloud server visual */}
            <div className="lg:col-span-6 flex justify-center lg:justify-end">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="relative w-full max-w-[520px] bg-white p-2.5 shadow-2xl border border-white/40"
              >
                <img
                  src={HERO_SERVERS_IMG}
                  alt="Isometric cloud storage server cluster surrounded by soft clouds"
                  className="w-full h-auto object-cover block"
                />
                <div className="px-2 pt-2.5 pb-1 flex items-center justify-between text-[11px] font-medium text-slate-600">
                  <span>Move or click hero sky for particles</span>
                  <span className="font-mono text-slate-400">
                    {themeColor.toUpperCase()} · {themeMode.toUpperCase()}
                  </span>
                </div>
              </motion.div>
            </div>
          </div>

          {/* Secondary editorial row matching the wave hero band */}
          <div className="mt-12 lg:mt-16 flex flex-wrap items-center justify-between gap-6 border-t border-white/20 pt-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 max-w-2xl">
              <span className="text-xs font-semibold uppercase tracking-wider text-white/90 whitespace-nowrap">
                Store together
              </span>
              <p className="text-sm text-white/80 leading-relaxed">
                Keep images, PDFs, audio, and video neatly structured across folders backed by your
                deployed Spring Boot API with a 30-second timeout configured for Render cold starts.
              </p>
            </div>

            <button
              type="button"
              onClick={scrollToStorage}
              aria-label="Scroll to storage features"
              className="inline-flex items-center gap-2 text-xs font-medium text-white/90 hover:text-white cursor-pointer shrink-0 border border-white/40 px-4 py-2 rounded-none hover:bg-white/10 transition-colors"
            >
              <span>Scroll down</span>
              <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Organic sweeping S-curve SVG wave transitioning into clean page surface */}
        <svg
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute bottom-0 left-0 w-full h-24 sm:h-32 lg:h-40 block pointer-events-none"
        >
          <path
            d="M0,60 C220,155 410,155 640,95 C880,32 1080,2 1440,86 L1440,160 L0,160 Z"
            fill="var(--surface)"
          />
        </svg>
      </section>

      {/* Lower crisp surface band matching the reference lower section */}
      <section
        id="home-storage-section"
        className="w-full"
        style={{ backgroundColor: 'var(--surface)' }}
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-14 lg:py-20 space-y-20">
          {/* Powered by tech strip (real stack only) */}
          <div className="space-y-6">
            <p className="text-xs font-medium uppercase tracking-widest text-slate-400">
              Powered by
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 items-center border-y border-slate-200 dark:border-slate-800 py-7">
              {[
                { name: 'Spring Boot', sub: 'REST Storage API' },
                { name: 'Render Cloud', sub: 'Hosted Backend' },
                { name: 'React 19', sub: 'Vite Interface' },
                { name: 'Redux Toolkit', sub: 'Live State & Cache' },
              ].map((tech) => (
                <div key={tech.name} className="space-y-0.5">
                  <p className="text-base sm:text-lg font-semibold tracking-tight text-slate-700 dark:text-slate-200">
                    {tech.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{tech.sub}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Quiet Key Specs Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { value: '14', label: 'REST Endpoints', detail: 'Folders, files, move & search' },
              { value: '10 MB', label: 'Max Upload Size', detail: 'Multipart to Base64 chunks' },
              { value: '30 s', label: 'Request Timeout', detail: 'Ready for Render cold starts' },
              { value: '12', label: 'Theme Modes', detail: '6 colors in Light & Dark' },
            ].map((item) => (
              <div key={item.label} className="glass-subtle p-6 flex flex-col justify-between">
                <span className="font-mono text-2xl sm:text-3xl font-semibold text-primary tabular-nums">
                  {item.value}
                </span>
                <span className="text-sm font-semibold text-slate-900 dark:text-white mt-2">
                  {item.label}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {item.detail}
                </span>
              </div>
            ))}
          </div>

          {/* Storage Feature Showcase with generated architectural image */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                Storage
              </p>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 dark:text-white leading-tight">
                Instant previews without losing organization
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Every image renders a decoded Base64 thumbnail directly on your dashboard grid while
                caching results so reopening previews takes zero extra network calls.
              </p>
              <button
                type="button"
                onClick={() => dispatch(setPublicPage('about'))}
                className="btn h-11 px-6 rounded-none accent-gradient-btn font-medium normal-case text-sm gap-2"
              >
                <span>See how it works</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="lg:col-span-7">
              <div className="overflow-hidden border border-slate-200 dark:border-slate-800 shadow-lg">
                <img
                  src={ARCH_PREVIEW_IMG}
                  alt="Modular glass cloud storage cubes connected along fiber optic data streams"
                  className="w-full h-auto object-cover block"
                />
              </div>
            </div>
          </div>

          {/* 4 Capability Blocks */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[
              {
                icon: FileCode2,
                title: '01. Live Base64 Previews',
                body: 'Dashboard image cards automatically fetch and decode Base64 data URIs with compact progress bar loaders and full modal inspection.',
              },
              {
                icon: FolderKanban,
                title: '02. Clean Folder Namespaces',
                body: 'Create, rename, resolve by exact label, or delete folders cleanly. Move files between folders in a single dialog.',
              },
              {
                icon: Upload,
                title: '03. Drag-and-Drop Uploads',
                body: 'Drop any file up to 10 MB straight onto an open folder. Replace bytes in place or patch metadata fields without re-uploading.',
              },
              {
                icon: BarChart3,
                title: '04. Analytics & Single-Admin Gate',
                body: 'Track folder totals, file categories, and chunk rows with theme-matched Recharts dashboards behind server-verified login.',
              },
            ].map((feature) => (
              <div
                key={feature.title}
                className="glass-subtle p-7 space-y-3 border-l-4 border-l-primary"
              >
                <div className="flex items-center gap-3">
                  <feature.icon className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {feature.title}
                  </h3>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {feature.body}
                </p>
              </div>
            ))}
          </div>

          {/* Bottom Call-to-Action */}
          <div className="hero-gradient-surface text-white p-8 sm:p-10 flex flex-wrap items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-xl">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/85">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Private Admin Workspace</span>
              </div>
              <h3 className="text-2xl font-semibold">Ready to access your cloud folders?</h3>
            </div>
            <button
              type="button"
              onClick={() => dispatch(setPublicPage('login'))}
              className="btn h-12 px-7 rounded-none bg-white text-slate-900 hover:bg-slate-100 border-none font-semibold normal-case text-sm gap-2 shrink-0"
            >
              <span>Open Login</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Quiet Footer */}
          <footer className="pt-8 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span>Personal Cloud DataStore</span>
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => dispatch(setPublicPage('home'))}
                className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => dispatch(setPublicPage('about'))}
                className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                About
              </button>
              <button
                type="button"
                onClick={() => dispatch(setPublicPage('contact'))}
                className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Contact
              </button>
              <button
                type="button"
                onClick={() => dispatch(setPublicPage('login'))}
                className="hover:text-primary cursor-pointer font-semibold"
              >
                Login
              </button>
            </div>
          </footer>
        </div>
      </section>
    </motion.div>
  );
}
