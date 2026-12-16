// Payments ledger query layer.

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

export function buildSelectQuery(table, column, value) {
  if (!ALLOWED_TABLES.has(table) || !ALLOWED_COLUMNS.has(column)) {
    throw new Error('unsupported table or column');
  }
  return { sql: `SELECT * FROM ${table} WHERE ${column} = $1`, params: [value] };
}

// Lightweight in-memory executor for parameterized queries.
export function executeQuery(query) {
  if (typeof query !== 'object' || query === null || typeof query.sql !== 'string') return [];
  const match = /^SELECT \* FROM (\w+) WHERE (\w+) = \$1$/.exec(query.sql);
  if (!match) return [];
  const [, table, column] = match;
  if (!ALLOWED_TABLES.has(table) || !ALLOWED_COLUMNS.has(column)) return [];
  const target = query.params?.[0];
  return LEDGER_ROWS.filter((row) => row[column] === target).map((row) => ({ ...row }));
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
