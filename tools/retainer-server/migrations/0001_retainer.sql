CREATE TABLE companies (
  id TEXT PRIMARY KEY NOT NULL,
  display_name TEXT NOT NULL CHECK (length(display_name) BETWEEN 1 AND 160),
  active INTEGER NOT NULL DEFAULT 0 CHECK (active IN (0,1)),
  starts_at INTEGER NOT NULL,
  ends_at INTEGER NOT NULL CHECK (ends_at > starts_at)
);
CREATE TABLE contacts (
  id TEXT PRIMARY KEY NOT NULL,
  company_id TEXT NOT NULL REFERENCES companies(id),
  email TEXT NOT NULL CHECK (length(email) BETWEEN 3 AND 254 AND email = lower(email)),
  active INTEGER NOT NULL DEFAULT 0 CHECK (active IN (0,1)),
  UNIQUE (company_id,email),
  UNIQUE (company_id,id)
);
CREATE TABLE invites (
  code_hash TEXT PRIMARY KEY NOT NULL CHECK (length(code_hash) = 64),
  contact_id TEXT NOT NULL REFERENCES contacts(id),
  expires_at INTEGER NOT NULL,
  consumed_at INTEGER,
  consumed_session_hash TEXT CHECK (consumed_session_hash IS NULL OR length(consumed_session_hash) = 64),
  CHECK ((consumed_at IS NULL) = (consumed_session_hash IS NULL))
);
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY NOT NULL CHECK (length(token_hash) = 64),
  contact_id TEXT NOT NULL REFERENCES contacts(id),
  expires_at INTEGER NOT NULL
);
CREATE TABLE orders (
  id TEXT PRIMARY KEY NOT NULL,
  company_id TEXT NOT NULL,
  contact_id TEXT NOT NULL,
  request_key TEXT NOT NULL CHECK (length(request_key) = 36),
  payload_hash TEXT NOT NULL CHECK (length(payload_hash) = 64),
  payload_json TEXT NOT NULL CHECK (json_valid(payload_json)),
  created_at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received','reviewed','closed')),
  FOREIGN KEY (company_id,contact_id) REFERENCES contacts(company_id,id),
  UNIQUE (company_id,contact_id,request_key)
);

CREATE INDEX contacts_company_idx ON contacts(company_id);
CREATE INDEX invites_contact_idx ON invites(contact_id);
CREATE INDEX sessions_contact_idx ON sessions(contact_id);
CREATE INDEX orders_inbox_idx ON orders(status,created_at);

-- Removing authorization is irreversible for existing sessions and invitations.
-- Re-activation of access requires explicitly creating a fresh invitation.
CREATE TRIGGER revoke_company_access AFTER UPDATE OF active,starts_at,ends_at ON companies
WHEN NEW.active <> OLD.active OR NEW.starts_at <> OLD.starts_at OR NEW.ends_at <> OLD.ends_at
BEGIN
  DELETE FROM sessions WHERE contact_id IN (SELECT id FROM contacts WHERE company_id=NEW.id);
  DELETE FROM invites WHERE contact_id IN (SELECT id FROM contacts WHERE company_id=NEW.id);
END;
CREATE TRIGGER revoke_contact_access AFTER UPDATE OF active,email,company_id ON contacts
WHEN NEW.active <> OLD.active OR NEW.email <> OLD.email OR NEW.company_id <> OLD.company_id
BEGIN
  DELETE FROM sessions WHERE contact_id=NEW.id;
  DELETE FROM invites WHERE contact_id=NEW.id;
END;
