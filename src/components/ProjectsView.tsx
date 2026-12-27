import { motion } from 'framer-motion';
import {
  AlertCircle,
  Copy,
  Folder,
  FolderOpen,
  FolderPlus,
  Pencil,
  Search,
  Trash2,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks.ts';
import {
  fetchProjects,
  resolveProjectByLabel,
  selectProject,
} from '../store/projectsSlice.ts';
import { pushToast, setActiveSection } from '../store/uiSlice.ts';
import type { ProjectSummary } from '../types/cloud.ts';
import { ProgressBarLoader } from './ProgressBarLoader.tsx';

interface ProjectsViewProps {
  onOpenNewProject: () => void;
  onRenameProject: (project: ProjectSummary) => void;
  onDeleteProject: (project: ProjectSummary) => void;
}

export function ProjectsView({
  onOpenNewProject,
  onRenameProject,
  onDeleteProject,
}: ProjectsViewProps) {
  const dispatch = useAppDispatch();
  const { items: projects, loading, error } = useAppSelector((state) => state.projects);
  const [lookupLabel, setLookupLabel] = useState('');
  const [lookingUp, setLookingUp] = useState(false);

  const handleCopyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      dispatch(pushToast({ kind: 'success', message: 'Folder ID copied to clipboard.' }));
    } catch {
      dispatch(pushToast({ kind: 'error', message: 'Could not copy to clipboard.' }));
    }
  };

  const handleResolveLabel = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = lookupLabel.trim();
    if (!trimmed) return;
    setLookingUp(true);
    try {
      const resolved = await dispatch(resolveProjectByLabel(trimmed)).unwrap();
      dispatch(
        pushToast({
          kind: 'success',
          message: `Found "${resolved.projectLabel}" (${resolved.projectId}).`,
        })
      );
      dispatch(setActiveSection('drive'));
    } catch (err) {
      dispatch(
        pushToast({
          kind: 'error',
          message: typeof err === 'string' ? err : 'Folder name not found.',
        })
      );
    } finally {
      setLookingUp(false);
    }
  };

  const openProject = (projectId: string) => {
    dispatch(selectProject(projectId));
    dispatch(setActiveSection('drive'));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-7xl mx-auto space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Folders
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Organize cloud assets into isolated folders. Creating an existing folder name is
            idempotent.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenNewProject}
          className="btn btn-sm accent-gradient-btn font-medium rounded-none normal-case h-9 px-4"
        >
          <FolderPlus className="w-4 h-4" aria-hidden="true" />
          <span>New folder</span>
        </button>
      </div>

      <form
        onSubmit={handleResolveLabel}
        className="glass-panel rounded-2xl p-4 flex flex-col gap-3"
      >
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={lookupLabel}
              onChange={(e) => setLookupLabel(e.target.value)}
              placeholder="Find folder ID by exact name (e.g. Portfolio)"
              aria-label="Resolve folder by exact name"
              className="input input-sm w-full pl-9 h-10 glass-subtle rounded-none text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <button
            type="submit"
            disabled={lookingUp || !lookupLabel.trim()}
            className="btn btn-sm accent-gradient-btn rounded-none normal-case h-10 px-5 shrink-0"
          >
            <span>{lookingUp ? 'Searching...' : 'Find & open'}</span>
          </button>
        </div>
        {lookingUp && <ProgressBarLoader compact />}
      </form>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-4 border border-red-300/60 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => dispatch(fetchProjects())}
            className="btn btn-xs glass-subtle rounded-none text-red-700 dark:text-red-300 normal-case"
          >
            Retry
          </button>
        </div>
      )}

      <div className="glass-panel overflow-hidden">
        {loading && projects.length === 0 ? (
          <div className="p-10 max-w-md mx-auto">
            <ProgressBarLoader label="Loading folders..." />
          </div>
        ) : projects.length === 0 ? (
          <div className="p-12 text-center">
            <Folder className="w-10 h-10 text-slate-400 mx-auto mb-3" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              No folders created yet
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-sm mx-auto">
              Every uploaded file belongs to a folder. Create one to start storing assets.
            </p>
            <button
              type="button"
              onClick={onOpenNewProject}
              className="btn btn-sm mt-5 accent-gradient-btn rounded-none normal-case px-4 h-9"
            >
              Create first folder
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table w-full">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 pl-5">Folder name</th>
                  <th className="py-3">Folder ID</th>
                  <th className="py-3 text-right">Files</th>
                  <th className="py-3 pr-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/6 dark:divide-white/8">
                {projects.map((project) => (
                  <tr
                    key={project.projectId}
                    className="hover:bg-slate-900/4 dark:hover:bg-white/6 transition-colors"
                  >
                    <td className="py-3 pl-5">
                      <button
                        type="button"
                        onClick={() => openProject(project.projectId)}
                        className="flex items-center gap-2.5 text-sm font-medium text-slate-900 dark:text-white hover:text-primary transition-colors cursor-pointer"
                      >
                        <Folder className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                        <span>{project.projectLabel}</span>
                      </button>
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-1.5">
                        <code className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                          {project.projectId}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopyId(project.projectId)}
                          aria-label={`Copy ID for ${project.projectLabel}`}
                          title="Copy project ID"
                          className="p-1 rounded-md text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/10 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="py-3 text-right font-mono text-sm text-slate-700 dark:text-slate-200 tabular-nums">
                      {project.assetCount}
                    </td>
                    <td className="py-3 pr-5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openProject(project.projectId)}
                          className="btn btn-ghost btn-xs text-slate-700 dark:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/10 normal-case font-medium gap-1"
                        >
                          <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Open</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRenameProject(project)}
                          aria-label={`Rename ${project.projectLabel}`}
                          title="Rename project"
                          className="btn btn-ghost btn-xs text-slate-600 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/10"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteProject(project)}
                          aria-label={`Delete ${project.projectLabel}`}
                          title="Delete project"
                          className="btn btn-ghost btn-xs text-red-600 dark:text-red-400 hover:bg-red-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  );
}
