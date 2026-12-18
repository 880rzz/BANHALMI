import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createInterface } from 'node:readline/promises';
import { normalizeEmail } from '../src/validation.mjs';

const allowed = new Set(['new-company','add-contact','issue','revoke-contact','revoke-company']);
const cmd = process.argv[2];
if (!allowed.has(cmd) || !process.stdin.isTTY || !process.stdout.isTTY || process.argv.length !== 3) {
  console.error('Interactive private terminal only: node private-admin/enroll.mjs <new-company|add-contact|issue|revoke-contact|revoke-company>');
  process.exitCode = 1;
} else {
  const consoleInput = createInterface({input:process.stdin,output:process.stdout,terminal:true,historySize:0});
  try {
    const ask = prompt => consoleInput.question(prompt);
    const uuid = async prompt => {
      const value = (await ask(prompt)).trim().toLowerCase();
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value)) throw new Error('uuid');
      return value;
    };
    const seconds = async prompt => {
      const raw = (await ask(prompt)).trim();
      const parsed = new Date(raw);
      if (!/^20\d\d-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(raw) || !Number.isFinite(+parsed)
        || parsed.toISOString().replace('.000Z','Z') !== raw) throw new Error('time');
      return +parsed / 1000;
    };
    // Admin SQL output is for the private CLI only. Encode every user string as a hex-encoded
    // SQLite text literal instead of inserting user-supplied SQL. No PII on the command line.
    const literal = word => `CAST(X'${Buffer.from(word,'utf8').toString('hex')}' AS TEXT)`;
    console.log('Use only on a trusted non-recorded terminal. The generated private files are not encrypted; remove them after use.');
    if (await ask('Type VERIFIED to confirm your authority and (for enrollment) the signed contract/contact: ') !== 'VERIFIED') throw new Error('consent');
    let sql, code, id;
    if (cmd === 'new-company') {
      const name = (await ask('Company display name: ')).trim();
      const start = await seconds('Contract starts (UTC, YYYY-MM-DDTHH:mm:ssZ): ');
      const end = await seconds('First instant when contract is no longer active (UTC): ');
      if (!name || name.length > 160 || /[\u0000-\u001f\u007f]/.test(name) || end <= start) throw new Error('invalid_input');
      id = randomUUID();
      sql = `INSERT INTO companies(id,display_name,active,starts_at,ends_at) VALUES(${literal(id)},${literal(name)},1,${start},${end});`;
    } else if (cmd === 'add-contact') {
      const company = await uuid('Company ID: ');
      const email = normalizeEmail(await ask('Verified business email: '));
      if (!email) throw new Error('invalid_input');
      id = randomUUID();
      sql = `INSERT INTO contacts(id,company_id,email,active) VALUES(${literal(id)},${literal(company)},${literal(email)},1);`;
    } else if (cmd === 'issue') {
      const contact = await uuid('Contact ID: ');
      code = randomBytes(32).toString('base64url');
      const hash = createHash('sha256').update(code).digest('hex');
      sql = `INSERT INTO invites(code_hash,contact_id,expires_at)
SELECT ${literal(hash)}, c.id, unixepoch()+1800 FROM contacts c JOIN companies co ON co.id=c.company_id
WHERE c.id=${literal(contact)} AND c.active=1 AND co.active=1 AND co.starts_at<=unixepoch() AND co.ends_at>unixepoch();`;
    } else {
      const table = cmd === 'revoke-company' ? 'companies' : 'contacts';
      const target = await uuid('ID to revoke: ');
      sql = `UPDATE ${table} SET active=0 WHERE id=${literal(target)} AND active=1;`;
    }
    const dir = mkdtempSync(join(tmpdir(),'retainer-private-'));
    const output = join(dir,'change.sql');
    writeFileSync(output, sql + '\n', {mode:0o600,flag:'wx'});
    if (code) writeFileSync(join(dir,'ONE-TIME-INVITE.txt'), code + '\n',{mode:0o600,flag:'wx'});
    console.log('Private SQL: ' + output);
    if (id) console.log('Record ID after a successful insert: ' + id);
    if (code) console.log('After SQL succeeds AND confirms one inserted row, use the code from ONE-TIME-INVITE.txt only for the verified recipient. Do not copy into a ticket, repo, chat or application log.');
  } catch {
    console.error('No operation was prepared (cancelled or invalid input).');
    process.exitCode = 1;
  } finally { consoleInput.close(); }
}
