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
  const climbDuration = 6.5;
  const wavePeriod = 7.4;

  const evalPos = (sec: number): { x: number; y: number; progress: number } => {
    if (sec <= climbDuration) {
      const p = Math.min(1, Math.max(0, sec / climbDuration));
      // Smooth ease-out takeoff matching video: sweeps behind 1.24x-1.44x, clears above 1.65x-1.72x
      const easeX = 1 - Math.pow(1 - p, 1.35);
      const easeY = 1 - Math.pow(1 - p, 1.65);
      return {
        x: 10 + easeX * 334,
        y: 228 - easeY * 168,
        progress: p,
      };
    }

    const ct = sec - climbDuration;
    const wave = (1 - Math.cos((2 * Math.PI * ct) / wavePeriod)) * 0.5; // 0 (peak) -> 1 (trough) -> 0 (peak)
    const subtleDrift = Math.sin((2 * Math.PI * ct) / (wavePeriod * 1.9)) * 4;
    // Glides comfortably inside right side (x≈326..354) so larger plane nose never clips right edge
    const x = 344 + Math.sin(ct * 0.45) * 10 - wave * 18;
    // Iconic deep swoop with generous top headroom for the larger flying plane
    const y = 60 + wave * 102 + subtleDrift;
    return { x, y, progress: 1 };
  };

  const curr = evalPos(t);
  const ahead = evalPos(t + 0.14);
  const dy = ahead.y - curr.y;

  // Gentle velocity-linked nose tilt (near-horizontal glide matching video)
  const basePitch =
    t <= climbDuration
      ? -3.5 + (t / climbDuration) * 2.5
      : Math.max(-5.5, Math.min(5.0, dy * 0.65));

  const clampedFlyOff = Math.min(1, Math.max(0, flyOffProgress));
  const flyEase = Math.pow(clampedFlyOff, 1.65);
  const tipX = curr.x + flyEase * 340;
  const tipY = curr.y - flyEase * 55;

  // Smooth concave sweep anchored at exact bottom-left corner (0, 240)
  const controlX = tipX * 0.56;
  const controlY = Math.max(tipY + 28, 238 - (1 - curr.y / 240) * 14);
  const pitchDeg = basePitch - clampedFlyOff * 10;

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
 * matching real Aviator's live counter ramping up from 3 -> ~55 players.
 */
export function countJoinedDuringWait(totalTarget: number, waitProgressPct: number): number {
  const safeTarget = Math.max(3, Math.round(totalTarget));
  const frac = Math.min(1, Math.max(0, waitProgressPct / 100));
  const eased = 1 - Math.pow(1 - frac, 1.35);
  return Math.min(safeTarget, Math.max(3, Math.round(3 + (safeTarget - 3) * eased)));
}

export function getInitialHistory(): number[] {
  return [1.07, 11.16, 6.18, 21.37, 2.82, 62.08, 1.49, 1.06, 18.68, 1.0, 2.45, 7.81];
}
