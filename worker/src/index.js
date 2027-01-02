// yutaev-telemetry Cloudflare Worker (Hardened Free Tier + D1)
// Records Real IP (CF-Connecting-IP), Geo/ASN, Path, Referrer, User-Agent,
// detects flood/DDoS bursts, protects admin API with brute-force lockout, and validates IPs.

const FLOOD_THRESHOLD = 25; // hits per minute from one IP
const MAX_BLOCKED_LOGS_PER_MIN = 5;
const MAX_FLOOD_LOGS_PER_MIN = 30;
const AUTH_MAX_FAILS = 5;
const AUTH_LOCK_MS = 15 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowed = String(env.ALLOWED_ORIGINS || 'https://yut3ev.github.io,http://localhost:3000,http://127.0.0.1:3000')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const allowOrigin = allowed.includes(origin) ? origin : allowed[0];
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}

function json(data, status, request, env, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'none'",
      ...corsHeaders(request, env),
      ...extraHeaders,
    },
  });
}

async function sha256(str) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(str)));
  return new Uint8Array(buf);
}

async function isAuthorized(request, env) {
  const expected = env.ADMIN_KEY;
  if (!expected) return false;
  const auth = request.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ')) return false;
  const provided = auth.slice(7).trim();
  if (!provided) return false;
  const a = await sha256(provided);
  const b = await sha256(expected);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

function sanitizeStr(v, max) {
  return String(v ?? '').trim().slice(0, max);
}

function isValidIp(ip) {
  const s = String(ip || '').trim();
  const ipv4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
  const ipv6 = /^[0-9a-fA-F:]{2,45}$/;
  return ipv4.test(s) || (s.includes(':') && ipv6.test(s));
}

function clientIp(request) {
  return request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() || 'unknown';
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    if (pathname === '/health' && request.method === 'GET') {
      return json({ ok: true, service: 'yutaev-telemetry' }, 200, request, env);
    }

    // ---- Public post view counts (no PII)
    if (pathname === '/api/views' && request.method === 'GET') {
      const rows = await env.DB.prepare(`
        SELECT RTRIM(path, '/') AS p, COUNT(*) AS views
        FROM visits
        WHERE blocked = 0 AND (path LIKE '/writeups/%' OR path LIKE '/projects/%')
        GROUP BY p
      `).all();
      const views = {};
      for (const r of (rows.results || [])) {
        if (r.p) views[r.p] = r.views || 0;
      }
      return json({ ok: true, views }, 200, request, env, { 'Cache-Control': 'public, max-age=60' });
    }

    // ---- Public post reactions (like / heart / fire / ghost, deduped per IP)
    if (pathname === '/api/reactions' && request.method === 'GET') {
      const ip = clientIp(request);
      const rawP = sanitizeStr(url.searchParams.get('path') || '/', 200) || '/';
      const path = rawP.length > 1 ? rawP.replace(/\/+$/, '') || '/' : '/';
      const [rows, mineRows] = await Promise.all([
        env.DB.prepare('SELECT kind, COUNT(*) AS n FROM reactions WHERE path = ? GROUP BY kind').bind(path).all(),
        env.DB.prepare('SELECT kind FROM reactions WHERE path = ? AND ip = ?').bind(path, ip).all(),
      ]);
      const counts = { like: 0, heart: 0, fire: 0, ghost: 0 };
      for (const r of (rows.results || [])) if (r.kind in counts) counts[r.kind] = r.n || 0;
      const mine = (mineRows.results || []).map((r) => r.kind);
      return json({ ok: true, counts, mine }, 200, request, env);
    }

    if (pathname === '/api/reactions' && request.method === 'POST') {
      const now = Date.now();
      const ip = clientIp(request);
      const blockedRow = await env.DB.prepare('SELECT ip FROM blocked_ips WHERE ip = ?').bind(ip).first();
      if (blockedRow) return json({ ok: false, blocked: true }, 403, request, env);

      let body = {};
      try { body = await request.json(); } catch { body = {}; }
      const rawP = sanitizeStr(body.path || '', 200);
      const path = rawP.length > 1 ? rawP.replace(/\/+$/, '') : rawP;
      const kind = sanitizeStr(body.kind || '', 16);
      if (!/^\/(writeups|projects)\/.+/.test(path) || !['like', 'heart', 'fire', 'ghost'].includes(kind)) {
        return json({ ok: false, error: 'Invalid path or reaction' }, 400, request, env);
      }

      const existing = await env.DB.prepare(
        'SELECT 1 AS ok FROM reactions WHERE path = ? AND ip = ? AND kind = ?'
      ).bind(path, ip, kind).first();
      let active = false;
      if (existing) {
        await env.DB.prepare('DELETE FROM reactions WHERE path = ? AND ip = ? AND kind = ?').bind(path, ip, kind).run();
      } else {
        await env.DB.prepare('INSERT OR IGNORE INTO reactions (path, ip, kind, ts) VALUES (?, ?, ?, ?)').bind(path, ip, kind, now).run();
        active = true;
      }
      const [rows, mineRows] = await Promise.all([
        env.DB.prepare('SELECT kind, COUNT(*) AS n FROM reactions WHERE path = ? GROUP BY kind').bind(path).all(),
        env.DB.prepare('SELECT kind FROM reactions WHERE path = ? AND ip = ?').bind(path, ip).all(),
      ]);
      const counts = { like: 0, heart: 0, fire: 0, ghost: 0 };
      for (const r of (rows.results || [])) if (r.kind in counts) counts[r.kind] = r.n || 0;
      const mine = (mineRows.results || []).map((r) => r.kind);
      return json({ ok: true, active, counts, mine }, 200, request, env);
    }

    // ---- Public visit logger
    if (pathname === '/api/hit' && request.method === 'POST') {
      const now = Date.now();
      const ip = clientIp(request);
      const cf = request.cf || {};
      const country = sanitizeStr(cf.country || 'XX', 8);
      const city = sanitizeStr(cf.city || '', 80);
      const asn = sanitizeStr(cf.asn || '', 24);
      const org = sanitizeStr(cf.asOrganization || '', 120);
      const ua = sanitizeStr(request.headers.get('User-Agent') || '', 300);

      let body = {};
      try { body = await request.json(); } catch { body = {}; }
      const rawPath = sanitizeStr(body.path || '/', 200) || '/';
      const path = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') || '/' : '/';
      const referrer = sanitizeStr(body.referrer || '', 300);

      const blockedRow = await env.DB.prepare('SELECT ip FROM blocked_ips WHERE ip = ?').bind(ip).first();
      if (blockedRow) {
        const bCount = await env.DB.prepare(
          'SELECT COUNT(*) AS n FROM visits WHERE ip = ? AND blocked = 1 AND ts > ?'
        ).bind(ip, now - 60000).first();
        if ((bCount?.n || 0) < MAX_BLOCKED_LOGS_PER_MIN) {
          await env.DB.prepare(
            'INSERT INTO visits (ts, ip, country, city, asn, org, path, referrer, ua, suspicious, blocked) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1)'
          ).bind(now, ip, country, city, asn, org, path, referrer, ua).run();
        }
        return json({ ok: false, blocked: true }, 403, request, env);
      }

      const rateRow = await env.DB.prepare(
        'SELECT COUNT(*) AS n FROM visits WHERE ip = ? AND ts > ?'
      ).bind(ip, now - 60000).first();
      const hitsLastMin = rateRow?.n || 0;
      const suspicious = hitsLastMin >= FLOOD_THRESHOLD ? 1 : 0;

      if (hitsLastMin < MAX_FLOOD_LOGS_PER_MIN) {
        await env.DB.prepare(
          'INSERT INTO visits (ts, ip, country, city, asn, org, path, referrer, ua, suspicious, blocked) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)'
        ).bind(now, ip, country, city, asn, org, path, referrer, ua, suspicious).run();
      }

      if (suspicious) {
        return json({ ok: false, rateLimited: true }, 429, request, env);
      }
      return json({ ok: true }, 200, request, env);
    }

    // ---- Admin endpoints (with brute-force lockout)
    if (pathname.startsWith('/api/')) {
      const now = Date.now();
      const ip = clientIp(request);

      const failRow = await env.DB.prepare(
        'SELECT COUNT(*) AS n FROM auth_failures WHERE ip = ? AND ts > ?'
      ).bind(ip, now - AUTH_LOCK_MS).first();
      if ((failRow?.n || 0) >= AUTH_MAX_FAILS) {
        return json(
          { ok: false, error: 'Too many failed auth attempts. Locked for 15 minutes.' },
          429,
          request,
          env,
          { 'Retry-After': '900' }
        );
      }

      if (!(await isAuthorized(request, env))) {
        await env.DB.prepare('INSERT INTO auth_failures (ip, ts) VALUES (?, ?)').bind(ip, now).run();
        return json({ ok: false, error: 'Unauthorized' }, 401, request, env);
      }
      if ((failRow?.n || 0) > 0) {
        await env.DB.prepare('DELETE FROM auth_failures WHERE ip = ?').bind(ip).run();
      }

      if (pathname === '/api/stats' && request.method === 'GET') {
        const t1m = now - 60 * 1000;
        const t24 = now - DAY_MS;
        const t7 = now - 7 * DAY_MS;
        const t30 = now - 30 * DAY_MS;

        const [
          totalVisits, visits24h, visits7d, visits30d, uniqueIps24h, uniqueIpsTotal, suspicious24h, blockedCount,
          topPages, topCountries, rawReferrers, topIps, alerts, recent, blocked, topReactions,
        ] = await Promise.all([
          env.DB.prepare('SELECT COUNT(*) AS n FROM visits').first(),
          env.DB.prepare('SELECT COUNT(*) AS n FROM visits WHERE ts > ?').bind(t24).first(),
          env.DB.prepare('SELECT COUNT(*) AS n FROM visits WHERE ts > ?').bind(t7).first(),
          env.DB.prepare('SELECT COUNT(*) AS n FROM visits WHERE ts > ?').bind(t30).first(),
          env.DB.prepare('SELECT COUNT(DISTINCT ip) AS n FROM visits WHERE ts > ?').bind(t24).first(),
          env.DB.prepare('SELECT COUNT(DISTINCT ip) AS n FROM visits').first(),
          env.DB.prepare('SELECT COUNT(*) AS n FROM visits WHERE suspicious = 1 AND ts > ?').bind(t24).first(),
          env.DB.prepare('SELECT COUNT(*) AS n FROM blocked_ips').first(),
          env.DB.prepare('SELECT path, COUNT(*) AS hits FROM visits WHERE ts > ? GROUP BY path ORDER BY hits DESC LIMIT 12').bind(t7).all(),
          env.DB.prepare('SELECT country, COUNT(*) AS hits FROM visits WHERE ts > ? GROUP BY country ORDER BY hits DESC LIMIT 12').bind(t7).all(),
          env.DB.prepare('SELECT referrer, COUNT(*) AS hits FROM visits WHERE ts > ? GROUP BY referrer ORDER BY hits DESC LIMIT 40').bind(t7).all(),
          env.DB.prepare(`
            SELECT ip, MAX(country) AS country, MAX(city) AS city, MAX(asn) AS asn, MAX(org) AS org,
                   COUNT(*) AS hits,
                   SUM(CASE WHEN ts > ? THEN 1 ELSE 0 END) AS rpm,
                   SUM(suspicious) AS suspicious, MAX(ts) AS last_ts
            FROM visits WHERE ts > ?
            GROUP BY ip ORDER BY hits DESC LIMIT 20
          `).bind(t1m, t24).all(),
          env.DB.prepare(`
            SELECT ip, MAX(country) AS country, MAX(city) AS city, MAX(org) AS org,
                   COUNT(*) AS hits, SUM(blocked) AS blocked_hits, MAX(ts) AS last_ts
            FROM visits WHERE suspicious = 1 AND ts > ?
            GROUP BY ip ORDER BY last_ts DESC LIMIT 20
          `).bind(t24).all(),
          env.DB.prepare('SELECT id, ts, ip, country, city, asn, org, path, referrer, ua, suspicious, blocked FROM visits ORDER BY ts DESC LIMIT 50').all(),
          env.DB.prepare('SELECT ip, reason, created_at FROM blocked_ips ORDER BY created_at DESC').all(),
          env.DB.prepare(`
            SELECT path,
                   SUM(CASE WHEN kind = 'like' THEN 1 ELSE 0 END) AS likes,
                   SUM(CASE WHEN kind = 'heart' THEN 1 ELSE 0 END) AS hearts,
                   SUM(CASE WHEN kind = 'fire' THEN 1 ELSE 0 END) AS fires,
                   SUM(CASE WHEN kind = 'ghost' THEN 1 ELSE 0 END) AS ghosts,
                   COUNT(*) AS total
            FROM reactions GROUP BY path ORDER BY total DESC LIMIT 10
          `).all(),
        ]);

        const refCounts = new Map();
        for (const row of (rawReferrers.results || [])) {
          let label = 'Direct';
          if (row.referrer) {
            try {
              const host = new URL(row.referrer).hostname.replace(/^www\./i, '').toLowerCase();
              label = host || 'Direct';
            } catch {
              label = String(row.referrer).slice(0, 60) || 'Direct';
            }
          }
          refCounts.set(label, (refCounts.get(label) || 0) + (row.hits || 0));
        }
        const topReferrers = [...refCounts.entries()]
          .map(([referrer, hits]) => ({ referrer, hits }))
          .sort((a, b) => b.hits - a.hits)
          .slice(0, 12);

        return json({
          ok: true,
          totals: {
            totalVisits: totalVisits?.n || 0,
            visits24h: visits24h?.n || 0,
            visits7d: visits7d?.n || 0,
            visits30d: visits30d?.n || 0,
            uniqueIps24h: uniqueIps24h?.n || 0,
            uniqueIpsTotal: uniqueIpsTotal?.n || 0,
            suspicious24h: suspicious24h?.n || 0,
            blockedCount: blockedCount?.n || 0,
          },
          topPages: topPages.results || [],
          topCountries: topCountries.results || [],
          topReferrers,
          topIps: topIps.results || [],
          alerts: alerts.results || [],
          recent: recent.results || [],
          blocked: blocked.results || [],
          topReactions: topReactions.results || [],
        }, 200, request, env);
      }

      if (pathname === '/api/block' && request.method === 'POST') {
        let body = {};
        try { body = await request.json(); } catch { body = {}; }
        const targetIp = sanitizeStr(body.ip, 64);
        const reason = sanitizeStr(body.reason || 'Blocked by admin', 200);
        if (!isValidIp(targetIp)) return json({ ok: false, error: 'Invalid IP address format' }, 400, request, env);
        await env.DB.prepare(
          'INSERT OR REPLACE INTO blocked_ips (ip, reason, created_at) VALUES (?, ?, ?)'
        ).bind(targetIp, reason, now).run();
        return json({ ok: true, ip: targetIp }, 200, request, env);
      }

      if (pathname === '/api/unblock' && request.method === 'POST') {
        let body = {};
        try { body = await request.json(); } catch { body = {}; }
        const targetIp = sanitizeStr(body.ip, 64);
        if (!isValidIp(targetIp)) return json({ ok: false, error: 'Invalid IP address format' }, 400, request, env);
        await env.DB.prepare('DELETE FROM blocked_ips WHERE ip = ?').bind(targetIp).run();
        return json({ ok: true, ip: targetIp }, 200, request, env);
      }

      if (pathname === '/api/clear' && request.method === 'POST') {
        let body = {};
        try { body = await request.json(); } catch { body = {}; }
        const days = Number(body.olderThanDays);
        if (Number.isFinite(days) && days > 0) {
          await env.DB.prepare('DELETE FROM visits WHERE ts < ?').bind(now - days * DAY_MS).run();
        } else {
          await env.DB.prepare('DELETE FROM visits').run();
        }
        return json({ ok: true }, 200, request, env);
      }
    }

    return json({ ok: false, error: 'Not found' }, 404, request, env);
  },
};
