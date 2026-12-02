/** Match local caches to a token already held in SecureStore. This does not
 * verify a JWT signature or authorize API access; the server remains authoritative. */
export function localTokenOwner(token: string | null, requireUnexpired = false): string | null {
  try {
    if (!token) return null;
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const claims = JSON.parse(atob(part.padEnd(Math.ceil(part.length / 4) * 4, '=')));
    if (requireUnexpired && (!Number.isFinite(claims.exp) || claims.exp * 1000 <= Date.now())) return null;
    const owner = claims.sub ?? claims.user_id;
    return typeof owner === 'string' && owner ? owner : null;
  } catch { return null; }
}
