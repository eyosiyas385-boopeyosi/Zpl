export type MultiplierTone = 'low' | 'mid' | 'high';

export interface SimulatedBet {
  id: string;
  player: string;
  avatarColor: string;
  bet: number;
  targetCashout: number | null;
  cashedOutAt: number | null;
  win: number | null;
  isUser?: boolean;
}

export function classifyMultiplier(mult: number): MultiplierTone {
  if (mult >= 10) return 'high';
  if (mult >= 2) return 'mid';
  return 'low';
}

export function getMultiplierColorClass(mult: number): string {
  const tone = classifyMultiplier(mult);
  if (tone === 'high') return 'text-[#e843cb]';
  if (tone === 'mid') return 'text-[#9d5cff]';
  return 'text-[#38b6ff]';
}

/**
 * Generates a realistic crash multiplier with provably-fair style heavy tail:
 * occasional instant crashes (~4%), frequent 1.1x-2.5x, occasional 5x-50x.
 */
export function generateCrashPoint(rng: () => number = Math.random): number {
  const r = Math.min(0.9999, Math.max(0.0001, rng()));
  // 4% house edge instant crash
  if (r < 0.04) return 1.0;
  const raw = 0.96 / (1 - r);
  // Clamp runaway demo rounds cleanly at 100x
  return Math.round(Math.min(100, Math.max(1.01, raw)) * 100) / 100;
}

/**
 * Exponential multiplier curve calibrated directly to the real Aviator video pacing:
 * 1.00x at 0s, 1.09x at 1s, 1.52x at 5s, 2.31x at 10s, 2.72x at 12s.
 */
export function multiplierAtElapsedMs(elapsedMs: number): number {
  if (elapsedMs <= 0) return 1.0;
  const t = elapsedMs / 1000;
  const val = Math.exp(0.0835 * t);
  return Math.round(val * 100) / 100;
}

export function calculateCashout(stake: number, multiplier: number): number {
  if (!Number.isFinite(stake) || stake <= 0 || !Number.isFinite(multiplier) || multiplier < 1) {
    return 0;
  }
  return Math.round(stake * multiplier * 100) / 100;
}

const AVATAR_COLORS = [
  '#ef4444',
  '#f59e0b',
  '#10b981',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#14b8a6',
  '#f97316',
];

const HANDLE_CHARS = '123456789abcdefghijklmnopqrstuvwxyz';
const BET_POOL = [10, 16, 20, 40, 50, 80, 100, 150, 200, 400, 500, 867.92, 1071.02, 1527.54, 1735.85, 2210.13, 2629.81, 3471.7];

export function generateSimulatedBets(count = 42, rng: () => number = Math.random): SimulatedBet[] {
  const rows: SimulatedBet[] = [];
  for (let i = 0; i < count; i++) {
    const first = HANDLE_CHARS[Math.floor(rng() * HANDLE_CHARS.length)];
    const last = HANDLE_CHARS[Math.floor(rng() * HANDLE_CHARS.length)];
    const maskStyle = i % 3 === 0 ? `${first}****` : `${first}***${last}`;
    const bet = BET_POOL[Math.floor(rng() * BET_POOL.length)];
    const willCash = rng() < 0.78;
    const target = willCash
      ? Math.round((1.15 + Math.pow(rng(), 1.9) * 8.5) * 100) / 100
      : null;
    rows.push({
      id: `sim-${i}-${Math.floor(rng() * 100000)}`,
      player: maskStyle,
      avatarColor: AVATAR_COLORS[i % AVATAR_COLORS.length],
      bet,
      targetCashout: target,
      cashedOutAt: null,
      win: null,
    });
  }
  // Sort highest bets first just like Aviator's live feed
  return rows.sort((a, b) => b.bet - a.bet);
}

export function resolveSimulatedCashouts(
  bets: SimulatedBet[],
  currentMult: number
): SimulatedBet[] {
  let changed = false;
  const next = bets.map((b) => {
    if (!b.isUser && b.cashedOutAt === null && b.targetCashout !== null && currentMult >= b.targetCashout) {
      changed = true;
      return {
        ...b,
        cashedOutAt: b.targetCashout,
        win: calculateCashout(b.bet, b.targetCashout),
      };
    }
    return b;
  });
  return changed ? next : bets;
}

export interface FlightCoords {
  tipX: number;
  tipY: number;
  controlX: number;
  controlY: number;
  pitchDeg: number;
  progress: number;
  bobOffset: number;
}

/**
 * Computes pure SVG coordinates (480x240 viewBox) matching real SPRIBE Aviator flight physics:
 * - 0.0s -> 4.0s takeoff: smooth ease-out climb from bottom-left (26, 214) to upper-right peak (358, 58).
 * - 4.0s+ cruise: iconic slow 8s vertical breathing wave sweeping between high peak (y≈58 / 24%)
 *   and deep trough (y≈148 / 62%) with subtle horizontal sway (x≈344..364 / 72%..76%) and velocity pitch.
 * - flyOffProgress (0 -> 1): fast right-upper exit off screen on crash.
 */
export function computeFlightCoords(
  _multiplier: number,
  elapsedMs: number,
  flyOffProgress = 0
): FlightCoords {
  const t = Math.max(0, elapsedMs) / 1000;
  const climbDuration = 6.0;
  const wavePeriod = 11.6;

  const evalPos = (sec: number): { x: number; y: number; progress: number } => {
    if (sec <= climbDuration) {
      const p = Math.min(1, Math.max(0, sec / climbDuration));
      // Smooth ease-out climb matching video 1.00x (00:09) -> 1.65x peak (00:15)
      const easeX = 1 - Math.pow(1 - p, 1.38);
      const easeY = 1 - Math.pow(1 - p, 1.55);
      return {
        x: 14 + easeX * 324,
        y: 224 - easeY * 162,
        progress: p,
      };
    }

    const ct = sec - climbDuration;
    const wave = (1 - Math.cos((2 * Math.PI * ct) / wavePeriod)) * 0.5; // 0 (peak) -> 1 (trough) -> 0 (peak)
    const subtleDrift = Math.sin((2 * Math.PI * ct) / (wavePeriod * 1.75)) * 3;
    // Sweeps between upper-right peak (y≈62) and gentle mid trough (y≈134) matching 1.80x..3.47x
    const x = 338 + Math.sin(ct * 0.35) * 10 - wave * 14;
    const y = 62 + wave * 72 + subtleDrift;
    return { x, y, progress: 1 };
  };

  const curr = evalPos(t);
  const ahead = evalPos(t + 0.14);
  const dy = ahead.y - curr.y;

  // Natural velocity-linked nose tilt (nose up on takeoff/ascent, slight dip into wave trough)
  const basePitch =
    t <= climbDuration
      ? -3.2 + (t / climbDuration) * 2.2
      : Math.max(-4.5, Math.min(4.8, dy * 1.4));

  const clampedFlyOff = Math.min(1, Math.max(0, flyOffProgress));
  const flyEase = Math.pow(clampedFlyOff, 1.38);
  const tipX = curr.x + flyEase * 380;
  const tipY = curr.y - flyEase * 72;

  // Smooth deep concave J-sweep anchored at exact bottom-left corner (0, 240)
  const controlX = tipX * 0.68;
  const controlY = Math.max(tipY + 32, 238 - (1 - curr.y / 240) * 6);
  const pitchDeg = basePitch - clampedFlyOff * 13;

  return {
    tipX,
    tipY,
    controlX,
    controlY,
    pitchDeg,
    progress: curr.progress,
    bobOffset: t > climbDuration ? curr.y - 84 : 0,
  };
}

/**
 * Progressive player arrival count during the 5-second waiting countdown,
 * matching the video's live counter ramping smoothly from 19 -> target count.
 */
export function countJoinedDuringWait(totalTarget: number, waitProgressPct: number): number {
  const safeTarget = Math.max(19, Math.round(totalTarget));
  const frac = Math.min(1, Math.max(0, waitProgressPct / 100));
  const eased = 1 - Math.pow(1 - frac, 1.15);
  return Math.min(safeTarget, Math.max(19, Math.round(19 + (safeTarget - 19) * eased)));
}

export function getInitialHistory(): number[] {
  return [1.8, 1.33, 1.4, 1.49, 1.06, 18.68, 1.0, 2.97, 5.78, 2.32, 1.13, 3.57];
}

export type AviatorIntroPhase =
  | 'zplay-loading'
  | 'dark-handoff'
  | 'spribe-splash'
  | 'connecting'
  | 'live';

export interface AviatorIntroState {
  phase: AviatorIntroPhase;
  headerVisible: boolean;
  moreGamesExpanded: boolean;
  showRightActions: boolean;
  showWordmark: boolean;
  footerVisible: boolean;
}

export const AVIATOR_ZPLAY_LOADING_MS = 1000;
export const AVIATOR_DARK_HANDOFF_MS = 650;
export const AVIATOR_SPRIBE_SPLASH_MS = 4200;
export const AVIATOR_CONNECTING_MS = 1550;
export const AVIATOR_INTRO_TOTAL_MS =
  AVIATOR_ZPLAY_LOADING_MS +
  AVIATOR_DARK_HANDOFF_MS +
  AVIATOR_SPRIBE_SPLASH_MS +
  AVIATOR_CONNECTING_MS;

/**
 * Pure state machine for the Aviator launch sequence matching the recorded video:
 * - 0..1000ms: Zplay shell + green spinner
 * - 1000..1650ms: dark container handoff
 * - 1650..5850ms: black SPRIBE splash + Lucky Jackpot footer; top bar appears at +1350ms,
 *   "More Games ↑" pill & right icons expand at +2150ms
 * - 5850..7400ms: "Connection..." screen; pill collapses back and Aviator wordmark reveals
 * - 7400ms+: live waiting/flight table
 */
export function resolveAviatorIntroStep(elapsedMs: number): AviatorIntroState {
  const t = Math.max(0, elapsedMs);
  const tHandoff = AVIATOR_ZPLAY_LOADING_MS;
  const tSplash = tHandoff + AVIATOR_DARK_HANDOFF_MS;
  const tConnect = tSplash + AVIATOR_SPRIBE_SPLASH_MS;
  const tLive = tConnect + AVIATOR_CONNECTING_MS;

  if (t < tHandoff) {
    return {
      phase: 'zplay-loading',
      headerVisible: false,
      moreGamesExpanded: false,
      showRightActions: false,
      showWordmark: false,
      footerVisible: false,
    };
  }

  if (t < tSplash) {
    return {
      phase: 'dark-handoff',
      headerVisible: false,
      moreGamesExpanded: false,
      showRightActions: false,
      showWordmark: false,
      footerVisible: false,
    };
  }

  if (t < tConnect) {
    const splashElapsed = t - tSplash;
    return {
      phase: 'spribe-splash',
      headerVisible: splashElapsed >= 1350,
      moreGamesExpanded: splashElapsed >= 2150,
      showRightActions: splashElapsed >= 2150,
      showWordmark: false,
      footerVisible: true,
    };
  }

  if (t < tLive) {
    const connectElapsed = t - tConnect;
    return {
      phase: 'connecting',
      headerVisible: true,
      moreGamesExpanded: connectElapsed < 420,
      showRightActions: true,
      showWordmark: connectElapsed >= 420,
      footerVisible: true,
    };
  }

  return {
    phase: 'live',
    headerVisible: true,
    moreGamesExpanded: false,
    showRightActions: true,
    showWordmark: true,
    footerVisible: true,
  };
}
