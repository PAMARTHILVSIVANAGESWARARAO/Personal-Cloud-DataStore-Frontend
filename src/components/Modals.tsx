import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRightLeft,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  File,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
  detectFileType,
  formatBytes,
  isSafeDataUrl,
  MAX_UPLOAD_BYTES,
} from '../services/api.ts';
import {
  clearPreview,
  deleteAsset,
  fetchAssetDetail,
  moveAsset,
  patchAsset,
  replaceAsset,
  uploadAsset,
} from '../store/assetsSlice.ts';
import { useAppDispatch, useAppSelector } from '../store/hooks.ts';
import { createProject, deleteProject, renameProject } from '../store/projectsSlice.ts';
import { pushToast } from '../store/uiSlice.ts';
import {
  ASSET_FILE_TYPES,
  FILE_TYPE_LABELS,
  type AssetFileType,
  type AssetMetadata,
  type ProjectSummary,
} from '../types/cloud.ts';
import { FileTypeIcon } from './FileTypeIcon.tsx';
import { ProgressBarLoader } from './ProgressBarLoader.tsx';

function ModalShell({
  open,
  onClose,
  title,
  maxWidth = 'max-w-lg',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  maxWidth?: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.button
            type="button"
            aria-label="Close dialog"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/50 cursor-default"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={`relative z-10 w-full ${maxWidth} glass-panel-strong rounded-3xl overflow-hidden max-h-[90vh] flex flex-col`}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-900/8 dark:border-white/10 shrink-0">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white truncate pr-4">
                {title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-1.5 rounded-xl text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

// ---- Create / Rename Project Modal ----
export function ProjectFormModal({
  open,
  mode,
  project,
  onClose,
}: {
  open: boolean;
  mode: 'create' | 'rename';
  project?: ProjectSummary | null;
  onClose: () => void;
}) {
  const dispatch = useAppDispatch();
  const mutating = useAppSelector((state) => state.projects.mutating);
  const [label, setLabel] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setLabel(mode === 'rename' ? project?.projectLabel ?? '' : '');
      setError(null);
    }
  }, [open, mode, project]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = label.trim();
    if (!trimmed) {
      setError('Project label is required.');
      return;
    }
    setError(null);
    try {
      if (mode === 'create') {
        const res = await dispatch(createProject(trimmed)).unwrap();
        dispatch(
          pushToast({
            kind: res.alreadyExists ? 'info' : 'success',
            message: res.alreadyExists
              ? `Opened existing project "${res.projectLabel}".`
              : `Project "${res.projectLabel}" created.`,
          })
        );
      } else if (project) {
        await dispatch(
          renameProject({ projectId: project.projectId, projectLabel: trimmed })
        ).unwrap();
        dispatch(pushToast({ kind: 'success', message: `Renamed to "${trimmed}".` }));
      }
      onClose();
    } catch (err) {
      setError(typeof err === 'string' ? err : 'Operation failed.');
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={mode === 'create' ? 'New folder' : 'Rename folder'}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 border border-red-300/60 bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="form-control">
          <label htmlFor="project-label-input" className="label py-1">
            <span className="label-text text-sm font-medium text-slate-700 dark:text-slate-200">
              Folder name
            </span>
          </label>
          <input
            id="project-label-input"
            type="text"
            autoFocus
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Portfolio 2026"
            className="input w-full glass-subtle rounded-none text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
            required
          />
          {mode === 'create' && (
            <span className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
              If a folder with this name already exists, it will be selected instead.
            </span>
          )}
        </div>

        {mutating && <ProgressBarLoader label={mode === 'create' ? 'Creating folder...' : 'Saving name...'} compact />}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-sm btn-ghost text-slate-600 dark:text-slate-300 normal-case rounded-none"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={mutating || !label.trim()}
            className="btn btn-sm accent-gradient-btn normal-case rounded-none px-4"
          >
            <span>{mutating ? 'Saving...' : mode === 'create' ? 'New folder' : 'Save name'}</span>
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

// ---- Upload Asset Modal ----
export function UploadAssetModal({
  open,
  initialFile,
  onClose,
}: {
  open: boolean;
  initialFile?: File | null;
  onClose: () => void;
}) {
  const dispatch = useAppDispatch();
  const { items: projects, selectedProjectId } = useAppSelector((state) => state.projects);
  const { filterType, mutating } = useAppSelector((state) => state.assets);

  const [file, setFile] = useState<File | null>(null);
  const [fileType, setFileType] = useState<AssetFileType>('img');
  const [feature, setFeature] = useState('');
  const [error, setError] = useState<string | null>(null);

  const targetProject = projects.find((p) => p.projectId === selectedProjectId) ?? null;

  useEffect(() => {
    if (open) {
      const f = initialFile ?? null;
      setFile(f);
      setFileType(f ? detectFileType(f) : 'img');
      setFeature('');
      setError(null);
    }
  }, [open, initialFile]);

  const handleFileChange = (nextFile: File | null) => {
    setError(null);
    if (nextFile && nextFile.size > MAX_UPLOAD_BYTES) {
      setError('Upload exceeds the 10MB limit.');
      setFile(null);
      return;
    }
    setFile(nextFile);
    if (nextFile) {
      setFileType(detectFileType(nextFile));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId) {
      setError('Please select a project before uploading.');
      return;
    }
    if (!file) {
      setError('Please select a file to upload.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError('Upload exceeds the 10MB limit.');
      return;
    }
    setError(null);
    try {
      await dispatch(
        uploadAsset({
          projectId: selectedProjectId,
          file,
          fileType,
          feature: feature.trim() || undefined,
          activeFilter: filterType,
        })
      ).unwrap();
      dispatch(
        pushToast({
          kind: 'success',
          message: `Uploaded "${file.name}" to ${targetProject?.projectLabel ?? 'project'}.`,
        })
      );
      onClose();
    } catch (err) {
      setError(typeof err === 'string' ? err : 'Upload failed.');
    }
  };

  return (
    <ModalShell open={open} onClose={onClose} title="Upload file" maxWidth="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="text-xs text-slate-600 dark:text-slate-300 glass-subtle rounded-xl px-3.5 py-2.5 flex items-center justify-between">
          <span>Target project</span>
          <span className="font-medium text-slate-900 dark:text-white">
            {targetProject ? targetProject.projectLabel : 'None selected'}
          </span>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-300/60 bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label
            htmlFor="upload-file-input"
            className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300/80 dark:border-white/20 hover:border-primary rounded-2xl p-6 cursor-pointer transition-colors glass-subtle"
          >
            <Upload className="w-6 h-6 text-primary mb-2" aria-hidden="true" />
            {file ? (
              <div className="text-center">
                <p className="text-sm font-medium text-slate-900 dark:text-white truncate max-w-xs">
                  {file.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {formatBytes(file.size)} · {file.type || 'application/octet-stream'}
                </p>
              </div>
            ) : (
              <div className="text-center">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  Click to choose a file
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Maximum size: 10 MB (encoded to Base64 by API)
                </p>
              </div>
            )}
            <input
              id="upload-file-input"
              type="file"
              className="sr-only"
              onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="form-control">
            <label htmlFor="upload-file-type" className="label py-1">
              <span className="label-text text-sm font-medium text-slate-700 dark:text-slate-200">
                File type
              </span>
            </label>
            <select
              id="upload-file-type"
              value={fileType}
              onChange={(e) => setFileType(e.target.value as AssetFileType)}
              className="select glass-subtle rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              {ASSET_FILE_TYPES.map((t) => (
                <option key={t} value={t} className="text-slate-900 bg-white">
                  {FILE_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>

          <div className="form-control">
            <label htmlFor="upload-feature" className="label py-1">
              <span className="label-text text-sm font-medium text-slate-700 dark:text-slate-200">
                Feature label <span className="text-slate-400 font-normal">(optional)</span>
              </span>
            </label>
            <input
              id="upload-feature"
              type="text"
              value={feature}
              onChange={(e) => setFeature(e.target.value)}
              placeholder="e.g. homepage-hero"
              className="input glass-subtle rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
        </div>

        {mutating && (
          <ProgressBarLoader label="Uploading & encoding file to Base64 chunks..." compact />
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-sm btn-ghost text-slate-600 dark:text-slate-300 normal-case rounded-xl"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={mutating || !file || !selectedProjectId}
            className="btn btn-sm accent-gradient-btn normal-case rounded-xl px-4"
          >
            <span>{mutating ? 'Uploading...' : 'Upload'}</span>
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

// ---- Preview Asset Modal (Base64 dataUrl fetched lazily + inspector) ----
export function PreviewAssetModal({
  asset,
  onClose,
  onEdit,
  onReplace,
  onMove,
  onDelete,
}: {
  asset: AssetMetadata | null;
  onClose: () => void;
  onEdit: (asset: AssetMetadata) => void;
  onReplace: (asset: AssetMetadata) => void;
  onMove: (asset: AssetMetadata) => void;
  onDelete: (asset: AssetMetadata) => void;
}) {
  const dispatch = useAppDispatch();
  const { previewAsset, previewLoading, previewError } = useAppSelector((state) => state.assets);
  const cachedThumbnail = useAppSelector((state) =>
    asset ? state.assets.thumbnails[asset.assetId] : undefined
  );
  const [showBase64, setShowBase64] = useState(false);

  useEffect(() => {
    setShowBase64(false);
    if (!asset) {
      dispatch(clearPreview());
      return;
    }
    if (cachedThumbnail) {
      dispatch(clearPreview());
      return;
    }
    dispatch(fetchAssetDetail({ projectId: asset.projectId, assetId: asset.assetId }));
  }, [asset, cachedThumbnail, dispatch]);

  const rawDataUrl =
    previewAsset && asset && previewAsset.assetId === asset.assetId
      ? previewAsset.dataUrl
      : cachedThumbnail;
  const safeDataUrl = rawDataUrl && isSafeDataUrl(rawDataUrl) ? rawDataUrl : null;
  const isLoadingPreview = !safeDataUrl && previewLoading;

  const base64Snippet = safeDataUrl
    ? `${safeDataUrl.slice(0, 180)}${safeDataUrl.length > 180 ? '...' : ''}`
    : '';
  const estimatedBytes = safeDataUrl
    ? Math.max(0, Math.floor(((safeDataUrl.split(',')[1] || '').length * 3) / 4))
    : 0;

  const handleCopy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      dispatch(pushToast({ kind: 'success', message: `${label} copied to clipboard.` }));
    } catch {
      dispatch(pushToast({ kind: 'error', message: 'Could not copy to clipboard.' }));
    }
  };

  return (
    <ModalShell
      open={Boolean(asset)}
      onClose={onClose}
      title={asset?.fileName ?? 'Base64 preview'}
      maxWidth="max-w-3xl"
    >
      {asset && (
        <div className="space-y-5">
          {/* Preview stage */}
          <div className="glass-subtle rounded-2xl min-h-[260px] flex items-center justify-center p-4 overflow-hidden">
            {isLoadingPreview ? (
              <div className="w-full max-w-sm py-10">
                <ProgressBarLoader label="Stitching Base64 chunks from datastore..." />
              </div>
            ) : previewError ? (
              <div className="text-center py-8 space-y-2">
                <AlertCircle className="w-7 h-7 text-red-500 mx-auto" />
                <p className="text-sm text-red-700 dark:text-red-300">{previewError}</p>
                <button
                  type="button"
                  onClick={() =>
                    dispatch(
                      fetchAssetDetail({ projectId: asset.projectId, assetId: asset.assetId })
                    )
                  }
                  className="btn btn-xs glass-subtle text-red-700 dark:text-red-300 normal-case"
                >
                  Retry
                </button>
              </div>
            ) : safeDataUrl ? (
              asset.fileType === 'img' || asset.mimeType.startsWith('image/') ? (
                <img
                  src={safeDataUrl}
                  alt={asset.fileName}
                  className="max-h-[420px] w-auto object-contain rounded-xl"
                />
              ) : asset.fileType === 'music' || asset.mimeType.startsWith('audio/') ? (
                <div className="w-full max-w-md py-8 text-center space-y-4">
                  <FileTypeIcon fileType="music" className="w-10 h-10 mx-auto" />
                  <audio controls src={safeDataUrl} className="w-full" />
                </div>
              ) : asset.fileType === 'video' || asset.mimeType.startsWith('video/') ? (
                <video
                  controls
                  src={safeDataUrl}
                  className="max-h-[420px] w-full rounded-xl bg-black"
                />
              ) : asset.fileType === 'pdf' || asset.mimeType === 'application/pdf' ? (
                <iframe
                  src={safeDataUrl}
                  title={asset.fileName}
                  className="w-full h-[460px] rounded-xl border border-slate-200 dark:border-white/10 bg-white"
                />
              ) : (
                <div className="text-center py-10 space-y-3">
                  <File className="w-10 h-10 text-slate-400 mx-auto" />
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Inline preview unavailable for{' '}
                    <code className="font-mono text-xs">{asset.mimeType}</code>
                  </p>
                  <a
                    href={safeDataUrl}
                    download={asset.fileName}
                    className="btn btn-sm accent-gradient-btn rounded-xl normal-case gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download decoded file</span>
                  </a>
                </div>
              )
            ) : (
              <p className="text-sm text-slate-400 py-10">No Base64 preview data returned.</p>
            )}
          </div>

          {/* Expandable Base64 Data URI inspector */}
          {safeDataUrl && (
            <div className="rounded-2xl glass-subtle overflow-hidden">
              <button
                type="button"
                onClick={() => setShowBase64((prev) => !prev)}
                className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <span>
                  Base64 encoding · {formatBytes(estimatedBytes)} decoded ·{' '}
                  {safeDataUrl.length.toLocaleString()} chars
                </span>
                {showBase64 ? (
                  <ChevronUp className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
              {showBase64 && (
                <div className="px-4 pb-4 space-y-2 border-t border-slate-900/6 dark:border-white/8 pt-3">
                  <pre className="font-mono text-[11px] text-slate-600 dark:text-slate-300 break-all whitespace-pre-wrap leading-relaxed">
                    {base64Snippet}
                  </pre>
                  <button
                    type="button"
                    onClick={() => handleCopy(safeDataUrl, 'Base64 Data URI')}
                    className="btn btn-xs glass-panel text-slate-700 dark:text-slate-200 normal-case gap-1"
                  >
                    <Copy className="w-3 h-3" /> Copy full Base64 URI
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Metadata summary */}
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs border-t border-slate-900/8 dark:border-white/10 pt-4">
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Project</dt>
              <dd className="font-medium text-slate-900 dark:text-white mt-0.5 truncate">
                {asset.projectLabel}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Feature</dt>
              <dd className="font-medium text-slate-900 dark:text-white mt-0.5 truncate">
                {asset.feature || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">MIME type</dt>
              <dd className="font-mono text-slate-800 dark:text-slate-200 mt-0.5 truncate">
                {asset.mimeType}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Chunks</dt>
              <dd className="font-mono text-slate-900 dark:text-white mt-0.5 tabular-nums">
                {asset.totalChunks}
              </dd>
            </div>
          </dl>

          {/* Actions bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-900/8 dark:border-white/10">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleCopy(asset.assetId, 'Asset ID')}
                className="btn btn-xs glass-subtle text-slate-700 dark:text-slate-200 normal-case gap-1"
              >
                <Copy className="w-3 h-3" /> Copy ID
              </button>
              {safeDataUrl && (
                <a
                  href={safeDataUrl}
                  download={asset.fileName}
                  className="btn btn-xs accent-gradient-btn normal-case gap-1"
                >
                  <Download className="w-3 h-3" /> Download
                </a>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(asset);
                }}
                className="btn btn-xs btn-ghost text-slate-700 dark:text-slate-200 normal-case"
              >
                Edit metadata
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReplace(asset);
                }}
                className="btn btn-xs btn-ghost text-slate-700 dark:text-slate-200 normal-case"
              >
                Replace file
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onMove(asset);
                }}
                className="btn btn-xs btn-ghost text-slate-700 dark:text-slate-200 normal-case"
              >
                Move
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDelete(asset);
                }}
                className="btn btn-xs btn-ghost text-red-600 dark:text-red-400 hover:bg-red-500/10 normal-case"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </ModalShell>
  );
}

// ---- Edit Metadata Modal (PATCH JSON only) ----
export function EditMetadataModal({
  asset,
  onClose,
}: {
  asset: AssetMetadata | null;
  onClose: () => void;
}) {
  const dispatch = useAppDispatch();
  const { filterType, mutating } = useAppSelector((state) => state.assets);

  const [fileName, setFileName] = useState('');
  const [feature, setFeature] = useState('');
  const [fileType, setFileType] = useState<AssetFileType>('img');
  const [mimeType, setMimeType] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (asset) {
      setFileName(asset.fileName);
      setFeature(asset.feature ?? '');
      setFileType(asset.fileType);
      setMimeType(asset.mimeType);
      setError(null);
    }
  }, [asset]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!asset) return;

    const patch: Record<string, string> = {};
    if (fileName.trim() && fileName.trim() !== asset.fileName) patch.fileName = fileName.trim();
    if (feature.trim() && feature.trim() !== (asset.feature ?? '')) patch.feature = feature.trim();
    if (fileType !== asset.fileType) patch.fileType = fileType;
    if (mimeType.trim() && mimeType.trim() !== asset.mimeType) patch.mimeType = mimeType.trim();

    if (Object.keys(patch).length === 0) {
      setError('Update at least one metadata field before saving.');
      return;
    }

    setError(null);
    try {
      await dispatch(
        patchAsset({
          projectId: asset.projectId,
          assetId: asset.assetId,
          patch,
          activeFilter: filterType,
        })
      ).unwrap();
      dispatch(pushToast({ kind: 'success', message: 'Metadata updated.' }));
      onClose();
    } catch (err) {
      setError(typeof err === 'string' ? err : 'Failed to update metadata.');
    }
  };

  return (
    <ModalShell open={Boolean(asset)} onClose={onClose} title="Edit metadata" maxWidth="max-w-md">
      {asset && (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-300/60 bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="form-control">
            <label htmlFor="meta-filename" className="label py-1">
              <span className="label-text text-sm font-medium text-slate-700 dark:text-slate-200">
                File name
              </span>
            </label>
            <input
              id="meta-filename"
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              className="input glass-subtle rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          <div className="form-control">
            <label htmlFor="meta-feature" className="label py-1">
              <span className="label-text text-sm font-medium text-slate-700 dark:text-slate-200">
                Feature label
              </span>
            </label>
            <input
              id="meta-feature"
              type="text"
              value={feature}
              onChange={(e) => setFeature(e.target.value)}
              placeholder="e.g. campaign-spring"
              className="input glass-subtle rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="form-control">
              <label htmlFor="meta-filetype" className="label py-1">
                <span className="label-text text-sm font-medium text-slate-700 dark:text-slate-200">
                  File type
                </span>
              </label>
              <select
                id="meta-filetype"
                value={fileType}
                onChange={(e) => setFileType(e.target.value as AssetFileType)}
                className="select glass-subtle rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
              >
                {ASSET_FILE_TYPES.map((t) => (
                  <option key={t} value={t} className="text-slate-900 bg-white">
                    {FILE_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-control">
              <label htmlFor="meta-mimetype" className="label py-1">
                <span className="label-text text-sm font-medium text-slate-700 dark:text-slate-200">
                  MIME type
                </span>
              </label>
              <input
                id="meta-mimetype"
                type="text"
                value={mimeType}
                onChange={(e) => setMimeType(e.target.value)}
                className="input font-mono text-xs glass-subtle rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
          </div>

          {mutating && <ProgressBarLoader label="Updating metadata..." compact />}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-sm btn-ghost text-slate-600 dark:text-slate-300 normal-case rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutating}
              className="btn btn-sm accent-gradient-btn normal-case rounded-xl px-4"
            >
              <span>{mutating ? 'Saving...' : 'Save changes'}</span>
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
}

// ---- Replace Asset File Modal (PUT multipart) ----
export function ReplaceAssetModal({
  asset,
  onClose,
}: {
  asset: AssetMetadata | null;
  onClose: () => void;
}) {
  const dispatch = useAppDispatch();
  const { filterType, mutating } = useAppSelector((state) => state.assets);

  const [file, setFile] = useState<File | null>(null);
  const [fileType, setFileType] = useState<AssetFileType>('img');
  const [feature, setFeature] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (asset) {
      setFile(null);
      setFileType(asset.fileType);
      setFeature(asset.feature ?? '');
      setError(null);
    }
  }, [asset]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!asset) return;
    if (!file) {
      setError('Please select a replacement file.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError('Upload exceeds the 10MB limit.');
      return;
    }
    setError(null);
    try {
      await dispatch(
        replaceAsset({
          projectId: asset.projectId,
          assetId: asset.assetId,
          file,
          fileType,
          feature: feature.trim() || undefined,
          activeFilter: filterType,
        })
      ).unwrap();
      dispatch(pushToast({ kind: 'success', message: `Replaced "${asset.fileName}".` }));
      onClose();
    } catch (err) {
      setError(typeof err === 'string' ? err : 'Replacement failed.');
    }
  };

  return (
    <ModalShell open={Boolean(asset)} onClose={onClose} title="Replace file" maxWidth="max-w-md">
      {asset && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Replacing <span className="font-medium text-slate-900 dark:text-white">{asset.fileName}</span>.
            Its asset ID remains the same.
          </p>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-300/60 bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <label
            htmlFor="replace-file-input"
            className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300/80 dark:border-white/20 hover:border-primary rounded-2xl p-5 cursor-pointer transition-colors glass-subtle"
          >
            <Upload className="w-5 h-5 text-primary mb-1.5" />
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate max-w-xs">
              {file ? `${file.name} (${formatBytes(file.size)})` : 'Select replacement file (max 10 MB)'}
            </span>
            <input
              id="replace-file-input"
              type="file"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                setError(null);
                if (f && f.size > MAX_UPLOAD_BYTES) {
                  setError('Upload exceeds the 10MB limit.');
                  setFile(null);
                  return;
                }
                setFile(f);
                if (f) setFileType(detectFileType(f));
              }}
            />
          </label>

          <div className="form-control">
            <label htmlFor="replace-filetype" className="label py-1">
              <span className="label-text text-sm font-medium text-slate-700 dark:text-slate-200">
                File type
              </span>
            </label>
            <select
              id="replace-filetype"
              value={fileType}
              onChange={(e) => setFileType(e.target.value as AssetFileType)}
              className="select glass-subtle rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              {ASSET_FILE_TYPES.map((t) => (
                <option key={t} value={t} className="text-slate-900 bg-white">
                  {FILE_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>

          <div className="form-control">
            <label htmlFor="replace-feature" className="label py-1">
              <span className="label-text text-sm font-medium text-slate-700 dark:text-slate-200">
                Feature label <span className="text-slate-400 font-normal">(optional)</span>
              </span>
            </label>
            <input
              id="replace-feature"
              type="text"
              value={feature}
              onChange={(e) => setFeature(e.target.value)}
              placeholder="Leave blank to preserve existing label"
              className="input glass-subtle rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          {mutating && <ProgressBarLoader label="Uploading replacement file..." compact />}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-sm btn-ghost text-slate-600 dark:text-slate-300 normal-case rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutating || !file}
              className="btn btn-sm accent-gradient-btn normal-case rounded-xl px-4"
            >
              <span>{mutating ? 'Replacing...' : 'Replace file'}</span>
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
}

// ---- Move Asset Modal ----
export function MoveAssetModal({
  asset,
  onClose,
}: {
  asset: AssetMetadata | null;
  onClose: () => void;
}) {
  const dispatch = useAppDispatch();
  const projects = useAppSelector((state) => state.projects.items);
  const { filterType, mutating } = useAppSelector((state) => state.assets);

  const destinations = asset ? projects.filter((p) => p.projectId !== asset.projectId) : [];
  const [targetProjectId, setTargetProjectId] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (asset) {
      const next = projects.filter((p) => p.projectId !== asset.projectId);
      setTargetProjectId(next[0]?.projectId ?? '');
      setError(null);
    }
  }, [asset, projects]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!asset || !targetProjectId) {
      setError('Select a destination project.');
      return;
    }
    setError(null);
    try {
      await dispatch(
        moveAsset({
          assetId: asset.assetId,
          sourceProjectId: asset.projectId,
          targetProjectId,
          activeFilter: filterType,
        })
      ).unwrap();
      const targetName =
        projects.find((p) => p.projectId === targetProjectId)?.projectLabel ?? 'project';
      dispatch(
        pushToast({ kind: 'success', message: `Moved "${asset.fileName}" to ${targetName}.` })
      );
      onClose();
    } catch (err) {
      setError(typeof err === 'string' ? err : 'Failed to move asset.');
    }
  };

  return (
    <ModalShell open={Boolean(asset)} onClose={onClose} title="Move asset" maxWidth="max-w-md">
      {asset && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Move <span className="font-medium text-slate-900 dark:text-white">{asset.fileName}</span>{' '}
            from <span className="font-medium text-slate-900 dark:text-white">{asset.projectLabel}</span>{' '}
            to another project.
          </p>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-300/60 bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {destinations.length === 0 ? (
            <p className="text-sm text-slate-600 dark:text-slate-300 glass-subtle rounded-xl p-3">
              Create another project first before moving this file.
            </p>
          ) : (
            <div className="form-control">
              <label htmlFor="move-destination" className="label py-1">
                <span className="label-text text-sm font-medium text-slate-700 dark:text-slate-200">
                  Destination project
                </span>
              </label>
              <select
                id="move-destination"
                value={targetProjectId}
                onChange={(e) => setTargetProjectId(e.target.value)}
                className="select glass-subtle rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
              >
                {destinations.map((p) => (
                  <option key={p.projectId} value={p.projectId} className="text-slate-900 bg-white">
                    {p.projectLabel}
                  </option>
                ))}
              </select>
            </div>
          )}

          {mutating && <ProgressBarLoader label="Moving asset..." compact />}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-sm btn-ghost text-slate-600 dark:text-slate-300 normal-case rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutating || destinations.length === 0 || !targetProjectId}
              className="btn btn-sm accent-gradient-btn normal-case rounded-xl px-4 gap-1.5"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span>{mutating ? 'Moving...' : 'Move'}</span>
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
}

// ---- Confirm Delete Modal ----
export function ConfirmDeleteModal({
  target,
  onClose,
}: {
  target:
    | { kind: 'project'; project: ProjectSummary }
    | { kind: 'asset'; asset: AssetMetadata }
    | null;
  onClose: () => void;
}) {
  const dispatch = useAppDispatch();
  const projectsMutating = useAppSelector((state) => state.projects.mutating);
  const assetsMutating = useAppSelector((state) => state.assets.mutating);
  const filterType = useAppSelector((state) => state.assets.filterType);
  const [error, setError] = useState<string | null>(null);

  const busy = projectsMutating || assetsMutating;

  useEffect(() => {
    setError(null);
  }, [target]);

  const handleConfirm = async () => {
    if (!target) return;
    setError(null);
    try {
      if (target.kind === 'project') {
        const res = await dispatch(deleteProject(target.project.projectId)).unwrap();
        dispatch(
          pushToast({
            kind: 'success',
            message: `Deleted project "${target.project.projectLabel}" (${res.deletedRows} rows removed).`,
          })
        );
      } else {
        await dispatch(
          deleteAsset({
            projectId: target.asset.projectId,
            assetId: target.asset.assetId,
            activeFilter: filterType,
          })
        ).unwrap();
        dispatch(pushToast({ kind: 'success', message: `Deleted "${target.asset.fileName}".` }));
      }
      onClose();
    } catch (err) {
      setError(typeof err === 'string' ? err : 'Delete failed.');
    }
  };

  const title =
    target?.kind === 'project'
      ? 'Delete project?'
      : target?.kind === 'asset'
        ? 'Delete asset?'
        : 'Confirm delete';

  return (
    <ModalShell open={Boolean(target)} onClose={onClose} title={title} maxWidth="max-w-md">
      {target && (
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-500/15 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" aria-hidden="true" />
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {target.kind === 'project' ? (
                <>
                  This permanently deletes{' '}
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {target.project.projectLabel}
                  </span>{' '}
                  and all of its stored asset chunk rows. This action cannot be undone.
                </>
              ) : (
                <>
                  This permanently deletes{' '}
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {target.asset.fileName}
                  </span>{' '}
                  and its chunk rows from{' '}
                  <span className="font-medium text-slate-900 dark:text-white">
                    {target.asset.projectLabel}
                  </span>
                  .
                </>
              )}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-300/60 bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300"
            >
              {error}
            </div>
          )}

          {busy && <ProgressBarLoader label="Removing datastore rows..." compact />}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-sm btn-ghost text-slate-600 dark:text-slate-300 normal-case rounded-xl"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleConfirm}
              className="btn btn-sm bg-red-600 hover:bg-red-700 border-none text-white normal-case rounded-xl px-4 gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{busy ? 'Deleting...' : 'Delete'}</span>
            </button>
          </div>
        </div>
      )}
    </ModalShell>
  );
}
