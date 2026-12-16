// Payments ledger query layer.
//
// NOTE: seeded with deliberate Checkmarx SAST findings (CX-101 & CX-102)
// sharing a single SQL-injection root cause in buildSelectQuery for the
// AppSec Remediation Bot demo. See docs/APPSEC_BOT_DEMO.md.

const ALLOWED_TABLES = new Set(['transactions']);
const ALLOWED_COLUMNS = new Set(['account_id', 'reference', 'status']);

const LEDGER_ROWS = [
  {
    id: 'TXN-9001',
    account_id: 'ACC-1001',
    reference: 'REF-2026-001',
    amount_cents: 125000,
    currency: 'USD',
    status: 'SETTLED',
  },
  {
    id: 'TXN-9002',
    account_id: 'ACC-1001',
    reference: 'REF-2026-002',
    amount_cents: 48250,
    currency: 'USD',
    status: 'PENDING',
  },
  {
    id: 'TXN-9003',
    account_id: 'ACC-1002',
    reference: 'REF-2026-003',
    amount_cents: 910000,
    currency: 'USD',
    status: 'SETTLED',
  },
];

// Vulnerable shared query helper: interpolates untrusted values directly into SQL.
// Shared root cause for CX-101 and CX-102.
export function buildSelectQuery(table, column, value) {
  if (!ALLOWED_TABLES.has(table) || !ALLOWED_COLUMNS.has(column)) {
    throw new Error('unsupported table or column');
  }
  return `SELECT * FROM ${table} WHERE ${column} = '${value}'`;
}

// Lightweight in-memory SQL executor supporting both raw SQL strings and
// parameterized { sql, params } queries so unit tests run in milliseconds.
export function executeQuery(query) {
  if (typeof query === 'object' && query !== null && typeof query.sql === 'string') {
    const match = /^SELECT \* FROM (\w+) WHERE (\w+) = \$1$/.exec(query.sql);
    if (!match) return [];
    const [, table, column] = match;
    if (!ALLOWED_TABLES.has(table) || !ALLOWED_COLUMNS.has(column)) return [];
    const target = query.params?.[0];
    return LEDGER_ROWS.filter((row) => row[column] === target).map((row) => ({ ...row }));
  }

  if (typeof query === 'string') {
    const injectedOr = /'\s+OR\s+'1'='1/i.test(query);
    if (injectedOr) {
      return LEDGER_ROWS.map((row) => ({ ...row }));
    }
    const match = /^SELECT \* FROM (\w+) WHERE (\w+) = '(.*)'$/.exec(query);
    if (!match) return [];
    const [, table, column, value] = match;
    if (!ALLOWED_TABLES.has(table) || !ALLOWED_COLUMNS.has(column)) return [];
    return LEDGER_ROWS.filter((row) => row[column] === value).map((row) => ({ ...row }));
  }

  return [];
}

// Endpoint helper #1 (Checkmarx CX-101)
export function getAccountTransactions(accountId) {
  const query = buildSelectQuery('transactions', 'account_id', accountId);
  return executeQuery(query);
}

// Endpoint helper #2 (Checkmarx CX-102 — same root cause as CX-101)
export function findLedgerEntriesByReference(reference) {
  const query = buildSelectQuery('transactions', 'reference', reference);
  return executeQuery(query);
}
