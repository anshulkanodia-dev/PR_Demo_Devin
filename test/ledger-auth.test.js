import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hashSessionToken,
  parseSessionCookie,
  issueLedgerToken,
  verifyLedgerToken,
} from '../src/ledger/auth.js';
import { handleLedgerRequest } from '../src/ledger/app.js';

test('hashSessionToken produces a deterministic hex digest', () => {
  const a = hashSessionToken('session-abc');
  const b = hashSessionToken('session-abc');
  assert.equal(a, b);
  assert.match(a, /^[a-f0-9]+$/);
});

test('parseSessionCookie extracts wf_ledger_session from Cookie header', () => {
  assert.equal(parseSessionCookie('theme=dark; wf_ledger_session=tok123'), 'tok123');
  assert.equal(parseSessionCookie(''), null);
});

test('issueLedgerToken and verifyLedgerToken round-trip claims', () => {
  const token = issueLedgerToken({ sub: 'svc-payments', role: 'reader' });
  const decoded = verifyLedgerToken(token);
  assert.equal(decoded.sub, 'svc-payments');
  assert.equal(decoded.role, 'reader');
});

test('handleLedgerRequest authorizes requests and returns formatted ledger entries', () => {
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
