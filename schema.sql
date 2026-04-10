-- Phase 1: Relational Metadata Schema [cite: 40]
CREATE TABLE IF NOT EXISTS users (
    uid VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255),
    elo_rating INT DEFAULT 1200,    -- Requirement: Default 1200 [cite: 41]
    is_online BOOLEAN DEFAULT FALSE -- Requirement: Default FALSE [cite: 41]
);