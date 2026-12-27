export type AssetFileType = 'img' | 'pdf' | 'music' | 'video' | 'other';

export const ASSET_FILE_TYPES: ReadonlyArray<AssetFileType> = [
  'img',
  'pdf',
  'music',
  'video',
  'other',
];

export const FILE_TYPE_LABELS: Record<AssetFileType, string> = {
  img: 'Images',
  pdf: 'Documents (PDF)',
  music: 'Audio',
  video: 'Video',
  other: 'Other Files',
};

export interface ProjectSummary {
  projectId: string;
  projectLabel: string;
  assetCount: number;
}

export interface ProjectCreateResponse {
  ok: true;
  alreadyExists: boolean;
  projectId: string;
  projectLabel: string;
  message: string;
}

export interface ProjectListResponse {
  ok: true;
  count: number;
  projects: ProjectSummary[];
}

export interface ProjectResolveResponse {
  ok: true;
  projectId: string;
  projectLabel: string;
}

export interface ProjectRenameResponse {
  ok: true;
  projectId: string;
  projectLabel: string;
  updatedRows: number;
}

export interface ProjectDeleteResponse {
  ok: true;
  projectId: string;
  deletedRows: number;
}

export interface ProjectStatsResponse {
  ok: true;
  totalProjects: number;
  totalAssets: number;
  totalChunkRows: number;
  byType: Record<AssetFileType, number>;
}

export interface AssetMetadata {
  assetId: string;
  projectId: string;
  projectLabel: string;
  feature?: string;
  fileName: string;
  fileType: AssetFileType;
  mimeType: string;
  totalChunks: number;
}

export interface AssetDetail extends AssetMetadata {
  dataUrl: string;
}

export interface AssetListResponse {
  ok: true;
  projectId: string;
  count: number;
  assets: AssetMetadata[];
}

export interface AssetUploadResponse {
  ok: true;
  assetId: string;
  projectId: string;
  projectLabel: string;
  totalChunks: number;
}

export interface AssetReplaceResponse {
  ok: true;
  assetId: string;
  projectId: string;
  updated: 'file_and_metadata';
  totalChunks: number;
}

export interface AssetPatchResponse {
  ok: true;
  assetId: string;
  projectId: string;
  updated: 'metadata';
}

export interface AssetPatchPayload {
  feature?: string;
  fileName?: string;
  fileType?: AssetFileType;
  mimeType?: string;
}

export interface AssetDeleteResponse {
  ok: true;
  assetId: string;
  deletedRows: number;
}

export interface AssetMoveResponse {
  ok: true;
  assetId: string;
  targetProjectId: string;
  movedRows: number;
}

export interface AssetSearchResponse {
  ok: true;
  query: string;
  count: number;
  results: AssetMetadata[];
}

export interface AuthStatusResponse {
  ok: true;
  configured: boolean;
  authenticated: boolean;
  username: string | null;
  apiTimeoutMs: number;
}

export interface AuthLoginResponse {
  ok: true;
  token: string;
  username: string;
  expiresAt: number;
}

export interface CloudConfigResponse {
  ok: true;
  apiHost: string;
  timeoutMs: number;
  maxUploadMb: number;
}

export type ThemeColor = 'red' | 'orange' | 'blue' | 'green' | 'purple' | 'gold';
export type ThemeMode = 'light' | 'dark';
export type PublicPage = 'home' | 'about' | 'contact' | 'login';
export type ActiveSection = 'drive' | 'analytics' | 'projects' | 'search';
export type ViewMode = 'grid' | 'list';
export type SortField = 'fileName' | 'fileType' | 'totalChunks';
export type SortDir = 'asc' | 'desc';

export interface ToastItem {
  id: string;
  kind: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

export interface ThemeColorOption {
  id: ThemeColor;
  label: string;
  swatch: string;
  lightPrimary: string;
  lightSecondary: string;
  darkPrimary: string;
  darkSecondary: string;
}

export const THEME_COLORS: ReadonlyArray<ThemeColorOption> = [
  {
    id: 'red',
    label: 'Red',
    swatch: 'linear-gradient(135deg, #ef4444, #f43f5e)',
    lightPrimary: '#dc2626',
    lightSecondary: '#f43f5e',
    darkPrimary: '#f87171',
    darkSecondary: '#fb7185',
  },
  {
    id: 'orange',
    label: 'Orange',
    swatch: 'linear-gradient(135deg, #f97316, #fb923c)',
    lightPrimary: '#ea580c',
    lightSecondary: '#f59e0b',
    darkPrimary: '#fb923c',
    darkSecondary: '#fdba74',
  },
  {
    id: 'blue',
    label: 'Blue',
    swatch: 'linear-gradient(135deg, #2563eb, #0ea5e9)',
    lightPrimary: '#2563eb',
    lightSecondary: '#0ea5e9',
    darkPrimary: '#60a5fa',
    darkSecondary: '#38bdf8',
  },
  {
    id: 'green',
    label: 'Green',
    swatch: 'linear-gradient(135deg, #16a34a, #10b981)',
    lightPrimary: '#16a34a',
    lightSecondary: '#059669',
    darkPrimary: '#4ade80',
    darkSecondary: '#34d399',
  },
  {
    id: 'purple',
    label: 'Purple',
    swatch: 'linear-gradient(135deg, #7c3aed, #a855f7)',
    lightPrimary: '#7c3aed',
    lightSecondary: '#c026d3',
    darkPrimary: '#a78bfa',
    darkSecondary: '#e879f9',
  },
  {
    id: 'gold',
    label: 'Gold',
    swatch: 'linear-gradient(135deg, #d97706, #eab308)',
    lightPrimary: '#b45309',
    lightSecondary: '#d97706',
    darkPrimary: '#fbbf24',
    darkSecondary: '#facc15',
  },
];

