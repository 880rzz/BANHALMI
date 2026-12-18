import { exactObject, hasLeadTime, normalizeEmail, normalizeOrder, opaque } from './validation.mjs';

export const ORIGIN = 'https://www.banhalmiphotography.com';
const prefix = '/api/retainer/';
const sessionSeconds = 45 * 60;
const maxBodyBytes = 24 * 1024;
const routes = new Map([
  [prefix + 'auth/verify','POST'], [prefix + 'session','GET'],
  [prefix + 'orders','POST'], [prefix + 'auth/logout','POST'],
]);
const verifyKeys = new Set(['email','code']);
const encoder = new TextEncoder();
const activity = 'c.active=1 AND co.active=1 AND co.starts_at <= ? AND co.ends_at > ?';
const authorized = `s.token_hash=? AND s.expires_at > ? AND ${activity}`;
const authTables = 'sessions s JOIN contacts c ON c.id=s.contact_id JOIN companies co ON co.id=c.company_id';

function reply(origin, status, value, extra) {
  const headers = new Headers({
    'Cache-Control':'no-store, private', Vary:'Origin',
    'X-Content-Type-Options':'nosniff', 'Referrer-Policy':'no-referrer',
    ...extra,
  });
  if (origin === ORIGIN) headers.set('Access-Control-Allow-Origin', ORIGIN);
  if (value !== undefined) headers.set('Content-Type','application/json; charset=utf-8');
  return new Response(value === undefined ? null : JSON.stringify(value), {status, headers});
}
async function requestJson(request) {
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new InputError(415,'unsupported_content_type');
  }
  const header = request.headers.get('Content-Length');
  if (header !== null && (!/^\d+$/.test(header) || Number(header) > maxBodyBytes)) {
    throw new InputError(413,'request_too_large');
  }
  if (!request.body) throw new InputError(400,'invalid_json');
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8',{fatal:true});
  let bytes = 0, text = '';
  try {
    for (;;) {
      const {value, done} = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBodyBytes) {
        try { await reader.cancel(); } catch { /* not needed for response */ }
        throw new InputError(413,'request_too_large');
      }
      text += decoder.decode(value,{stream:true});
    }
    text += decoder.decode();
    return JSON.parse(text);
  } catch (error) {
    if (error instanceof InputError) throw error;
    throw new InputError(400,'invalid_json');
  } finally { reader.releaseLock(); }
}
class InputError extends Error {
  constructor(status, code) { super(code); this.status = status; }
}
export async function hash(value) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value)));
  return Array.from(digest, x => x.toString(16).padStart(2,'0')).join('');
}
function createToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
}
function getBearer(request) {
  const header = request.headers.get('Authorization');
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7);
  return opaque.test(token) ? token : null;
}
async function findSession(db, tokenHash, now) {
  return db.prepare(`SELECT co.display_name FROM ${authTables} WHERE ${authorized}`)
    .bind(tokenHash,now,now,now).first();
}
async function verify(db, value, now) {
  const email = exactObject(value,verifyKeys) ? normalizeEmail(value.email) : null;
  if (!email || typeof value.code !== 'string' || !opaque.test(value.code)) return null;
  const accessToken = createToken();
  const [codeHash, tokenHash] = await Promise.all([hash(value.code), hash(accessToken)]);
  const result = await db.batch([
    db.prepare(`UPDATE invites SET consumed_at=?, consumed_session_hash=?
      WHERE code_hash=? AND consumed_at IS NULL AND expires_at>?
      AND EXISTS (SELECT 1 FROM contacts c JOIN companies co ON co.id=c.company_id
        WHERE c.id=invites.contact_id AND c.email=? AND ${activity})`)
      .bind(now,tokenHash,codeHash,now,email,now,now),
    db.prepare(`INSERT INTO sessions(token_hash,contact_id,expires_at)
      SELECT ?, contact_id, ? FROM invites WHERE code_hash=? AND consumed_session_hash=?`)
      .bind(tokenHash,now + sessionSeconds,codeHash,tokenHash),
  ]);
  if (result.some(r => !r.success)) throw new Error('d1_batch_failed');
  return result[0].meta.changes === 1 && result[1].meta.changes === 1 ? accessToken : null;
}
async function existingOrder(db, tokenHash, now, key) {
  return db.prepare(`SELECT o.id, o.payload_hash FROM ${authTables}
    JOIN orders o ON o.contact_id=c.id AND o.company_id=co.id
    WHERE ${authorized} AND o.request_key=?`).bind(tokenHash,now,now,now,key).first();
}
async function order(db, tokenHash, value, now, instant, out) {
  const payload = normalizeOrder(value);
  if (!payload) return out(400,{error:'invalid_order'});
  const data = JSON.stringify(payload);
  const digest = await hash(data);
  const id = crypto.randomUUID();
  const accept = (status, orderId) => out(status,{accepted:true,requestId:payload.requestId,orderId});
  const match = prior => prior.payload_hash === digest
    ? accept(200,prior.id) : out(409,{error:'request_conflict'});
  if (!hasLeadTime(payload.date,instant)) {
    const prior = await existingOrder(db,tokenHash,now,payload.requestId);
    return prior ? match(prior) : out(400,{error:'minimum_lead_time'});
  }
  const inserted = await db.prepare(`INSERT INTO orders(id,company_id,contact_id,request_key,payload_hash,payload_json,created_at)
    SELECT ?,co.id,c.id,?,?,?,? FROM ${authTables} WHERE ${authorized}
    ON CONFLICT(company_id,contact_id,request_key) DO NOTHING`)
    .bind(id,payload.requestId,digest,data,now,tokenHash,now,now,now).run();
  if (!inserted.success) throw new Error('d1_write_failed');
  if (inserted.meta.changes === 1) return accept(201,id);
  const prior = await existingOrder(db,tokenHash,now,payload.requestId);
  return prior ? match(prior) : out(401,{error:'unauthorized'});
}

export function createWorker(clock = () => new Date()) {
  return { async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const out = (status,value,extra) => reply(origin,status,value,extra);
    const url = new URL(request.url);
    const method = routes.get(url.pathname);
    if (!method || url.search) return out(404,{error:'not_found'});
    if (origin !== ORIGIN) return out(403,{error:'origin_not_allowed'});
    if (request.method === 'OPTIONS') {
      const requestedDirection = request.headers.get('Access-Control-Request-Method');
      const headers = request.headers.get('Access-Control-Request-Headers')?.toLowerCase().split(',').map(s => s.trim()) ?? [];
      if (requestedDirection !== method || headers.some(s => s !== 'content-type' && s !== 'authorization')) {
        return out(403,{error:'preflight_not_allowed'});
      }
      return out(204,undefined,{'Access-Control-Allow-Methods':method,
        'Access-Control-Allow-Headers':'Content-Type, Authorization',
        'Vary':'Origin, Access-Control-Request-Method, Access-Control-Request-Headers'});
    }
    if (request.method !== method) return out(405,{error:'method_not_allowed'},{Allow:`${method}, OPTIONS`});
    if (env.PORTAL_ENABLED !== 'true' || !env.RETAINER_DB || !env.RETAINER_RATE) {
      return out(503,{error:'portal_unavailable'});
    }
    try {
      const instant = clock();
      const now = Math.floor(+instant / 1000);
      if (url.pathname === prefix + 'auth/verify') {
        // Limit before checking D1. Never use email addresses or tokens as rate limiter keys.
        const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
        const limit = await env.RETAINER_RATE.limit({key: await hash('retainer-verify:' + ip)});
        if (!limit.success) return out(429,{error:'try_later'},{'Retry-After':'60'});
        const payload = await requestJson(request);
        const verificationTime = Math.floor(+clock() / 1000);
        const accessToken = await verify(env.RETAINER_DB,payload,verificationTime);
        return accessToken ? out(200,{accessToken}) : out(401,{error:'unauthorized'});
      }
      const bearer = getBearer(request);
      if (!bearer) return out(401,{error:'unauthorized'});
      const tokenHash = await hash(bearer);
      const session = await findSession(env.RETAINER_DB,tokenHash,now);
      if (!session) return out(401,{error:'unauthorized'});
      if (url.pathname === prefix + 'session') return out(200,{active:true,companyName:session.display_name});
      if (url.pathname === prefix + 'auth/logout') {
        const deleted = await env.RETAINER_DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(tokenHash).run();
        if (!deleted.success) throw new Error('d1_logout_failed');
        return out(204);
      }
      const limit = await env.RETAINER_RATE.limit({key:'retainer-order:' + tokenHash});
      if (!limit.success) return out(429,{error:'try_later'},{'Retry-After':'60'});
      const payload = await requestJson(request);
      const submissionTime = clock();
      return await order(env.RETAINER_DB,tokenHash,payload,Math.floor(+submissionTime / 1000),submissionTime,out);
    } catch (error) {
      // No request information, exceptions, customer details, tokens or headers are logged here.
      return error instanceof InputError ? out(error.status,{error:error.message}) :
        out(503,{error:'portal_unavailable'});
    }
  } };
}
export default createWorker();
