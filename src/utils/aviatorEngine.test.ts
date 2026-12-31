import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AVIATOR_INTRO_TOTAL_MS,
  calculateCashout,
  classifyMultiplier,
  computeFlightCoords,
  countJoinedDuringWait,
  generateCrashPoint,
  generateSimulatedBets,
  multiplierAtElapsedMs,
  resolveAviatorIntroStep,
  resolveSimulatedCashouts,
} from './aviatorEngine';

test('classifyMultiplier assigns low, mid, and high color bands accurately', () => {
  assert.equal(classifyMultiplier(1.0), 'low');
  assert.equal(classifyMultiplier(1.99), 'low');
  assert.equal(classifyMultiplier(2.0), 'mid');
  assert.equal(classifyMultiplier(9.99), 'mid');
  assert.equal(classifyMultiplier(10.0), 'high');
  assert.equal(classifyMultiplier(18.68), 'high');
});

test('multiplierAtElapsedMs rises monotonically at authentic pacing from 1.00x', () => {
  assert.equal(multiplierAtElapsedMs(0), 1.0);
  const m1 = multiplierAtElapsedMs(1000);
  const m5 = multiplierAtElapsedMs(5000);
  const m10 = multiplierAtElapsedMs(10000);
  assert.ok(m1 >= 1.07 && m1 <= 1.12);
  assert.ok(m5 >= 1.48 && m5 <= 1.56);
  assert.ok(m10 >= 2.25 && m10 <= 2.4);
});

test('generateCrashPoint returns valid bounded multipliers', () => {
  assert.equal(generateCrashPoint(() => 0.01), 1.0);
  const mid = generateCrashPoint(() => 0.5);
  assert.ok(mid >= 1.5 && mid <= 3.0);
  const high = generateCrashPoint(() => 0.9999);
  assert.ok(high <= 100);
});

test('calculateCashout computes exact payouts and handles invalid input', () => {
  assert.equal(calculateCashout(5, 2.5), 12.5);
  assert.equal(calculateCashout(100, 1.53), 153);
  assert.equal(calculateCashout(0, 2.0), 0);
  assert.equal(calculateCashout(50, 0.5), 0);
});

test('simulated bets cash out once target multiplier is reached', () => {
  const bets = generateSimulatedBets(12, () => 0.45);
  assert.equal(bets.length, 12);
  const sample = [
    {
      id: 't1',
      player: 'a***1',
      avatarColor: '#ef4444',
      bet: 100,
      targetCashout: 1.5,
      cashedOutAt: null,
      win: null,
    },
    {
      id: 't2',
      player: 'b***2',
      avatarColor: '#3b82f6',
      bet: 50,
      targetCashout: 3.0,
      cashedOutAt: null,
      win: null,
    },
  ];
  const after = resolveSimulatedCashouts(sample, 1.8);
  assert.equal(after[0].cashedOutAt, 1.5);
  assert.equal(after[0].win, 150);
  assert.equal(after[1].cashedOutAt, null);
  assert.equal(after[1].win, null);
});

test('computeFlightCoords climbs behind 1.24x, rises above 1.65x, swoops through cruise wave, and exits right on fly-off', () => {
  const takeoff = computeFlightCoords(1.02, 200, 0);
  const at124 = computeFlightCoords(1.24, 2580, 0);
  const peak1 = computeFlightCoords(1.65, 6000, 0);
  const trough = computeFlightCoords(2.68, 11800, 0);
  const peak2 = computeFlightCoords(4.35, 17600, 0);
  const flew = computeFlightCoords(3.5, 14500, 1);

  assert.ok(at124.tipX > 140 && at124.tipX < 220);
  assert.ok(at124.tipY > 95 && at124.tipY < 160);
  assert.ok(peak1.tipX > takeoff.tipX + 240);
  assert.ok(peak1.tipY <= 64);
  assert.ok(trough.tipY > peak1.tipY + 60);
  assert.ok(peak2.tipY < trough.tipY - 60);
  assert.ok(flew.tipX > 520);
});

test('countJoinedDuringWait ramps smoothly from 19 up to target count', () => {
  assert.equal(countJoinedDuringWait(182, 0), 19);
  const mid = countJoinedDuringWait(182, 50);
  assert.ok(mid > 19 && mid < 182);
  assert.equal(countJoinedDuringWait(182, 100), 182);
});

test('resolveAviatorIntroStep progresses through zplay-loading, dark-handoff, spribe-splash, connecting, and live', () => {
  const s0 = resolveAviatorIntroStep(0);
  assert.equal(s0.phase, 'zplay-loading');
  assert.equal(s0.footerVisible, false);

  const s1 = resolveAviatorIntroStep(1200);
  assert.equal(s1.phase, 'dark-handoff');
  assert.equal(s1.headerVisible, false);

  const s2 = resolveAviatorIntroStep(2000);
  assert.equal(s2.phase, 'spribe-splash');
  assert.equal(s2.footerVisible, true);
  assert.equal(s2.headerVisible, false);

  const s3 = resolveAviatorIntroStep(3200);
  assert.equal(s3.phase, 'spribe-splash');
  assert.equal(s3.headerVisible, true);
  assert.equal(s3.moreGamesExpanded, false);

  const s4 = resolveAviatorIntroStep(4100);
  assert.equal(s4.phase, 'spribe-splash');
  assert.equal(s4.moreGamesExpanded, true);
  assert.equal(s4.showRightActions, true);

  const s5 = resolveAviatorIntroStep(6000);
  assert.equal(s5.phase, 'connecting');
  assert.equal(s5.moreGamesExpanded, true);
  assert.equal(s5.showWordmark, false);

  const s6 = resolveAviatorIntroStep(6600);
  assert.equal(s6.phase, 'connecting');
  assert.equal(s6.moreGamesExpanded, false);
  assert.equal(s6.showWordmark, true);

  const s7 = resolveAviatorIntroStep(AVIATOR_INTRO_TOTAL_MS);
  assert.equal(s7.phase, 'live');
  assert.equal(s7.showWordmark, true);
  assert.equal(s7.moreGamesExpanded, false);
});
