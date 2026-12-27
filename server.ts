import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import multer from 'multer';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Default Render deployment URL for the Spring Boot Personal Cloud DataStore API
const DEFAULT_SPRING_API_BASE_URL = 'https://personal-cloud-datastore.onrender.com';
const DEFAULT_TIMEOUT_MS = 30000; // 30 seconds
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB per API specification
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const VALID_FILE_TYPES = new Set(['img', 'pdf', 'music', 'video', 'other']);

function parseSafeApiOrigin(rawUrl: string): string {
  const candidate = (rawUrl || DEFAULT_SPRING_API_BASE_URL).trim().replace(/\/+$/, '');
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error('SPRING_API_BASE_URL is not a valid URL');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('SPRING_API_BASE_URL must use http or https protocol');
  }
  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname === '::1' ||
    hostname === '0.0.0.0' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new Error('SPRING_API_BASE_URL cannot target loopback or local addresses');
  }
  if (net.isIPv4(hostname)) {
    const parts = hostname.split('.').map(Number);
    if (
      parts[0] === 10 ||
      parts[0] === 127 ||
      parts[0] === 0 ||
      (parts[0] === 169 && parts[1] === 254) ||
      (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
      (parts[0] === 192 && parts[1] === 168)
    ) {
      throw new Error('SPRING_API_BASE_URL cannot target private or link-local IP addresses');
    }
  }
  return parsed.origin + (parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/+$/, ''));
}

const SPRING_API_BASE_URL = parseSafeApiOrigin(process.env.SPRING_API_BASE_URL || DEFAULT_SPRING_API_BASE_URL);
const API_TIMEOUT_MS = (() => {
  const parsed = Number(process.env.API_TIMEOUT_MS || DEFAULT_TIMEOUT_MS);
  if (!Number.isFinite(parsed) || parsed < 1000 || parsed > 120000) {
    return DEFAULT_TIMEOUT_MS;
  }
  return Math.floor(parsed);
})();

// Session signing key — read from env or generated fresh in memory per process
const SESSION_SECRET = process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
  ? process.env.SESSION_SECRET
  : crypto.randomBytes(32).toString('hex');

// In-memory revoked token IDs
const revokedJtis = new Set<string>();

function getEnvAdminCredentials(): { username: string; password: string } | null {
  const username = (process.env.ADMIN_USERNAME || '').trim();
  const password = process.env.ADMIN_PASSWORD || '';
  if (username.length > 0 && password.length > 0) {
    return { username, password };
  }
  return null;
}

function sha256Buffer(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function constantTimeEquals(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256Buffer(a), sha256Buffer(b));
}

interface SessionPayload {
  sub: string;
  jti: string;
  exp: number;
}

function signToken(username: string): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payload: SessionPayload = {
    sub: username,
    jti: crypto.randomUUID(),
    exp: expiresAt,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return { token: `${encodedPayload}.${signature}`, expiresAt };
}

function verifyToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as SessionPayload;
    if (!payload.sub || !payload.jti || typeof payload.exp !== 'number') return null;
    if (Date.now() > payload.exp) return null;
    if (revokedJtis.has(payload.jti)) return null;
    return payload;
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

interface AuthedRequest extends Request {
  session?: SessionPayload;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ ok: false, error: 'Authentication required. Please sign in.' });
    return;
  }
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ ok: false, error: 'Your session has expired. Please sign in again.' });
    return;
  }
  req.session = payload;
  next();
}

// Lightweight upstream request helper with 30s AbortController timeout
async function forwardToSpring(
  upstreamPath: string,
  init: RequestInit,
  res: Response
): Promise<void> {
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  const targetUrl = `${SPRING_API_BASE_URL}${upstreamPath}`;

  try {
    const upstreamRes = await fetch(targetUrl, {
      ...init,
      signal: controller.signal,
    });
    const contentType = upstreamRes.headers.get('content-type') || '';
    const rawText = await upstreamRes.text();

    if (contentType.includes('application/json')) {
      try {
        const json = JSON.parse(rawText);
        res.status(upstreamRes.status).json(json);
        return;
      } catch {
        res.status(502).json({
          ok: false,
          error: 'Asset storage service returned an invalid response',
        });
        return;
      }
    }

    // Attempt JSON parse even if content-type header was omitted
    if (rawText.trim().startsWith('{') || rawText.trim().startsWith('[')) {
      try {
        const json = JSON.parse(rawText);
        res.status(upstreamRes.status).json(json);
        return;
      } catch {
        // Fall through to sanitized error
      }
    }

    if (upstreamRes.ok) {
      res.status(upstreamRes.status).json({ ok: true });
      return;
    }

    res.status(upstreamRes.status >= 400 ? upstreamRes.status : 502).json({
      ok: false,
      error:
        upstreamRes.status === 504
          ? 'Asset storage service timed out'
          : 'Asset storage service returned an invalid response',
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      res.status(504).json({
        ok: false,
        error: `Asset storage service timed out after ${Math.round(API_TIMEOUT_MS / 1000)}s`,
      });
      return;
    }
    res.status(502).json({
      ok: false,
      error: 'Asset storage service is unavailable',
    });
  } finally {
    clearTimeout(timeoutHandle);
  }
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
    fields: 5,
  },
});

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Basic security headers (no X-Frame-Options so AI Studio iframe works seamlessly)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(express.json({ limit: '1mb' }));

// ---- Auth endpoints (single admin user from .env) ----
app.get('/api/auth/status', (req: Request, res: Response) => {
  const configured = getEnvAdminCredentials() !== null;
  const token = extractBearerToken(req);
  const payload = token ? verifyToken(token) : null;

  res.json({
    ok: true,
    configured,
    authenticated: payload !== null,
    username: payload?.sub ?? null,
    apiTimeoutMs: API_TIMEOUT_MS,
  });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const envCreds = getEnvAdminCredentials();
  if (envCreds === null) {
    res.status(503).json({
      ok: false,
      error: 'ADMIN_USERNAME and ADMIN_PASSWORD are not set. Add them in your .env or Settings → Secrets.',
    });
    return;
  }

  const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
  const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!rawUsername || !rawPassword) {
    res.status(400).json({ ok: false, error: 'Username and password are required.' });
    return;
  }

  const userOk = constantTimeEquals(rawUsername, envCreds.username);
  const passOk = constantTimeEquals(rawPassword, envCreds.password);
  if (!userOk || !passOk) {
    res.status(401).json({ ok: false, error: 'Invalid admin username or password.' });
    return;
  }

  const { token, expiresAt } = signToken(envCreds.username);
  res.json({ ok: true, token, username: envCreds.username, expiresAt });
});

app.post('/api/auth/logout', (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  if (token) {
    const payload = verifyToken(token);
    if (payload) {
      revokedJtis.add(payload.jti);
    }
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
  res.json({
    ok: true,
    username: req.session?.sub ?? '',
    expiresAt: req.session?.exp ?? 0,
    apiTimeoutMs: API_TIMEOUT_MS,
  });
});

// ---- Protected Spring Boot API Proxy Routes ----
const cloudRouter = express.Router();
cloudRouter.use(requireAuth);

// Safe metadata endpoint (never leaks upstream credentials or GAS URL)
cloudRouter.get('/config', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    apiHost: new URL(SPRING_API_BASE_URL).hostname,
    timeoutMs: API_TIMEOUT_MS,
    maxUploadMb: 10,
  });
});

// Project routes
cloudRouter.get('/projects/stats', async (_req: Request, res: Response) => {
  await forwardToSpring('/api/projects/stats', { method: 'GET' }, res);
});

cloudRouter.get('/projects/by-label', async (req: Request, res: Response) => {
  const label = typeof req.query.label === 'string' ? req.query.label.trim() : '';
  if (!label) {
    res.status(400).json({ ok: false, error: 'label is required' });
    return;
  }
  const params = new URLSearchParams({ label });
  await forwardToSpring(`/api/projects/by-label?${params.toString()}`, { method: 'GET' }, res);
});

cloudRouter.get('/projects', async (_req: Request, res: Response) => {
  await forwardToSpring('/api/projects', { method: 'GET' }, res);
});

cloudRouter.post('/projects', async (req: Request, res: Response) => {
  const projectLabel = typeof req.body?.projectLabel === 'string' ? req.body.projectLabel.trim() : '';
  if (!projectLabel) {
    res.status(400).json({ ok: false, error: 'projectLabel is required' });
    return;
  }
  await forwardToSpring(
    '/api/projects',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectLabel }),
    },
    res
  );
});

cloudRouter.patch('/projects/:projectId', async (req: Request, res: Response) => {
  const projectId = String(req.params.projectId || '').trim();
  const projectLabel = typeof req.body?.projectLabel === 'string' ? req.body.projectLabel.trim() : '';
  if (!projectId) {
    res.status(400).json({ ok: false, error: 'projectId is required' });
    return;
  }
  if (!projectLabel) {
    res.status(400).json({ ok: false, error: 'projectLabel is required' });
    return;
  }
  await forwardToSpring(
    `/api/projects/${encodeURIComponent(projectId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectLabel }),
    },
    res
  );
});

cloudRouter.delete('/projects/:projectId', async (req: Request, res: Response) => {
  const projectId = String(req.params.projectId || '').trim();
  if (!projectId) {
    res.status(400).json({ ok: false, error: 'projectId is required' });
    return;
  }
  await forwardToSpring(
    `/api/projects/${encodeURIComponent(projectId)}`,
    { method: 'DELETE' },
    res
  );
});

// Asset routes
cloudRouter.get('/assets/search', async (req: Request, res: Response) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (!q) {
    res.status(400).json({ ok: false, error: 'q is required' });
    return;
  }
  const params = new URLSearchParams({ q });
  await forwardToSpring(`/api/assets/search?${params.toString()}`, { method: 'GET' }, res);
});

cloudRouter.post('/assets/:assetId/move', async (req: Request, res: Response) => {
  const assetId = String(req.params.assetId || '').trim();
  const targetProjectId = typeof req.body?.targetProjectId === 'string' ? req.body.targetProjectId.trim() : '';
  if (!assetId) {
    res.status(400).json({ ok: false, error: 'assetId is required' });
    return;
  }
  if (!targetProjectId) {
    res.status(400).json({ ok: false, error: 'targetProjectId is required' });
    return;
  }
  await forwardToSpring(
    `/api/assets/${encodeURIComponent(assetId)}/move`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetProjectId }),
    },
    res
  );
});

cloudRouter.get('/projects/:projectId/assets', async (req: Request, res: Response) => {
  const projectId = String(req.params.projectId || '').trim();
  if (!projectId) {
    res.status(400).json({ ok: false, error: 'projectId is required' });
    return;
  }
  const fileType = typeof req.query.fileType === 'string' ? req.query.fileType.trim() : '';
  if (fileType && !VALID_FILE_TYPES.has(fileType)) {
    res.status(400).json({
      ok: false,
      error: 'fileType must be one of img, pdf, music, video, other',
    });
    return;
  }
  const query = fileType ? `?${new URLSearchParams({ fileType }).toString()}` : '';
  await forwardToSpring(
    `/api/projects/${encodeURIComponent(projectId)}/assets${query}`,
    { method: 'GET' },
    res
  );
});

cloudRouter.get('/projects/:projectId/assets/:assetId', async (req: Request, res: Response) => {
  const projectId = String(req.params.projectId || '').trim();
  const assetId = String(req.params.assetId || '').trim();
  if (!projectId || !assetId) {
    res.status(400).json({ ok: false, error: 'projectId and assetId are required' });
    return;
  }
  await forwardToSpring(
    `/api/projects/${encodeURIComponent(projectId)}/assets/${encodeURIComponent(assetId)}`,
    { method: 'GET' },
    res
  );
});

function handleSingleFileUpload(req: Request, res: Response, next: NextFunction): void {
  upload.single('file')(req, res, (err: unknown) => {
    if (!err) {
      next();
      return;
    }
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ ok: false, error: 'Upload exceeds the 10MB limit' });
      return;
    }
    res.status(400).json({
      ok: false,
      error: 'A required request parameter or multipart field is missing or invalid',
    });
  });
}

cloudRouter.post(
  '/projects/:projectId/assets',
  handleSingleFileUpload,
  async (req: Request, res: Response) => {
    const projectId = String(req.params.projectId || '').trim();
    const fileType = typeof req.body?.fileType === 'string' ? req.body.fileType.trim() : '';
    const feature = typeof req.body?.feature === 'string' ? req.body.feature.trim() : '';

    if (!projectId) {
      res.status(400).json({ ok: false, error: 'projectId is required' });
      return;
    }
    if (!req.file) {
      res.status(400).json({ ok: false, error: 'A file is required for upload' });
      return;
    }
    if (!VALID_FILE_TYPES.has(fileType)) {
      res.status(400).json({
        ok: false,
        error: 'fileType must be one of img, pdf, music, video, other',
      });
      return;
    }

    const formData = new FormData();
    const fileBytes = new Uint8Array(req.file.buffer);
    const blob = new Blob([fileBytes], {
      type: req.file.mimetype || 'application/octet-stream',
    });
    formData.append('file', blob, req.file.originalname || 'upload.bin');
    formData.append('fileType', fileType);
    if (feature) {
      formData.append('feature', feature);
    }

    await forwardToSpring(
      `/api/projects/${encodeURIComponent(projectId)}/assets`,
      {
        method: 'POST',
        body: formData,
      },
      res
    );
  }
);

cloudRouter.put(
  '/projects/:projectId/assets/:assetId',
  handleSingleFileUpload,
  async (req: Request, res: Response) => {
    const projectId = String(req.params.projectId || '').trim();
    const assetId = String(req.params.assetId || '').trim();
    const fileType = typeof req.body?.fileType === 'string' ? req.body.fileType.trim() : '';
    const feature = typeof req.body?.feature === 'string' ? req.body.feature.trim() : '';

    if (!projectId || !assetId) {
      res.status(400).json({ ok: false, error: 'projectId and assetId are required' });
      return;
    }
    if (!req.file) {
      res.status(400).json({
        ok: false,
        error: 'A required request parameter or multipart field is missing or invalid',
      });
      return;
    }
    if (!VALID_FILE_TYPES.has(fileType)) {
      res.status(400).json({
        ok: false,
        error: 'fileType must be one of img, pdf, music, video, other',
      });
      return;
    }

    const formData = new FormData();
    const fileBytes = new Uint8Array(req.file.buffer);
    const blob = new Blob([fileBytes], {
      type: req.file.mimetype || 'application/octet-stream',
    });
    formData.append('file', blob, req.file.originalname || 'replacement.bin');
    formData.append('fileType', fileType);
    if (feature) {
      formData.append('feature', feature);
    }

    await forwardToSpring(
      `/api/projects/${encodeURIComponent(projectId)}/assets/${encodeURIComponent(assetId)}`,
      {
        method: 'PUT',
        body: formData,
      },
      res
    );
  }
);

cloudRouter.patch('/projects/:projectId/assets/:assetId', async (req: Request, res: Response) => {
  const projectId = String(req.params.projectId || '').trim();
  const assetId = String(req.params.assetId || '').trim();
  if (!projectId || !assetId) {
    res.status(400).json({ ok: false, error: 'projectId and assetId are required' });
    return;
  }

  const patch: Record<string, string> = {};
  if (typeof req.body?.feature === 'string' && req.body.feature.trim()) {
    patch.feature = req.body.feature.trim();
  }
  if (typeof req.body?.fileName === 'string' && req.body.fileName.trim()) {
    patch.fileName = req.body.fileName.trim();
  }
  if (typeof req.body?.fileType === 'string' && req.body.fileType.trim()) {
    const ft = req.body.fileType.trim();
    if (!VALID_FILE_TYPES.has(ft)) {
      res.status(400).json({
        ok: false,
        error: 'fileType must be one of img, pdf, music, video, other',
      });
      return;
    }
    patch.fileType = ft;
  }
  if (typeof req.body?.mimeType === 'string' && req.body.mimeType.trim()) {
    patch.mimeType = req.body.mimeType.trim();
  }

  if (Object.keys(patch).length === 0) {
    res.status(400).json({ ok: false, error: 'At least one metadata field is required' });
    return;
  }

  await forwardToSpring(
    `/api/projects/${encodeURIComponent(projectId)}/assets/${encodeURIComponent(assetId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    },
    res
  );
});

cloudRouter.delete('/projects/:projectId/assets/:assetId', async (req: Request, res: Response) => {
  const projectId = String(req.params.projectId || '').trim();
  const assetId = String(req.params.assetId || '').trim();
  if (!projectId || !assetId) {
    res.status(400).json({ ok: false, error: 'projectId and assetId are required' });
    return;
  }
  await forwardToSpring(
    `/api/projects/${encodeURIComponent(projectId)}/assets/${encodeURIComponent(assetId)}`,
    { method: 'DELETE' },
    res
  );
});

app.use('/api/cloud', cloudRouter);

// Fallback for unknown API routes
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ ok: false, error: 'API endpoint not found' });
});

async function startServer(): Promise<void> {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Personal Cloud Drive listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
