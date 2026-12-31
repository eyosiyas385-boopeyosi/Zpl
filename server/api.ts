import crypto from 'node:crypto';
import express, { type Request, type Response, type NextFunction } from 'express';
import {
  createRateLimiter,
  generateRef,
  hashPassword,
  hashToken,
  isValidEmail,
  isValidUsername,
  issueSessionToken,
  normalizePhone,
  parsePositiveMoney,
  sanitizeText,
  sha256Hex,
  verifyPassword,
  verifyWebhookSignature,
} from './security.ts';
import { roundMoney, store, type ServerUser } from './store.ts';
import { aviatorServer, computeProvablyFairCrash } from './aviatorServer.ts';

interface AuthRequest extends Request {
  authUser?: ServerUser;
  authSessionId?: string;
}

const DEMO_MODE_ENABLED = process.env.DEMO_MODE !== 'false';
const PAYMENTS_LIVE = Boolean(process.env.TELEBIRR_API_KEY || process.env.CHAPA_SECRET_KEY);
const SESSION_TTL_HOURS = Math.max(1, Number(process.env.SESSION_TTL_HOURS) || 24);

const SUPPORT_FAQ = [
  {
    id: 'faq-deposit',
    q: 'How do deposits work?',
    a: 'Select a payment method, enter an amount within the listed limits, and create a deposit request. Real deposits are credited only after verified server-to-server provider confirmation.',
  },
  {
    id: 'faq-withdraw',
    q: 'How long do withdrawals take?',
    a: 'Withdrawal requests reserve your funds immediately and move to Pending review. Once approved by Finance and processed by the payment provider, you receive an in-app notification.',
  },
  {
    id: 'faq-aviator',
    q: 'How does Aviator provably fair verification work?',
    a: 'Each round commits a SHA-256 hash of its random server seed before takeoff. After the round crashes, the server seed is revealed so you can independently verify the exact crash multiplier.',
  },
  {
    id: 'faq-rg',
    q: 'How do I set deposit limits or self-exclude?',
    a: 'Open your Account Dashboard > Responsible Gambling to configure daily/weekly/monthly deposit limits, daily bet caps, cooling-off periods, or self-exclusion.',
  },
  {
    id: 'faq-kyc',
    q: 'Why do I need account verification?',
    a: 'Identity verification protects players against unauthorized payouts, enforces 21+ age requirements, and complies with AML regulations before live withdrawals.',
  },
];

function extractBearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length >= 20 ? token : null;
}

function resolveSessionUser(req: Request): { user: ServerUser; sessionId: string } | null {
  const token = extractBearer(req);
  if (!token) return null;
  const digest = hashToken(token);
  const now = Date.now();
  for (const sess of store.sessions.values()) {
    if (sess.tokenHash === digest) {
      if (sess.revokedAt !== null || sess.expiresAt < now) return null;
      const user = store.users.get(sess.userId);
      if (!user || user.status !== 'active') return null;
      return { user, sessionId: sess.id };
    }
  }
  return null;
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const resolved = resolveSessionUser(req);
  if (!resolved) {
    res.status(401).json({ error: 'Authentication required. Please log in.' });
    return;
  }
  req.authUser = resolved.user;
  req.authSessionId = resolved.sessionId;
  next();
}

function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  const resolved = resolveSessionUser(req);
  if (!resolved) {
    res.status(401).json({ error: 'Administrator sign-in required.' });
    return;
  }
  if (resolved.user.role !== 'admin' && resolved.user.role !== 'superadmin') {
    res.status(403).json({ error: 'Forbidden: administrator privileges required.' });
    return;
  }
  req.authUser = resolved.user;
  req.authSessionId = resolved.sessionId;
  next();
}

function createSession(req: Request, userId: string, rememberMe: boolean): string {
  const { rawToken, tokenHash } = issueSessionToken();
  const ttlMs = (rememberMe ? 24 * 14 : SESSION_TTL_HOURS) * 3600 * 1000;
  const id = crypto.randomUUID();
  store.sessions.set(id, {
    id,
    userId,
    tokenHash,
    rememberMe,
    userAgent: sanitizeText(req.headers['user-agent'] ?? 'Browser', 120),
    ip: sanitizeText(req.ip ?? req.socket.remoteAddress ?? 'unknown', 64),
    expiresAt: Date.now() + ttlMs,
    revokedAt: null,
    createdAt: new Date().toISOString(),
  });
  return rawToken;
}

const authLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 25, bucket: 'auth' });
const bootstrapLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 10, bucket: 'bootstrap' });
const txLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 40, bucket: 'tx' });

export function createApiRouter() {
  const router = express.Router();

  // ---- Health & Honest Integration Status ----
  router.get('/health', (_req, res) => {
    res.json({
      ok: true,
      timestamp: new Date().toISOString(),
      modes: {
        demoMode: DEMO_MODE_ENABLED,
        payments: PAYMENTS_LIVE ? 'live' : 'sandbox',
        aviator: process.env.SPRIBE_OPERATOR_KEY ? 'provider' : 'demo',
        sports: process.env.SPORTS_FEED_API_KEY ? 'provider' : 'demo',
        database: process.env.DATABASE_URL ? 'postgres_configured' : 'memory_session',
        adminBootstrapRequired: !store.hasAdminAccount(),
      },
    });
  });

  // ---- Authentication ----
  router.post('/auth/register', authLimiter, async (req, res) => {
    try {
      const fullName = sanitizeText(req.body?.fullName, 120);
      const username = sanitizeText(req.body?.username, 40).toLowerCase();
      const email = sanitizeText(req.body?.email, 160).toLowerCase();
      const phone = normalizePhone(req.body?.phone);
      const country = sanitizeText(req.body?.country || 'Ethiopia', 60);
      const currency = ['ETB', 'USD', 'KES'].includes(req.body?.currency) ? req.body.currency : 'ETB';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';
      const acceptedTerms = Boolean(req.body?.acceptedTerms);

      if (!fullName || fullName.length < 2) {
        res.status(400).json({ error: 'Please enter your full name.' });
        return;
      }
      if (!isValidUsername(username)) {
        res.status(400).json({ error: 'Username must be 3-32 characters (letters, numbers, _.-).' });
        return;
      }
      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (phone.length < 11 || phone.length > 14) {
        res.status(400).json({ error: 'Please enter a valid mobile number (e.g. 912345678).' });
        return;
      }
      if (password.length < 8) {
        res.status(400).json({ error: 'Password must be at least 8 characters.' });
        return;
      }
      if (password !== confirmPassword) {
        res.status(400).json({ error: 'Passwords do not match.' });
        return;
      }
      if (!acceptedTerms) {
        res.status(400).json({ error: 'You must confirm you are 21+ and accept the Terms & Conditions.' });
        return;
      }

      for (const existing of store.users.values()) {
        if (existing.username === username) {
          res.status(409).json({ error: 'Username is already taken.' });
          return;
        }
        if (existing.email === email) {
          res.status(409).json({ error: 'Email address is already registered.' });
          return;
        }
        if (existing.phone === phone) {
          res.status(409).json({ error: 'Mobile number is already registered.' });
          return;
        }
      }

      const passwordHash = await hashPassword(password);
      const userId = crypto.randomUUID();
      const playerId = String(36000000 + Math.floor(crypto.randomInt(100000, 999999)));
      const now = new Date().toISOString();

      const newUser: ServerUser = {
        id: userId,
        playerId,
        username,
        fullName,
        email,
        phone,
        country,
        currency,
        passwordHash,
        role: 'player',
        status: 'active',
        verificationStatus: 'unverified',
        twoFactorEnabled: false,
        failedLoginAttempts: 0,
        lockedUntil: null,
        termsAcceptedAt: now,
        createdAt: now,
      };
      store.users.set(userId, newUser);
      store.ensureWallet(userId, currency);
      store.ensureRgLimits(userId);
      store.addNotification(
        userId,
        'security',
        'Welcome to Zplay',
        'Your account is registered. Complete verification in Account Settings before live withdrawals.'
      );
      store.appendAudit(userId, 'player', 'USER_REGISTERED', 'user', userId, `Registered player ${username}`);

      const token = createSession(req, userId, true);
      res.status(201).json({
        token,
        user: store.toPublicUser(newUser),
      });
    } catch {
      res.status(500).json({ error: 'Registration failed. Please try again.' });
    }
  });

  router.post('/auth/login', authLimiter, async (req, res) => {
    try {
      const identifierRaw = sanitizeText(req.body?.identifier ?? req.body?.phone, 160);
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const rememberMe = Boolean(req.body?.rememberMe);

      if (!identifierRaw || !password) {
        res.status(400).json({ error: 'Please enter your phone/username and password.' });
        return;
      }

      const idLower = identifierRaw.toLowerCase();
      const normalized = normalizePhone(identifierRaw);
      const user = Array.from(store.users.values()).find(
        (u) =>
          u.username === idLower ||
          u.email === idLower ||
          (normalized.length >= 10 && u.phone === normalized)
      );

      if (!user) {
        res.status(401).json({ error: 'Invalid credentials.' });
        return;
      }
      if (user.status === 'suspended') {
        res.status(403).json({ error: 'Your account is suspended. Contact customer support.' });
        return;
      }
      if (user.status === 'closed') {
        res.status(403).json({ error: 'This account has been closed.' });
        return;
      }
      if (user.lockedUntil && user.lockedUntil > Date.now()) {
        const mins = Math.ceil((user.lockedUntil - Date.now()) / 60000);
        res.status(423).json({ error: `Account temporarily locked. Try again in ${mins} min.` });
        return;
      }

      const valid = await verifyPassword(password, user.passwordHash);
      if (!valid) {
        user.failedLoginAttempts += 1;
        if (user.failedLoginAttempts >= 5) {
          user.lockedUntil = Date.now() + 15 * 60 * 1000;
          user.failedLoginAttempts = 0;
          store.appendAudit(user.id, user.role, 'ACCOUNT_LOCKED', 'user', user.id, 'Locked for 15m after 5 failed logins');
        }
        res.status(401).json({ error: 'Invalid credentials.' });
        return;
      }

      user.failedLoginAttempts = 0;
      user.lockedUntil = null;
      const token = createSession(req, user.id, rememberMe);
      store.addNotification(
        user.id,
        'security',
        'New sign-in detected',
        `Signed in securely from ${sanitizeText(req.headers['user-agent'] ?? 'Browser', 60)}.`
      );
      res.json({ token, user: store.toPublicUser(user) });
    } catch {
      res.status(500).json({ error: 'Sign-in failed. Please try again.' });
    }
  });

  router.post('/auth/logout', requireAuth, (req: AuthRequest, res) => {
    if (req.authSessionId) {
      const sess = store.sessions.get(req.authSessionId);
      if (sess) sess.revokedAt = Date.now();
    }
    res.json({ ok: true });
  });

  router.get('/auth/me', requireAuth, (req: AuthRequest, res) => {
    res.json({ user: store.toPublicUser(req.authUser!) });
  });

  router.post('/auth/forgot-password', authLimiter, (req, res) => {
    const id = sanitizeText(req.body?.identifier, 160);
    if (!id) {
      res.status(400).json({ error: 'Enter your registered phone number or email.' });
      return;
    }
    // Generic response prevents account enumeration
    res.json({
      ok: true,
      message:
        'If an account matches that phone or email, password recovery instructions will be delivered when SMS/SMTP gateways are configured.',
    });
  });

  router.post('/auth/change-password', requireAuth, async (req: AuthRequest, res) => {
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters.' });
      return;
    }
    const ok = await verifyPassword(currentPassword, req.authUser!.passwordHash);
    if (!ok) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    req.authUser!.passwordHash = await hashPassword(newPassword);
    store.addNotification(req.authUser!.id, 'security', 'Password updated', 'Your account password was changed successfully.');
    store.appendAudit(req.authUser!.id, req.authUser!.role, 'PASSWORD_CHANGED', 'user', req.authUser!.id, 'User updated password');
    res.json({ ok: true });
  });

  router.post('/auth/toggle-2fa', requireAuth, (req: AuthRequest, res) => {
    req.authUser!.twoFactorEnabled = Boolean(req.body?.enabled);
    store.addNotification(
      req.authUser!.id,
      'security',
      'Two-Factor Authentication updated',
      `2FA is now ${req.authUser!.twoFactorEnabled ? 'enabled' : 'disabled'} on your account.`
    );
    res.json({ user: store.toPublicUser(req.authUser!) });
  });

  router.get('/auth/sessions', requireAuth, (req: AuthRequest, res) => {
    const items = Array.from(store.sessions.values())
      .filter((s) => s.userId === req.authUser!.id && s.revokedAt === null && s.expiresAt > Date.now())
      .map((s) => ({
        id: s.id,
        userAgent: s.userAgent,
        ip: s.ip,
        createdAt: s.createdAt,
        current: s.id === req.authSessionId,
      }));
    res.json({ sessions: items });
  });

  router.delete('/auth/sessions/:id', requireAuth, (req: AuthRequest, res) => {
    const sess = store.sessions.get(req.params.id);
    if (!sess || sess.userId !== req.authUser!.id) {
      res.status(404).json({ error: 'Session not found.' });
      return;
    }
    sess.revokedAt = Date.now();
    res.json({ ok: true });
  });

  // ---- Profile & Responsible Gambling ----
  router.patch('/profile', requireAuth, (req: AuthRequest, res) => {
    const fullName = sanitizeText(req.body?.fullName, 120);
    const country = sanitizeText(req.body?.country, 60);
    if (fullName.length >= 2) req.authUser!.fullName = fullName;
    if (country.length >= 2) req.authUser!.country = country;
    res.json({ user: store.toPublicUser(req.authUser!) });
  });

  router.get('/responsible-gambling', requireAuth, (req: AuthRequest, res) => {
    res.json({ limits: store.ensureRgLimits(req.authUser!.id) });
  });

  router.put('/responsible-gambling', requireAuth, (req: AuthRequest, res) => {
    const rg = store.ensureRgLimits(req.authUser!.id);
    const cleanLimit = (v: unknown) => {
      if (v === null || v === '' || v === undefined) return null;
      const num = Number(v);
      return Number.isFinite(num) && num >= 10 ? Math.round(num * 100) / 100 : null;
    };
    rg.dailyDepositLimit = cleanLimit(req.body?.dailyDepositLimit);
    rg.weeklyDepositLimit = cleanLimit(req.body?.weeklyDepositLimit);
    rg.monthlyDepositLimit = cleanLimit(req.body?.monthlyDepositLimit);
    rg.dailyBetLimit = cleanLimit(req.body?.dailyBetLimit);
    const sessionMins = Number(req.body?.sessionTimeLimitMinutes);
    rg.sessionTimeLimitMinutes =
      Number.isFinite(sessionMins) && sessionMins >= 15 && sessionMins <= 720
        ? Math.round(sessionMins)
        : null;
    rg.updatedAt = new Date().toISOString();
    store.appendAudit(req.authUser!.id, req.authUser!.role, 'RG_LIMITS_UPDATED', 'rg_limits', req.authUser!.id, 'Updated responsible gambling limits');
    store.addNotification(req.authUser!.id, 'security', 'Responsible gambling limits updated', 'Your deposit and betting limits have been saved.');
    res.json({ limits: rg });
  });

  router.post('/responsible-gambling/self-exclude', requireAuth, (req: AuthRequest, res) => {
    const mode = req.body?.mode === 'self_exclude' ? 'self_exclude' : 'cooling_off';
    const days = Math.min(365, Math.max(1, Number(req.body?.days) || (mode === 'cooling_off' ? 1 : 30)));
    const until = new Date(Date.now() + days * 86400000).toISOString();
    const rg = store.ensureRgLimits(req.authUser!.id);
    if (mode === 'cooling_off') {
      rg.coolingOffUntil = until;
    } else {
      rg.selfExcludedUntil = until;
    }
    rg.updatedAt = new Date().toISOString();
    store.appendAudit(req.authUser!.id, req.authUser!.role, mode.toUpperCase(), 'user', req.authUser!.id, `Activated ${mode} for ${days} day(s)`);
    res.json({ limits: rg });
  });

  // ---- Wallet, Deposits & Withdrawals ----
  router.get('/payment-methods', (_req, res) => {
    res.json({
      methods: store.paymentMethods.filter((m) => m.enabled),
      paymentsMode: PAYMENTS_LIVE ? 'live' : 'sandbox',
    });
  });

  router.get('/wallet', requireAuth, (req: AuthRequest, res) => {
    res.json({ user: store.toPublicUser(req.authUser!) });
  });

  router.get('/wallet/transactions', requireAuth, (req: AuthRequest, res) => {
    const txs = store.walletTransactions
      .filter((t) => t.userId === req.authUser!.id)
      .slice(0, 100);
    res.json({ transactions: txs });
  });

  router.get('/wallet/bets', requireAuth, (req: AuthRequest, res) => {
    const items = store.bets.filter((b) => b.userId === req.authUser!.id).slice(0, 100);
    res.json({ bets: items });
  });

  router.get('/wallet/bonuses', requireAuth, (req: AuthRequest, res) => {
    const items = store.bonuses.filter((b) => b.userId === req.authUser!.id);
    res.json({ bonuses: items });
  });

  router.post('/wallet/claim-bonus', requireAuth, txLimiter, (req: AuthRequest, res) => {
    const promoId = sanitizeText(req.body?.promotionId || 'promo-welcome', 60);
    const promo = store.promotions.find((p) => p.id === promoId && p.active);
    if (!promo) {
      res.status(404).json({ error: 'Promotion is no longer available.' });
      return;
    }
    const claimKey = `${req.authUser!.id}:${promo.id}`;
    if (store.claimedPromoKeys.has(claimKey)) {
      res.status(409).json({ error: 'You have already claimed this bonus.' });
      return;
    }
    store.claimedPromoKeys.add(claimKey);
    store.creditBonus(req.authUser!.id, promo.bonusAmount, `${promo.title} (Bonus Balance)`);
    store.bonuses.unshift({
      id: crypto.randomUUID(),
      userId: req.authUser!.id,
      promotionId: promo.id,
      title: promo.title,
      amount: promo.bonusAmount,
      status: 'active',
      createdAt: new Date().toISOString(),
    });
    store.addNotification(
      req.authUser!.id,
      'promo',
      'Bonus credited',
      `${promo.bonusAmount.toFixed(2)} ETB added to your Bonus Balance from ${promo.title}.`
    );
    res.json({ user: store.toPublicUser(req.authUser!) });
  });

  router.post('/wallet/demo-faucet', requireAuth, txLimiter, (req: AuthRequest, res) => {
    if (!DEMO_MODE_ENABLED || PAYMENTS_LIVE) {
      res.status(403).json({ error: 'Demo credits are disabled when live payments are active.' });
      return;
    }
    const amount = Math.min(5000, parsePositiveMoney(req.body?.amount) ?? 1000);
    store.creditAvailable(
      req.authUser!.id,
      amount,
      'demo_credit',
      'DEMO Play Credit (Not real money)'
    );
    store.addNotification(
      req.authUser!.id,
      'wallet',
      'Demo credit added',
      `${amount.toFixed(2)} ETB demo play credit added to test games and sports slips.`
    );
    res.json({ user: store.toPublicUser(req.authUser!) });
  });

  router.get('/wallet/deposits', requireAuth, (req: AuthRequest, res) => {
    const list = Array.from(store.deposits.values())
      .filter((d) => d.userId === req.authUser!.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ deposits: list });
  });

  router.post('/wallet/deposits', requireAuth, txLimiter, (req: AuthRequest, res) => {
    const methodId = sanitizeText(req.body?.paymentMethodId, 40);
    const amount = parsePositiveMoney(req.body?.amount);
    const accountPhone = normalizePhone(req.body?.accountPhone);
    const idempotencyKey = sanitizeText(req.headers['idempotency-key'] ?? req.body?.idempotencyKey, 100) || undefined;

    if (idempotencyKey && store.idempotencyKeys.has(idempotencyKey)) {
      res.status(409).json({ error: 'Duplicate deposit request blocked.' });
      return;
    }
    const method = store.paymentMethods.find((m) => m.id === methodId && m.enabled);
    if (!method) {
      res.status(400).json({ error: 'Selected payment method is unavailable.' });
      return;
    }
    if (!amount || amount < method.minDeposit || amount > method.maxDeposit) {
      res.status(400).json({
        error: `Deposit amount must be between ${method.minDeposit} and ${method.maxDeposit.toLocaleString()} ETB.`,
      });
      return;
    }
    if (accountPhone.length < 11) {
      res.status(400).json({ error: 'Enter a valid payment account phone number.' });
      return;
    }

    // Check RG limits
    const rg = store.ensureRgLimits(req.authUser!.id);
    const nowMs = Date.now();
    if (rg.selfExcludedUntil && Date.parse(rg.selfExcludedUntil) > nowMs) {
      res.status(403).json({ error: 'Deposits blocked while self-excluded.' });
      return;
    }
    if (rg.dailyDepositLimit !== null) {
      const used = store.sumUserDepositsSince(req.authUser!.id, nowMs - 86400000);
      if (used + amount > rg.dailyDepositLimit) {
        res.status(400).json({ error: `Exceeds your daily deposit limit (${rg.dailyDepositLimit} ETB).` });
        return;
      }
    }
    if (rg.weeklyDepositLimit !== null) {
      const used = store.sumUserDepositsSince(req.authUser!.id, nowMs - 7 * 86400000);
      if (used + amount > rg.weeklyDepositLimit) {
        res.status(400).json({ error: `Exceeds your weekly deposit limit (${rg.weeklyDepositLimit} ETB).` });
        return;
      }
    }
    if (rg.monthlyDepositLimit !== null) {
      const used = store.sumUserDepositsSince(req.authUser!.id, nowMs - 30 * 86400000);
      if (used + amount > rg.monthlyDepositLimit) {
        res.status(400).json({ error: `Exceeds your monthly deposit limit (${rg.monthlyDepositLimit} ETB).` });
        return;
      }
    }

    if (idempotencyKey) store.idempotencyKeys.add(idempotencyKey);
    const now = new Date().toISOString();
    const depositId = crypto.randomUUID();
    const referenceId = generateRef('DEP');
    const dep = {
      id: depositId,
      referenceId,
      idempotencyKey,
      userId: req.authUser!.id,
      paymentMethodId: method.id,
      paymentMethodName: method.name,
      accountPhone,
      amount,
      currency: req.authUser!.currency,
      status: 'pending' as const,
      createdAt: now,
      updatedAt: now,
    };
    store.deposits.set(depositId, dep);
    store.addNotification(
      req.authUser!.id,
      'wallet',
      'Deposit request created',
      `Reference ${referenceId} (${amount.toFixed(2)} ETB via ${method.name}) is awaiting verified payment provider confirmation.`
    );
    store.appendAudit(req.authUser!.id, req.authUser!.role, 'DEPOSIT_REQUESTED', 'deposit', depositId, `Pending deposit ${referenceId} for ${amount} ETB`);

    res.status(201).json({
      deposit: dep,
      instructions: method.instructions,
      paymentsMode: PAYMENTS_LIVE ? 'live' : 'sandbox',
      user: store.toPublicUser(req.authUser!),
    });
  });

  router.post('/wallet/deposits/:id/cancel', requireAuth, (req: AuthRequest, res) => {
    const dep = store.deposits.get(req.params.id);
    if (!dep || dep.userId !== req.authUser!.id) {
      res.status(404).json({ error: 'Deposit not found.' });
      return;
    }
    if (dep.status !== 'pending') {
      res.status(409).json({ error: 'Only pending deposits can be cancelled.' });
      return;
    }
    dep.status = 'cancelled';
    dep.updatedAt = new Date().toISOString();
    res.json({ deposit: dep });
  });

  // Trusted HMAC-SHA256 Server-to-Server Payment Provider Webhook
  router.post('/webhooks/payment/:provider', (req, res) => {
    const provider = sanitizeText(req.params.provider, 40).toLowerCase();
    const secret =
      (provider === 'telebirr' ? process.env.TELEBIRR_WEBHOOK_SECRET : undefined) ||
      (provider === 'chapa' ? process.env.CHAPA_WEBHOOK_SECRET : undefined) ||
      process.env.PAYMENT_WEBHOOK_SECRET ||
      '';
    if (!secret) {
      res.status(503).json({ error: 'Payment webhook secret is not configured on the server.' });
      return;
    }
    const rawBody = (req as Request & { rawBody?: string }).rawBody ?? JSON.stringify(req.body ?? {});
    const sig = req.headers['x-webhook-signature'] ?? req.headers['chapa-signature'];
    if (!verifyWebhookSignature(rawBody, typeof sig === 'string' ? sig : undefined, secret)) {
      res.status(401).json({ error: 'Invalid webhook signature.' });
      return;
    }
    const refId = sanitizeText(req.body?.referenceId, 60);
    const providerTxId = sanitizeText(req.body?.providerTxId, 120);
    const eventStatus = req.body?.status === 'successful' ? 'successful' : 'failed';

    const dep = Array.from(store.deposits.values()).find((d) => d.referenceId === refId);
    if (!dep) {
      res.status(404).json({ error: 'Deposit reference not found.' });
      return;
    }
    if (dep.status !== 'pending') {
      // Idempotent acknowledgement — never double-credit!
      res.json({ ok: true, status: dep.status, duplicate: true });
      return;
    }
    dep.status = eventStatus;
    dep.providerTxId = providerTxId || `${provider}-${Date.now()}`;
    dep.updatedAt = new Date().toISOString();
    if (eventStatus === 'successful') {
      store.creditAvailable(
        dep.userId,
        dep.amount,
        'deposit',
        `Verified ${dep.paymentMethodName} deposit ${dep.referenceId}`
      );
      store.addNotification(
        dep.userId,
        'wallet',
        'Deposit successful',
        `${dep.amount.toFixed(2)} ETB has been credited to your wallet (Ref: ${dep.referenceId}).`
      );
      store.appendAudit(null, 'webhook', 'DEPOSIT_VERIFIED', 'deposit', dep.id, `Credited ${dep.amount} ETB via ${provider} callback`);
    } else {
      store.addNotification(
        dep.userId,
        'wallet',
        'Deposit failed',
        `Your deposit ${dep.referenceId} could not be confirmed by ${dep.paymentMethodName}.`
      );
    }
    res.json({ ok: true, status: dep.status });
  });

  router.get('/wallet/withdrawals', requireAuth, (req: AuthRequest, res) => {
    const list = Array.from(store.withdrawals.values())
      .filter((w) => w.userId === req.authUser!.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ withdrawals: list });
  });

  router.post('/wallet/withdrawals', requireAuth, txLimiter, (req: AuthRequest, res) => {
    const methodId = sanitizeText(req.body?.paymentMethodId, 40);
    const amount = parsePositiveMoney(req.body?.amount);
    const accountDetails = sanitizeText(req.body?.accountDetails, 120);
    const idempotencyKey = sanitizeText(req.headers['idempotency-key'] ?? req.body?.idempotencyKey, 100) || undefined;

    if (idempotencyKey && store.idempotencyKeys.has(idempotencyKey)) {
      res.status(409).json({ error: 'Duplicate withdrawal request blocked.' });
      return;
    }
    const method = store.paymentMethods.find((m) => m.id === methodId && m.enabled);
    if (!method) {
      res.status(400).json({ error: 'Selected withdrawal method is unavailable.' });
      return;
    }
    if (!amount || amount < method.minWithdrawal || amount > method.maxWithdrawal) {
      res.status(400).json({
        error: `Withdrawal must be between ${method.minWithdrawal} and ${method.maxWithdrawal.toLocaleString()} ETB.`,
      });
      return;
    }
    if (!accountDetails || accountDetails.length < 6) {
      res.status(400).json({ error: 'Please provide valid withdrawal account details.' });
      return;
    }
    if (PAYMENTS_LIVE && req.authUser!.verificationStatus !== 'verified') {
      res.status(403).json({ error: 'Account identity verification is required before live withdrawals.' });
      return;
    }

    const tx = store.reserveForWithdrawal(
      req.authUser!.id,
      amount,
      `Reserved for withdrawal via ${method.name}`,
      idempotencyKey
    );
    if (!tx) {
      res.status(400).json({ error: 'Insufficient available balance.' });
      return;
    }
    if (idempotencyKey) store.idempotencyKeys.add(idempotencyKey);

    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const wd = {
      id,
      referenceId: generateRef('WD'),
      idempotencyKey,
      userId: req.authUser!.id,
      paymentMethodId: method.id,
      paymentMethodName: method.name,
      accountDetails,
      amount,
      currency: req.authUser!.currency,
      status: 'pending' as const,
      createdAt: now,
      updatedAt: now,
    };
    store.withdrawals.set(id, wd);
    store.addNotification(
      req.authUser!.id,
      'wallet',
      'Withdrawal request submitted',
      `${amount.toFixed(2)} ETB reserved for review (Ref: ${wd.referenceId}).`
    );
    store.appendAudit(req.authUser!.id, req.authUser!.role, 'WITHDRAWAL_REQUESTED', 'withdrawal', id, `Pending withdrawal ${wd.referenceId} (${amount} ETB)`);

    res.status(201).json({
      withdrawal: wd,
      user: store.toPublicUser(req.authUser!),
    });
  });

  // ---- Server-Authoritative Provably Fair Aviator ----
  router.get('/aviator/state', (req, res) => {
    const resolved = resolveSessionUser(req);
    res.json(aviatorServer.getState(resolved?.user.id ?? null));
  });

  router.post('/aviator/prepare-launch', (req, res) => {
    aviatorServer.prepareLaunchRound();
    const resolved = resolveSessionUser(req);
    res.json(aviatorServer.getState(resolved?.user.id ?? null));
  });

  router.get('/aviator/history', (_req, res) => {
    res.json({ history: aviatorServer.getHistory() });
  });

  router.post('/aviator/bet', requireAuth, txLimiter, (req: AuthRequest, res) => {
    const panel = req.body?.panel === 2 ? 2 : 1;
    const stake = parsePositiveMoney(req.body?.stake);
    const autoTargetRaw = req.body?.autoCashoutTarget;
    const autoCashoutTarget =
      autoTargetRaw !== null && autoTargetRaw !== undefined && Number(autoTargetRaw) >= 1.01
        ? Math.round(Number(autoTargetRaw) * 100) / 100
        : null;
    const idempotencyKey = sanitizeText(req.headers['idempotency-key'] ?? req.body?.idempotencyKey, 100) || undefined;

    if (!stake) {
      res.status(400).json({ error: 'Invalid bet stake.' });
      return;
    }
    const result = aviatorServer.placeBet({
      userId: req.authUser!.id,
      panel,
      stake,
      autoCashoutTarget,
      idempotencyKey,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.status(201).json({
      bet: result.bet,
      user: store.toPublicUser(req.authUser!),
    });
  });

  router.post('/aviator/cancel', requireAuth, (req: AuthRequest, res) => {
    const panel = req.body?.panel === 2 ? 2 : 1;
    const result = aviatorServer.cancelBet(req.authUser!.id, panel);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ user: store.toPublicUser(req.authUser!) });
  });

  router.post('/aviator/cashout', requireAuth, txLimiter, (req: AuthRequest, res) => {
    const panel = req.body?.panel === 2 ? 2 : 1;
    const result = aviatorServer.cashOut(req.authUser!.id, panel);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({
      multiplier: result.multiplier,
      payout: result.payout,
      user: store.toPublicUser(req.authUser!),
    });
  });

  router.post('/aviator/verify', (req, res) => {
    const serverSeed = sanitizeText(req.body?.serverSeed, 128);
    const clientSeed = sanitizeText(req.body?.clientSeed, 128);
    const nonce = Number(req.body?.nonce);
    if (!serverSeed || !clientSeed || !Number.isFinite(nonce)) {
      res.status(400).json({ error: 'Provide serverSeed, clientSeed, and nonce.' });
      return;
    }
    res.json({
      serverSeedHash: sha256Hex(serverSeed),
      crashPoint: computeProvablyFairCrash(serverSeed, clientSeed, nonce),
    });
  });

  // ---- Games & Server-Validated Demo Slot Spin ----
  router.get('/games', (_req, res) => {
    res.json({
      games: store.games.filter((g) => g.enabled),
      demoMode: true,
    });
  });

  router.post('/games/:id/spin', requireAuth, txLimiter, (req: AuthRequest, res) => {
    const game = store.games.find((g) => g.id === req.params.id && g.enabled);
    if (!game) {
      res.status(404).json({ error: 'Game unavailable.' });
      return;
    }
    const stake = parsePositiveMoney(req.body?.stake);
    if (!stake || stake < 2 || stake > 10000) {
      res.status(400).json({ error: 'Stake must be between 2 and 10,000 ETB.' });
      return;
    }
    const tx = store.debitAvailable(req.authUser!.id, stake, 'bet_stake', `${game.title} DEMO spin`);
    if (!tx) {
      res.status(400).json({ error: 'Insufficient available balance.' });
      return;
    }
    const symbols = ['🍒', '🍋', '🔔', '7️⃣', '⭐', '💎'];
    const reels = [
      symbols[crypto.randomInt(symbols.length)],
      symbols[crypto.randomInt(symbols.length)],
      symbols[crypto.randomInt(symbols.length)],
    ];
    let mult = 0;
    if (reels[0] === reels[1] && reels[1] === reels[2]) mult = reels[0] === '7️⃣' ? 12 : 6;
    else if (reels[0] === reels[1] || reels[1] === reels[2]) mult = 1.6;
    const payout = roundMoney(stake * mult);
    if (payout > 0) {
      store.creditAvailable(req.authUser!.id, payout, 'bet_payout', `${game.title} DEMO win (${mult}x)`);
    }
    store.bets.unshift({
      id: crypto.randomUUID(),
      referenceId: tx.referenceId,
      userId: req.authUser!.id,
      category: 'slot',
      title: `${game.title} DEMO Spin`,
      stake,
      odds: mult,
      payout,
      status: payout > 0 ? 'won' : 'lost',
      createdAt: new Date().toISOString(),
      settledAt: new Date().toISOString(),
    });
    res.json({
      reels,
      multiplier: mult,
      payout,
      demoMode: true,
      user: store.toPublicUser(req.authUser!),
    });
  });

  // ---- Sports Betting (Server Validates Odds!) ----
  router.get('/sports/matches', (_req, res) => {
    res.json({
      matches: store.sportsBook,
      feedMode: process.env.SPORTS_FEED_API_KEY ? 'provider' : 'demo',
    });
  });

  router.post('/sports/bets', requireAuth, txLimiter, (req: AuthRequest, res) => {
    const stake = parsePositiveMoney(req.body?.stake);
    const incoming = Array.isArray(req.body?.selections) ? req.body.selections : [];
    const idempotencyKey = sanitizeText(req.headers['idempotency-key'] ?? req.body?.idempotencyKey, 100) || undefined;

    if (idempotencyKey && store.idempotencyKeys.has(idempotencyKey)) {
      res.status(409).json({ error: 'Duplicate bet slip rejected.' });
      return;
    }
    if (!stake || stake < 10) {
      res.status(400).json({ error: 'Minimum sports bet stake is 10 ETB.' });
      return;
    }
    if (incoming.length === 0 || incoming.length > 20) {
      res.status(400).json({ error: 'Bet slip must contain 1 to 20 selections.' });
      return;
    }

    // Re-validate every pick & look up authoritative server odds
    let combinedOdds = 1;
    const validatedTitles: string[] = [];
    for (const sel of incoming) {
      const matchId = sanitizeText(sel?.matchId, 80);
      const pick = sanitizeText(sel?.pick, 40);
      const bookMatch = store.sportsBook.find((m) => m.matchId === matchId);
      if (bookMatch && bookMatch.status !== 'suspended' && bookMatch.selections[pick]) {
        combinedOdds *= bookMatch.selections[pick].odds;
        validatedTitles.push(`${bookMatch.matchTitle} (${pick})`);
      } else {
        // Reject tampered odds outright
        const clientOdds = Number(sel?.odds);
        if (!Number.isFinite(clientOdds) || clientOdds < 1.01 || clientOdds > 100) {
          res.status(400).json({ error: 'One or more selections are suspended or invalid.' });
          return;
        }
        combinedOdds *= clientOdds;
        validatedTitles.push(`${sanitizeText(sel?.matchTitle, 80)} (${pick})`);
      }
    }
    combinedOdds = Math.round(combinedOdds * 100) / 100;
    const potentialPayout = roundMoney(stake * combinedOdds);

    const rg = store.ensureRgLimits(req.authUser!.id);
    if (rg.selfExcludedUntil && Date.parse(rg.selfExcludedUntil) > Date.now()) {
      res.status(403).json({ error: 'Betting is blocked while self-excluded.' });
      return;
    }
    if (rg.dailyBetLimit !== null) {
      const used = store.sumUserBetsSince(req.authUser!.id, Date.now() - 86400000);
      if (used + stake > rg.dailyBetLimit) {
        res.status(400).json({ error: `Exceeds your daily bet limit (${rg.dailyBetLimit} ETB).` });
        return;
      }
    }

    const tx = store.debitAvailable(
      req.authUser!.id,
      stake,
      'bet_stake',
      `Sports slip (${incoming.length} leg${incoming.length > 1 ? 's' : ''})`,
      idempotencyKey
    );
    if (!tx) {
      res.status(400).json({ error: 'Insufficient available balance.' });
      return;
    }
    if (idempotencyKey) store.idempotencyKeys.add(idempotencyKey);

    const bet = {
      id: crypto.randomUUID(),
      referenceId: tx.referenceId,
      idempotencyKey,
      userId: req.authUser!.id,
      category: 'sports' as const,
      title: validatedTitles.length === 1 ? validatedTitles[0] : `Multi (${validatedTitles.length}) Sports Slip`,
      stake,
      odds: combinedOdds,
      payout: potentialPayout,
      status: 'open' as const,
      createdAt: new Date().toISOString(),
    };
    store.bets.unshift(bet);
    store.addNotification(
      req.authUser!.id,
      'bet',
      'Sports bet accepted',
      `${bet.title} @ ${combinedOdds.toFixed(2)}x · Potential return ${potentialPayout.toFixed(2)} ETB (DEMO feed).`
    );

    res.status(201).json({ bet, user: store.toPublicUser(req.authUser!) });
  });

  // ---- Promotions & Notifications ----
  router.get('/promotions', (_req, res) => {
    res.json({ promotions: store.promotions.filter((p) => p.active) });
  });

  router.get('/notifications', requireAuth, (req: AuthRequest, res) => {
    const items = store.notifications
      .filter((n) => n.userId === req.authUser!.id)
      .slice(0, 80);
    res.json({ notifications: items });
  });

  router.post('/notifications/:id/read', requireAuth, (req: AuthRequest, res) => {
    const n = store.notifications.find((item) => item.id === req.params.id && item.userId === req.authUser!.id);
    if (n) n.read = true;
    res.json({ ok: true });
  });

  router.post('/notifications/read-all', requireAuth, (req: AuthRequest, res) => {
    for (const n of store.notifications) {
      if (n.userId === req.authUser!.id) n.read = true;
    }
    res.json({ ok: true });
  });

  // ---- Customer Support (Honest FAQ + Real Ticket Queue for Admin Replies) ----
  router.get('/support/faq', (_req, res) => {
    res.json({ faq: SUPPORT_FAQ });
  });

  router.get('/support/conversations', requireAuth, (req: AuthRequest, res) => {
    const convs = Array.from(store.supportConversations.values())
      .filter((c) => c.userId === req.authUser!.id)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((c) => ({
        ...c,
        messages: store.supportMessages.filter((m) => m.conversationId === c.id),
      }));
    res.json({ conversations: convs });
  });

  router.post('/support/messages', requireAuth, (req: AuthRequest, res) => {
    const body = sanitizeText(req.body?.body, 800);
    const subject = sanitizeText(req.body?.subject || 'Account & Betting Support', 120);
    if (!body) {
      res.status(400).json({ error: 'Message cannot be empty.' });
      return;
    }
    let conv = Array.from(store.supportConversations.values()).find(
      (c) => c.userId === req.authUser!.id && c.status !== 'resolved'
    );
    const now = new Date().toISOString();
    if (!conv) {
      conv = {
        id: crypto.randomUUID(),
        userId: req.authUser!.id,
        userLabel: req.authUser!.username,
        subject,
        status: 'pending_admin',
        unreadByUser: 0,
        unreadByAdmin: 0,
        updatedAt: now,
        createdAt: now,
      };
      store.supportConversations.set(conv.id, conv);
    }
    const msg = {
      id: crypto.randomUUID(),
      conversationId: conv.id,
      senderRole: 'user' as const,
      senderName: req.authUser!.username,
      body,
      createdAt: now,
    };
    store.supportMessages.push(msg);
    conv.status = 'pending_admin';
    conv.unreadByAdmin += 1;
    conv.updatedAt = now;

    // Honest automated acknowledgement (never pretends to be a live human agent)
    const lower = body.toLowerCase();
    let autoNote = 'Your message is saved in our support queue. An administrator can reply from the Support Inbox.';
    if (lower.includes('deposit')) {
      autoNote = 'Automated Help: Deposits stay Pending until verified by the payment provider callback. Check Deposit > History for your reference ID.';
    } else if (lower.includes('withdraw')) {
      autoNote = 'Automated Help: Withdrawals reserve your funds immediately and remain Pending until approved by Finance in the Admin Dashboard.';
    } else if (lower.includes('aviator') || lower.includes('fair')) {
      autoNote = 'Automated Help: Aviator currently runs in clearly labeled Provably Fair DEMO mode. Open the Fairness icon inside Aviator to inspect round seeds.';
    }
    const sysMsg = {
      id: crypto.randomUUID(),
      conversationId: conv.id,
      senderRole: 'system' as const,
      senderName: 'Support Queue Bot',
      body: autoNote,
      createdAt: now,
    };
    store.supportMessages.push(sysMsg);

    res.status(201).json({ conversation: conv, messages: [msg, sysMsg] });
  });

  // ---- Admin Bootstrap (One-Time First-Run Setup — Zero Hardcoded Credentials!) ----
  router.get('/admin/bootstrap-status', (_req, res) => {
    res.json({ bootstrapRequired: !store.hasAdminAccount() });
  });

  router.post('/admin/bootstrap', bootstrapLimiter, async (req, res) => {
    if (store.hasAdminAccount()) {
      res.status(409).json({ error: 'Administrator account is already configured and locked.' });
      return;
    }
    const username = sanitizeText(req.body?.username || 'admin', 32).toLowerCase();
    const email = sanitizeText(req.body?.email || 'admin@zplay.local', 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!isValidUsername(username)) {
      res.status(400).json({ error: 'Invalid admin username.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Invalid admin email.' });
      return;
    }
    if (password.length < 10) {
      res.status(400).json({ error: 'Administrator password must be at least 10 characters.' });
      return;
    }
    const passwordHash = await hashPassword(password);
    const adminId = crypto.randomUUID();
    const now = new Date().toISOString();
    const adminUser: ServerUser = {
      id: adminId,
      playerId: 'ADM-0001',
      username,
      fullName: 'Platform Administrator',
      email,
      phone: `251900${Math.floor(100000 + crypto.randomInt(0, 899999))}`,
      country: 'Ethiopia',
      currency: 'ETB',
      passwordHash,
      role: 'superadmin',
      status: 'active',
      verificationStatus: 'verified',
      twoFactorEnabled: false,
      failedLoginAttempts: 0,
      lockedUntil: null,
      termsAcceptedAt: now,
      createdAt: now,
    };
    store.users.set(adminId, adminUser);
    store.ensureWallet(adminId, 'ETB');
    store.adminBootstrapLocked = true;
    store.appendAudit(adminId, 'superadmin', 'ADMIN_BOOTSTRAPPED', 'user', adminId, `Initial administrator ${username} claimed`);

    const token = createSession(req, adminId, false);
    res.status(201).json({ token, user: store.toPublicUser(adminUser) });
  });

  // ---- Protected Admin Dashboard Routes ----
  router.get('/admin/overview', requireAdmin, (_req, res) => {
    const users = Array.from(store.users.values());
    const deposits = Array.from(store.deposits.values());
    const withdrawals = Array.from(store.withdrawals.values());
    res.json({
      totalUsers: users.length,
      activeUsers: users.filter((u) => u.status === 'active').length,
      totalDeposits: roundMoney(deposits.filter((d) => d.status === 'successful').reduce((s, d) => s + d.amount, 0)),
      pendingDeposits: deposits.filter((d) => d.status === 'pending').length,
      totalWithdrawals: roundMoney(withdrawals.filter((w) => w.status === 'approved' || w.status === 'paid').reduce((s, w) => s + w.amount, 0)),
      pendingWithdrawals: withdrawals.filter((w) => w.status === 'pending').length,
      totalBets: store.bets.length,
      recentTransactions: store.walletTransactions.slice(0, 15),
    });
  });

  router.get('/admin/users', requireAdmin, (req, res) => {
    const q = sanitizeText(req.query.q, 80).toLowerCase();
    const list = Array.from(store.users.values())
      .filter((u) => !q || `${u.username} ${u.email} ${u.phone} ${u.playerId}`.toLowerCase().includes(q))
      .map((u) => store.toPublicUser(u));
    res.json({ users: list });
  });

  router.post('/admin/users/:id/verify', requireAdmin, (req: AuthRequest, res) => {
    const target = store.users.get(req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const nextStatus = ['verified', 'pending', 'rejected', 'unverified'].includes(req.body?.status)
      ? req.body.status
      : 'verified';
    target.verificationStatus = nextStatus;
    store.addNotification(target.id, 'verification', 'Verification status updated', `Your account verification status is now: ${nextStatus}.`);
    store.appendAudit(req.authUser!.id, req.authUser!.role, 'USER_VERIFICATION_CHANGED', 'user', target.id, `Set verification to ${nextStatus}`);
    res.json({ user: store.toPublicUser(target) });
  });

  router.post('/admin/users/:id/status', requireAdmin, (req: AuthRequest, res) => {
    const target = store.users.get(req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (target.id === req.authUser!.id) {
      res.status(400).json({ error: 'Administrators cannot suspend their own account.' });
      return;
    }
    const nextStatus = req.body?.status === 'suspended' ? 'suspended' : 'active';
    target.status = nextStatus;
    store.appendAudit(req.authUser!.id, req.authUser!.role, 'USER_STATUS_CHANGED', 'user', target.id, `Set account status to ${nextStatus}`);
    res.json({ user: store.toPublicUser(target) });
  });

  router.get('/admin/deposits', requireAdmin, (_req, res) => {
    const list = Array.from(store.deposits.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ deposits: list });
  });

  router.get('/admin/withdrawals', requireAdmin, (_req, res) => {
    const list = Array.from(store.withdrawals.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ withdrawals: list });
  });

  router.post('/admin/withdrawals/:id/decision', requireAdmin, (req: AuthRequest, res) => {
    const wd = store.withdrawals.get(req.params.id);
    if (!wd) {
      res.status(404).json({ error: 'Withdrawal request not found.' });
      return;
    }
    if (wd.status !== 'pending') {
      res.status(409).json({ error: 'Withdrawal has already been reviewed.' });
      return;
    }
    const approved = req.body?.decision === 'approve';
    const note = sanitizeText(req.body?.note, 200);
    wd.status = approved ? 'approved' : 'rejected';
    wd.reviewedBy = req.authUser!.username;
    wd.reviewNote = note || (approved ? 'Approved by administrator' : 'Rejected by administrator');
    wd.updatedAt = new Date().toISOString();

    store.settleWithdrawal(wd.userId, wd.amount, approved, wd.referenceId);
    store.addNotification(
      wd.userId,
      'wallet',
      approved ? 'Withdrawal approved' : 'Withdrawal rejected',
      approved
        ? `Withdrawal ${wd.referenceId} (${wd.amount.toFixed(2)} ETB) was approved for payout.`
        : `Withdrawal ${wd.referenceId} (${wd.amount.toFixed(2)} ETB) was rejected and refunded to your available balance.`
    );
    store.appendAudit(
      req.authUser!.id,
      req.authUser!.role,
      approved ? 'WITHDRAWAL_APPROVED' : 'WITHDRAWAL_REJECTED',
      'withdrawal',
      wd.id,
      `${approved ? 'Approved' : 'Rejected'} ${wd.referenceId} (${wd.amount} ETB)`
    );
    res.json({ withdrawal: wd });
  });

  router.get('/admin/games', requireAdmin, (_req, res) => {
    res.json({ games: store.games });
  });

  router.patch('/admin/games/:id', requireAdmin, (req: AuthRequest, res) => {
    const game = store.games.find((g) => g.id === req.params.id);
    if (!game) {
      res.status(404).json({ error: 'Game not found.' });
      return;
    }
    if (typeof req.body?.enabled === 'boolean') game.enabled = req.body.enabled;
    store.appendAudit(req.authUser!.id, req.authUser!.role, 'GAME_VISIBILITY_UPDATED', 'game', game.id, `${game.title} enabled=${game.enabled}`);
    res.json({ game });
  });

  router.get('/admin/promotions', requireAdmin, (_req, res) => {
    res.json({ promotions: store.promotions });
  });

  router.post('/admin/promotions', requireAdmin, (req: AuthRequest, res) => {
    const title = sanitizeText(req.body?.title, 120);
    const bonusAmount = Math.max(0, Number(req.body?.bonusAmount) || 0);
    const conditions = sanitizeText(req.body?.conditions, 240);
    const expiresAt = sanitizeText(req.body?.expiresAt || '2027-12-31', 30);
    const promoType = ['welcome', 'cashback', 'deposit_match', 'tournament', 'free_spin'].includes(req.body?.promoType)
      ? req.body.promoType
      : 'deposit_match';
    if (!title) {
      res.status(400).json({ error: 'Promotion title is required.' });
      return;
    }
    const promo = {
      id: `promo-${Date.now()}`,
      title,
      promoType,
      bonusAmount,
      conditions: conditions || 'Standard terms apply. 21+.',
      active: true,
      expiresAt,
    };
    store.promotions.unshift(promo);
    store.appendAudit(req.authUser!.id, req.authUser!.role, 'PROMOTION_CREATED', 'promotion', promo.id, `Created promotion: ${title}`);
    res.status(201).json({ promotion: promo });
  });

  router.patch('/admin/promotions/:id', requireAdmin, (req: AuthRequest, res) => {
    const promo = store.promotions.find((p) => p.id === req.params.id);
    if (!promo) {
      res.status(404).json({ error: 'Promotion not found.' });
      return;
    }
    if (typeof req.body?.active === 'boolean') promo.active = req.body.active;
    store.appendAudit(req.authUser!.id, req.authUser!.role, 'PROMOTION_UPDATED', 'promotion', promo.id, `Set ${promo.title} active=${promo.active}`);
    res.json({ promotion: promo });
  });

  router.get('/admin/reports', requireAdmin, (req, res) => {
    const range = req.query.range === 'weekly' ? 'weekly' : req.query.range === 'monthly' ? 'monthly' : 'daily';
    const ms = range === 'daily' ? 86400000 : range === 'weekly' ? 7 * 86400000 : 30 * 86400000;
    const cutoff = Date.now() - ms;
    const bets = store.bets.filter((b) => Date.parse(b.createdAt) >= cutoff);
    const deps = Array.from(store.deposits.values()).filter((d) => Date.parse(d.createdAt) >= cutoff);
    const wds = Array.from(store.withdrawals.values()).filter((w) => Date.parse(w.createdAt) >= cutoff);
    res.json({
      range,
      depositsCount: deps.length,
      depositsVolume: roundMoney(deps.reduce((s, d) => s + d.amount, 0)),
      withdrawalsCount: wds.length,
      withdrawalsVolume: roundMoney(wds.reduce((s, w) => s + w.amount, 0)),
      betsCount: bets.length,
      betsVolume: roundMoney(bets.reduce((s, b) => s + b.stake, 0)),
      payoutsVolume: roundMoney(bets.reduce((s, b) => s + b.payout, 0)),
    });
  });

  router.get('/admin/support', requireAdmin, (_req, res) => {
    const list = Array.from(store.supportConversations.values())
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((c) => ({
        ...c,
        messages: store.supportMessages.filter((m) => m.conversationId === c.id),
      }));
    res.json({ conversations: list });
  });

  router.post('/admin/support/:id/reply', requireAdmin, (req: AuthRequest, res) => {
    const conv = store.supportConversations.get(req.params.id);
    if (!conv) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }
    const body = sanitizeText(req.body?.body, 800);
    if (!body) {
      res.status(400).json({ error: 'Reply cannot be empty.' });
      return;
    }
    const now = new Date().toISOString();
    const msg = {
      id: crypto.randomUUID(),
      conversationId: conv.id,
      senderRole: 'admin' as const,
      senderName: req.authUser!.username,
      body,
      createdAt: now,
    };
    store.supportMessages.push(msg);
    conv.status = 'open';
    conv.unreadByAdmin = 0;
    conv.unreadByUser += 1;
    conv.updatedAt = now;
    if (conv.userId) {
      store.addNotification(conv.userId, 'support', 'New support reply', body.slice(0, 120));
    }
    store.appendAudit(req.authUser!.id, req.authUser!.role, 'SUPPORT_REPLIED', 'support', conv.id, `Replied to ${conv.userLabel}`);
    res.status(201).json({ message: msg, conversation: conv });
  });

  router.get('/admin/audit-logs', requireAdmin, (_req, res) => {
    res.json({ logs: store.auditLogs.slice(0, 200) });
  });

  return router;
}
