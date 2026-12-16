import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import {
  hashSessionToken,
  parseSessionCookie,
  issueLedgerToken,
  verifyLedgerToken,
} from '../src/ledger/auth.js';
import { handleLedgerRequest } from '../src/ledger/app.js';

function configureLedgerSecret(t) {
  const previousSecret = process.env.LEDGER_API_SECRET;
  t.after(() => {
    if (previousSecret === undefined) {
      delete process.env.LEDGER_API_SECRET;
    } else {
      process.env.LEDGER_API_SECRET = previousSecret;
    }
  });
  process.env.LEDGER_API_SECRET = randomBytes(32).toString('hex');
}

test('hashSessionToken produces a deterministic hex digest', () => {
  const a = hashSessionToken('session-abc');
  const b = hashSessionToken('session-abc');
  assert.equal(a, b);
  assert.match(a, /^[a-f0-9]+$/);
  assert.equal(a, 'df98a8544084cba1bfbcf00faea193bf73d10ae13eada8c8bacf2c7f1e1d92f4');
});

test('parseSessionCookie extracts wf_ledger_session from Cookie header', () => {
  assert.equal(parseSessionCookie('theme=dark; wf_ledger_session=tok123'), 'tok123');
  assert.equal(parseSessionCookie(''), null);
});

test('issueLedgerToken and verifyLedgerToken round-trip claims', (t) => {
  configureLedgerSecret(t);
  const token = issueLedgerToken({ sub: 'svc-payments', role: 'reader' });
  const decoded = verifyLedgerToken(token);
  assert.equal(decoded.sub, 'svc-payments');
  assert.equal(decoded.role, 'reader');
});

test('verifyLedgerToken rejects a token signed with a different secret', (t) => {
  configureLedgerSecret(t);
  const token = issueLedgerToken({ sub: 'svc-payments' });
  process.env.LEDGER_API_SECRET = randomBytes(32).toString('hex');
  assert.throws(() => verifyLedgerToken(token), /invalid signature/);
});

test('ledger token operations reject missing or empty signing configuration', (t) => {
  configureLedgerSecret(t);
  const token = issueLedgerToken({ sub: 'svc-payments' });
  const error = { message: 'LEDGER_API_SECRET must be set' };

  delete process.env.LEDGER_API_SECRET;
  assert.throws(() => issueLedgerToken({ sub: 'svc-payments' }), error);
  assert.throws(() => verifyLedgerToken(token), error);

  process.env.LEDGER_API_SECRET = '';
  assert.throws(() => issueLedgerToken({ sub: 'svc-payments' }), error);
  assert.throws(() => verifyLedgerToken(token), error);
  const res = handleLedgerRequest({
    method: 'GET',
    path: '/ledger/accounts/ACC-1001/transactions',
    headers: { cookie: `wf_ledger_session=${token}` },
  });
  assert.equal(res.status, 401);
});

test('handleLedgerRequest authorizes requests and returns formatted ledger entries', (t) => {
  configureLedgerSecret(t);
  const token = issueLedgerToken({ sub: 'svc-payments' });
  const res = handleLedgerRequest({
    method: 'GET',
    path: '/ledger/accounts/ACC-1001/transactions',
    headers: { cookie: `wf_ledger_session=${token}` },
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.transactions.length, 2);
  assert.equal(res.body.transactions[0].formatted_amount, 'USD 1250.00');
});
