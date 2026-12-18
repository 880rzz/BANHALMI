import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomUUID } from 'node:crypto';
import worker, { createWorker, hash, ORIGIN } from '../src/worker.mjs';

const schema = readFileSync(new URL('../migrations/0001_retainer.sql',import.meta.url),'utf8');
const prefix = 'https://test.invalid/api/retainer/';
const fixtureDate = '2026-12-18T08:30:00Z';
const testEmail = 'worker-test@example.invalid';
const path = Object.freeze({ auth:'auth/verify', sessions:'session', orders:'orders', logout:'auth/logout' });

async function setup() {
  let clock = new Date(fixtureDate);
  const now = Math.floor(+clock/1000);
  const sql = new DatabaseSync(':memory:',{enableForeignKeyConstraints:true});
  sql.exec(schema);
  const binding = {
    prepare(source) {
      return {bind(...params) {
        const statement = sql.prepare(source);
        return {first:() => statement.get(...params) ?? null,
          run:() => ({success:true,meta:{changes:statement.run(...params).changes}})};
      }};
    },
    batch(statements) {
      sql.exec('BEGIN IMMEDIATE');
      try {
        const results=statements.map(x=>x.run());
        sql.exec('COMMIT');
        return results;
      } catch (error) {
        sql.exec('ROLLBACK');
        throw error;
      }
    },
  };
  const env = {RETAINER_DB:binding,RETAINER_RATE:{limit:async()=>({success:true})},PORTAL_ENABLED:'true'};
  const runtime = createWorker(()=>clock);
  function call(p,{token,method = p===path.sessions?'GET':'POST',origin=ORIGIN,data,headers={}}={}) {
    return runtime.fetch(new Request(prefix+p,{
      method,headers:{...(origin===null?{}:{Origin:origin}),...(token?{Authorization:`Bearer ${token}`}:{}),
        ...(data===undefined?{}:{'Content-Type':'application/json'}),...headers},
      ...(data===undefined?{}:{body:JSON.stringify(data)}),
    }),env);
  }
  async function seed(name='Synthetic GmbH',email=testEmail,{active=1,ends=now+7e6,contactActive=1,inviteExpires=now+1800}={}) {
    const company = randomUUID(), contact=randomUUID(), code=randomBytes(32).toString('base64url');
    sql.prepare('INSERT INTO companies VALUES(?,?,?,?,?)').run(company,name,active,now-60,ends);
    sql.prepare('INSERT INTO contacts VALUES(?,?,?,?)').run(contact,company,email,contactActive);
    sql.prepare('INSERT INTO invites(code_hash,contact_id,expires_at) VALUES(?,?,?)').run(await hash(code),contact,inviteExpires);
    const auth = (e=email) => call(path.auth,{data:{email:e,code}});
    return { company,contact,code,auth,token:async()=>{
      const res = await auth(); assert.equal(res.status,200); return (await res.json()).accessToken;
    } };
  }
  function move(value) { clock = new Date(value); }
  return {sql,env,call,seed,move,now};
}
function sample() {
  return {requestId:randomUUID(),date:'2027-01-03',time:'14:30',venue:'Test address, Vienna',
    agenda:'Synthetic order',estimatedHours:1.5,deliverables:'Test images',
    approverName:'Test Operator',approverRole:'Testing',poReference:'test-123'};
}
async function status(response,expected,error) {
  const resolved = await response;
  assert.equal(resolved.status,expected);
  if (error) assert.deepEqual(await resolved.json(),{error});
  return resolved;
}

test('default entry production fails closed even when syntactically valid',async()=>{
  await status(worker.fetch(new Request(prefix+path.sessions,{headers:{Origin:ORIGIN}}),{}),503,'portal_unavailable');
  const {call,env}=await setup();
  env.PORTAL_ENABLED='false';
  await status(call(path.sessions),503,'portal_unavailable');
  env.PORTAL_ENABLED='true';
  delete env.RETAINER_RATE;
  await status(call(path.sessions),503,'portal_unavailable');
});
test('CORS permits only exact canonical origin, constrained preflight, no credentials and no-store',async()=>{
  const {call}=await setup();
  for (const origin of [null,'null','https://banhalmiphotography.com','https://example.invalid','https://www.banhalmiphotography.com.evil.invalid']) {
    const result=await status(call(path.sessions,{origin}),403,'origin_not_allowed');
    assert.equal(result.headers.get('Access-Control-Allow-Origin'),null);
  }
  const headers={'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization,content-type'};
  const result=await status(call(path.orders,{method:'OPTIONS',headers}),204);
  assert.equal(result.headers.get('Access-Control-Allow-Origin'),ORIGIN);
  assert.equal(result.headers.get('Access-Control-Allow-Credentials'),null);
  assert.equal(result.headers.get('Cache-Control'),'no-store, private');
  await status(call(path.orders,{method:'OPTIONS',headers:{...headers,'Access-Control-Request-Headers':'cookie'}}),403);
  await status(call(path.orders,{method:'GET'}),405);
  await status(call('auth/request'),404);
  await status(call('orders?company=anywhere'),404);
});
test('anonymous/invalid authorization returns 401 on all protected routes',async()=>{
  const {call}=await setup();
  await status(call(path.sessions),401,'unauthorized');
  await status(call(path.orders,{data:sample()}),401,'unauthorized');
  await status(call(path.logout,{token:'bad-token'}),401,'unauthorized');
  await status(call(path.sessions,{token:randomBytes(32).toString('base64url')}),401,'unauthorized');
});
test('wrong email, expired, unknown code, inactive contact and company, expired contract fail generically',async()=>{
  const f=await setup();
  const valid=await f.seed();
  await status(valid.auth('wrong@example.invalid'),401,'unauthorized');
  await status(f.call(path.auth,{data:{email:testEmail,code:randomBytes(32).toString('base64url')}}),401,'unauthorized');
  for(const flags of [{inviteExpires:f.now},{active:0},{contactActive:0},{ends:f.now}]) {
    const seeded=await f.seed('Other test company',testEmail,flags);
    await status(seeded.auth(),401,'unauthorized');
  }
  const token=await valid.token();
  const r=await status(f.call(path.sessions,{token}),200);
  assert.deepEqual(await r.json(),{active:true,companyName:'Synthetic GmbH'});
  await status(valid.auth(),401,'unauthorized');
  assert.equal(f.sql.prepare('SELECT count(*) AS n FROM sessions').get().n,1);
  assert.equal(f.sql.prepare('SELECT count(*) AS n FROM sessions WHERE token_hash=?').get(token).n,0);
  assert.equal(f.sql.prepare('SELECT count(*) AS n FROM invites WHERE code_hash=?').get(valid.code).n,0);
});
test('parallel verification consumes one code once',async()=>{
  const f=await setup(),s=await f.seed();
  assert.deepEqual((await Promise.all([s.auth(),s.auth(),s.auth()])).map(r=>r.status).sort(),[200,401,401]);
  assert.equal(f.sql.prepare('SELECT count(*) AS n FROM sessions').get().n,1);
});
test('session has 45 min cap and explicit logout prevents reuse',async()=>{
  const f=await setup(),s=await f.seed(),first=await s.token(),second=await(await f.seed()).token();
  await status(f.call(path.logout,{token:first}),204);
  await status(f.call(path.sessions,{token:first}),401);
  f.move('2026-12-18T09:14:59Z');
  await status(f.call(path.sessions,{token:second}),200);
  f.move('2026-12-18T09:15:00Z');
  await status(f.call(path.sessions,{token:second}),401);
});
test('contract expiry, company/contact withdrawal and later reactivation never reopen old credentials',async()=>{
  const f=await setup(),a=await f.seed('Company A'),b=await f.seed('Company B'),
    signed=await f.seed('Currently active',testEmail,{ends:f.now+60});
  const [aToken,bToken,signedToken]=await Promise.all([a.token(),b.token(),signed.token()]);
  for(const n of [0,1]) {
    f.sql.prepare('UPDATE companies SET active=? WHERE id=?').run(n,a.company);
    f.sql.prepare('UPDATE contacts SET active=? WHERE id=?').run(n,b.contact);
    await status(f.call(path.sessions,{token:aToken}),401);
    await status(f.call(path.orders,{token:bToken,data:sample()}),401);
  }
  f.move('2026-12-18T08:31:00Z');
  await status(f.call(path.sessions,{token:signedToken}),401);
  assert.equal(f.sql.prepare('SELECT count(*) AS n FROM orders').get().n,0);
});
test('valid order stored privately; retry identical gets existing receipt; changed duplicate is 409',async()=>{
  const f=await setup(),s=await f.seed(),token=await s.token(),data=sample();
  const first=await (await status(f.call(path.orders,{token,data}),201)).json();
  assert.deepEqual(Object.keys(first).sort(),['accepted','orderId','requestId']);
  assert.equal(first.accepted,true);
  assert.equal(first.requestId,data.requestId);
  const stored=f.sql.prepare('SELECT * FROM orders').get();
  assert.equal(stored.status,'received');
  assert.equal(stored.company_id,s.company);
  assert.equal(stored.contact_id,s.contact);
  assert.equal(stored.id,first.orderId);
  assert.equal(stored.payload_json.includes(testEmail),false);
  assert.deepEqual(await (await status(f.call(path.orders,{token,data}),200)).json(),first);
  await status(f.call(path.orders,{token,data:{...data,venue:'Changed'}}),409,'request_conflict');
  await status(f.call(path.orders,{token,method:'GET'}),405);
  assert.equal(f.sql.prepare('SELECT count(*) AS n FROM orders').get().n,1);
});
test('parallel deduplication and company/contact scoping including same email across companies',async()=>{
  const f=await setup(),s=await f.seed('Synthetic A'), t=await f.seed('Synthetic B'),data=sample();
  const [token,other]=await Promise.all([s.token(),t.token()]);
  const many=await Promise.all(Array.from({length:6},()=>f.call(path.orders,{token,data})));
  assert.deepEqual(many.map(x=>x.status).sort(),[200,200,200,200,200,201]);
  const receipts=await Promise.all(many.map(x=>x.json()));
  assert.equal(new Set(receipts.map(x=>x.orderId)).size,1);
  const next=await (await status(f.call(path.orders,{token:other,data}),201)).json();
  assert.notEqual(next.orderId,receipts[0].orderId);
  assert.deepEqual(f.sql.prepare('SELECT company_id FROM orders ORDER BY rowid').all().map(row=>row.company_id),[s.company,t.company]);
});
test('lead time derives from Vienna civil date; bad dates, DST jumps, times, half-hours and extra fields rejected',async()=>{
  const f=await setup(),s=await f.seed(),token=await s.token(),data=sample();
  f.move('2026-12-18T08:31:00Z');
  await status(f.call(path.orders,{token,data:{...data,date:'2026-12-31'}}),400,'minimum_lead_time');
  await status(f.call(path.orders,{token,data:{...data,date:'2027-01-01'}}),201);
  for(const bad of [{date:'2027-02-29'},{time:'23:61'},{time:'24:00'},{estimatedHours:1.3},
    {date:'2027-03-28',time:'02:30'},{date:'2027-10-31',time:'02:30'},
    {company:'forged'},{email:testEmail},{notes:'unexpected'},
    {pressDeadline:'2027-01-03T13:00'}]) {
    await status(f.call(path.orders,{token,data:{...data,...bad}}),400,'invalid_order');
  }
});
test('rate limit, JSON size, media type and syntax all fail closed',async()=>{
  const f=await setup(),s=await f.seed();
  f.env.RETAINER_RATE={limit:async()=>({success:false})};
  await status(s.auth(),429,'try_later');
  f.env.RETAINER_RATE={limit:async()=>({success:true})};
  await status(f.call(path.auth,{data:{str:'X'.repeat(25000)}}),413,'request_too_large');
  await status(f.call(path.auth,{data:{},headers:{'Content-Type':'text/plain'}}),415,'unsupported_content_type');
  await status(createWorker().fetch(new Request(prefix+path.auth,{
    method:'POST',headers:{Origin:ORIGIN,'Content-Type':'application/json'},body:'{',
  }),f.env),400,'invalid_json');
});
