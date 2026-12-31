CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE IF NOT EXISTS products (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 name VARCHAR(100) NOT NULL UNIQUE,
 price NUMERIC(10,2) NOT NULL,
 embedding vector(3)
);
-- Upgrade the original tutorial in place. New products can use AI only.
ALTER TABLE products ALTER COLUMN embedding DROP NOT NULL;
ALTER TABLE products ADD COLUMN IF NOT EXISTS description VARCHAR(800) NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS ai_embedding vector(768);
ALTER TABLE products ADD COLUMN IF NOT EXISTS ai_model TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS ai_input TEXT;
-- Queue tokens allow forced refreshes without deleting the last working vectors.
ALTER TABLE products ADD COLUMN IF NOT EXISTS ai_refresh TEXT;
CREATE TABLE IF NOT EXISTS vectorbase_models (
 singleton BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (singleton),
 chat_model TEXT NOT NULL,
 embedding_model TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vectorbase_initialisation (name TEXT PRIMARY KEY);
