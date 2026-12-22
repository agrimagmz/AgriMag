import { createRemoteJWKSet, jwtVerify } from 'jose';

export interface Env {
  AGRI_MEDIA: R2Bucket;
  FIREBASE_PROJECT_ID: string;
  ALLOWED_ORIGIN?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  EMAIL_REPLY_TO?: string;
}

const MAX_PDF_BYTES = 35 * 1024 * 1024;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const jwks = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

function allowedOrigin(request: Request, env: Env): string {
  const origin = request.headers.get('Origin') || '';
  const configured = (env.ALLOWED_ORIGIN || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  if (configured.length === 0) {
    return origin || '*';
  }
  return configured.includes(origin) ? origin : configured[0];
}

function cors(request: Request, env: Env, headers: HeadersInit = {}): Headers {
  const responseOrigin = allowedOrigin(request, env);
  return new Headers({
    ...(responseOrigin ? { 'Access-Control-Allow-Origin': responseOrigin } : {}),
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-File-Size',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
    ...headers,
  });
}

function json(request: Request, env: Env, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: cors(request, env, { 'Content-Type': 'application/json; charset=utf-8' }),
  });
}

function safeKey(raw: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return null;
  }

  const key = decoded.replace(/^\/+/, '');
  if (!key || key.includes('..') || key.includes('\\')) return null;

  const isPublicationAsset =
    /^publications\/[a-zA-Z0-9_-]+\/(pdf|thumbnail)\/[a-zA-Z0-9._-]+$/.test(key);
  const isPortfolioAsset = /^portfolio\/[a-zA-Z0-9._-]+$/.test(key);

  return isPublicationAsset || isPortfolioAsset ? key : null;
}

async function requireAdmin(request: Request, env: Env): Promise<boolean> {
  const header = request.headers.get('Authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return false;

  try {
    const { payload } = await jwtVerify(token, jwks, {
      issuer: `https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}`,
      audience: env.FIREBASE_PROJECT_ID,
    });
    return payload.admin === true;
  } catch {
    return false;
  }
}

function assetMetadata(key: string, contentType: string) {
  const isImmutableImage = key.includes('/thumbnail/') || key.startsWith('portfolio/');
  return {
    httpMetadata: {
      contentType,
      cacheControl: isImmutableImage
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=3600',
    },
  };
}

function validEmail(value: unknown): value is string {
  return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) && value.trim().length <= 254;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character] || character);
}

async function sendLatestEdition(request: Request, env: Env): Promise<Response> {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) return json(request, env, { error: 'Email service is not configured.' }, 503);
  const payload = await request.json().catch(() => null) as { email?: unknown; language?: unknown; pdfUrl?: unknown; edition?: unknown } | null;
  if (!payload || !validEmail(payload.email) || typeof payload.pdfUrl !== 'string' || typeof payload.edition !== 'string') {
    return json(request, env, { error: 'Email, edition and PDF URL are required.' }, 400);
  }

  let pdfUrl: URL;
  try { pdfUrl = new URL(payload.pdfUrl); } catch { return json(request, env, { error: 'Invalid PDF URL.' }, 400); }
  if (pdfUrl.origin !== new URL(request.url).origin || !/^\/assets\/publications\/[a-zA-Z0-9_-]+\/pdf\/[a-zA-Z0-9._-]+$/.test(pdfUrl.pathname)) {
    return json(request, env, { error: 'PDF URL is not an AgriMag publication asset.' }, 400);
  }

  const isEnglish = payload.language === 'en';
  const edition = escapeHtml(payload.edition.trim());
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: [payload.email.trim().toLowerCase()],
      ...(env.EMAIL_REPLY_TO ? { reply_to: env.EMAIL_REPLY_TO } : {}),
      subject: isEnglish ? `AgriMag edition ${edition}` : `Edição AgriMag ${edition}`,
      html: isEnglish
        ? `<p>Thank you for subscribing to AgriMag.</p><p>Your latest edition is ready:</p><p><a href="${pdfUrl.toString()}">Download edition ${edition} (PDF)</a></p>`
        : `<p>Obrigado por subscrever a AgriMag.</p><p>A edição mais recente está disponível:</p><p><a href="${pdfUrl.toString()}">Baixar edição ${edition} (PDF)</a></p>`,
    }),
  });
  if (!response.ok) return json(request, env, { error: 'Email provider rejected the message.' }, 502);
  const result = await response.json().catch(() => ({})) as { id?: string };
  return json(request, env, { ok: true, id: result.id || null });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors(request, env) });
    }

    const url = new URL(request.url);

    if (url.pathname === '/health') {
      return json(request, env, { ok: true, service: 'agrimag-r2-api' });
    }

    if (url.pathname === '/api/public/send-latest-edition' && request.method === 'POST') {
      return sendLatestEdition(request, env);
    }

    if (url.pathname.startsWith('/assets/')) {
      const key = safeKey(url.pathname.slice('/assets/'.length));
      if (!key) return json(request, env, { error: 'Invalid asset key.' }, 400);

      const object = await env.AGRI_MEDIA.get(key, { onlyIf: request.headers });
      if (!object) return json(request, env, { error: 'Asset not found.' }, 404);
      if (!('body' in object)) {
        return new Response(null, {
          status: 304,
          headers: cors(request, env, { ETag: object.httpEtag }),
        });
      }

      const headers = cors(request, env);
      object.writeHttpMetadata(headers);
      headers.set('ETag', object.httpEtag);
      return new Response(object.body, { headers });
    }

    if (!url.pathname.startsWith('/api/admin/assets/')) {
      return json(request, env, { error: 'Not found.' }, 404);
    }

    if (!(await requireAdmin(request, env))) {
      return json(request, env, { error: 'Admin access required.' }, 403);
    }

    const key = safeKey(url.pathname.slice('/api/admin/assets/'.length));
    if (!key) return json(request, env, { error: 'Invalid asset key.' }, 400);

    if (request.method === 'DELETE') {
      await env.AGRI_MEDIA.delete(key);
      return json(request, env, { ok: true, key });
    }

    if (request.method !== 'PUT') {
      return json(request, env, { error: 'Method not allowed.' }, 405);
    }

    const contentType = (request.headers.get('Content-Type') || 'application/octet-stream')
      .split(';')[0]
      .trim();
    const declaredSize = Number(request.headers.get('X-File-Size') || 0);
    const isPdf = key.includes('/pdf/');
    const maxBytes = isPdf ? MAX_PDF_BYTES : MAX_IMAGE_BYTES;

    if (
      (isPdf && contentType !== 'application/pdf') ||
      (!isPdf && !/^image\/(jpeg|png|webp)$/.test(contentType))
    ) {
      return json(request, env, { error: 'Invalid content type.' }, 415);
    }

    if (!Number.isFinite(declaredSize) || declaredSize <= 0 || declaredSize > maxBytes) {
      return json(
        request,
        env,
        { error: `File exceeds the ${maxBytes / 1024 / 1024} MB limit.` },
        413
      );
    }

    await env.AGRI_MEDIA.put(key, request.body, {
      ...assetMetadata(key, contentType),
      customMetadata: { uploadedBy: 'agrimag-admin' },
    });

    return json(request, env, {
      ok: true,
      key,
      url: `${url.origin}/assets/${key}`,
    });
  },
};
