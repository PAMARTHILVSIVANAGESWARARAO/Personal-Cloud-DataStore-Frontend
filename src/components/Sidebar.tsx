import {
  BarChart3,
  Folder,
  FolderKanban,
  FolderPlus,
  HardDrive,
  LogOut,
  Plus,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store/hooks.ts';
import { selectProject } from '../store/projectsSlice.ts';
import { setActiveSection, setSidebarOpen } from '../store/uiSlice.ts';
import type { ActiveSection } from '../types/cloud.ts';

interface SidebarProps {
  onOpenNewProject: () => void;
  onOpenUpload: () => void;
  onLogout: () => void;
}

const NAV_ITEMS: Array<{ id: ActiveSection; label: string; icon: typeof HardDrive }> = [
  { id: 'drive', label: 'My Drive', icon: HardDrive },
  { id: 'projects', label: 'Folders', icon: FolderKanban },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'search', label: 'Search', icon: Search },
];

export function Sidebar({ onOpenNewProject, onOpenUpload, onLogout }: SidebarProps) {
  const dispatch = useAppDispatch();
  const activeSection = useAppSelector((state) => state.ui.activeSection);
  const sidebarOpen = useAppSelector((state) => state.ui.sidebarOpen);
  const { items: projects, selectedProjectId, stats } = useAppSelector((state) => state.projects);

  const canUpload = Boolean(selectedProjectId);

  const handleSelectProject = (projectId: string) => {
    dispatch(selectProject(projectId));
    dispatch(setActiveSection('drive'));
  };

  const navContent = (
    <div className="flex flex-col h-full w-64 glass-panel overflow-hidden select-none">
      {/* Brand header */}
      <div className="px-5 pt-5 pb-4 shrink-0 flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => dispatch(setActiveSection('drive'))}
          className="text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-white leading-tight block">
            Personal Cloud
          </span>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            DataStore
          </span>
        </button>

        <button
          type="button"
          onClick={() => dispatch(setSidebarOpen(false))}
          aria-label="Close navigation menu"
          className="lg:hidden p-1 text-slate-500 dark:text-slate-300 hover:bg-slate-200/50 dark:hover:bg-white/10 rounded-none"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Primary + New button */}
      <div className="px-4 pb-3">
        <div className="dropdown dropdown-bottom w-full">
          <button
            type="button"
            tabIndex={0}
            className="btn w-full accent-gradient-btn rounded-none h-11 min-h-11 font-medium normal-case justify-start gap-2.5 px-4"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>New</span>
          </button>
          <ul
            tabIndex={0}
            className="dropdown-content menu glass-panel-strong w-56 p-1.5 mt-2 z-30"
          >
            <li>
              <button
                type="button"
                onClick={onOpenNewProject}
                className="flex items-center gap-3 px-3 py-2.5 rounded-none text-sm text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <FolderPlus className="w-4 h-4 text-primary" aria-hidden="true" />
                <span>New folder</span>
              </button>
            </li>
            <li className={canUpload ? '' : 'disabled'}>
              <button
                type="button"
                disabled={!canUpload}
                onClick={() => {
                  if (canUpload) onOpenUpload();
                }}
                title={
                  canUpload
                    ? 'Upload a file to the selected folder'
                    : 'Select or create a folder first'
                }
                className="flex items-center gap-3 px-3 py-2.5 rounded-none text-sm text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>Upload file</span>
              </button>
            </li>
          </ul>
        </div>
      </div>

      {/* Main navigation */}
      <nav className="px-3 space-y-1" aria-label="Workspace navigation">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => dispatch(setActiveSection(id))}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-none text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-primary/12 text-primary border-l-2 border-primary'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Folders list */}
      <div className="mt-5 flex-1 min-h-0 flex flex-col px-3">
        <div className="flex items-center justify-between px-3 pb-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Folders</span>
          <button
            type="button"
            onClick={onOpenNewProject}
            aria-label="Create folder"
            title="New folder"
            className="p-1 rounded-none text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 space-y-1 pr-1">
          {projects.length === 0 ? (
            <p className="px-3 py-2 text-xs text-slate-400">No folders yet</p>
          ) : (
            projects.map((project) => {
              const selected =
                activeSection === 'drive' && selectedProjectId === project.projectId;
              return (
                <button
                  key={project.projectId}
                  type="button"
                  onClick={() => handleSelectProject(project.projectId)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-none text-sm transition-colors cursor-pointer ${
                    selected
                      ? 'bg-primary/10 text-slate-900 dark:text-white font-medium border-l-2 border-primary'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <Folder
                    className={`w-4 h-4 shrink-0 ${
                      selected ? 'text-primary' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate flex-1 text-left">{project.projectLabel}</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0 font-mono">
                    {project.assetCount}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Storage summary with DaisyUI progress bar */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 shrink-0 space-y-3">
        <button
          type="button"
          onClick={() => dispatch(setActiveSection('analytics'))}
          className="w-full text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 mb-2">
            <span className="font-medium group-hover:text-primary transition-colors">
              Datastore usage
            </span>
            <span className="tabular-nums font-mono text-slate-500 dark:text-slate-400">
              {stats ? `${stats.totalAssets}` : '—'}
            </span>
          </div>
          <progress
            className="progress progress-primary w-full h-1.5 bg-slate-200 dark:bg-slate-800"
            value={
              stats
                ? Math.min(100, Math.max(stats.totalChunkRows > 0 ? 8 : 0, stats.totalChunkRows * 4))
                : 0
            }
            max={100}
          />
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 tabular-nums">
            {stats
              ? `${stats.totalProjects} folders · ${stats.totalChunkRows} chunk rows`
              : 'Loading metrics...'}
          </p>
        </button>

        {/* Logout button pinned to the very bottom of the sidebar */}
        <button
          type="button"
          onClick={onLogout}
          className="btn btn-sm w-full h-10 rounded-none border border-red-300 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 hover:bg-red-600 hover:text-white hover:border-red-600 font-medium normal-case justify-center gap-2 transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 h-full">{navContent}</aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex p-3">
          <button
            type="button"
            aria-label="Close menu backdrop"
            onClick={() => dispatch(setSidebarOpen(false))}
            className="fixed inset-0 bg-slate-950/45"
          />
          <div className="relative z-10 h-full shadow-2xl">{navContent}</div>
        </div>
      )}
    </>
  );
}

