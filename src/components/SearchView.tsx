import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRightLeft,
  Eye,
  FolderOpen,
  MoreVertical,
  Pencil,
  Search,
  Trash2,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { searchAssetsGlobal, setSearchQuery } from '../store/assetsSlice.ts';
import { useAppDispatch, useAppSelector } from '../store/hooks.ts';
import { selectProject } from '../store/projectsSlice.ts';
import { setActiveSection } from '../store/uiSlice.ts';
import type { AssetMetadata } from '../types/cloud.ts';
import { FILE_TYPE_VISUALS, FileTypeIcon } from './FileTypeIcon.tsx';
import { ProgressBarLoader } from './ProgressBarLoader.tsx';

interface SearchViewProps {
  onPreview: (asset: AssetMetadata) => void;
  onEdit: (asset: AssetMetadata) => void;
  onMove: (asset: AssetMetadata) => void;
  onDelete: (asset: AssetMetadata) => void;
}

export function SearchView({ onPreview, onEdit, onMove, onDelete }: SearchViewProps) {
  const dispatch = useAppDispatch();
  const { searchQuery, searchResults, searchLoading, searchError, hasSearched } = useAppSelector(
    (state) => state.assets
  );
  const [localQuery, setLocalQuery] = useState(searchQuery);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = localQuery.trim();
    if (!trimmed) return;
    dispatch(setSearchQuery(trimmed));
    dispatch(searchAssetsGlobal(trimmed));
  };

  const openContainingProject = (projectId: string) => {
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
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Global Search
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Search asset metadata across every project by filename, feature tag, or MIME type.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-4 flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
              placeholder="Try searching 'hero', 'banner', or 'invoice'..."
              aria-label="Global asset search query"
              className="input input-sm w-full pl-9 h-10 glass-subtle rounded-xl text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <button
            type="submit"
            disabled={searchLoading || !localQuery.trim()}
            className="btn btn-sm accent-gradient-btn rounded-xl normal-case h-10 px-5 shrink-0 gap-2"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>{searchLoading ? 'Searching...' : 'Search'}</span>
          </button>
        </div>
        {searchLoading && <ProgressBarLoader compact />}
      </form>

      {searchError && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-2xl border border-red-300/60 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{searchError}</span>
        </div>
      )}

      <div className="glass-panel rounded-2xl overflow-hidden">
        {searchLoading ? (
          <div className="p-10 max-w-md mx-auto">
            <ProgressBarLoader label={`Searching for "${searchQuery}"...`} />
          </div>
        ) : !hasSearched ? (
          <div className="p-12 text-center">
            <Search className="w-10 h-10 text-slate-400 mx-auto mb-3" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Search across projects
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-sm mx-auto">
              Enter a keyword above to locate matching assets stored in any project.
            </p>
          </div>
        ) : searchResults.length === 0 ? (
          <div className="p-12 text-center">
            <Search className="w-10 h-10 text-slate-400 mx-auto mb-3" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              No matches found
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              No assets matched &ldquo;{searchQuery}&rdquo;. Try another keyword.
            </p>
          </div>
        ) : (
          <>
            <div className="px-5 py-3 border-b border-slate-900/8 dark:border-white/10 text-xs text-slate-600 dark:text-slate-300 flex items-center justify-between">
              <span>
                Showing{' '}
                <span className="font-medium text-slate-900 dark:text-white tabular-nums">
                  {searchResults.length}
                </span>{' '}
                {searchResults.length === 1 ? 'result' : 'results'} for &ldquo;{searchQuery}&rdquo;
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="table w-full">
                <thead>
                  <tr className="border-b border-slate-900/8 dark:border-white/10 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-3 pl-5">File name</th>
                    <th className="py-3">Project</th>
                    <th className="py-3">Feature</th>
                    <th className="py-3">Type</th>
                    <th className="py-3 text-right">Chunks</th>
                    <th className="py-3 pr-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900/6 dark:divide-white/8">
                  {searchResults.map((asset) => (
                    <tr
                      key={`${asset.projectId}-${asset.assetId}`}
                      className="hover:bg-slate-900/4 dark:hover:bg-white/6 transition-colors"
                    >
                      <td className="py-2.5 pl-5">
                        <button
                          type="button"
                          onClick={() => onPreview(asset)}
                          className="flex items-center gap-2.5 text-sm font-medium text-slate-900 dark:text-white hover:text-primary cursor-pointer max-w-xs"
                        >
                          <FileTypeIcon fileType={asset.fileType} className="w-4 h-4 shrink-0" />
                          <span className="truncate">{asset.fileName}</span>
                        </button>
                      </td>
                      <td className="py-2.5">
                        <button
                          type="button"
                          onClick={() => openContainingProject(asset.projectId)}
                          className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300 hover:text-primary cursor-pointer"
                        >
                          <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                          <span className="truncate max-w-[160px]">{asset.projectLabel}</span>
                        </button>
                      </td>
                      <td className="py-2.5 text-sm text-slate-600 dark:text-slate-300">
                        {asset.feature || '—'}
                      </td>
                      <td className="py-2.5 text-xs text-slate-600 dark:text-slate-300">
                        {FILE_TYPE_VISUALS[asset.fileType]?.label ?? asset.fileType}
                      </td>
                      <td className="py-2.5 text-right font-mono text-xs text-slate-700 dark:text-slate-200 tabular-nums">
                        {asset.totalChunks}
                      </td>
                      <td className="py-2.5 pr-5 text-right">
                        <div className="dropdown dropdown-end">
                          <button
                            type="button"
                            tabIndex={0}
                            aria-label={`Actions for ${asset.fileName}`}
                            className="btn btn-ghost btn-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>
                          <ul
                            tabIndex={0}
                            className="dropdown-content menu glass-panel-strong rounded-2xl w-44 p-1.5 z-20 text-left"
                          >
                            <li>
                              <button type="button" onClick={() => onPreview(asset)}>
                                <Eye className="w-3.5 h-3.5" /> Base64 preview
                              </button>
                            </li>
                            <li>
                              <button type="button" onClick={() => onEdit(asset)}>
                                <Pencil className="w-3.5 h-3.5" /> Edit metadata
                              </button>
                            </li>
                            <li>
                              <button type="button" onClick={() => onMove(asset)}>
                                <ArrowRightLeft className="w-3.5 h-3.5" /> Move project
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => onDelete(asset)}
                                className="text-red-600 dark:text-red-400 hover:bg-red-500/10"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Delete
                              </button>
                            </li>
                          </ul>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </motion.div>
  );
}
