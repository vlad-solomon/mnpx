import { createRemoteJWKSet, jwtVerify } from "jose";
import type { MiddlewareHandler } from "hono";

const jwksByTeam = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

/**
 * Requires a valid Cloudflare Access token. Access itself guards /admin and
 * /api/admin at the edge; verifying the token here means the API stays closed
 * even if the Access app is misconfigured or removed.
 *
 * Local development (localhost) skips the check, since Access can't sit in
 * front of it. Deployed, the API is closed unless ACCESS_* are set.
 */
export const requireAccess: MiddlewareHandler<{ Bindings: Env }> = async (c, next) => {
    const { hostname } = new URL(c.req.url);
    if (hostname === "localhost" || hostname === "127.0.0.1") return next();

    const team = c.env.ACCESS_TEAM_DOMAIN;
    const aud = c.env.ACCESS_AUD;
    if (!team || !aud) return c.json({ error: "Admin is not configured" }, 503);

    const token = c.req.header("Cf-Access-Jwt-Assertion");
    if (!token) return c.json({ error: "Unauthorized" }, 401);

    let jwks = jwksByTeam.get(team);
    if (!jwks) {
        jwks = createRemoteJWKSet(new URL(`https://${team}/cdn-cgi/access/certs`));
        jwksByTeam.set(team, jwks);
    }

    try {
        await jwtVerify(token, jwks, { issuer: `https://${team}`, audience: aud });
    } catch {
        return c.json({ error: "Unauthorized" }, 401);
    }
    return next();
};
