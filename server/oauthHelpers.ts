import crypto from 'node:crypto';
import type { CookieOptions, Request, Response } from 'express';

export const SESSION_COOKIE_NAME = 'game_session';
export const OAUTH_NONCE_COOKIE_NAME = 'oauth_state_nonce';
const SESSION_COOKIE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;
const MAX_PENDING_OAUTH_STATES = 500;

interface PendingOAuthState {
  nonceHash: string;
  redirectUri: string;
  createdAt: number;
}

const globalForOAuth = globalThis as typeof globalThis & {
  __oauthPendingStates?: Map<string, PendingOAuthState>;
};

function getPendingStatesStore(): Map<string, PendingOAuthState> {
  if (!globalForOAuth.__oauthPendingStates) {
    globalForOAuth.__oauthPendingStates = new Map<string, PendingOAuthState>();
  }
  return globalForOAuth.__oauthPendingStates;
}

function prunePendingStates(store: Map<string, PendingOAuthState>): void {
  const now = Date.now();
  for (const [key, value] of store.entries()) {
    if (now - value.createdAt > OAUTH_STATE_TTL_MS) {
      store.delete(key);
    }
  }
  while (store.size >= MAX_PENDING_OAUTH_STATES) {
    const oldestKey = store.keys().next().value;
    if (!oldestKey) break;
    store.delete(oldestKey);
  }
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return cookies;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const eqIndex = pair.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = pair.slice(0, eqIndex).trim();
    const rawVal = pair.slice(eqIndex + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(rawVal);
    } catch {
      cookies[key] = rawVal;
    }
  }
  return cookies;
}

export function getAppBaseUrl(req: Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && (envUrl.startsWith('https://') || envUrl.startsWith('http://'))) {
    return envUrl.replace(/\/+$/, '');
  }
  const forwardedProto =
    typeof req.headers['x-forwarded-proto'] === 'string'
      ? req.headers['x-forwarded-proto'].split(',')[0].trim()
      : '';
  const proto = forwardedProto || req.protocol || 'http';
  const forwardedHost =
    typeof req.headers['x-forwarded-host'] === 'string'
      ? req.headers['x-forwarded-host'].split(',')[0].trim()
      : '';
  const host = forwardedHost || req.get('host') || 'localhost:3000';
  return `${proto}://${host}`.replace(/\/+$/, '');
}

export function getGoogleRedirectUri(req: Request): string {
  return `${getAppBaseUrl(req)}/auth/callback`;
}

export function isRequestHttps(req: Request): boolean {
  const forwardedProto =
    typeof req.headers['x-forwarded-proto'] === 'string'
      ? req.headers['x-forwarded-proto'].split(',')[0].trim()
      : '';
  if (req.secure || forwardedProto === 'https') return true;
  return getAppBaseUrl(req).startsWith('https://');
}

export function buildCookieOptions(req: Request, maxAgeMs = SESSION_COOKIE_MAX_AGE_MS): CookieOptions {
  const https = isRequestHttps(req);
  // IMPORTANT: Never set partitioned: true so Google OAuth top-level popup shares cookies with iframe context
  return {
    httpOnly: true,
    secure: https,
    sameSite: https ? 'none' : 'lax',
    path: '/',
    maxAge: maxAgeMs,
  };
}

export function setSessionCookie(req: Request, res: Response, token: string): void {
  res.cookie(SESSION_COOKIE_NAME, token, buildCookieOptions(req, SESSION_COOKIE_MAX_AGE_MS));
}

export function clearSessionCookie(req: Request, res: Response): void {
  const opts = buildCookieOptions(req, 0);
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: opts.httpOnly,
    secure: opts.secure,
    sameSite: opts.sameSite,
    path: opts.path,
  });
}

export function isAllowedSameOriginMutation(req: Request): boolean {
  const fetchSite = typeof req.headers['sec-fetch-site'] === 'string' ? req.headers['sec-fetch-site'] : '';
  if (fetchSite === 'cross-site') {
    return false;
  }

  const allowedOrigins = new Set<string>();
  try {
    allowedOrigins.add(new URL(getAppBaseUrl(req)).origin);
  } catch {
    // ignore malformed URL
  }
  const reqHost = req.get('host');
  if (reqHost) {
    allowedOrigins.add(`http://${reqHost}`);
    allowedOrigins.add(`https://${reqHost}`);
  }

  const origin = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
  if (origin) {
    return allowedOrigins.has(origin);
  }

  const referer = typeof req.headers.referer === 'string' ? req.headers.referer.trim() : '';
  if (referer) {
    try {
      return allowedOrigins.has(new URL(referer).origin);
    } catch {
      return false;
    }
  }

  return true;
}

export function isGoogleOAuthConfigured(): boolean {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  return Boolean(clientId && clientSecret);
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function createGoogleConsentRequest(req: Request, res: Response): string {
  const clientId = process.env.GOOGLE_CLIENT_ID!.trim();
  const redirectUri = getGoogleRedirectUri(req);
  const state = crypto.randomBytes(24).toString('hex');
  const nonce = crypto.randomBytes(24).toString('hex');

  const store = getPendingStatesStore();
  prunePendingStates(store);
  store.set(state, {
    nonceHash: sha256Hex(nonce),
    redirectUri,
    createdAt: Date.now(),
  });

  res.cookie(OAUTH_NONCE_COOKIE_NAME, nonce, buildCookieOptions(req, OAUTH_STATE_TTL_MS));

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'online',
    prompt: 'select_account',
    state,
  });

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export function consumeVerifiedOAuthState(
  req: Request,
  res: Response,
  stateParam: string
): { valid: true; redirectUri: string } | { valid: false; reason: string } {
  const store = getPendingStatesStore();
  const pending = store.get(stateParam);
  store.delete(stateParam);

  const opts = buildCookieOptions(req, 0);
  const cookies = parseCookies(req.headers.cookie);
  const nonceCookie = cookies[OAUTH_NONCE_COOKIE_NAME] || '';
  res.clearCookie(OAUTH_NONCE_COOKIE_NAME, {
    httpOnly: opts.httpOnly,
    secure: opts.secure,
    sameSite: opts.sameSite,
    path: opts.path,
  });

  if (!pending || Date.now() - pending.createdAt > OAUTH_STATE_TTL_MS) {
    return { valid: false, reason: 'Срок действия OAuth-сессии истёк. Попробуйте снова.' };
  }
  if (!nonceCookie) {
    return { valid: false, reason: 'Не найдена cookie проверки безопасности. Повторите вход.' };
  }

  const candidateHash = Buffer.from(sha256Hex(nonceCookie), 'utf8');
  const expectedHash = Buffer.from(pending.nonceHash, 'utf8');
  if (candidateHash.length !== expectedHash.length || !crypto.timingSafeEqual(candidateHash, expectedHash)) {
    return { valid: false, reason: 'Неверная подпись OAuth-состояния.' };
  }

  return { valid: true, redirectUri: pending.redirectUri };
}

function escapeHtmlText(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function renderOAuthCallbackHtml(success: boolean, targetOrigin: string, message?: string): string {
  const safeMessage = escapeHtmlText(
    message || (success ? 'Google-аккаунт успешно подключён!' : 'Не удалось завершить вход через Google.')
  );
  const payload = JSON.stringify({
    type: success ? 'OAUTH_AUTH_SUCCESS' : 'OAUTH_AUTH_ERROR',
    error: success ? undefined : message || 'Ошибка авторизации',
  });
  const originJson = JSON.stringify(targetOrigin);

  return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Авторизация Google</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #080c12;
      color: #eef5fb;
      font-family: system-ui, -apple-system, sans-serif;
      padding: 20px;
      text-align: center;
    }
    .box {
      max-width: 380px;
      background: #101720;
      border: 1px solid ${success ? '#3b8e6b' : '#943c41'};
      border-radius: 8px;
      padding: 24px;
      box-shadow: 0 18px 40px rgba(0,0,0,0.65);
    }
    h1 { margin: 0 0 10px; font-size: 18px; }
    p { margin: 0; font-size: 14px; color: #b4c6d8; line-height: 1.45; }
  </style>
</head>
<body>
  <div class="box">
    <h1>${success ? 'Вход выполнен' : 'Ошибка входа'}</h1>
    <p>${safeMessage}</p>
  </div>
  <script>
    (function() {
      var msg = ${payload};
      var origin = ${originJson};
      try {
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(msg, origin || '*');
        }
      } catch (e) {
        try {
          if (window.opener) window.opener.postMessage(msg, '*');
        } catch (err) {}
      }
      setTimeout(function() {
        try { window.close(); } catch (e) {}
      }, ${success ? 250 : 2200});
    })();
  </script>
</body>
</html>`;
}
