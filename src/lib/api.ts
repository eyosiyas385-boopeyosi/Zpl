export interface PublicWallet {
  userId: string;
  currency: string;
  availableBalance: number;
  bonusBalance: number;
  pendingWithdrawals: number;
  lockedBetFunds: number;
  updatedAt: string;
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

export interface PublicUser {
  id: string;
  playerId: string;
  username: string;
  fullName: string;
  email: string;
  phone: string;
  country: string;
  currency: string;
  role: 'player' | 'support' | 'finance' | 'admin' | 'superadmin';
  status: 'active' | 'suspended' | 'closed';
  verificationStatus: 'unverified' | 'pending' | 'verified' | 'rejected';
  twoFactorEnabled: boolean;
  createdAt: string;
  wallet: PublicWallet;
  stats: {
    totalDeposits: number;
    totalWithdrawals: number;
    totalBets: number;
    unreadNotifications: number;
  };
  responsibleGambling: ResponsibleGamblingLimits;
}

export interface WalletTx {
  id: string;
  referenceId: string;
  txType: string;
  bucket: string;
  amount: number;
  balanceAfter: number;
  status: 'pending' | 'completed' | 'failed' | 'cancelled' | 'rejected';
  description: string;
  createdAt: string;
}

export interface DepositRecord {
  id: string;
  referenceId: string;
  paymentMethodId: string;
  paymentMethodName: string;
  accountPhone: string;
  amount: number;
  currency: string;
  status: 'pending' | 'successful' | 'failed' | 'cancelled';
  providerTxId?: string;
  createdAt: string;
}

export interface WithdrawalRecord {
  id: string;
  referenceId: string;
  paymentMethodId: string;
  paymentMethodName: string;
  accountDetails: string;
  amount: number;
  currency: string;
  status: 'pending' | 'approved' | 'rejected' | 'paid';
  reviewNote?: string;
  reviewedBy?: string;
  createdAt: string;
}

export interface ServerBetRecord {
  id: string;
  referenceId: string;
  category: 'aviator' | 'slot' | 'sports';
  title: string;
  stake: number;
  odds: number;
  cashedOutMultiplier?: number | null;
  payout: number;
  status: 'open' | 'won' | 'lost' | 'cancelled';
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  category: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export interface ServerPaymentMethod {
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
}

export interface ServerHealthModes {
  demoMode: boolean;
  payments: 'live' | 'sandbox';
  aviator: 'demo' | 'provider';
  sports: 'demo' | 'provider';
  database: string;
  adminBootstrapRequired: boolean;
}

export interface AviatorStateResponse {
  mode: 'demo' | 'provider';
  roundId: string;
  roundNumber: number;
  phase: 'waiting' | 'flying' | 'crashed';
  elapsedMs: number;
  waitRemainingMs: number;
  multiplier: number;
  crashPoint: number | null;
  serverSeedHash: string;
  revealedServerSeed: string | null;
  clientSeed: string;
  nonce: number;
  history: Array<{
    roundId: string;
    roundNumber: number;
    crashPoint: number;
    serverSeedHash: string;
    serverSeed: string;
    clientSeed: string;
    nonce: number;
    endedAt: string;
  }>;
  userBets: {
    panel1: { betId: string; stake: number; autoCashoutTarget: number | null; cashedOutAt: number | null; payout: number } | null;
    panel2: { betId: string; stake: number; autoCashoutTarget: number | null; cashedOutAt: number | null; payout: number } | null;
  };
  serverTime: number;
}

/**
 * Bearer session token held strictly in JS memory (never written to localStorage
 * or sessionStorage) to mitigate XSS token theft.
 */
let memoryToken: string | null = null;

export function setSessionToken(token: string | null) {
  memoryToken = token;
}

export function getSessionToken(): string | null {
  return memoryToken;
}

export function makeIdempotencyKey(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${rand}`;
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    idempotencyKey?: string;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (memoryToken) {
    headers.Authorization = `Bearer ${memoryToken}`;
  }
  if (options.idempotencyKey) {
    headers['Idempotency-Key'] = options.idempotencyKey;
  }

  const res = await fetch(path, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const errMsg =
      data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed (${res.status})`;
    throw new Error(errMsg);
  }
  return data as T;
}
