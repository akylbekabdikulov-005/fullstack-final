-- PostgreSQL DDL Schema (Pure SQL - NO ORM)

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    google_id VARCHAR(255) UNIQUE,
    role VARCHAR(32) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS downloads (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    downloaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ip_address VARCHAR(64)
);

CREATE TABLE IF NOT EXISTS feedback (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    review_text TEXT,
    referral_source VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_downloads_user_id ON downloads(user_id);
CREATE INDEX IF NOT EXISTS idx_downloads_downloaded_at ON downloads(downloaded_at);
CREATE INDEX IF NOT EXISTS idx_feedback_user_id ON feedback(user_id);
CREATE INDEX IF NOT EXISTS idx_feedback_created_at ON feedback(created_at);

-- Added when the site became a multi-game showcase: which game a download belongs to.
ALTER TABLE downloads ADD COLUMN IF NOT EXISTS game_slug VARCHAR(100);
CREATE INDEX IF NOT EXISTS idx_downloads_game_slug ON downloads(game_slug);

-- Players no longer sign in: downloads are anonymous clicks, feedback carries the e-mail the player typed.
ALTER TABLE downloads ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE downloads ADD COLUMN IF NOT EXISTS platform VARCHAR(40);
ALTER TABLE feedback ADD COLUMN IF NOT EXISTS game_slug VARCHAR(100);
ALTER TABLE feedback ADD COLUMN IF NOT EXISTS platform VARCHAR(40);
ALTER TABLE feedback ADD COLUMN IF NOT EXISTS ip_address VARCHAR(64);
