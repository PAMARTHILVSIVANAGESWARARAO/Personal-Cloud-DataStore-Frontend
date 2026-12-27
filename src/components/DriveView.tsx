import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowDownUp,
  ArrowRightLeft,
  ChevronRight,
  Eye,
  FolderOpen,
  FolderPlus,
  LayoutGrid,
  List,
  MoreVertical,
  Pencil,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useMemo, useState, type DragEvent } from 'react';
import { isSafeDataUrl } from '../services/api.ts';
import {
  fetchAssetThumbnail,
  fetchProjectAssets,
  setFilterType,
} from '../store/assetsSlice.ts';
import { useAppDispatch, useAppSelector } from '../store/hooks.ts';
import { selectProject } from '../store/projectsSlice.ts';
import { setSort, setViewMode } from '../store/uiSlice.ts';
import {
  ASSET_FILE_TYPES,
  type AssetFileType,
  type AssetMetadata,
  type SortField,
} from '../types/cloud.ts';
import { FILE_TYPE_VISUALS, FileTypeIcon } from './FileTypeIcon.tsx';
import { ProgressBarLoader } from './ProgressBarLoader.tsx';

function isImageAsset(asset: AssetMetadata): boolean {
  return asset.fileType === 'img' || asset.mimeType.startsWith('image/');
}

function AssetCardMedia({
  asset,
  onClick,
}: {
  asset: AssetMetadata;
  onClick: () => void;
}) {
  const dispatch = useAppDispatch();
  const cached = useAppSelector((state) => state.assets.thumbnails[asset.assetId]);
  const loading = useAppSelector((state) => Boolean(state.assets.thumbnailLoading[asset.assetId]));
  const hasError = useAppSelector((state) => Boolean(state.assets.thumbnailErrors[asset.assetId]));
  const [imgBroken, setImgBroken] = useState(false);

  const isImage = isImageAsset(asset);
  const visual = FILE_TYPE_VISUALS[asset.fileType] ?? FILE_TYPE_VISUALS.other;

  useEffect(() => {
    setImgBroken(false);
  }, [cached]);

  useEffect(() => {
    if (isImage && !cached && !loading && !hasError) {
      dispatch(fetchAssetThumbnail({ projectId: asset.projectId, assetId: asset.assetId }));
    }
  }, [isImage, cached, loading, hasError, asset.projectId, asset.assetId, dispatch]);

  const safeSrc = isImage && cached && isSafeDataUrl(cached) && !imgBroken ? cached : null;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Preview ${asset.fileName}`}
      className={`relative h-40 w-full rounded-t-[15px] overflow-hidden flex flex-col items-center justify-center gap-1.5 cursor-pointer border-b border-slate-200/70 dark:border-slate-800 ${
        safeSrc
          ? 'bg-slate-100 dark:bg-slate-900'
          : `${visual.surfaceClass} dark:bg-slate-800/70`
      }`}
    >
      {safeSrc ? (
        <>
          <img
            src={safeSrc}
            alt={asset.fileName}
            loading="lazy"
            onError={() => setImgBroken(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
        </>
      ) : isImage && loading ? (
        <div className="w-full max-w-[160px] px-4">
          <ProgressBarLoader label="Decoding..." compact />
        </div>
      ) : (
        <>
          <FileTypeIcon fileType={asset.fileType} className="w-8 h-8" />
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {visual.label}
          </span>
        </>
      )}
    </button>
  );
}

function AssetListThumb({ asset }: { asset: AssetMetadata }) {
  const dispatch = useAppDispatch();
  const cached = useAppSelector((state) => state.assets.thumbnails[asset.assetId]);
  const loading = useAppSelector((state) => Boolean(state.assets.thumbnailLoading[asset.assetId]));
  const hasError = useAppSelector((state) => Boolean(state.assets.thumbnailErrors[asset.assetId]));
  const [imgBroken, setImgBroken] = useState(false);

  const isImage = isImageAsset(asset);

  useEffect(() => {
    setImgBroken(false);
  }, [cached]);

  useEffect(() => {
    if (isImage && !cached && !loading && !hasError) {
      dispatch(fetchAssetThumbnail({ projectId: asset.projectId, assetId: asset.assetId }));
    }
  }, [isImage, cached, loading, hasError, asset.projectId, asset.assetId, dispatch]);

  const safeSrc = isImage && cached && isSafeDataUrl(cached) && !imgBroken ? cached : null;

  if (safeSrc) {
    return (
      <img
        src={safeSrc}
        alt={asset.fileName}
        loading="lazy"
        onError={() => setImgBroken(true)}
        className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
      />
    );
  }

  return (
    <span className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
      <FileTypeIcon fileType={asset.fileType} className="w-4 h-4" />
    </span>
  );
}

interface DriveViewProps {
  onOpenNewProject: () => void;
  onOpenUpload: (droppedFile?: File) => void;
  onPreview: (asset: AssetMetadata) => void;
  onEdit: (asset: AssetMetadata) => void;
  onReplace: (asset: AssetMetadata) => void;
  onMove: (asset: AssetMetadata) => void;
  onDelete: (asset: AssetMetadata) => void;
}

export function DriveView({
  onOpenNewProject,
  onOpenUpload,
  onPreview,
  onEdit,
  onReplace,
  onMove,
  onDelete,
}: DriveViewProps) {
  const dispatch = useAppDispatch();
  const {
    items: projects,
    selectedProjectId,
    loading: projectsLoading,
    error: projectsError,
  } = useAppSelector((state) => state.projects);
  const {
    items: assets,
    filterType,
    loading: assetsLoading,
    error: assetsError,
  } = useAppSelector((state) => state.assets);
  const { viewMode, sortField, sortDir } = useAppSelector((state) => state.ui);
  const [draggingOver, setDraggingOver] = useState(false);

  const selectedProject = useMemo(
    () => projects.find((p) => p.projectId === selectedProjectId) ?? null,
    [projects, selectedProjectId]
  );

  const sortedAssets = useMemo(() => {
    const copy = [...assets];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'totalChunks') {
        cmp = a.totalChunks - b.totalChunks;
      } else {
        cmp = a[sortField].localeCompare(b[sortField]);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [assets, sortField, sortDir]);

  const handleSortClick = (field: SortField) => {
    if (sortField === field) {
      dispatch(setSort({ field, dir: sortDir === 'asc' ? 'desc' : 'asc' }));
    } else {
      dispatch(setSort({ field, dir: 'asc' }));
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (!selectedProjectId) return;
    e.preventDefault();
    setDraggingOver(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setDraggingOver(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDraggingOver(false);
    if (!selectedProjectId) return;
    const file = e.dataTransfer.files?.[0];
    if (file) onOpenUpload(file);
  };

  const retryLoad = () => {
    if (selectedProjectId) {
      dispatch(fetchProjectAssets({ projectId: selectedProjectId, fileType: filterType }));
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative max-w-7xl mx-auto space-y-5 min-h-[calc(100vh-11rem)]"
    >
      <AnimatePresence>
        {draggingOver && selectedProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-primary/10 flex items-center justify-center p-6 pointer-events-none"
          >
            <div className="glass-panel-strong border-2 border-dashed border-primary rounded-3xl px-10 py-8 text-center">
              <Upload className="w-8 h-8 text-primary mx-auto mb-2" />
              <p className="text-base font-semibold text-slate-900 dark:text-white">
                Drop file to upload to {selectedProject.projectLabel}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Maximum file size: 10 MB
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Breadcrumb & actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            My Drive
          </h1>
          {selectedProject && (
            <>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              <select
                value={selectedProjectId ?? ''}
                onChange={(e) => dispatch(selectProject(e.target.value || null))}
                aria-label="Select active project"
                className="select select-sm glass-panel text-slate-900 dark:text-white font-medium rounded-xl h-9 min-h-9 focus:outline-none focus:ring-2 focus:ring-primary/50 max-w-[240px]"
              >
                {projects.map((p) => (
                  <option key={p.projectId} value={p.projectId} className="text-slate-900 bg-white">
                    {p.projectLabel}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenNewProject}
            className="btn btn-sm glass-panel text-slate-700 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium rounded-none normal-case h-9 px-3.5 whitespace-nowrap"
          >
            <FolderPlus className="w-4 h-4" aria-hidden="true" />
            <span>New folder</span>
          </button>
          <button
            type="button"
            disabled={!selectedProjectId}
            onClick={() => onOpenUpload()}
            title={
              selectedProjectId
                ? 'Upload a file to this folder'
                : 'Create or select a folder first'
            }
            className="btn btn-sm accent-gradient-btn font-medium rounded-none normal-case h-9 px-4 whitespace-nowrap"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>Upload file</span>
          </button>
        </div>
      </div>

      {/* Interactive Filter Toolbar */}
      {selectedProject && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="flex items-center gap-1 p-1 glass-panel rounded-xl overflow-x-auto max-w-full"
            role="tablist"
            aria-label="Filter assets by file type"
          >
            <button
              type="button"
              role="tab"
              aria-selected={filterType === ''}
              onClick={() => dispatch(setFilterType(''))}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                filterType === ''
                  ? 'accent-gradient-btn shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All
            </button>
            {ASSET_FILE_TYPES.map((type: AssetFileType) => (
              <button
                key={type}
                type="button"
                role="tab"
                aria-selected={filterType === type}
                onClick={() => dispatch(setFilterType(type))}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  filterType === type
                    ? 'accent-gradient-btn shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {FILE_TYPE_VISUALS[type].shortLabel}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="dropdown dropdown-end">
              <button
                type="button"
                tabIndex={0}
                className="btn btn-sm glass-panel text-slate-700 dark:text-slate-200 font-medium normal-case h-9 px-3 rounded-xl gap-1.5"
              >
                <ArrowDownUp className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="text-xs">
                  {sortField === 'fileName'
                    ? 'Name'
                    : sortField === 'fileType'
                      ? 'Type'
                      : 'Chunks'}
                </span>
              </button>
              <ul
                tabIndex={0}
                className="dropdown-content menu glass-panel-strong rounded-2xl w-40 p-1.5 mt-1.5 z-20 text-xs"
              >
                <li>
                  <button type="button" onClick={() => handleSortClick('fileName')}>
                    Name ({sortField === 'fileName' && sortDir === 'desc' ? 'Z–A' : 'A–Z'})
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleSortClick('fileType')}>
                    File type
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleSortClick('totalChunks')}>
                    Chunk count
                  </button>
                </li>
              </ul>
            </div>

            <div className="flex items-center glass-panel p-1 rounded-xl" role="group" aria-label="Layout view">
              <button
                type="button"
                onClick={() => dispatch(setViewMode('grid'))}
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                  viewMode === 'grid'
                    ? 'accent-gradient-btn'
                    : 'text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => dispatch(setViewMode('list'))}
                aria-label="List view"
                aria-pressed={viewMode === 'list'}
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                  viewMode === 'list'
                    ? 'accent-gradient-btn'
                    : 'text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {(projectsError || assetsError) && (
        <div
          role="alert"
          className="flex items-center justify-between gap-4 rounded-2xl border border-red-300/60 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{assetsError || projectsError}</span>
          </div>
          <button
            type="button"
            onClick={retryLoad}
            className="btn btn-xs glass-subtle text-red-700 dark:text-red-300 normal-case gap-1"
          >
            <RefreshCw className="w-3 h-3" /> Retry
          </button>
        </div>
      )}

      {/* States using Progress Bar loader instead of spinners */}
      {projectsLoading && projects.length === 0 ? (
        <div className="glass-panel p-10 max-w-md mx-auto mt-10">
          <ProgressBarLoader label="Loading folders from datastore..." />
        </div>
      ) : !selectedProject ? (
        <div className="glass-panel p-14 text-center">
          <FolderOpen className="w-11 h-11 text-slate-400 mx-auto mb-3" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Select or create a folder
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 max-w-md mx-auto">
            Every file belongs to a folder. Create your first folder to enable file uploads and
            Base64 previews.
          </p>
          <button
            type="button"
            onClick={onOpenNewProject}
            className="btn btn-sm mt-5 accent-gradient-btn rounded-none normal-case h-10 px-5"
          >
            <FolderPlus className="w-4 h-4" aria-hidden="true" />
            <span>New folder</span>
          </button>
        </div>
      ) : assetsLoading ? (
        <div className="glass-panel rounded-2xl p-10 max-w-md mx-auto mt-10">
          <ProgressBarLoader label={`Fetching assets for ${selectedProject.projectLabel}...`} />
        </div>
      ) : sortedAssets.length === 0 ? (
        <div className="glass-panel rounded-3xl p-14 text-center">
          <Upload className="w-10 h-10 text-slate-400 mx-auto mb-3" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {filterType
              ? `No ${FILE_TYPE_VISUALS[filterType].shortLabel.toLowerCase()} in ${selectedProject.projectLabel}`
              : `${selectedProject.projectLabel} is empty`}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-md mx-auto">
            {filterType
              ? 'Switch the category filter back to All or upload a matching file.'
              : 'Drag and drop a file onto this workspace or click Upload file (up to 10 MB).'}
          </p>
          <div className="mt-5 flex items-center justify-center gap-2">
            {filterType && (
              <button
                type="button"
                onClick={() => dispatch(setFilterType(''))}
                className="btn btn-sm glass-subtle text-slate-700 dark:text-slate-200 rounded-xl normal-case h-9 px-4"
              >
                Show all files
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenUpload()}
              className="btn btn-sm accent-gradient-btn rounded-xl normal-case h-9 px-4"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>Upload file</span>
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <>
          <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
            {sortedAssets.length} {sortedAssets.length === 1 ? 'file' : 'files'}
            {filterType ? ` · ${FILE_TYPE_VISUALS[filterType].shortLabel}` : ''}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {sortedAssets.map((asset, index) => (
                <motion.article
                  key={asset.assetId}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.2,
                    delay: Math.min(index * 0.025, 0.2),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  whileHover={{ y: -2 }}
                  className="group glass-panel rounded-2xl flex flex-col transition-shadow hover:shadow-md"
                >
                  <AssetCardMedia asset={asset} onClick={() => onPreview(asset)} />

                  <div className="p-3.5 flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onPreview(asset)}
                      className="min-w-0 text-left cursor-pointer flex-1"
                    >
                      <p
                        className="text-sm font-medium text-slate-900 dark:text-white truncate"
                        title={asset.fileName}
                      >
                        {asset.fileName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-1 tabular-nums">
                        {asset.feature ? `${asset.feature} · ` : ''}
                        {asset.totalChunks} {asset.totalChunks === 1 ? 'chunk' : 'chunks'}
                      </p>
                    </button>

                    <div className="dropdown dropdown-end shrink-0">
                      <button
                        type="button"
                        tabIndex={0}
                        aria-label={`More actions for ${asset.fileName}`}
                        className="p-1 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/10 cursor-pointer"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                      <ul
                        tabIndex={0}
                        className="dropdown-content menu glass-panel-strong rounded-2xl w-44 p-1.5 mt-1 z-20"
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
                          <button type="button" onClick={() => onReplace(asset)}>
                            <Upload className="w-3.5 h-3.5" /> Replace file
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
                  </div>
                </motion.article>
            ))}
          </div>
        </>
      ) : (
        <div className="glass-panel rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table w-full">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 pl-5">
                    <button
                      type="button"
                      onClick={() => handleSortClick('fileName')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    >
                      Name
                    </button>
                  </th>
                  <th className="py-3">Feature</th>
                  <th className="py-3">
                    <button
                      type="button"
                      onClick={() => handleSortClick('fileType')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    >
                      Type
                    </button>
                  </th>
                  <th className="py-3">MIME type</th>
                  <th className="py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSortClick('totalChunks')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    >
                      Chunks
                    </button>
                  </th>
                  <th className="py-3 pr-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                {sortedAssets.map((asset) => (
                  <tr
                    key={asset.assetId}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                  >
                    <td className="py-2.5 pl-5">
                      <button
                        type="button"
                        onClick={() => onPreview(asset)}
                        className="flex items-center gap-3 text-sm font-medium text-slate-900 dark:text-white hover:text-primary cursor-pointer max-w-xs"
                      >
                        <AssetListThumb asset={asset} />
                        <span className="truncate">{asset.fileName}</span>
                      </button>
                    </td>
                    <td className="py-2.5 text-sm text-slate-600 dark:text-slate-300">
                      {asset.feature || '—'}
                    </td>
                    <td className="py-2.5 text-xs text-slate-600 dark:text-slate-300">
                      {FILE_TYPE_VISUALS[asset.fileType]?.label ?? asset.fileType}
                    </td>
                    <td className="py-2.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                      {asset.mimeType}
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
                            <button type="button" onClick={() => onReplace(asset)}>
                              <Upload className="w-3.5 h-3.5" /> Replace file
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
        </div>
      )}
    </motion.div>
  );
}
