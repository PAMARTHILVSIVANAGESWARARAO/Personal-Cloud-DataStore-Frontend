import { motion } from 'framer-motion';
import { ArrowRight, Database, Lock, Server, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { useAppDispatch } from '../store/hooks.ts';
import { setPublicPage } from '../store/uiSlice.ts';

interface ArchNode {
  id: string;
  title: string;
  subtitle: string;
  detail: string;
  x: number;
  icon: typeof Smartphone;
}

const ARCH_BANNER_IMG = '/src/assets/images/about_architecture_1798368779725.jpg';

const ARCH_NODES: ArchNode[] = [
  {
    id: 'client',
    title: 'Web Client',
    subtitle: 'React · Redux · Particles',
    detail:
      'Minimalist multi-theme interface built with React 19, DaisyUI, Redux Toolkit, Framer Motion, Recharts, and particles.js. Holds only the active session bearer token in memory.',
    x: 90,
    icon: Smartphone,
  },
  {
    id: 'proxy',
    title: 'Auth Proxy',
    subtitle: 'Express · 30s Timeout',
    detail:
      'Verifies ADMIN_USERNAME and ADMIN_PASSWORD from server environment variables, issues signed session tokens, handles 10 MB multipart uploads, and enforces a 30-second upstream timeout.',
    x: 310,
    icon: Lock,
  },
  {
    id: 'spring',
    title: 'Spring Boot API',
    subtitle: 'Deployed on Render',
    detail:
      'Personal Cloud DataStore REST service that converts uploaded file bytes into Base64 data URIs and handles validation, redirects, and structured error responses.',
    x: 530,
    icon: Server,
  },
  {
    id: 'store',
    title: 'Apps Script Store',
    subtitle: 'Chunked Sheet Rows',
    detail:
      'Source of truth for project IDs, asset metadata, and Base64 chunk rows. Never called directly by the browser.',
    x: 750,
    icon: Database,
  },
];

export function AboutPage() {
  const dispatch = useAppDispatch();
  const [selectedId, setSelectedId] = useState<string>('proxy');
  const activeNode = ARCH_NODES.find((n) => n.id === selectedId) ?? ARCH_NODES[1];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="relative z-10 max-w-6xl mx-auto px-5 sm:px-6 lg:px-10 pt-10 pb-20 space-y-12"
    >
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">About</p>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-slate-900 dark:text-white leading-tight">
            A crisp minimalist interface over your Personal Cloud DataStore.
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Personal Cloud DataStore pairs a desktop-inspired file workspace with your existing
            Spring Boot REST API deployed on Render. It keeps upstream endpoints private, organizes
            every asset inside a folder namespace, and renders Base64 previews seamlessly.
          </p>
        </div>
        <div className="lg:col-span-6">
          <div className="overflow-hidden border border-slate-200 dark:border-slate-800 shadow-lg">
            <img
              src={ARCH_BANNER_IMG}
              alt="Cloud storage vault architecture with fiber data streams"
              className="w-full h-64 sm:h-72 object-cover block"
            />
          </div>
        </div>
      </section>

      {/* Interactive SVG Architecture Flow Diagram */}
      <section className="glass-panel p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Interactive Request Pipeline
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Select any stage below to inspect how data flows safely from browser to storage.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <svg
            viewBox="0 0 840 160"
            className="w-full min-w-[640px] h-auto"
            role="img"
            aria-label="Personal Cloud DataStore architecture diagram"
          >
            <defs>
              <linearGradient id="flow-line-grad" x1="0" y1="0" x2="840" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#2563eb" stopOpacity="0.8" />
                <stop offset="50%" stopColor="#0891b2" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#6366f1" stopOpacity="0.8" />
              </linearGradient>
            </defs>

            {/* Connecting curved pipeline */}
            <path
              d="M 150 80 L 690 80"
              stroke="url(#flow-line-grad)"
              strokeWidth="3"
              strokeDasharray="8 8"
              strokeLinecap="round"
            />

            {ARCH_NODES.map((node) => {
              const selected = node.id === selectedId;
              return (
                <g
                  key={node.id}
                  onClick={() => setSelectedId(node.id)}
                  onMouseEnter={() => setSelectedId(node.id)}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-label={`${node.title}: ${node.subtitle}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(node.id);
                    }
                  }}
                >
                  <rect
                    x={node.x - 78}
                    y={30}
                    width={156}
                    height={100}
                    rx={20}
                    fill={selected ? 'rgba(37, 99, 235, 0.16)' : 'rgba(255, 255, 255, 0.12)'}
                    stroke={selected ? '#3b82f6' : 'rgba(148, 163, 184, 0.45)'}
                    strokeWidth={selected ? 2.5 : 1.5}
                  />
                  <text
                    x={node.x}
                    y={72}
                    textAnchor="middle"
                    className="fill-slate-900 dark:fill-white text-[14px] font-semibold"
                  >
                    {node.title}
                  </text>
                  <text
                    x={node.x}
                    y={96}
                    textAnchor="middle"
                    className="fill-slate-500 dark:fill-slate-300 text-[11px]"
                  >
                    {node.subtitle}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <motion.div
          key={activeNode.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="rounded-2xl glass-subtle p-5 flex items-start gap-4"
        >
          <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
            <activeNode.icon className="w-5 h-5 text-primary" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {activeNode.title} · {activeNode.subtitle}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
              {activeNode.detail}
            </p>
          </div>
        </motion.div>
      </section>

      {/* Core Stack Breakdown */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[
          {
            title: 'Interface & Motion',
            copy: 'React 19, DaisyUI multi-theme components (6 colors in light & dark modes), Tailwind CSS v4 gradients, Framer Motion, and particles.js interactive hero.',
          },
          {
            title: 'State & Analytics',
            copy: 'Redux Toolkit slices manage projects, assets, filters, search, and theme state. Recharts renders category shares and project counts.',
          },
          {
            title: 'API & Access Hygiene',
            copy: 'Single-admin sign-in validated strictly on the server against environment secrets, URL-encoded path IDs, and 30-second AbortController timeouts.',
          },
        ].map((card) => (
          <div key={card.title} className="glass-panel rounded-2xl p-6 space-y-2">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">{card.title}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{card.copy}</p>
          </div>
        ))}
      </section>

      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={() => dispatch(setPublicPage('login'))}
          className="btn h-11 px-6 rounded-none accent-gradient-btn font-medium normal-case text-sm gap-2"
        >
          <span>Open Admin Login</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </motion.div>
  );
}
