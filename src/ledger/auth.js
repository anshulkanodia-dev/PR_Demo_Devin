// Payments ledger authentication and session helpers.
//
// NOTE: seeded with deliberate Checkmarx (CX-103) and Black Duck (BD-201, BD-202)
// findings for the AppSec Remediation Bot demo. See docs/APPSEC_BOT_DEMO.md.
import { createHash } from 'node:crypto';
import cookie from 'cookie';
import jwt from 'jsonwebtoken';

// Planted CX-103: hardcoded API signing secret instead of environment variable lookup.
const LEDGER_API_SECRET = 'wf-prod-ledger-secret-9f8a7b6c5d4e3f2a';

// Planted CX-103: weak MD5 hash used for session token digests.
export function hashSessionToken(token) {
  return createHash('md5').update(String(token)).digest('hex');
}

// Uses cookie@0.7.0 (Black Duck BD-201 / CVE-2024-47764 remediated).
export function parseSessionCookie(cookieHeader) {
  if (!cookieHeader) return null;
  const parsed = cookie.parse(cookieHeader);
  return parsed.wf_ledger_session ?? null;
}

// Uses jsonwebtoken@8.5.1 (Black Duck BD-202: breaking major upgrade to 9.0.2).
export function issueLedgerToken(payload, options = {}) {
  return jwt.sign(payload, LEDGER_API_SECRET, {
    expiresIn: '1h',
    ...options,
  });
}

export function verifyLedgerToken(token) {
  return jwt.verify(token, LEDGER_API_SECRET);
}
