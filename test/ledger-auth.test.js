import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import {
  hashSessionToken,
  parseSessionCookie,
  issueLedgerToken,
  verifyLedgerToken,
} from '../src/ledger/auth.js';
import { handleLedgerRequest } from '../src/ledger/app.js';

function setTestLedgerSecret(t) {
  const originalSecret = process.env.LEDGER_API_SECRET;
  const secret = randomBytes(32).toString('hex');
  process.env.LEDGER_API_SECRET = secret;
  t.after(() => {
    if (originalSecret === undefined) {
      delete process.env.LEDGER_API_SECRET;
    } else {
      process.env.LEDGER_API_SECRET = originalSecret;
    }
  });
  return secret;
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
  const secret = setTestLedgerSecret(t);
  const token = issueLedgerToken({ sub: 'svc-payments', role: 'reader' });
  const decoded = verifyLedgerToken(token);
  assert.equal(decoded.sub, 'svc-payments');
  assert.equal(decoded.role, 'reader');
  assert.equal(jwt.verify(token, secret).sub, 'svc-payments');
  assert.equal(verifyLedgerToken(jwt.sign({ sub: 'svc-payments' }, secret)).sub, 'svc-payments');
});

test('ledger token operations fail closed when LEDGER_API_SECRET is unset or empty', (t) => {
  setTestLedgerSecret(t);
  const token = issueLedgerToken({ sub: 'svc-payments' });

  delete process.env.LEDGER_API_SECRET;
  assert.throws(() => issueLedgerToken({ sub: 'svc-payments' }), /LEDGER_API_SECRET must be set/);
  assert.throws(() => verifyLedgerToken(token), /LEDGER_API_SECRET must be set/);
  assert.equal(handleLedgerRequest({
    method: 'GET',
    path: '/ledger/accounts/ACC-1001/transactions',
    headers: { cookie: `wf_ledger_session=${token}` },
  }).status, 401);

  process.env.LEDGER_API_SECRET = '';
  assert.throws(() => issueLedgerToken({ sub: 'svc-payments' }), /LEDGER_API_SECRET must be set/);
  assert.throws(() => verifyLedgerToken(token), /LEDGER_API_SECRET must be set/);
});

test('handleLedgerRequest authorizes requests and returns formatted ledger entries', (t) => {
  setTestLedgerSecret(t);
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
