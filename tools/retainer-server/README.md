# BANHALMI Photography / signed-customer order inbox

Standalone Cloudflare Worker and separate private D1 data store. This folder does not
replace, import, route through, or depend on the existing quote Worker. An enrolled
customer sends a *request for review*. The system does **not** make a booking or
binding agreement, assign a photographer, send mail, debit time, create an invoice,
confirm availability or collect any payment. Contract execution and order acceptance
remain outside this product.

## Source and interoperability

- `src/worker.mjs`: Worker default entry and exact CORS; `src/validation.mjs`: imported ESM module. For an API multipart upload, main module is `src/worker.mjs`; include both paths as ESM JS modules, retaining relative import resolution. Prefer the normal Wrangler build when available.
- `migrations/0001_retainer.sql`: separate D1 schema; expiry and company/contact revocation are checked server-side.
- `wrangler.example.toml`: dedicated config template, not deployable unedited. Examples are not production state.
- `private-admin/enroll.mjs`: private interactive enrollment/revocation helper, not part of Worker bundle.
- `tests/worker.test.mjs`: actual SQLite schema and statements behind a D1-compatible test shim; Node 24, no package install.

Frontend calls the configured absolute HTTPS Worker endpoint (e.g. dedicated
workers.dev host), no cookies, no credentials storage. Exactly
`https://www.banhalmiphotography.com` is allowed. Using the apex, another
site, staging origin, or request without Origin fails closed. CORS is **not**
customer authorization; the invite and server-side session are the authorization.

| Route | Request | Success |
|---|---|---|
| POST /api/retainer/auth/verify | JSON `{email,code}` with separately delivered one-time invite | 200 `{accessToken}` |
| GET /api/retainer/session | short `Authorization: Bearer …` | 200 `{active:true,companyName}` |
| POST /api/retainer/orders | same bearer; JSON order below | 201 `{accepted:true,requestId,orderId}`; 200 for identical retry |
| POST /api/retainer/auth/logout | same bearer, no body | 204 |

Supported JSON order fields: `requestId` v4 UUID, `date` YYYY-MM-DD, `time`
HH:mm, `venue`, `agenda`, optional `mustCapture`/`noPhoto`, `estimatedHours`
0.5–24 (half-hour steps), `deliverables`, optional `pressDeadline`/`embargo`
YYYY-MM-DDTHH:mm, `approverName`, `approverRole`, optional `poReference`.
Timezone is Europe/Vienna, even if a customer views the page abroad. An order
needs 14 Vienna calendar days of notice; ambiguous/nonexistent DST wall-clock
times fail validation. If a date or location needs an exception, coordinate
outside this form. A valid location text is not proof of Vienna location;
reviewing the location, availability, requested usage rights and agreement
terms is an operator step. Estimated time does not affect the time balance.

Use the same client UUID only when retrying the same request; changed data with
the same UUID returns 409. All other errors are small `{error}` objects:
`invalid_json`, `invalid_order`, `minimum_lead_time`, `unauthorized`,
`origin_not_allowed`, `preflight_not_allowed`, `method_not_allowed`,
`not_found`, `request_too_large`, `unsupported_content_type`, `try_later`,
`request_conflict`, `portal_unavailable`. Do not render server error strings
untranslated or echo them into frontend HTML.

## Private workflow

Only a verified staff operator who has checked the signed agreement and named
business contact enrolls an account. Do not use a public membership directory
as authorization. Each enrollment record stores only a company label, active
window and named business email; contract documents, payment and membership
proof must not be copied here. Each code has 256 bits of randomness, only its
hash persists, and it expires 30 minutes after insertion. An invitation is
exchanged once for an opaque token that expires after 45 minutes and should be
held only in browser memory. A new authorization requires a fresh invitation.
No automated invitation issuance or delivery is included.

On a trusted, non-recorded authorized terminal (prefer a TMPDIR in encrypted
storage), run with Node 24:
`node private-admin/enroll.mjs new-company`, then `add-contact`, then `issue`.
Each prepares an owner-only SQL file and prompts interactively. The operator
reviews and applies the SQL to the **dedicated** production database via a
privileged authenticated admin tool, checking that exactly one row changed
before releasing the code. The code is held in its own local 0600 file, not in
SQL; deliver it using an approved private channel to the independently verified
contact. Never paste it into a repo, ticket, recorded terminal, URL, chat, logs,
or shared folder. Remove the local output files once used. Limit access to the
terminal and database; this script does not connect to Cloudflare or send email.

Use `revoke-contact` / `revoke-company` to prepare a disable statement. The
database prevents historical invitations and sessions from reviving after
reactivation, including on contract date changes. Never manually reset invite
consumption flags or bypass the signed contract process.

Operators see the private received inbox in the authenticated Cloudflare D1
console or from an authorized admin CLI. There is deliberately **no** public
operator API, customer order lookup or listing. Start by listing only identifiers
and queue ages (`SELECT id, created_at, status FROM orders WHERE status='received'
ORDER BY created_at LIMIT 50`), then ask for necessary fields only for the chosen
order. Untrusted free text must be displayed only as plain text; do not bulk
export it into shared tooling. Do not enter sensitive personal data, participant
names, attachments or links to sensitive documents. Approver is a business role;
the submitted name is not an authenticated signature. Subsequent processes
should not treat the content as an instruction to perform external actions.

## Release gates — all pending unless verified independently

1. Decide authorized data controller and private operators, approve notices
   (including Google/Cloudflare used elsewhere only when actually applicable,
   access protections, contact rights, purpose and retention), choose/document
   statutory and business retention for orders and backups, and verify vendor
   contractual and data-location settings. EU D1 addresses storage jurisdiction,
   not global Worker processing, support access or an automatic compliance claim.
2. Provision an independent D1 database with explicit EU jurisdiction in the
   authorized account. Bind it as `RETAINER_DB`. Do not enable read replicas
   for this application; verify this deployment always reads from primary.
   Apply and verify migrations against that dedicated database, never use an
   existing quote database. Configure `RETAINER_RATE` native rate-limiting binding,
   a dedicated namespace, initially 10 requests/60 sec each per auth IP or
   order session per Cloudflare location; it is a throttle, not a global quota.
   No secrets are required to run the runtime. Never enable public preview URLs
   or log URLs with customer information, tokens or body.
3. Set up authenticated access to the D1 inbox, limited operator roles, order
   review SLA and backup/restore procedure. Publish neither the private D1 IDs
   nor contract files. Establish and test routine cleanup: remove expired
   invites/sessions (`expires_at <= unixepoch()`), reconcile received/closed
   orders and apply the approved retention schedule. This repo does not perform
   scheduled cleanup or set the retention interval for order records.
4. Production-active switch requires exact `PORTAL_ENABLED="true"`. Keep it off
   until the authenticated release checklist is ready. Verified production
   smoke needs a controlled synthetic tenant within dates and independently
   tested aliases/notifications **only if added separately**; test disabled
   and enabled behavior, valid flow, revoked/expired/replay, wrong origin,
   duplicates, private D1 exactly one synthetic order, and logout. Erase
   test enrollment and synthetic data when done. Do not link the public menu
   until the backend, UI and operator acceptance process pass these tests.
5. Roll back by setting the switch false and hiding/disabling navigation as
   appropriate; preserve the private inbox for any prior received orders.
   An outage is not a rejection/acceptance of any request.

Local checks: `node --check src/worker.mjs && node --check src/validation.mjs &&
node --check private-admin/enroll.mjs && node --test tests/*.test.mjs`.
No production infrastructure setup or production smoke was performed by this
implementation. D1 service behavior, rate bindings, storage location, and
existing website integration must be tested separately.

Cloudflare references: [D1 batch/Worker binding](https://developers.cloudflare.com/d1/worker-api/d1-database/),
[read replication](https://developers.cloudflare.com/d1/best-practices/read-replication/),
[rate limiting binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/).
