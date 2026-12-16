// Clean helper utilities for the payments ledger service.

const ACCOUNT_ID_PATTERN = /^ACC-[0-9]{4,8}$/;

export function isValidAccountId(accountId) {
  return typeof accountId === 'string' && ACCOUNT_ID_PATTERN.test(accountId);
}

export function formatCurrency(amountCents, currency = 'USD') {
  if (!Number.isInteger(amountCents)) {
    throw new TypeError('amountCents must be an integer');
  }
  const dollars = (amountCents / 100).toFixed(2);
  return `${currency} ${dollars}`;
}
