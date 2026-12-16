import test from 'node:test';
import assert from 'node:assert/strict';
import { getAccountTransactions, findLedgerEntriesByReference } from '../src/ledger/db.js';
import { formatCurrency, isValidAccountId } from '../src/ledger/utils.js';

test('getAccountTransactions returns entries for a known account', () => {
  const rows = getAccountTransactions('ACC-1001');
  assert.equal(rows.length, 2);
  assert.deepEqual(
    rows.map((r) => r.id),
    ['TXN-9001', 'TXN-9002'],
  );
});

test('getAccountTransactions returns an empty list for an unknown account', () => {
  assert.deepEqual(getAccountTransactions('ACC-9999'), []);
});

test('findLedgerEntriesByReference locates a matching transaction', () => {
  const rows = findLedgerEntriesByReference('REF-2026-003');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].account_id, 'ACC-1002');
});

test('utils validate account ids and format currency', () => {
  assert.equal(isValidAccountId('ACC-1001'), true);
  assert.equal(isValidAccountId('INVALID'), false);
  assert.equal(formatCurrency(125000), 'USD 1250.00');
});
