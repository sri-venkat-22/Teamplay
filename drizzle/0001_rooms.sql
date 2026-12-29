CREATE TABLE rooms (
  code TEXT PRIMARY KEY,
  revision INTEGER NOT NULL DEFAULT 1,
  body TEXT NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX rooms_expiry ON rooms(expires);
