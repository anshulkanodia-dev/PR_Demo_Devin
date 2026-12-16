import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSelectQuery,
  executeQuery,
  getAccountTransactions,
  findLedgerEntriesByReference,
} from '../src/ledger/db.js';
import { formatCurrency, isValidAccountId } from '../src/ledger/utils.js';

test('buildSelectQuery binds SQL metacharacters as data without changing the SQL', () => {
  const value = 'O\'Reilly; $1';
  for (const column of ['account_id', 'reference']) {
    assert.deepEqual(buildSelectQuery('transactions', column, value), {
      sql: `SELECT * FROM transactions WHERE ${column} = $1`,
      params: [value],
    });
  }
});

test('buildSelectQuery rejects unsupported identifiers', () => {
  assert.throws(() => buildSelectQuery('accounts', 'account_id', 'ACC-1001'), /unsupported table or column/);
  assert.throws(() => buildSelectQuery('transactions', 'id', 'TXN-9001'), /unsupported table or column/);
});

test('executeQuery declines raw SQL strings', () => {
  assert.deepEqual(executeQuery('SELECT * FROM transactions WHERE account_id = \'ACC-1001\''), []);
});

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

test('getAccountTransactions treats SQL metacharacters in account IDs literally', () => {
  assert.deepEqual(getAccountTransactions('ACC-1001\'; $1'), []);
});

test('findLedgerEntriesByReference locates a matching transaction', () => {
  const rows = findLedgerEntriesByReference('REF-2026-003');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].account_id, 'ACC-1002');
});

test('findLedgerEntriesByReference treats SQL metacharacters in references literally', () => {
  assert.deepEqual(findLedgerEntriesByReference('REF-2026-003\'; $1'), []);
});

test('utils validate account ids and format currency', () => {
  assert.equal(isValidAccountId('ACC-1001'), true);
  assert.equal(isValidAccountId('INVALID'), false);
  assert.equal(formatCurrency(125000), 'USD 1250.00');
});
