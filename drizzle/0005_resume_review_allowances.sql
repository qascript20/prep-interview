CREATE TABLE IF NOT EXISTS resume_review_requests (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL,
 plan TEXT NOT NULL,
 created_at TEXT NOT NULL,
 status TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS resume_review_owner ON resume_review_requests(user_id,created_at);
