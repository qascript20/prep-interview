CREATE TABLE IF NOT EXISTS resume_formats (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL,
 name TEXT NOT NULL,
 definition TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS resume_formats_owner ON resume_formats(user_id,updated_at);
