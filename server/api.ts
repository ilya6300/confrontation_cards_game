import express, { type Request, type Response } from 'express';
import {
  extractBearerToken,
  normalizeUsername,
  requireAuth,
  signSessionToken,
  validatePassword,
  verifySessionToken,
  type AuthenticatedRequest,
} from './auth';
import {
  createGuestAccount,
  executeEconomyActionOnServer,
  getAccountBundle,
  loginAccount,
  registerAccount,
  resetAccountOnServer,
  saveCampaignProgressOnServer,
  saveUserDecksOnServer,
  updateProfileOnServer,
} from './accountService';
import {
  SESSION_COOKIE_NAME,
  clearSessionCookie,
  isAllowedSameOriginMutation,
  parseCookies,
  setSessionCookie,
} from './oauthHelpers';
import type { CustomDecksMap } from '../src/data/decks';
import type { CampaignProgress } from '../src/data/campaign';

export function createApiRouter(): express.Router {
  const router = express.Router();

  router.get('/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Zero-login automatic guest session restore/registration via HttpOnly cookie
  router.post('/auth/auto', (req: Request, res: Response) => {
    if (!isAllowedSameOriginMutation(req)) {
      res.status(403).json({ error: 'Запрещённый источник запроса' });
      return;
    }

    const cookies = parseCookies(req.headers.cookie);
    const cookieToken = cookies[SESSION_COOKIE_NAME];
    const bearerToken = extractBearerToken(req);
    const existingPayload =
      verifySessionToken(cookieToken) || verifySessionToken(bearerToken);

    if (existingPayload) {
      const existingBundle = getAccountBundle(existingPayload.sub);
      if (existingBundle) {
        const refreshedToken = signSessionToken(
          existingBundle.profile.uuid,
          existingBundle.username
        );
        setSessionCookie(req, res, refreshedToken);
        res.json({
          token: refreshedToken,
          account: existingBundle,
        });
        return;
      }
    }

    const guestBundle = createGuestAccount();
    const token = signSessionToken(guestBundle.profile.uuid, guestBundle.username);
    setSessionCookie(req, res, token);
    res.status(201).json({
      token,
      account: guestBundle,
    });
  });

  router.post('/auth/logout', (req: Request, res: Response) => {
    if (!isAllowedSameOriginMutation(req)) {
      res.status(403).json({ error: 'Запрещённый источник запроса' });
      return;
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  router.post('/auth/register', (req: Request, res: Response) => {
    if (!isAllowedSameOriginMutation(req)) {
      res.status(403).json({ error: 'Запрещённый источник запроса' });
      return;
    }
    const username = normalizeUsername(req.body?.username);
    const password = validatePassword(req.body?.password);
    const nickname = req.body?.nickname;

    if (!username) {
      res.status(400).json({
        error: 'Логин должен быть от 3 до 24 символов (буквы, цифры, _, -, .)',
      });
      return;
    }
    if (!password) {
      res.status(400).json({ error: 'Пароль должен быть от 4 символов' });
      return;
    }

    const resRegister = registerAccount(username, password, nickname);
    if (!resRegister.ok) {
      res.status(409).json({ error: resRegister.error });
      return;
    }

    const token = signSessionToken(resRegister.bundle.profile.uuid, resRegister.bundle.username);
    setSessionCookie(req, res, token);
    res.status(201).json({
      token,
      account: resRegister.bundle,
    });
  });

  router.post('/auth/login', (req: Request, res: Response) => {
    if (!isAllowedSameOriginMutation(req)) {
      res.status(403).json({ error: 'Запрещённый источник запроса' });
      return;
    }
    const username = normalizeUsername(req.body?.username);
    const password = validatePassword(req.body?.password);
    if (!username || !password) {
      res.status(400).json({ error: 'Введите логин и пароль' });
      return;
    }

    const resLogin = loginAccount(username, password);
    if (!resLogin.ok) {
      res.status(401).json({ error: resLogin.error });
      return;
    }

    const token = signSessionToken(resLogin.bundle.profile.uuid, resLogin.bundle.username);
    setSessionCookie(req, res, token);
    res.json({
      token,
      account: resLogin.bundle,
    });
  });

  router.get('/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.authUser!.sub;
    const bundle = getAccountBundle(userId);
    if (!bundle) {
      res.status(404).json({ error: 'Аккаунт не найден' });
      return;
    }
    res.json({ account: bundle });
  });

  router.put('/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.authUser!.sub;
    const bundle = updateProfileOnServer(userId, {
      nickname: req.body?.nickname,
      avatarId: req.body?.avatarId,
      frameId: req.body?.frameId,
    });
    if (!bundle) {
      res.status(404).json({ error: 'Аккаунт не найден' });
      return;
    }
    res.json({ account: bundle });
  });

  router.put('/decks', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.authUser!.sub;
    const decks = (req.body?.decks ?? req.body ?? {}) as Partial<CustomDecksMap>;
    const bundle = saveUserDecksOnServer(userId, decks);
    if (!bundle) {
      res.status(404).json({ error: 'Аккаунт не найден' });
      return;
    }
    res.json({ account: bundle });
  });

  router.put('/campaign', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.authUser!.sub;
    const progress = (req.body?.progress ?? req.body) as CampaignProgress;
    const bundle = saveCampaignProgressOnServer(userId, progress);
    if (!bundle) {
      res.status(404).json({ error: 'Аккаунт не найден' });
      return;
    }
    res.json({ account: bundle });
  });

  router.post('/economy/action', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.authUser!.sub;
    const action = typeof req.body?.action === 'string' ? req.body.action : '';
    const payload =
      req.body?.payload && typeof req.body.payload === 'object'
        ? (req.body.payload as Record<string, unknown>)
        : {};

    if (!action) {
      res.status(400).json({ error: 'Не указано действие' });
      return;
    }

    const out = executeEconomyActionOnServer(userId, action, payload);
    res.json({
      ok: out.ok,
      reason: out.reason,
      message: out.message,
      result: out.result,
      account: out.bundle,
    });
  });

  router.post('/account/reset', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const userId = req.authUser!.sub;
    const bundle = resetAccountOnServer(userId);
    if (!bundle) {
      res.status(404).json({ error: 'Аккаунт не найден' });
      return;
    }
    res.json({ account: bundle });
  });

  return router;
}
