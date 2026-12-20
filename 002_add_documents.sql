-- Migration: PDF document memory (uploaded PDFs -> chunks -> embeddings)
-- The app also creates these tables on startup via SQLAlchemy; run this only
-- if you prefer to manage the schema by hand.
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS documents (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER NOT NULL REFERENCES users(id),
    filename    VARCHAR NOT NULL,
    file_hash   VARCHAR(64) NOT NULL,
    page_count  INTEGER DEFAULT 0,
    chunk_count INTEGER DEFAULT 0,
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_documents_user_hash UNIQUE (user_id, file_hash)
);

CREATE TABLE IF NOT EXISTS document_chunks (
    id          SERIAL PRIMARY KEY,
    document_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    user_id     INTEGER NOT NULL REFERENCES users(id),
    chunk_index INTEGER NOT NULL,
    page_number INTEGER,
    content     TEXT NOT NULL,
    embedding   vector(768)
);
CREATE INDEX IF NOT EXISTS idx_document_chunks_document ON document_chunks(document_id);
CREATE INDEX IF NOT EXISTS idx_document_chunks_user ON document_chunks(user_id);
