import crypto from 'node:crypto';
import { generateRef, hashPassword, sha256Hex } from './security.ts';

export type UserRole = 'player' | 'support' | 'finance' | 'admin' | 'superadmin';
export type UserStatus = 'active' | 'suspended' | 'closed';
export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

export interface ServerUser {
  id: string;
  playerId: string;
  username: string;
  fullName: string;
  email: string;
  phone: string;
  country: string;
  currency: string;
  passwordHash: string;
  role: UserRole;
  status: UserStatus;
  verificationStatus: VerificationStatus;
  twoFactorEnabled: boolean;
  failedLoginAttempts: number;
  lockedUntil: number | null;
  termsAcceptedAt: string;
  createdAt: string;
}

export interface ServerSession {
  id: string;
  userId: string;
  tokenHash: string;
  rememberMe: boolean;
  userAgent: string;
  ip: string;
  expiresAt: number;
  revokedAt: number | null;
  createdAt: string;
}

export interface ServerWallet {
  userId: string;
  currency: string;
  availableBalance: number;
  bonusBalance: number;
  pendingWithdrawals: number;
  lockedBetFunds: number;
  updatedAt: string;
}

export type WalletTxType =
  | 'deposit'
  | 'withdrawal'
  | 'withdrawal_reserve'
  | 'withdrawal_refund'
  | 'bet_stake'
  | 'bet_payout'
  | 'bonus_credit'
  | 'cashback'
  | 'demo_credit';

export interface WalletTransaction {
  id: string;
  referenceId: string;
  idempotencyKey?: string;
  userId: string;
  txType: WalletTxType;
  bucket: 'available' | 'bonus' | 'pending_withdrawals' | 'locked_bet_funds';
  amount: number;
  balanceAfter: number;
  status: 'pending' | 'completed' | 'failed' | 'cancelled' | 'rejected';
  description: string;
  createdAt: string;
}

export interface PaymentMethodRecord {
  id: string;
  name: string;
  badge: string;
  accent: string;
  fee: string;
  speed: string;
  minDeposit: number;
  maxDeposit: number;
  minWithdrawal: number;
  maxWithdrawal: number;
  instructions: string;
  enabled: boolean;
}

export interface DepositRecord {
  id: string;
  referenceId: string;
  idempotencyKey?: string;
  userId: string;
  paymentMethodId: string;
  paymentMethodName: string;
  accountPhone: string;
  amount: number;
  currency: string;
  status: 'pending' | 'successful' | 'failed' | 'cancelled';
  providerTxId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WithdrawalRecord {
  id: string;
  referenceId: string;
  idempotencyKey?: string;
  userId: string;
  paymentMethodId: string;
  paymentMethodName: string;
  accountDetails: string;
  amount: number;
  currency: string;
  status: 'pending' | 'approved' | 'rejected' | 'paid';
  reviewNote?: string;
  reviewedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BetRecord {
  id: string;
  referenceId: string;
  idempotencyKey?: string;
  userId: string;
  category: 'aviator' | 'slot' | 'sports';
  title: string;
  roundId?: string;
  panelIndex?: 1 | 2;
  stake: number;
  odds: number;
  autoCashoutTarget?: number | null;
  cashedOutMultiplier?: number | null;
  payout: number;
  status: 'open' | 'won' | 'lost' | 'cancelled';
  createdAt: string;
  settledAt?: string;
}

export interface PromotionRecord {
  id: string;
  title: string;
  promoType: 'welcome' | 'cashback' | 'deposit_match' | 'tournament' | 'free_spin';
  bonusAmount: number;
  conditions: string;
  active: boolean;
  expiresAt: string;
}

export interface BonusRecord {
  id: string;
  userId: string;
  promotionId?: string;
  title: string;
  amount: number;
  status: 'active' | 'completed' | 'expired';
  createdAt: string;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  category: 'wallet' | 'bet' | 'security' | 'verification' | 'promo' | 'support';
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export interface SupportMessage {
  id: string;
  conversationId: string;
  senderRole: 'user' | 'admin' | 'system';
  senderName: string;
  body: string;
  createdAt: string;
}

export interface SupportConversation {
  id: string;
  userId: string | null;
  userLabel: string;
  subject: string;
  status: 'open' | 'pending_admin' | 'resolved';
  unreadByUser: number;
  unreadByAdmin: number;
  updatedAt: string;
  createdAt: string;
}

export interface ResponsibleGamblingLimits {
  userId: string;
  dailyDepositLimit: number | null;
  weeklyDepositLimit: number | null;
  monthlyDepositLimit: number | null;
  dailyBetLimit: number | null;
  sessionTimeLimitMinutes: number | null;
  coolingOffUntil: string | null;
  selfExcludedUntil: string | null;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: number;
  actorUserId: string | null;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  prevHash: string;
  entryHash: string;
  createdAt: string;
}

export interface ManagedGame {
  id: string;
  title: string;
  provider: string;
  category: string;
  enabled: boolean;
  providerConnected: boolean;
  demoMode: boolean;
}

export interface SportsMarketOdds {
  matchId: string;
  matchTitle: string;
  league: string;
  sport: string;
  status: 'upcoming' | 'live' | 'suspended';
  selections: Record<string, { label: string; odds: number }>;
}

const DEFAULT_PAYMENT_METHODS: PaymentMethodRecord[] = [
  {
    id: 'telebirr',
    name: 'Telebirr',
    badge: 'TB',
    accent: '#00a651',
    fee: '0% fee',
    speed: 'Instant',
    minDeposit: 10,
    maxDeposit: 50000,
    minWithdrawal: 50,
    maxWithdrawal: 50000,
    instructions: 'Open Telebirr app > Pay Merchant > approve the payment prompt for the reference shown.',
    enabled: true,
  },
  {
    id: 'cbebirr',
    name: 'CBE Birr',
    badge: 'CBE',
    accent: '#7c3aed',
    fee: '0% fee',
    speed: 'Instant',
    minDeposit: 20,
    maxDeposit: 100000,
    minWithdrawal: 50,
    maxWithdrawal: 100000,
    instructions: 'Approve your CBE Birr USSD/App payment request matching the exact deposit reference.',
    enabled: true,
  },
  {
    id: 'mpesa',
    name: 'M-Pesa',
    badge: 'MP',
    accent: '#16a34a',
    fee: '0% fee',
    speed: 'Instant',
    minDeposit: 10,
    maxDeposit: 75000,
    minWithdrawal: 50,
    maxWithdrawal: 75000,
    instructions: 'Complete the M-Pesa STK push sent to your registered phone number.',
    enabled: true,
  },
  {
    id: 'amole',
    name: 'Amole',
    badge: 'AM',
    accent: '#eab308',
    fee: '0% fee',
    speed: '1-2 min',
    minDeposit: 50,
    maxDeposit: 100000,
    minWithdrawal: 100,
    maxWithdrawal: 100000,
    instructions: 'Confirm your OTP inside the Amole gateway to authorize the transfer.',
    enabled: true,
  },
  {
    id: 'chapa',
    name: 'Chapa Pay',
    badge: 'CH',
    accent: '#14b8a6',
    fee: '0% fee',
    speed: 'Instant',
    minDeposit: 10,
    maxDeposit: 150000,
    minWithdrawal: 100,
    maxWithdrawal: 150000,
    instructions: 'Complete checkout via Chapa hosted payment session. Balance updates on verified callback.',
    enabled: true,
  },
  {
    id: 'bank',
    name: 'Bank Transfer',
    badge: 'BK',
    accent: '#3b82f6',
    fee: '0% fee',
    speed: '5-15 min',
    minDeposit: 100,
    maxDeposit: 500000,
    minWithdrawal: 200,
    maxWithdrawal: 500000,
    instructions: 'Transfer using the exact reference ID. Finance reconciles incoming bank callbacks.',
    enabled: true,
  },
];

const INITIAL_PROMOTIONS: PromotionRecord[] = [
  {
    id: 'promo-welcome',
    title: 'Welcome Bonus Credit',
    promoType: 'welcome',
    bonusAmount: 500,
    conditions: 'New registered accounts 21+. Bonus funds credited to Bonus Balance (demo wagering).',
    active: true,
    expiresAt: '2027-12-31',
  },
  {
    id: 'promo-cashback',
    title: '5% Daily Casino Cashback',
    promoType: 'cashback',
    bonusAmount: 100,
    conditions: 'Calculated daily at 06:00 GMT+3 on eligible settled casino rounds.',
    active: true,
    expiresAt: '2027-12-31',
  },
  {
    id: 'promo-tournament',
    title: 'Monthly 35,000,000 ETB Tournament',
    promoType: 'tournament',
    bonusAmount: 250,
    conditions: 'Leaderboard points earned across eligible slots and crash games.',
    active: true,
    expiresAt: '2027-06-30',
  },
];

const INITIAL_GAMES: ManagedGame[] = [
  { id: 'aviator', title: 'Aviator', provider: 'SPRIBE', category: 'Crash Game', enabled: true, providerConnected: false, demoMode: true },
  { id: 'jetx', title: 'JetX', provider: 'SMARTSOFT', category: 'Crash Game', enabled: true, providerConnected: false, demoMode: true },
  { id: 'maestro', title: 'Maestro', provider: 'GALAXSYS', category: 'Crash Game', enabled: true, providerConnected: false, demoMode: true },
  { id: 'avixo', title: 'AviXO', provider: 'GALAXSYS', category: 'Crash Game', enabled: true, providerConnected: false, demoMode: true },
  { id: 'chicken-crash', title: 'Crash Chicken', provider: 'SPRIBE', category: 'Crash Game', enabled: true, providerConnected: false, demoMode: true },
  { id: 'multi-hot-5', title: 'MULTI HOT 5', provider: 'SMARTSOFT', category: 'Slots', enabled: true, providerConnected: false, demoMode: true },
  { id: 'safari-simba', title: 'SAFARI SIMBA', provider: 'SMARTSOFT', category: 'Slots', enabled: true, providerConnected: false, demoMode: true },
  { id: 'bingo-star', title: 'BINGO STAR', provider: 'GALAXSYS', category: 'Lottery', enabled: true, providerConnected: false, demoMode: true },
  { id: 'coins-hold', title: 'COINS Hold & Win 3x3', provider: 'TADA', category: 'Slots', enabled: true, providerConnected: false, demoMode: true },
  { id: 'fast-keno', title: 'FAST KENO 80', provider: 'ATLAS-V', category: 'Lottery', enabled: true, providerConnected: false, demoMode: true },
  { id: 'habesha-fortune-5', title: 'Habesha Fortune 5', provider: 'SMARTSOFT', category: 'Slots', enabled: true, providerConnected: false, demoMode: true },
  { id: 'zeus-olympus', title: 'Gates of Olympus', provider: 'TADA', category: 'Slots', enabled: true, providerConnected: false, demoMode: true },
];

const SPORTS_ODDS_BOOK: SportsMarketOdds[] = [
  {
    matchId: 'hull-liverpool',
    matchTitle: 'Hull City - Liverpool',
    league: 'Premier League',
    sport: 'Football',
    status: 'upcoming',
    selections: {
      Win1: { label: 'Win1', odds: 6.1 },
      X: { label: 'X', odds: 4.6 },
      Win2: { label: 'Win2', odds: 1.53 },
    },
  },
  {
    matchId: 'newcastle-mancity',
    matchTitle: 'Newcastle Utd - Manchester City',
    league: 'Premier League',
    sport: 'Football',
    status: 'upcoming',
    selections: {
      Win1: { label: 'Win1', odds: 4.1 },
      X: { label: 'X', odds: 3.85 },
      Win2: { label: 'Win2', odds: 1.89 },
    },
  },
  {
    matchId: 'up-tot-bou',
    matchTitle: 'Tottenham Hotspur - Bournemouth',
    league: 'Premier League',
    sport: 'Football',
    status: 'upcoming',
    selections: {
      W1: { label: 'W1', odds: 2.3 },
      X: { label: 'X', odds: 3.65 },
      W2: { label: 'W2', odds: 2.95 },
      Win1: { label: 'Win1', odds: 2.3 },
    },
  },
  {
    matchId: 'up-ips-bre',
    matchTitle: 'Ipswich Town - Brentford',
    league: 'Premier League',
    sport: 'Football',
    status: 'upcoming',
    selections: {
      W1: { label: 'W1', odds: 4.5 },
      X: { label: 'X', odds: 3.8 },
      W2: { label: 'W2', odds: 1.69 },
      Win2: { label: 'Win2', odds: 1.69 },
    },
  },
  {
    matchId: 'up-eve-sun',
    matchTitle: 'Everton - Sunderland',
    league: 'Premier League',
    sport: 'Football',
    status: 'upcoming',
    selections: {
      W1: { label: 'W1', odds: 1.88 },
      X: { label: 'X', odds: 3.5 },
      W2: { label: 'W2', odds: 4.15 },
    },
  },
  {
    matchId: 'live-trabzon',
    matchTitle: 'Trabzonspor - Sebat Genclikspor',
    league: 'Turkish Cup',
    sport: 'Football',
    status: 'live',
    selections: {
      'O (4.5)': { label: 'O (4.5)', odds: 2.02 },
      'U (4.5)': { label: 'U (4.5)', odds: 1.74 },
    },
  },
  {
    matchId: 'live-wtt',
    matchTitle: 'Ammar Elamin - Volodymyr Iakubenko',
    league: 'WTT 15 Monastir',
    sport: 'Tennis',
    status: 'live',
    selections: {
      W1: { label: 'W1', odds: 1.2 },
      W2: { label: 'W2', odds: 4.33 },
    },
  },
  {
    matchId: 'live-bball',
    matchTitle: 'Elitzur Ramla(W) - Maccabi Karmiel(W)',
    league: 'Israel Premier League',
    sport: 'Basketball',
    status: 'live',
    selections: {
      'O (154.5)': { label: 'O (154.5)', odds: 1.89 },
      'U (154.5)': { label: 'U (154.5)', odds: 1.81 },
    },
  },
  {
    matchId: 'live-tt',
    matchTitle: 'Nozdrunov Yuri - Popov Dmitry',
    league: 'Liga Pro',
    sport: 'Table Tennis',
    status: 'live',
    selections: {
      W1: { label: 'W1', odds: 1.45 },
      W2: { label: 'W2', odds: 2.6 },
    },
  },
  {
    matchId: 'live-khl',
    matchTitle: 'Lokomotiv - CSKA Moscow',
    league: 'KHL',
    sport: 'Ice Hockey',
    status: 'live',
    selections: {
      W1: { label: 'W1', odds: 2.35 },
      X: { label: 'X', odds: 3.2 },
      W2: { label: 'W2', odds: 2.95 },
    },
  },
];

export const roundMoney = (val: number): number => Math.round(val * 100) / 100;

export class ZplayStore {
  users = new Map<string, ServerUser>();
  sessions = new Map<string, ServerSession>();
  wallets = new Map<string, ServerWallet>();
  walletTransactions: WalletTransaction[] = [];
  paymentMethods: PaymentMethodRecord[] = [...DEFAULT_PAYMENT_METHODS];
  deposits = new Map<string, DepositRecord>();
  withdrawals = new Map<string, WithdrawalRecord>();
  bets: BetRecord[] = [];
  promotions: PromotionRecord[] = [...INITIAL_PROMOTIONS];
  bonuses: BonusRecord[] = [];
  notifications: NotificationRecord[] = [];
  supportConversations = new Map<string, SupportConversation>();
  supportMessages: SupportMessage[] = [];
  rgLimits = new Map<string, ResponsibleGamblingLimits>();
  games: ManagedGame[] = INITIAL_GAMES.map((g) => ({ ...g }));
  sportsBook: SportsMarketOdds[] = SPORTS_ODDS_BOOK.map((m) => ({ ...m }));
  auditLogs: AuditLogEntry[] = [];
  idempotencyKeys = new Set<string>();
  claimedPromoKeys = new Set<string>();
  adminBootstrapLocked = false;
  private auditSeq = 1;

  async initFromEnv() {
    const envAdminPass = process.env.ADMIN_BOOTSTRAP_PASSWORD?.trim();
    if (envAdminPass && envAdminPass.length >= 8) {
      const existing = Array.from(this.users.values()).find((u) => u.role === 'superadmin');
      if (!existing) {
        const hash = await hashPassword(envAdminPass);
        const now = new Date().toISOString();
        const adminId = crypto.randomUUID();
        this.users.set(adminId, {
          id: adminId,
          playerId: 'ADM-0001',
          username: 'superadmin',
          fullName: 'Platform Administrator',
          email: 'admin@zplay.local',
          phone: '251900000000',
          country: 'Ethiopia',
          currency: 'ETB',
          passwordHash: hash,
          role: 'superadmin',
          status: 'active',
          verificationStatus: 'verified',
          twoFactorEnabled: false,
          failedLoginAttempts: 0,
          lockedUntil: null,
          termsAcceptedAt: now,
          createdAt: now,
        });
        this.ensureWallet(adminId, 'ETB');
        this.adminBootstrapLocked = true;
        this.appendAudit(adminId, 'superadmin', 'ADMIN_ENV_INITIALIZED', 'user', adminId, 'Superadmin configured from environment.');
      }
    }
  }

  hasAdminAccount(): boolean {
    return (
      this.adminBootstrapLocked ||
      Array.from(this.users.values()).some((u) => u.role === 'admin' || u.role === 'superadmin')
    );
  }

  ensureWallet(userId: string, currency = 'ETB'): ServerWallet {
    let w = this.wallets.get(userId);
    if (!w) {
      w = {
        userId,
        currency,
        availableBalance: 0,
        bonusBalance: 0,
        pendingWithdrawals: 0,
        lockedBetFunds: 0,
        updatedAt: new Date().toISOString(),
      };
      this.wallets.set(userId, w);
    }
    return w;
  }

  ensureRgLimits(userId: string): ResponsibleGamblingLimits {
    let l = this.rgLimits.get(userId);
    if (!l) {
      l = {
        userId,
        dailyDepositLimit: null,
        weeklyDepositLimit: null,
        monthlyDepositLimit: null,
        dailyBetLimit: null,
        sessionTimeLimitMinutes: null,
        coolingOffUntil: null,
        selfExcludedUntil: null,
        updatedAt: new Date().toISOString(),
      };
      this.rgLimits.set(userId, l);
    }
    return l;
  }

  appendAudit(
    actorUserId: string | null,
    actorRole: string,
    action: string,
    entityType: string,
    entityId: string,
    summary: string
  ): AuditLogEntry {
    const prevHash =
      this.auditLogs.length > 0
        ? this.auditLogs[0].entryHash
        : '0'.repeat(64);
    const createdAt = new Date().toISOString();
    const id = this.auditSeq++;
    const payload = JSON.stringify({ id, actorUserId, actorRole, action, entityType, entityId, summary, prevHash, createdAt });
    const entryHash = sha256Hex(payload);
    const entry: AuditLogEntry = {
      id,
      actorUserId,
      actorRole,
      action,
      entityType,
      entityId,
      summary,
      prevHash,
      entryHash,
      createdAt,
    };
    this.auditLogs.unshift(entry);
    if (this.auditLogs.length > 500) this.auditLogs.pop();
    return entry;
  }

  addNotification(
    userId: string,
    category: NotificationRecord['category'],
    title: string,
    body: string
  ): NotificationRecord {
    const n: NotificationRecord = {
      id: crypto.randomUUID(),
      userId,
      category,
      title,
      body,
      read: false,
      createdAt: new Date().toISOString(),
    };
    this.notifications.unshift(n);
    if (this.notifications.length > 1000) this.notifications.pop();
    return n;
  }

  private recordTx(
    userId: string,
    txType: WalletTxType,
    bucket: WalletTransaction['bucket'],
    amount: number,
    balanceAfter: number,
    status: WalletTransaction['status'],
    description: string,
    idempotencyKey?: string
  ): WalletTransaction {
    const tx: WalletTransaction = {
      id: crypto.randomUUID(),
      referenceId: generateRef('TX'),
      idempotencyKey,
      userId,
      txType,
      bucket,
      amount: roundMoney(amount),
      balanceAfter: roundMoney(balanceAfter),
      status,
      description,
      createdAt: new Date().toISOString(),
    };
    this.walletTransactions.unshift(tx);
    if (this.walletTransactions.length > 2000) this.walletTransactions.pop();
    return tx;
  }

  creditAvailable(
    userId: string,
    amount: number,
    txType: WalletTxType,
    description: string,
    idempotencyKey?: string
  ): WalletTransaction {
    const w = this.ensureWallet(userId);
    w.availableBalance = roundMoney(w.availableBalance + amount);
    w.updatedAt = new Date().toISOString();
    return this.recordTx(userId, txType, 'available', amount, w.availableBalance, 'completed', description, idempotencyKey);
  }

  creditBonus(
    userId: string,
    amount: number,
    description: string,
    idempotencyKey?: string
  ): WalletTransaction {
    const w = this.ensureWallet(userId);
    w.bonusBalance = roundMoney(w.bonusBalance + amount);
    w.updatedAt = new Date().toISOString();
    return this.recordTx(userId, 'bonus_credit', 'bonus', amount, w.bonusBalance, 'completed', description, idempotencyKey);
  }

  debitAvailable(
    userId: string,
    amount: number,
    txType: WalletTxType,
    description: string,
    idempotencyKey?: string
  ): WalletTransaction | null {
    const w = this.ensureWallet(userId);
    if (w.availableBalance < amount) return null;
    w.availableBalance = roundMoney(w.availableBalance - amount);
    w.updatedAt = new Date().toISOString();
    return this.recordTx(userId, txType, 'available', -amount, w.availableBalance, 'completed', description, idempotencyKey);
  }

  reserveForWithdrawal(
    userId: string,
    amount: number,
    description: string,
    idempotencyKey?: string
  ): WalletTransaction | null {
    const w = this.ensureWallet(userId);
    if (w.availableBalance < amount) return null;
    w.availableBalance = roundMoney(w.availableBalance - amount);
    w.pendingWithdrawals = roundMoney(w.pendingWithdrawals + amount);
    w.updatedAt = new Date().toISOString();
    return this.recordTx(
      userId,
      'withdrawal_reserve',
      'pending_withdrawals',
      amount,
      w.availableBalance,
      'pending',
      description,
      idempotencyKey
    );
  }

  settleWithdrawal(userId: string, amount: number, approved: boolean, refId: string) {
    const w = this.ensureWallet(userId);
    const release = Math.min(w.pendingWithdrawals, amount);
    w.pendingWithdrawals = roundMoney(w.pendingWithdrawals - release);
    if (!approved) {
      w.availableBalance = roundMoney(w.availableBalance + release);
      w.updatedAt = new Date().toISOString();
      this.recordTx(userId, 'withdrawal_refund', 'available', release, w.availableBalance, 'completed', `Refunded rejected withdrawal ${refId}`);
    } else {
      w.updatedAt = new Date().toISOString();
      this.recordTx(userId, 'withdrawal', 'pending_withdrawals', -release, w.pendingWithdrawals, 'completed', `Approved withdrawal payout ${refId}`);
    }
  }

  sumUserDepositsSince(userId: string, sinceMs: number): number {
    let total = 0;
    for (const d of this.deposits.values()) {
      if (d.userId === userId && d.status !== 'cancelled' && d.status !== 'failed') {
        if (Date.parse(d.createdAt) >= sinceMs) total += d.amount;
      }
    }
    return roundMoney(total);
  }

  sumUserBetsSince(userId: string, sinceMs: number): number {
    let total = 0;
    for (const b of this.bets) {
      if (b.userId === userId && b.status !== 'cancelled') {
        if (Date.parse(b.createdAt) >= sinceMs) total += b.stake;
      }
    }
    return roundMoney(total);
  }

  toPublicUser(user: ServerUser) {
    const w = this.ensureWallet(user.id);
    const rg = this.ensureRgLimits(user.id);
    let totalDeposits = 0;
    for (const d of this.deposits.values()) {
      if (d.userId === user.id && d.status === 'successful') totalDeposits += d.amount;
    }
    let totalWithdrawals = 0;
    for (const wd of this.withdrawals.values()) {
      if (wd.userId === user.id && (wd.status === 'approved' || wd.status === 'paid')) {
        totalWithdrawals += wd.amount;
      }
    }
    const totalBets = this.bets.filter((b) => b.userId === user.id && b.status !== 'cancelled').length;
    const unreadNotifications = this.notifications.filter((n) => n.userId === user.id && !n.read).length;

    return {
      id: user.id,
      playerId: user.playerId,
      username: user.username,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      country: user.country,
      currency: user.currency,
      role: user.role,
      status: user.status,
      verificationStatus: user.verificationStatus,
      twoFactorEnabled: user.twoFactorEnabled,
      createdAt: user.createdAt,
      wallet: { ...w },
      stats: {
        totalDeposits: roundMoney(totalDeposits),
        totalWithdrawals: roundMoney(totalWithdrawals),
        totalBets,
        unreadNotifications,
      },
      responsibleGambling: { ...rg },
    };
  }
}

export const store = new ZplayStore();
