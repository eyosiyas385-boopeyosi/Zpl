import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import {
  hashPassword,
  verifyPassword,
  verifyWebhookSignature,
  isValidEmail,
  isValidUsername,
  parsePositiveMoney,
  sanitizeText,
} from './security.ts';
import { computeProvablyFairCrash } from './aviatorServer.ts';

test('scrypt password hashing verifies correct password and rejects wrong password', async () => {
  const hash = await hashPassword('StrongPass!2026');
  assert.ok(hash.startsWith('scrypt$'));
  assert.equal(await verifyPassword('StrongPass!2026', hash), true);
  assert.equal(await verifyPassword('wrong-password', hash), false);
});

test('HMAC-SHA256 webhook signature verification accepts authentic signature and rejects tampering', () => {
  const secret = 'test-webhook-secret-key';
  const payload = JSON.stringify({ referenceId: 'DEP-1234', status: 'successful', amount: 500 });
  const validSig = crypto.createHmac('sha256', secret).update(payload).digest('hex');

  assert.equal(verifyWebhookSignature(payload, validSig, secret), true);
  assert.equal(verifyWebhookSignature(payload, `sha256=${validSig}`, secret), true);
  assert.equal(verifyWebhookSignature(payload, 'deadbeef', secret), false);
  assert.equal(verifyWebhookSignature(`${payload} `, validSig, secret), false);
});

test('input validation helpers block malformed emails, usernames, negative money, and control chars', () => {
  assert.equal(isValidEmail('player@example.com'), true);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(isValidUsername('zplay_user1'), true);
  assert.equal(isValidUsername('bad user!'), false);
  assert.equal(parsePositiveMoney(125.55), 125.55);
  assert.equal(parsePositiveMoney(-10), null);
  assert.equal(parsePositiveMoney('NaN'), null);
  assert.equal(sanitizeText('  hello\x00world  ', 50), 'hello world');
});

test('provably fair crash multiplier is deterministic for given seeds and nonce', () => {
  const a = computeProvablyFairCrash('server-seed-abc', 'client-seed-xyz', 7);
  const b = computeProvablyFairCrash('server-seed-abc', 'client-seed-xyz', 7);
  const c = computeProvablyFairCrash('server-seed-abc', 'client-seed-xyz', 8);
  assert.equal(a, b);
  assert.ok(a >= 1.0);
  assert.ok(c >= 1.0);
});
