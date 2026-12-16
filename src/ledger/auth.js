// Payments ledger authentication and session helpers.
//
// NOTE: seeded with deliberate Black Duck findings (BD-201, BD-202)
// for the AppSec Remediation Bot demo. See docs/APPSEC_BOT_DEMO.md.
import { createHash } from 'node:crypto';
import cookie from 'cookie';
import jwt from 'jsonwebtoken';

function getLedgerApiSecret() {
  const secret = process.env.LEDGER_API_SECRET;
  if (!secret) {
    throw new Error('LEDGER_API_SECRET must be set');
  }
  return secret;
}

export function hashSessionToken(token) {
  return createHash('sha256').update(String(token)).digest('hex');
}

// Uses cookie@0.7.0 (Black Duck BD-201 / CVE-2024-47764 remediated).
export function parseSessionCookie(cookieHeader) {
  if (!cookieHeader) return null;
  const parsed = cookie.parse(cookieHeader);
  return parsed.wf_ledger_session ?? null;
}

// Uses jsonwebtoken@8.5.1 (Black Duck BD-202: breaking major upgrade to 9.0.2).
export function issueLedgerToken(payload, options = {}) {
  return jwt.sign(payload, getLedgerApiSecret(), {
    expiresIn: '1h',
    ...options,
  });
}

export function verifyLedgerToken(token) {
  return jwt.verify(token, getLedgerApiSecret());
}
