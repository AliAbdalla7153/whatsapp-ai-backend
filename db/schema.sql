-- Enable the pgvector extension to work with embeddings
CREATE EXTENSION IF NOT EXISTS vector;

-- Clients table: stores business configuration
CREATE TABLE clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone_number_id TEXT UNIQUE NOT NULL,
    business_name TEXT NOT NULL,
    language TEXT NOT NULL DEFAULT 'en', -- 'en', 'ar', or 'bilingual'
    tone TEXT NOT NULL DEFAULT 'professional', -- 'professional', 'friendly', 'formal'
    services JSONB DEFAULT '[]'::jsonb, -- array of {name, price, duration}
    working_hours JSONB DEFAULT '{}'::jsonb, -- {mon-fri: "9am-6pm", ...}
    booking_url TEXT,
    escalation_keywords TEXT[] DEFAULT '{}', -- e.g. ["refund", "complaint"]
    human_handover_number TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Knowledge base table: stores FAQ chunks and their embeddings for RAG
CREATE TABLE knowledge_base (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    embedding VECTOR(1536),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for vector search performance (IVFFlat)
-- Note: ivfflat is common, but HNSW is often preferred in newer pgvector versions.
-- We'll use ivfflat as requested.
CREATE INDEX ON knowledge_base USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Conversation logs table: records every interaction
CREATE TABLE conversation_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    customer_phone TEXT NOT NULL,
    message_in TEXT,
    message_out TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Function for similarity search
CREATE OR REPLACE FUNCTION match_knowledge_base (
  query_embedding VECTOR(1536),
  match_threshold FLOAT,
  match_count INT,
  p_client_id UUID
)
RETURNS TABLE (
  id UUID,
  content TEXT,
  similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    knowledge_base.id,
    knowledge_base.content,
    1 - (knowledge_base.embedding <=> query_embedding) AS similarity
  FROM knowledge_base
  WHERE knowledge_base.client_id = p_client_id
    AND 1 - (knowledge_base.embedding <=> query_embedding) > match_threshold
  ORDER BY knowledge_base.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
