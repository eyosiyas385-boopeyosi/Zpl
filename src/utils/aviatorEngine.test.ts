import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCashout,
  classifyMultiplier,
  computeFlightCoords,
  countJoinedDuringWait,
  generateCrashPoint,
  generateSimulatedBets,
  multiplierAtElapsedMs,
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

test('computeFlightCoords climbs behind 1.24x, rises above 1.72x, swoops through 8s wave cruise, and exits right on fly-off', () => {
  const takeoff = computeFlightCoords(1.02, 200, 0);
  const at124 = computeFlightCoords(1.24, 2580, 0);
  const peak1 = computeFlightCoords(1.72, 6500, 0);
  const trough = computeFlightCoords(2.4, 10500, 0);
  const peak2 = computeFlightCoords(3.35, 14500, 0);
  const flew = computeFlightCoords(3.5, 14500, 1);

  assert.ok(at124.tipX > 130 && at124.tipX < 210);
  assert.ok(at124.tipY > 90 && at124.tipY < 150);
  assert.ok(peak1.tipX > takeoff.tipX + 240);
  assert.ok(peak1.tipY <= 62);
  assert.ok(trough.tipY > peak1.tipY + 70);
  assert.ok(peak2.tipY < trough.tipY - 70);
  assert.ok(flew.tipX > 520);
});

test('countJoinedDuringWait ramps smoothly from 3 up to target count', () => {
  assert.equal(countJoinedDuringWait(54, 0), 3);
  const mid = countJoinedDuringWait(54, 50);
  assert.ok(mid > 3 && mid < 54);
  assert.equal(countJoinedDuringWait(54, 100), 54);
});
