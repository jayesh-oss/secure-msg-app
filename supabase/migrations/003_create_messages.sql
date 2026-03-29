CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES profiles(id),
  ciphertext TEXT NOT NULL,              -- Base64-encoded AES-GCM ciphertext
  iv TEXT NOT NULL,                      -- Base64-encoded 12-byte IV
  salt TEXT NOT NULL,                    -- Base64-encoded 16-byte HKDF salt
  sender_public_key TEXT NOT NULL,       -- Sender's public key used for this message
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,               -- NULL = never expires
  is_read BOOLEAN DEFAULT FALSE
);

-- Enable Realtime for this table
ALTER TABLE messages REPLICA IDENTITY FULL;

-- Index for fast conversation lookups
CREATE INDEX idx_messages_conversation ON messages(conversation_id, created_at DESC);

-- Index for expiration cleanup
CREATE INDEX idx_messages_expires ON messages(expires_at) WHERE expires_at IS NOT NULL;
