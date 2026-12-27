import type {
  AssetDeleteResponse,
  AssetDetail,
  AssetFileType,
  AssetListResponse,
  AssetMoveResponse,
  AssetPatchPayload,
  AssetPatchResponse,
  AssetReplaceResponse,
  AssetSearchResponse,
  AssetUploadResponse,
  AuthLoginResponse,
  AuthStatusResponse,
  CloudConfigResponse,
  ProjectCreateResponse,
  ProjectDeleteResponse,
  ProjectListResponse,
  ProjectRenameResponse,
  ProjectResolveResponse,
  ProjectStatsResponse,
} from '../types/cloud.ts';

export const DEFAULT_CLIENT_TIMEOUT_MS = 32000; // Slightly above server 30s upstream timeout
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

// Token lives strictly in JS memory — never persisted in localStorage or sessionStorage.
let inMemoryToken: string | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorizedCallback = handler;
}

interface RequestOptions extends RequestInit {
  timeoutMs?: number;
  skipAuthRedirect?: boolean;
}

async function requestJson<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { timeoutMs = DEFAULT_CLIENT_TIMEOUT_MS, skipAuthRedirect = false, ...init } = options;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  const headers = new Headers(init.headers || undefined);
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }
  // Never manually override Content-Type for FormData so the browser sets the multipart boundary.
  if (init.body instanceof FormData) {
    headers.delete('Content-Type');
  }

  try {
    const response = await fetch(path, {
      ...init,
      headers,
      signal: controller.signal,
    });

    let body: Record<string, unknown> | null = null;
    const text = await response.text();
    if (text.length > 0) {
      try {
        body = JSON.parse(text) as Record<string, unknown>;
      } catch {
        throw new ApiError(
          `Unexpected response from server (${response.status})`,
          response.status
        );
      }
    }

    if (response.status === 401 && !skipAuthRedirect && onUnauthorizedCallback) {
      onUnauthorizedCallback();
    }

    if (!response.ok || (body && body.ok === false)) {
      const errorMessage =
        (body && typeof body.error === 'string' && body.error) ||
        getFriendlyStatusError(response.status);
      throw new ApiError(errorMessage, response.status);
    }

    return (body ?? { ok: true }) as T;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('Request timed out after 30 seconds. Please try again.', 504);
    }
    throw new ApiError(
      err instanceof Error ? err.message : 'Unable to reach the cloud service.',
      0
    );
  } finally {
    window.clearTimeout(timer);
  }
}

function getFriendlyStatusError(status: number): string {
  switch (status) {
    case 400:
      return 'Invalid request. Please check the form fields.';
    case 401:
      return 'Session expired. Please sign in again.';
    case 404:
      return 'The requested project or asset was not found.';
    case 413:
      return 'Upload exceeds the 10MB limit.';
    case 415:
      return 'Unsupported content type.';
    case 502:
      return 'Asset storage service is unavailable.';
    case 504:
      return 'Asset storage service timed out.';
    default:
      return `Request failed (${status}).`;
  }
}

export function detectFileType(file: File): AssetFileType {
  const mime = (file.type || '').toLowerCase();
  const name = (file.name || '').toLowerCase();
  if (mime.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg|bmp|ico|avif)$/.test(name)) {
    return 'img';
  }
  if (mime === 'application/pdf' || name.endsWith('.pdf')) {
    return 'pdf';
  }
  if (mime.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac|aac)$/.test(name)) {
    return 'music';
  }
  if (mime.startsWith('video/') || /\.(mp4|webm|mov|mkv|avi|m4v)$/.test(name)) {
    return 'video';
  }
  return 'other';
}

export function isSafeDataUrl(value: string | undefined | null): boolean {
  if (!value || typeof value !== 'string') return false;
  return /^data:[a-zA-Z0-9.+/-]+;base64,[A-Za-z0-9+/=\s]+$/.test(value);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// ---- Authentication API ----
export const authApi = {
  getStatus: () =>
    requestJson<AuthStatusResponse>('/api/auth/status', {
      method: 'GET',
      skipAuthRedirect: true,
    }),
  login: (username: string, password: string) =>
    requestJson<AuthLoginResponse>('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
      skipAuthRedirect: true,
    }),
  logout: () =>
    requestJson<{ ok: true }>('/api/auth/logout', {
      method: 'POST',
      skipAuthRedirect: true,
    }),
};

// ---- Personal Cloud DataStore API (via authenticated server proxy) ----
export const cloudApi = {
  getConfig: () => requestJson<CloudConfigResponse>('/api/cloud/config', { method: 'GET' }),

  // Projects
  listProjects: () =>
    requestJson<ProjectListResponse>('/api/cloud/projects', { method: 'GET' }),

  createProject: (projectLabel: string) =>
    requestJson<ProjectCreateResponse>('/api/cloud/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectLabel: projectLabel.trim() }),
    }),

  resolveProjectByLabel: (label: string) => {
    const params = new URLSearchParams({ label: label.trim() });
    return requestJson<ProjectResolveResponse>(
      `/api/cloud/projects/by-label?${params.toString()}`,
      { method: 'GET' }
    );
  },

  renameProject: (projectId: string, projectLabel: string) =>
    requestJson<ProjectRenameResponse>(
      `/api/cloud/projects/${encodeURIComponent(projectId)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectLabel: projectLabel.trim() }),
      }
    ),

  deleteProject: (projectId: string) =>
    requestJson<ProjectDeleteResponse>(
      `/api/cloud/projects/${encodeURIComponent(projectId)}`,
      { method: 'DELETE' }
    ),

  getStats: () =>
    requestJson<ProjectStatsResponse>('/api/cloud/projects/stats', { method: 'GET' }),

  // Assets
  listAssets: (projectId: string, fileType?: AssetFileType | '') => {
    const query = fileType
      ? `?${new URLSearchParams({ fileType }).toString()}`
      : '';
    return requestJson<AssetListResponse>(
      `/api/cloud/projects/${encodeURIComponent(projectId)}/assets${query}`,
      { method: 'GET' }
    );
  },

  getAsset: (projectId: string, assetId: string) =>
    requestJson<AssetDetail & { ok: true }>(
      `/api/cloud/projects/${encodeURIComponent(projectId)}/assets/${encodeURIComponent(assetId)}`,
      { method: 'GET' }
    ),

  uploadAsset: (projectId: string, file: File, fileType: AssetFileType, feature?: string) => {
    if (!projectId) {
      throw new ApiError('Please select a project before uploading.', 400);
    }
    const form = new FormData();
    form.append('file', file);
    form.append('fileType', fileType);
    if (feature && feature.trim()) {
      form.append('feature', feature.trim());
    }
    return requestJson<AssetUploadResponse>(
      `/api/cloud/projects/${encodeURIComponent(projectId)}/assets`,
      { method: 'POST', body: form }
    );
  },

  replaceAsset: (
    projectId: string,
    assetId: string,
    file: File,
    fileType: AssetFileType,
    feature?: string
  ) => {
    const form = new FormData();
    form.append('file', file);
    form.append('fileType', fileType);
    if (feature && feature.trim()) {
      form.append('feature', feature.trim());
    }
    return requestJson<AssetReplaceResponse>(
      `/api/cloud/projects/${encodeURIComponent(projectId)}/assets/${encodeURIComponent(assetId)}`,
      { method: 'PUT', body: form }
    );
  },

  patchAsset: (projectId: string, assetId: string, payload: AssetPatchPayload) =>
    requestJson<AssetPatchResponse>(
      `/api/cloud/projects/${encodeURIComponent(projectId)}/assets/${encodeURIComponent(assetId)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    ),

  deleteAsset: (projectId: string, assetId: string) =>
    requestJson<AssetDeleteResponse>(
      `/api/cloud/projects/${encodeURIComponent(projectId)}/assets/${encodeURIComponent(assetId)}`,
      { method: 'DELETE' }
    ),

  moveAsset: (assetId: string, targetProjectId: string) =>
    requestJson<AssetMoveResponse>(
      `/api/cloud/assets/${encodeURIComponent(assetId)}/move`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetProjectId }),
      }
    ),

  searchAssets: (query: string) => {
    const params = new URLSearchParams({ q: query.trim() });
    return requestJson<AssetSearchResponse>(
      `/api/cloud/assets/search?${params.toString()}`,
      { method: 'GET' }
    );
  },
};
