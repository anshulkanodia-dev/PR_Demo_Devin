// Minimal payments ledger API dispatcher tying auth, db and utils together.
import { parseSessionCookie, verifyLedgerToken } from './auth.js';
import { getAccountTransactions, findLedgerEntriesByReference } from './db.js';
import { formatCurrency, isValidAccountId } from './utils.js';

export function handleLedgerRequest({ method, path, headers = {} }) {
  if (method !== 'GET') {
    return { status: 405, body: { error: 'method not allowed' } };
  }

  const token = parseSessionCookie(headers.cookie);
  if (!token) {
    return { status: 401, body: { error: 'missing session cookie' } };
  }

  try {
    verifyLedgerToken(token);
  } catch {
    return { status: 401, body: { error: 'invalid session token' } };
  }

  const accountMatch = /^\/ledger\/accounts\/([^/]+)\/transactions$/.exec(path);
  if (accountMatch) {
    const accountId = decodeURIComponent(accountMatch[1]);
    if (!isValidAccountId(accountId)) {
      return { status: 400, body: { error: 'invalid account id' } };
    }
    const rows = getAccountTransactions(accountId).map((row) => ({
      ...row,
      formatted_amount: formatCurrency(row.amount_cents, row.currency),
    }));
    return { status: 200, body: { accountId, transactions: rows } };
  }

  const refMatch = /^\/ledger\/references\/([^/]+)$/.exec(path);
  if (refMatch) {
    const reference = decodeURIComponent(refMatch[1]);
    const rows = findLedgerEntriesByReference(reference).map((row) => ({
      ...row,
      formatted_amount: formatCurrency(row.amount_cents, row.currency),
    }));
    return { status: 200, body: { reference, transactions: rows } };
  }

  return { status: 404, body: { error: 'not found' } };
}
