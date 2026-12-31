import crypto from 'node:crypto';
import { hmacSha256Hex, sha256Hex } from './security.ts';
import { roundMoney, store, type BetRecord } from './store.ts';

export type AviatorServerPhase = 'waiting' | 'flying' | 'crashed';

interface ActiveAviatorBet {
  betId: string;
  userId: string;
  panel: 1 | 2;
  stake: number;
  autoCashoutTarget: number | null;
  cashedOutAt: number | null;
  payout: number;
}

export interface AviatorRoundSummary {
  roundId: string;
  roundNumber: number;
  crashPoint: number;
  serverSeedHash: string;
  serverSeed: string;
  clientSeed: string;
  nonce: number;
  endedAt: string;
}

const WAIT_MS = 5000;
const CRASH_HOLD_MS = 2500;
const CLIENT_SEED = 'zplay-public-seed-v1';

/** Pure provably-fair crash calculation from HMAC-SHA256 digest (matches 4% house edge). */
export function computeProvablyFairCrash(
  serverSeed: string,
  clientSeed: string,
  nonce: number
): number {
  const hash = hmacSha256Hex(serverSeed, `${clientSeed}:${nonce}`);
  const intVal = Number.parseInt(hash.slice(0, 13), 16);
  const divisor = 2 ** 52;
  const r = Math.min(0.999999, Math.max(0.000001, intVal / divisor));
  if (r < 0.04) return 1.0;
  const raw = 0.96 / (1 - r);
  return Math.round(Math.min(100, Math.max(1.01, raw)) * 100) / 100;
}

/** Matches the frontend exponential curve (1.00x at 0s, 1.52x at 5s, 2.31x at 10s). */
export function serverMultiplierAtMs(elapsedMs: number): number {
  if (elapsedMs <= 0) return 1.0;
  return Math.round(Math.exp(0.0835 * (elapsedMs / 1000)) * 100) / 100;
}

export function msForMultiplier(target: number): number {
  if (target <= 1) return 0;
  return Math.round((Math.log(target) / 0.0835) * 1000);
}

class AviatorServerEngine {
  private roundNumber = 1000;
  private roundId = crypto.randomUUID();
  private serverSeed = crypto.randomBytes(32).toString('hex');
  private serverSeedHash = sha256Hex(this.serverSeed);
  private crashPoint = computeProvablyFairCrash(this.serverSeed, CLIENT_SEED, this.roundNumber);
  private phase: AviatorServerPhase = 'waiting';
  private phaseStartedAt = Date.now();
  private activeBets = new Map<string, ActiveAviatorBet>();
  private history: AviatorRoundSummary[] = [
    {
      roundId: 'seed-1',
      roundNumber: 999,
      crashPoint: 1.8,
      serverSeedHash: sha256Hex('demo-seed-999'),
      serverSeed: 'demo-seed-999',
      clientSeed: CLIENT_SEED,
      nonce: 999,
      endedAt: new Date(Date.now() - 12000).toISOString(),
    },
    {
      roundId: 'seed-2',
      roundNumber: 998,
      crashPoint: 1.33,
      serverSeedHash: sha256Hex('demo-seed-998'),
      serverSeed: 'demo-seed-998',
      clientSeed: CLIENT_SEED,
      nonce: 998,
      endedAt: new Date(Date.now() - 28000).toISOString(),
    },
    {
      roundId: 'seed-3',
      roundNumber: 997,
      crashPoint: 1.4,
      serverSeedHash: sha256Hex('demo-seed-997'),
      serverSeed: 'demo-seed-997',
      clientSeed: CLIENT_SEED,
      nonce: 997,
      endedAt: new Date(Date.now() - 42000).toISOString(),
    },
    {
      roundId: 'seed-4',
      roundNumber: 996,
      crashPoint: 1.49,
      serverSeedHash: sha256Hex('demo-seed-996'),
      serverSeed: 'demo-seed-996',
      clientSeed: CLIENT_SEED,
      nonce: 996,
      endedAt: new Date(Date.now() - 56000).toISOString(),
    },
    {
      roundId: 'seed-5',
      roundNumber: 995,
      crashPoint: 1.06,
      serverSeedHash: sha256Hex('demo-seed-995'),
      serverSeed: 'demo-seed-995',
      clientSeed: CLIENT_SEED,
      nonce: 995,
      endedAt: new Date(Date.now() - 70000).toISOString(),
    },
    {
      roundId: 'seed-6',
      roundNumber: 994,
      crashPoint: 18.68,
      serverSeedHash: sha256Hex('demo-seed-994'),
      serverSeed: 'demo-seed-994',
      clientSeed: CLIENT_SEED,
      nonce: 994,
      endedAt: new Date(Date.now() - 88000).toISOString(),
    },
    {
      roundId: 'seed-7',
      roundNumber: 993,
      crashPoint: 1.0,
      serverSeedHash: sha256Hex('demo-seed-993'),
      serverSeed: 'demo-seed-993',
      clientSeed: CLIENT_SEED,
      nonce: 993,
      endedAt: new Date(Date.now() - 108000).toISOString(),
    },
  ];
  private timer: NodeJS.Timeout | null = null;

  start() {
    if (this.timer) return;
    this.timer = setInterval(() => this.tick(), 100);
  }

  /**
   * When no live player bets are active, aligns the table to the start of a fresh waiting
   * countdown so entering from Connection... always shows the full takeoff sequence.
   */
  prepareLaunchRound() {
    if (this.activeBets.size > 0) return;
    const now = Date.now();
    const elapsed = now - this.phaseStartedAt;
    if (this.phase === 'waiting' && WAIT_MS - elapsed >= 3800) {
      return;
    }
    this.roundNumber += 1;
    this.roundId = crypto.randomUUID();
    this.serverSeed = crypto.randomBytes(32).toString('hex');
    this.serverSeedHash = sha256Hex(this.serverSeed);
    this.crashPoint = computeProvablyFairCrash(this.serverSeed, CLIENT_SEED, this.roundNumber);
    this.phase = 'waiting';
    this.phaseStartedAt = now;
  }

  private betKey(userId: string, panel: 1 | 2) {
    return `${userId}:${panel}`;
  }

  private tick() {
    const now = Date.now();
    const elapsed = now - this.phaseStartedAt;

    if (this.phase === 'waiting') {
      if (elapsed >= WAIT_MS) {
        this.phase = 'flying';
        this.phaseStartedAt = now;
      }
      return;
    }

    if (this.phase === 'flying') {
      const currentMult = serverMultiplierAtMs(elapsed);

      // Process auto cash-outs strictly on server
      for (const bet of this.activeBets.values()) {
        if (
          bet.cashedOutAt === null &&
          bet.autoCashoutTarget !== null &&
          bet.autoCashoutTarget <= currentMult &&
          bet.autoCashoutTarget <= this.crashPoint
        ) {
          this.settleCashoutInternal(bet, bet.autoCashoutTarget);
        }
      }

      if (currentMult >= this.crashPoint) {
        this.phase = 'crashed';
        this.phaseStartedAt = now;
        this.settleLosses();
        this.history.unshift({
          roundId: this.roundId,
          roundNumber: this.roundNumber,
          crashPoint: this.crashPoint,
          serverSeedHash: this.serverSeedHash,
          serverSeed: this.serverSeed,
          clientSeed: CLIENT_SEED,
          nonce: this.roundNumber,
          endedAt: new Date(now).toISOString(),
        });
        if (this.history.length > 30) this.history.pop();
      }
      return;
    }

    if (this.phase === 'crashed' && elapsed >= CRASH_HOLD_MS) {
      this.roundNumber += 1;
      this.roundId = crypto.randomUUID();
      this.serverSeed = crypto.randomBytes(32).toString('hex');
      this.serverSeedHash = sha256Hex(this.serverSeed);
      this.crashPoint = computeProvablyFairCrash(this.serverSeed, CLIENT_SEED, this.roundNumber);
      this.activeBets.clear();
      this.phase = 'waiting';
      this.phaseStartedAt = now;
    }
  }

  private settleCashoutInternal(bet: ActiveAviatorBet, cashMult: number): number {
    bet.cashedOutAt = cashMult;
    const payout = roundMoney(bet.stake * cashMult);
    bet.payout = payout;
    store.creditAvailable(
      bet.userId,
      payout,
      'bet_payout',
      `Aviator DEMO cash-out ${cashMult.toFixed(2)}x (Round #${this.roundNumber})`
    );
    const rec = store.bets.find((b) => b.id === bet.betId);
    if (rec) {
      rec.cashedOutMultiplier = cashMult;
      rec.payout = payout;
      rec.status = 'won';
      rec.settledAt = new Date().toISOString();
    }
    return payout;
  }

  private settleLosses() {
    const now = new Date().toISOString();
    for (const bet of this.activeBets.values()) {
      if (bet.cashedOutAt === null) {
        const rec = store.bets.find((b) => b.id === bet.betId);
        if (rec) {
          rec.status = 'lost';
          rec.payout = 0;
          rec.settledAt = now;
        }
      }
    }
  }

  getState(userId?: string | null) {
    this.tick();
    const now = Date.now();
    const elapsedMs = Math.max(0, now - this.phaseStartedAt);
    const multiplier =
      this.phase === 'waiting'
        ? 1.0
        : this.phase === 'crashed'
        ? this.crashPoint
        : Math.min(this.crashPoint, serverMultiplierAtMs(elapsedMs));

    const userBets: { panel1: ActiveAviatorBet | null; panel2: ActiveAviatorBet | null } = {
      panel1: userId ? this.activeBets.get(this.betKey(userId, 1)) ?? null : null,
      panel2: userId ? this.activeBets.get(this.betKey(userId, 2)) ?? null : null,
    };

    return {
      mode: process.env.SPRIBE_OPERATOR_KEY ? 'provider' : 'demo',
      roundId: this.roundId,
      roundNumber: this.roundNumber,
      phase: this.phase,
      elapsedMs,
      waitRemainingMs: this.phase === 'waiting' ? Math.max(0, WAIT_MS - elapsedMs) : 0,
      multiplier,
      // Never leak crashPoint while waiting or flying!
      crashPoint: this.phase === 'crashed' ? this.crashPoint : null,
      serverSeedHash: this.serverSeedHash,
      revealedServerSeed: this.phase === 'crashed' ? this.serverSeed : null,
      clientSeed: CLIENT_SEED,
      nonce: this.roundNumber,
      history: this.history.slice(0, 18),
      userBets,
      serverTime: now,
    };
  }

  getHistory() {
    return this.history.slice(0, 30);
  }

  placeBet(params: {
    userId: string;
    panel: 1 | 2;
    stake: number;
    autoCashoutTarget: number | null;
    idempotencyKey?: string;
  }): { ok: true; bet: ActiveAviatorBet; walletBalance: number } | { ok: false; error: string; status: number } {
    this.tick();
    if (this.phase !== 'waiting') {
      return { ok: false, error: 'Betting is closed for the active round. Wait for the next round.', status: 409 };
    }
    if (params.stake < 4 || params.stake > 4000) {
      return { ok: false, error: 'Aviator stake must be between 4 and 4,000 ETB.', status: 400 };
    }
    if (params.idempotencyKey && store.idempotencyKeys.has(params.idempotencyKey)) {
      return { ok: false, error: 'Duplicate bet request rejected.', status: 409 };
    }
    const key = this.betKey(params.userId, params.panel);
    if (this.activeBets.has(key)) {
      return { ok: false, error: `Panel ${params.panel} already has an accepted bet for this round.`, status: 409 };
    }

    // Check Responsible Gambling daily bet limit & cooling-off/self-exclusion
    const rg = store.ensureRgLimits(params.userId);
    const nowMs = Date.now();
    if (rg.selfExcludedUntil && Date.parse(rg.selfExcludedUntil) > nowMs) {
      return { ok: false, error: 'Your account is currently self-excluded.', status: 403 };
    }
    if (rg.coolingOffUntil && Date.parse(rg.coolingOffUntil) > nowMs) {
      return { ok: false, error: 'Your account is in a cooling-off period.', status: 403 };
    }
    if (rg.dailyBetLimit !== null) {
      const todayBets = store.sumUserBetsSince(params.userId, nowMs - 86400000);
      if (todayBets + params.stake > rg.dailyBetLimit) {
        return { ok: false, error: `Exceeds your daily bet limit (${rg.dailyBetLimit} ETB).`, status: 400 };
      }
    }

    const tx = store.debitAvailable(
      params.userId,
      params.stake,
      'bet_stake',
      `Aviator DEMO bet Panel ${params.panel} (Round #${this.roundNumber})`,
      params.idempotencyKey
    );
    if (!tx) {
      return { ok: false, error: 'Insufficient available balance.', status: 400 };
    }
    if (params.idempotencyKey) store.idempotencyKeys.add(params.idempotencyKey);

    const betId = crypto.randomUUID();
    const record: BetRecord = {
      id: betId,
      referenceId: tx.referenceId,
      idempotencyKey: params.idempotencyKey,
      userId: params.userId,
      category: 'aviator',
      title: `Aviator DEMO · Round #${this.roundNumber} (P${params.panel})`,
      roundId: this.roundId,
      panelIndex: params.panel,
      stake: params.stake,
      odds: 1,
      autoCashoutTarget: params.autoCashoutTarget,
      cashedOutMultiplier: null,
      payout: 0,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    store.bets.unshift(record);

    const active: ActiveAviatorBet = {
      betId,
      userId: params.userId,
      panel: params.panel,
      stake: params.stake,
      autoCashoutTarget: params.autoCashoutTarget,
      cashedOutAt: null,
      payout: 0,
    };
    this.activeBets.set(key, active);

    return { ok: true, bet: active, walletBalance: tx.balanceAfter };
  }

  cancelBet(userId: string, panel: 1 | 2): { ok: true; walletBalance: number } | { ok: false; error: string; status: number } {
    this.tick();
    if (this.phase !== 'waiting') {
      return { ok: false, error: 'Cannot cancel once the round has taken off.', status: 409 };
    }
    const key = this.betKey(userId, panel);
    const bet = this.activeBets.get(key);
    if (!bet) {
      return { ok: false, error: 'No active bet found to cancel.', status: 404 };
    }
    this.activeBets.delete(key);
    const rec = store.bets.find((b) => b.id === bet.betId);
    if (rec) rec.status = 'cancelled';
    const tx = store.creditAvailable(
      userId,
      bet.stake,
      'bet_payout',
      `Cancelled Aviator bet Panel ${panel} (Round #${this.roundNumber})`
    );
    return { ok: true, walletBalance: tx.balanceAfter };
  }

  cashOut(
    userId: string,
    panel: 1 | 2
  ): { ok: true; multiplier: number; payout: number; walletBalance: number } | { ok: false; error: string; status: number } {
    this.tick();
    if (this.phase !== 'flying') {
      return { ok: false, error: 'Round is not currently flying.', status: 409 };
    }
    const key = this.betKey(userId, panel);
    const bet = this.activeBets.get(key);
    if (!bet || bet.cashedOutAt !== null) {
      return { ok: false, error: 'No open bet eligible for cash-out.', status: 409 };
    }
    const currentMult = serverMultiplierAtMs(Date.now() - this.phaseStartedAt);
    if (currentMult >= this.crashPoint) {
      return { ok: false, error: 'Round already crashed.', status: 409 };
    }
    const payout = this.settleCashoutInternal(bet, currentMult);
    const wallet = store.ensureWallet(userId);
    return {
      ok: true,
      multiplier: currentMult,
      payout,
      walletBalance: wallet.availableBalance,
    };
  }
}

export const aviatorServer = new AviatorServerEngine();
