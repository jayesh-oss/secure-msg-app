# 🔐 Secure Messaging Web App — PlanningV2 (Production-Ready Blueprint)

> **Version**: 2.0  
> **Last Updated**: 2026-03-29  
> **Status**: Ready for AI-Driven Implementation  
> **Target Deployment**: Vercel + Supabase

---

## 📌 Executive Summary

Build a **production-grade, end-to-end encrypted (E2EE) messaging web application** using **Next.js 14+ (App Router)**, **Supabase** (Postgres + Realtime), and the native **Web Crypto API**. The server operates under a **zero-knowledge architecture** — it relays only ciphertext and never has access to plaintext messages or private keys.

### What Changed from V1

| Area | V1 (Original) | V2 (This Plan) |
|------|---------------|-----------------|
| **Key Exchange** | Vague "ECC" reference | ECDH with NIST P-256 via Web Crypto API |
| **Key Derivation** | Not specified | HKDF-SHA-256 for deriving AES keys from shared secrets |
| **Key Storage** | localStorage or IndexedDB | IndexedDB with `extractable: false` + passphrase wrapping via PBKDF2 |
| **Database** | Vercel KV or Supabase (undecided) | **Supabase** (Postgres + Realtime + Auth) — concrete choice |
| **Real-time** | "Optional WebSockets" | Supabase Realtime (Database Changes + Broadcast for typing indicators) |
| **Auth** | Not specified | Supabase Auth with `@supabase/ssr` (cookie-based, SSR-safe) |
| **Folder Structure** | Basic outline | Complete, file-by-file specification with responsibilities |
| **Security** | General tips | Specific CSP headers, RLS policies, rate limiting, input sanitization |
| **Testing** | "Unit tests for crypto" (vague) | 40+ concrete test cases across unit/integration/E2E/security |
| **Deployment** | "Push to Vercel" | Full `vercel.json`, env vars, CI checks, monitoring |
| **Forward Secrecy** | "Phase 2 — later" | Ephemeral session keys built into Phase 1 |

---

## 🎯 Core Features (Phase 1 — MVP)

1. **User Authentication** — Email/password via Supabase Auth
2. **Key Pair Generation** — ECDH P-256, client-side only, stored securely in IndexedDB
3. **End-to-End Encryption** — AES-256-GCM with HKDF-derived keys from ECDH shared secret
4. **Real-time Messaging** — Supabase Realtime subscriptions on the `messages` table
5. **Zero-Knowledge Backend** — Server stores only ciphertext, encrypted keys, and nonces
6. **Contact Discovery** — Search users by username, view their public key
7. **Chat Rooms** — 1:1 encrypted conversations
8. **Message Expiration** — Optional TTL per message, auto-cleanup via Supabase cron
9. **Typing Indicators** — Supabase Broadcast (ephemeral, no DB writes)
10. **Online Presence** — Supabase Presence channel

---

## 🧠 Architecture Overview

```
┌─────────────────────┐          ┌────────────────────────┐          ┌─────────────────────┐
│     Client A        │          │    Supabase Backend    │          │     Client B        │
│                     │          │                        │          │                     │
│  1. Generate ECDH   │          │  Stores:               │          │  1. Generate ECDH   │
│     key pair        │          │   - public keys        │          │     key pair        │
│  2. Store privKey   │          │   - ciphertext         │          │  2. Store privKey   │
│     in IndexedDB    │          │   - encrypted AES keys │          │     in IndexedDB    │
│  3. Publish pubKey  │────▶     │   - nonces / IVs       │     ◀────│  3. Publish pubKey  │
│                     │          │   - user profiles       │          │                     │
│  SENDING:           │          │                        │          │  RECEIVING:         │
│  4. Fetch B's       │◀────    │  Realtime:             │    ────▶ │  4. Receive push    │
│     public key      │          │   - DB change events   │          │     via Realtime    │
│  5. ECDH derive     │          │   - Broadcast events   │          │  5. ECDH derive     │
│     shared secret   │          │   - Presence tracking  │          │     shared secret   │
│  6. HKDF → AES key  │          │                        │          │  6. HKDF → AES key  │
│  7. AES-GCM encrypt │          │  Security:             │          │  7. AES-GCM decrypt │
│  8. Send ciphertext │────▶     │   - RLS policies       │     ◀────│  8. Display message │
│     + encKey + IV   │          │   - Auth middleware     │          │                     │
└─────────────────────┘          └────────────────────────┘          └─────────────────────┘
```

### Data Flow — Message Send

```
1. Sender fetches recipient's public key from Supabase
2. Sender derives shared secret:  ECDH(senderPrivate, recipientPublic)
3. Sender derives AES-256 key:    HKDF-SHA256(sharedSecret, salt, info)
4. Sender generates random 12-byte IV
5. Sender encrypts message:        AES-256-GCM(aesKey, IV, plaintext) → ciphertext + authTag
6. Sender stores to Supabase:     { ciphertext, iv, sender_id, receiver_id, sender_public_key }
7. Supabase Realtime pushes the new row to the recipient
8. Recipient derives the same shared secret and AES key
9. Recipient decrypts message locally
```

> **Key Insight**: We derive the AES key directly from the ECDH shared secret via HKDF. There is NO separate "encrypted AES key" field needed. This simplifies the protocol and reduces the attack surface compared to V1's approach.

---

## 🧱 Tech Stack (Finalized)

| Layer | Technology | Why |
|-------|-----------|-----|
| **Framework** | Next.js 14+ (App Router, TypeScript) | SSR, serverless API routes, Vercel-native |
| **Styling** | Tailwind CSS 3.4+ | Rapid UI development, dark mode support |
| **State Management** | Zustand | Lightweight, minimal boilerplate |
| **Database** | Supabase (PostgreSQL) | RLS, Realtime, Auth — all-in-one |
| **Real-time** | Supabase Realtime | Built-in WebSocket, DB change listeners |
| **Auth** | Supabase Auth + `@supabase/ssr` | Cookie-based, SSR-compatible |
| **Cryptography** | Web Crypto API (native) | No third-party crypto libs, browser-native |
| **Key Storage** | IndexedDB (via `idb` wrapper) | Persistent, larger quota than localStorage |
| **Deployment** | Vercel | Zero-config Next.js hosting |
| **Testing** | Vitest + Playwright + @testing-library/react | Unit + E2E + component testing |

---

## 🔐 Cryptography Design (Detailed)

### Algorithms

| Purpose | Algorithm | Parameters |
|---------|-----------|------------|
| Key Exchange | ECDH | Named curve: `P-256` |
| Key Derivation | HKDF | Hash: `SHA-256`, salt: random 16 bytes, info: `"e2ee-msg-key"` |
| Message Encryption | AES-GCM | Key length: 256 bits, IV: 12 bytes (random), Tag: 128 bits |
| Key Wrapping (storage) | AES-KW | Wrapping key derived via PBKDF2 from user passphrase |
| Passphrase KDF | PBKDF2 | Hash: `SHA-256`, iterations: 600,000, salt: 16 bytes |

### Key Generation (Client-Side Only)

```typescript
// lib/crypto/generateKeys.ts
async function generateKeyPair(): Promise<CryptoKeyPair> {
  return crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    false, // extractable = false → private key CANNOT be exported
    ["deriveKey", "deriveBits"]
  );
}
```

### Shared Secret Derivation

```typescript
// lib/crypto/deriveKey.ts
async function deriveEncryptionKey(
  privateKey: CryptoKey,
  publicKey: CryptoKey,
  salt: Uint8Array
): Promise<CryptoKey> {
  // Step 1: Derive raw shared secret via ECDH
  const sharedBits = await crypto.subtle.deriveBits(
    { name: "ECDH", public: publicKey },
    privateKey,
    256
  );
  // Step 2: Import as HKDF key material
  const hkdfKey = await crypto.subtle.importKey(
    "raw", sharedBits, "HKDF", false, ["deriveKey"]
  );
  // Step 3: Derive AES-GCM key via HKDF
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt, info: new TextEncoder().encode("e2ee-msg-key") },
    hkdfKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}
```

### Encryption

```typescript
// lib/crypto/encrypt.ts
async function encryptMessage(
  key: CryptoKey,
  plaintext: string
): Promise<{ ciphertext: ArrayBuffer; iv: Uint8Array }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, tagLength: 128 },
    key,
    encoded
  );
  return { ciphertext, iv };
}
```

### Decryption

```typescript
// lib/crypto/decrypt.ts
async function decryptMessage(
  key: CryptoKey,
  ciphertext: ArrayBuffer,
  iv: Uint8Array
): Promise<string> {
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv, tagLength: 128 },
    key,
    ciphertext
  );
  return new TextDecoder().decode(decrypted);
}
```

### Private Key Persistence (IndexedDB + Passphrase Wrapping)

```typescript
// lib/crypto/keyStore.ts
// On first registration:
// 1. User provides a passphrase
// 2. Derive wrapping key via PBKDF2(passphrase, salt)
// 3. Wrap the ECDH private key with AES-KW
// 4. Store: { wrappedKey, salt, publicKeyJwk } in IndexedDB
//
// On return:
// 1. User provides passphrase
// 2. Derive wrapping key
// 3. Unwrap private key → CryptoKey in memory (non-extractable)
```

---

## 🧩 Folder Structure (Complete)

```
secure-msg-app/
│
├── app/                                # Next.js App Router
│   ├── layout.tsx                      # Root layout with providers, fonts, CSP meta
│   ├── page.tsx                        # Landing page (marketing / login redirect)
│   ├── globals.css                     # Tailwind base + custom theme
│   │
│   ├── (auth)/                         # Auth route group (no layout nesting)
│   │   ├── login/
│   │   │   └── page.tsx                # Login form
│   │   ├── register/
│   │   │   └── page.tsx                # Registration form + key generation
│   │   └── layout.tsx                  # Auth layout (centered card)
│   │
│   ├── (app)/                          # Authenticated route group
│   │   ├── layout.tsx                  # App shell: sidebar + main area
│   │   ├── chat/
│   │   │   ├── page.tsx                # Chat list / empty state
│   │   │   └── [conversationId]/
│   │   │       └── page.tsx            # Chat window for a specific conversation
│   │   ├── contacts/
│   │   │   └── page.tsx                # Contact list + search
│   │   └── settings/
│   │       └── page.tsx                # Profile, key export, passphrase change
│   │
│   └── api/                            # API Routes (Server-side only)
│       ├── auth/
│       │   └── callback/
│       │       └── route.ts            # Supabase auth callback handler
│       └── cron/
│           └── cleanup/
│               └── route.ts            # Message expiration cleanup (Vercel Cron)
│
├── components/                         # Reusable UI Components
│   ├── ui/                             # Primitive UI components
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   ├── Avatar.tsx
│   │   ├── Badge.tsx
│   │   ├── Modal.tsx
│   │   ├── Skeleton.tsx
│   │   └── Toast.tsx
│   ├── chat/                           # Chat-specific components
│   │   ├── ChatSidebar.tsx             # Conversation list sidebar
│   │   ├── ChatWindow.tsx              # Main chat area
│   │   ├── MessageBubble.tsx           # Individual message bubble
│   │   ├── MessageInput.tsx            # Input bar with send button
│   │   ├── TypingIndicator.tsx         # "User is typing..." display
│   │   └── EncryptionBadge.tsx         # Visual indicator that chat is E2EE
│   ├── auth/                           # Auth-related components
│   │   ├── LoginForm.tsx
│   │   ├── RegisterForm.tsx
│   │   └── PassphraseModal.tsx         # Prompt for key unlock passphrase
│   └── layout/                         # Layout components
│       ├── AppShell.tsx                # Sidebar + main content wrapper
│       ├── Header.tsx
│       └── OnlineStatus.tsx            # Green dot / presence indicator
│
├── lib/                                # Core libraries
│   ├── crypto/                         # Cryptography module
│   │   ├── generateKeys.ts            # ECDH P-256 key pair generation
│   │   ├── deriveKey.ts               # ECDH shared secret → HKDF → AES key
│   │   ├── encrypt.ts                 # AES-256-GCM encryption
│   │   ├── decrypt.ts                 # AES-256-GCM decryption
│   │   ├── keyStore.ts                # IndexedDB persistence with PBKDF2 wrapping
│   │   ├── keyExport.ts               # Export public key as JWK / base64
│   │   └── utils.ts                   # ArrayBuffer ↔ Base64, encoding helpers
│   │
│   ├── supabase/                       # Supabase client setup
│   │   ├── client.ts                  # Browser client (for Client Components)
│   │   ├── server.ts                  # Server client (for Server Components / API routes)
│   │   └── middleware.ts              # Supabase auth middleware
│   │
│   ├── realtime/                       # Realtime helpers
│   │   ├── messageSubscription.ts     # Subscribe to new messages in a conversation
│   │   ├── typingBroadcast.ts         # Broadcast / listen for typing events
│   │   └── presenceChannel.ts         # Track online/offline users
│   │
│   └── constants.ts                    # App constants, crypto params, config
│
├── hooks/                              # Custom React hooks
│   ├── useCrypto.ts                    # Manage key pair lifecycle + encrypt/decrypt
│   ├── useChat.ts                      # Chat messages state + realtime subscription
│   ├── usePresence.ts                  # Online presence tracking
│   ├── useTyping.ts                    # Typing indicator logic
│   └── useAuth.ts                      # Auth state + session management
│
├── store/                              # Zustand stores
│   ├── chatStore.ts                    # Active chat, message list, draft messages
│   ├── authStore.ts                    # Current user, session
│   └── uiStore.ts                      # Sidebar open/close, modals, theme
│
├── types/                              # TypeScript types
│   ├── database.ts                     # Supabase generated types (npx supabase gen types)
│   ├── crypto.ts                       # CryptoKey wrappers, EncryptedPayload, etc.
│   ├── chat.ts                         # Message, Conversation, Contact types
│   └── index.ts                        # Re-exports
│
├── __tests__/                          # Test files
│   ├── unit/
│   │   ├── crypto/
│   │   │   ├── generateKeys.test.ts
│   │   │   ├── deriveKey.test.ts
│   │   │   ├── encrypt.test.ts
│   │   │   ├── decrypt.test.ts
│   │   │   ├── keyStore.test.ts
│   │   │   └── utils.test.ts
│   │   └── hooks/
│   │       ├── useCrypto.test.ts
│   │       └── useChat.test.ts
│   ├── integration/
│   │   ├── api/
│   │   │   ├── sendMessage.test.ts
│   │   │   └── auth.test.ts
│   │   └── realtime/
│   │       └── messageSync.test.ts
│   ├── e2e/
│   │   ├── auth.spec.ts
│   │   ├── messaging.spec.ts
│   │   └── encryption.spec.ts
│   └── security/
│       ├── keyLeakage.test.ts
│       ├── ivReuse.test.ts
│       └── tamperDetection.test.ts
│
├── supabase/                           # Supabase project config
│   ├── migrations/
│   │   ├── 001_create_profiles.sql
│   │   ├── 002_create_conversations.sql
│   │   ├── 003_create_messages.sql
│   │   └── 004_create_rls_policies.sql
│   └── config.toml
│
├── public/
│   ├── favicon.ico
│   ├── logo.svg
│   └── og-image.png
│
├── middleware.ts                        # Next.js middleware (auth guard + CSP headers)
├── next.config.js                      # Next.js config
├── vercel.json                         # Vercel deployment config (crons, headers)
├── tailwind.config.ts                  # Tailwind theme customization
├── tsconfig.json
├── package.json
├── .env.local.example                  # Template for environment variables
├── .eslintrc.json
├── vitest.config.ts                    # Vitest configuration
├── playwright.config.ts               # Playwright E2E config
└── README.md
```

---

## 🗄️ Database Schema (Supabase — PostgreSQL)

### Table: `profiles`
```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT,
  public_key TEXT NOT NULL,              -- JWK-encoded ECDH public key
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Realtime
ALTER TABLE profiles REPLICA IDENTITY FULL;

-- RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public profiles are viewable by authenticated users"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);
```

### Table: `conversations`
```sql
CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_a UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  participant_b UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_message_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(participant_a, participant_b)
);

-- RLS
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their conversations"
  ON conversations FOR SELECT
  TO authenticated
  USING (auth.uid() = participant_a OR auth.uid() = participant_b);

CREATE POLICY "Authenticated users can create conversations"
  ON conversations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = participant_a OR auth.uid() = participant_b);
```

### Table: `messages`
```sql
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

-- RLS
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view messages in their conversations"
  ON messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id
      AND (c.participant_a = auth.uid() OR c.participant_b = auth.uid())
    )
  );

CREATE POLICY "Users can insert messages in their conversations"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = conversation_id
      AND (c.participant_a = auth.uid() OR c.participant_b = auth.uid())
    )
  );
```

---

## 🔄 API Design

### Authentication (Supabase-Managed)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/callback` | `GET` | Supabase OAuth callback handler |

> Auth is handled by `@supabase/ssr` middleware — no custom auth endpoints needed.

### Server Actions / API Routes

| Route / Action | Method | Input | Output | Auth |
|----------------|--------|-------|--------|------|
| `createConversation` | Server Action | `{ recipientUsername }` | `{ conversationId }` | Required |
| `sendMessage` | Server Action | `{ conversationId, ciphertext, iv, salt, senderPublicKey }` | `{ messageId }` | Required |
| `getMessages` | Server Action | `{ conversationId, cursor?, limit? }` | `{ messages[], nextCursor }` | Required |
| `getConversations` | Server Action | — | `{ conversations[] }` | Required |
| `searchUsers` | Server Action | `{ query }` | `{ users[] }` | Required |
| `getPublicKey` | Server Action | `{ userId }` | `{ publicKey }` | Required |
| `/api/cron/cleanup` | `POST` | Vercel Cron (secret) | `{ deletedCount }` | CRON_SECRET |

---

## 💻 Implementation Phases (Step-by-Step for AI Agent)

> **IMPORTANT FOR AI AGENT**: Execute these phases IN ORDER. Each phase builds on the previous. Do NOT skip ahead. Verify each phase works before moving to the next.

---

### Phase 0: Project Scaffolding

**Goal**: Set up the project with all dependencies and configuration files.

#### Tasks:
```
0.1  Initialize Next.js project:
     npx -y create-next-app@latest ./ --typescript --tailwind --eslint --app --src=no --import-alias="@/*" --use-npm

0.2  Install dependencies:
     npm install @supabase/supabase-js @supabase/ssr zustand idb

0.3  Install dev dependencies:
     npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom @vitejs/plugin-react playwright @playwright/test

0.4  Create .env.local.example with:
     NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
     NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
     SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
     CRON_SECRET=your_cron_secret

0.5  Create vercel.json:
     {
       "crons": [{
         "path": "/api/cron/cleanup",
         "schedule": "0 */6 * * *"
       }],
       "headers": [{
         "source": "/(.*)",
         "headers": [
           { "key": "X-Content-Type-Options", "value": "nosniff" },
           { "key": "X-Frame-Options", "value": "DENY" },
           { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" }
         ]
       }]
     }

0.6  Create vitest.config.ts with jsdom environment for crypto mocking.

0.7  Create the complete folder structure as defined above (empty files as placeholders).
```

#### Verification:
- `npm run dev` starts without errors
- `npm run build` completes without errors

---

### Phase 1: Cryptography Module

**Goal**: Build and test all crypto functions BEFORE any UI or API work.

#### Tasks:
```
1.1  Implement lib/crypto/utils.ts:
     - arrayBufferToBase64(buffer: ArrayBuffer): string
     - base64ToArrayBuffer(base64: string): ArrayBuffer
     - generateRandomBytes(length: number): Uint8Array

1.2  Implement lib/crypto/generateKeys.ts:
     - generateKeyPair(): Promise<CryptoKeyPair>
     - exportPublicKeyAsJwk(key: CryptoKey): Promise<JsonWebKey>
     - importPublicKeyFromJwk(jwk: JsonWebKey): Promise<CryptoKey>

1.3  Implement lib/crypto/deriveKey.ts:
     - deriveEncryptionKey(privateKey, publicKey, salt): Promise<CryptoKey>
       Uses ECDH → deriveBits → HKDF → AES-256-GCM key

1.4  Implement lib/crypto/encrypt.ts:
     - encryptMessage(key, plaintext): Promise<{ ciphertext: string, iv: string }>
       Returns base64-encoded values

1.5  Implement lib/crypto/decrypt.ts:
     - decryptMessage(key, ciphertext, iv): Promise<string>
       Accepts base64-encoded input

1.6  Implement lib/crypto/keyStore.ts:
     - Uses 'idb' library for IndexedDB
     - storeKeyPair(passphrase, keyPair): Wraps private key via PBKDF2 → AES-KW
     - loadPrivateKey(passphrase): Unwraps and returns CryptoKey
     - getStoredPublicKey(): Returns JWK without passphrase
     - hasStoredKeys(): Boolean check
     - clearKeys(): Wipe stored keys

1.7  Implement lib/crypto/keyExport.ts:
     - publicKeyToBase64(key: CryptoKey): Promise<string>
     - base64ToPublicKey(b64: string): Promise<CryptoKey>
```

#### Verification:
- Run ALL crypto unit tests (see Test Cases section)
- Verify encrypt → decrypt roundtrip produces original plaintext
- Verify two different key pairs derive the same shared key
- Verify wrong key fails to decrypt (throws DOMException)

---

### Phase 2: Supabase Setup & Auth

**Goal**: Database tables, RLS policies, and authentication flow.

#### Tasks:
```
2.1  Set up Supabase project (user provides credentials for .env.local)

2.2  Create SQL migrations:
     - supabase/migrations/001_create_profiles.sql
     - supabase/migrations/002_create_conversations.sql
     - supabase/migrations/003_create_messages.sql
     - supabase/migrations/004_create_rls_policies.sql
     Run these in Supabase SQL editor.

2.3  Implement lib/supabase/client.ts:
     - createBrowserClient() using @supabase/ssr

2.4  Implement lib/supabase/server.ts:
     - createServerClient() for Server Components and API routes

2.5  Implement middleware.ts:
     - Refresh auth token on every request
     - Redirect unauthenticated users to /login
     - Protect /chat/* and /contacts/* routes

2.6  Implement /api/auth/callback/route.ts:
     - Handle Supabase OAuth code exchange

2.7  Build auth UI components:
     - components/auth/LoginForm.tsx (email + password)
     - components/auth/RegisterForm.tsx
       (email + password + username + passphrase for key encryption)
     - On register: generate keys → store in IndexedDB → upload public key to profiles table

2.8  Build app/(auth)/login/page.tsx and register/page.tsx

2.9  Implement hooks/useAuth.ts:
     - Subscribe to auth state changes
     - Auto-redirect on login/logout
```

#### Verification:
- Can register a new user → profile created in DB with public_key
- Can log in → redirected to /chat
- Unauthenticated access to /chat → redirected to /login
- RLS prevents reading other users' private data

---

### Phase 3: Chat UI & Real-time Messaging

**Goal**: Build the full chat experience with E2EE and Realtime.

#### Tasks:
```
3.1  Implement store/chatStore.ts:
     - conversations: Conversation[]
     - activeConversation: string | null
     - messages: Map<conversationId, Message[]>
     - Actions: setActive, addMessage, loadMessages, etc.

3.2  Implement store/authStore.ts:
     - user, session, setUser, clearAuth

3.3  Implement store/uiStore.ts:
     - sidebarOpen, theme, activeModal

3.4  Build UI components (with Tailwind — dark theme, glassmorphism):
     - components/ui/Button.tsx (variants: primary, ghost, danger)
     - components/ui/Input.tsx (with label, error state)
     - components/ui/Avatar.tsx (initials fallback)
     - components/ui/Badge.tsx
     - components/ui/Modal.tsx
     - components/ui/Skeleton.tsx (loading state)
     - components/ui/Toast.tsx (notifications)

3.5  Build chat components:
     - ChatSidebar.tsx: List conversations, search, "New Chat" button
     - ChatWindow.tsx: Message list + input, scrolls to bottom
     - MessageBubble.tsx: Sent/received variants, timestamp, encryption icon
     - MessageInput.tsx: Text area + send button + emoji (optional)
     - TypingIndicator.tsx: Animated dots
     - EncryptionBadge.tsx: Lock icon + "End-to-end encrypted" text

3.6  Build layout:
     - AppShell.tsx: Sidebar + main content (responsive)
     - Header.tsx: App name + user menu
     - OnlineStatus.tsx: Green/gray dot

3.7  Implement hooks/useCrypto.ts:
     - Initialize keys on mount (check IndexedDB, prompt passphrase if needed)
     - encryptFor(recipientPublicKey, plaintext) → EncryptedPayload
     - decryptFrom(senderPublicKey, payload) → string

3.8  Implement hooks/useChat.ts:
     - Load conversation messages
     - Subscribe to Supabase Realtime for new messages
     - On new message event: decrypt and add to store
     - sendMessage(text): encrypt → insert to Supabase

3.9  Implement lib/realtime/messageSubscription.ts:
     - subscribeToConversation(conversationId, onNewMessage)
     - Uses Supabase channel.on('postgres_changes', ...)

3.10 Implement lib/realtime/typingBroadcast.ts:
     - broadcastTyping(conversationId, userId)
     - subscribeTyping(conversationId, onTyping)
     - Uses Supabase Broadcast (no DB writes)

3.11 Implement lib/realtime/presenceChannel.ts:
     - joinPresence(userId)
     - subscribePresence(onSync)
     - Uses Supabase Presence

3.12 Build pages:
     - app/(app)/chat/page.tsx: "Select a conversation" empty state
     - app/(app)/chat/[conversationId]/page.tsx: Full chat view
     - app/(app)/contacts/page.tsx: Search users + start conversation

3.13 Implement Server Actions:
     - createConversation(recipientUsername)
     - sendMessage(conversationId, encryptedPayload)
     - getMessages(conversationId, cursor, limit)
     - getConversations()
     - searchUsers(query)
     - getPublicKey(userId)

3.14 Implement hooks/usePresence.ts and hooks/useTyping.ts
```

#### Verification:
- Two browser tabs can exchange encrypted messages in real-time
- Messages appear as ciphertext in the Supabase dashboard (NOT readable)
- Typing indicator shows when the other user is typing
- Online presence shows correctly
- New conversations can be created by searching for users

---

### Phase 4: Security Hardening & Polish

**Goal**: Production security, performance, and UX polish.

#### Tasks:
```
4.1  Add Content Security Policy (CSP) headers in middleware.ts:
     - default-src 'self'
     - script-src 'self' 'unsafe-eval' (needed for Next.js in dev)
     - connect-src 'self' https://*.supabase.co wss://*.supabase.co
     - style-src 'self' 'unsafe-inline'

4.2  Implement rate limiting on Server Actions:
     - Use in-memory rate limiter or Vercel KV
     - 30 messages per minute per user
     - 5 login attempts per minute per IP

4.3  Input sanitization:
     - Validate all Server Action inputs with Zod schemas
     - Max message length: 4000 characters
     - Username: alphanumeric + underscore, 3-30 chars

4.4  Implement message expiration:
     - UI: Option to set message TTL (1h, 24h, 7d)
     - /api/cron/cleanup: DELETE messages WHERE expires_at < NOW()
     - Protect with CRON_SECRET header validation

4.5  UX Polish:
     - Smooth scroll to bottom on new message
     - Optimistic message sending (show immediately, confirm later)
     - Error toast on send failure
     - Empty states for no conversations, no messages
     - Loading skeletons for initial data fetch
     - Responsive design: mobile sidebar → sheet overlay
     - Dark/light theme toggle

4.6  SEO & Meta:
     - Custom favicon and OG image
     - Meta tags on landing page
     - robots.txt (disallow /chat/*)

4.7  PassphraseModal component:
     - Shown on app load if keys exist but aren't unlocked
     - Strength indicator for passphrase
     - Option to change passphrase in settings

4.8  Settings page:
     - View own public key (copyable)
     - Export key backup
     - Change passphrase
     - Delete account
```

#### Verification:
- All security tests pass (see Test Cases)
- Lighthouse score > 90 on landing page
- Mobile responsive on 375px width
- CSP headers present in response
- Rate limiting blocks excessive requests

---

### Phase 5: Testing & Deployment

**Goal**: Run all tests, fix issues, deploy to Vercel.

#### Tasks:
```
5.1  Run ALL unit tests → all must pass
5.2  Run ALL integration tests → all must pass
5.3  Run ALL E2E tests with Playwright → all must pass
5.4  Run ALL security tests → all must pass
5.5  npm run build → must succeed with zero errors
5.6  Verify .env.local.example is complete
5.7  Push to GitHub
5.8  Import to Vercel:
     - Connect GitHub repo
     - Add environment variables from .env.local
     - Install Supabase Vercel Integration (for auto env sync)
5.9  Deploy → verify production URL works
5.10 Smoke test on production:
     - Register 2 users
     - Exchange messages
     - Verify messages encrypted in DB
     - Verify Realtime works
     - Verify presence works
```

---

## 🧪 Test Cases (Comprehensive)

### Unit Tests — Crypto Module

| # | Test Name | File | Description | Expected Result |
|---|-----------|------|-------------|-----------------|
| U1 | Key pair generation | `generateKeys.test.ts` | Call `generateKeyPair()` | Returns `CryptoKeyPair` with `publicKey` (extractable) and `privateKey` (non-extractable) |
| U2 | Key pair uniqueness | `generateKeys.test.ts` | Generate 2 key pairs | Public keys are different |
| U3 | Public key export/import | `generateKeys.test.ts` | Export as JWK → import back | Imported key matches original when re-exported |
| U4 | Shared secret symmetry | `deriveKey.test.ts` | A derives key with (A.priv, B.pub), B derives with (B.priv, A.pub) | Both derived keys produce identical encryption results |
| U5 | Different salt produces different keys | `deriveKey.test.ts` | Same key pair, two different salts | Derived AES keys are different (encrypt same text → different ciphertext) |
| U6 | Encrypt produces ciphertext | `encrypt.test.ts` | Encrypt "Hello, World!" | Returns non-empty ciphertext string + 12-byte IV (base64) |
| U7 | Ciphertext is not plaintext | `encrypt.test.ts` | Encrypt any text | Base64-decoded ciphertext does not equal original text bytes |
| U8 | Unique IV per encryption | `encrypt.test.ts` | Encrypt same text twice with same key | IVs are different |
| U9 | Decrypt produces plaintext | `decrypt.test.ts` | Encrypt then decrypt "Secure message 🔐" | Returns exact original string including emoji |
| U10 | Decrypt with wrong key fails | `decrypt.test.ts` | Encrypt with key A, decrypt with key B | Throws `DOMException` (OperationError) |
| U11 | Decrypt with tampered ciphertext fails | `decrypt.test.ts` | Flip a bit in ciphertext then decrypt | Throws `DOMException` (authentication tag mismatch) |
| U12 | Decrypt with wrong IV fails | `decrypt.test.ts` | Encrypt normally, decrypt with random IV | Throws error |
| U13 | Empty string encryption | `encrypt.test.ts` | Encrypt `""` | Succeeds, decrypt returns `""` |
| U14 | Long message encryption | `encrypt.test.ts` | Encrypt 10,000 character string | Succeeds, decrypt returns original |
| U15 | Unicode/emoji support | `encrypt.test.ts` | Encrypt "日本語🎌 مرحبا 🔑" | Decrypts to exact original string |
| U16 | ArrayBuffer to Base64 roundtrip | `utils.test.ts` | Convert random bytes to base64 and back | Produces identical ArrayBuffer |
| U17 | Key store: save and load | `keyStore.test.ts` | Store key pair with passphrase, load back | Retrieved public key matches. Private key usable for derive. |
| U18 | Key store: wrong passphrase | `keyStore.test.ts` | Store with "pass1", load with "pass2" | Throws error (unwrap fails) |
| U19 | Key store: hasStoredKeys | `keyStore.test.ts` | Check before/after storing | Returns false then true |
| U20 | Key store: clearKeys | `keyStore.test.ts` | Store keys, clear, check | hasStoredKeys returns false |

### Unit Tests — Hooks

| # | Test Name | File | Description | Expected Result |
|---|-----------|------|-------------|-----------------|
| U21 | useCrypto: initializes keys | `useCrypto.test.ts` | Render hook with mocked IndexedDB | Hook state includes publicKey |
| U22 | useCrypto: encryptFor | `useCrypto.test.ts` | Call encryptFor with recipient key | Returns encrypted payload with ciphertext, iv, salt |
| U23 | useCrypto: decryptFrom | `useCrypto.test.ts` | Decrypt a payload encrypted by another key pair | Returns original plaintext |
| U24 | useChat: loads messages | `useChat.test.ts` | Render with mocked Supabase | Messages array populated |

### Integration Tests

| # | Test Name | File | Description | Expected Result |
|---|-----------|------|-------------|-----------------|
| I1 | Full E2EE roundtrip | `sendMessage.test.ts` | User A encrypts → stores in mock DB → User B fetches → decrypts | Plaintext matches original |
| I2 | Send message API validation | `sendMessage.test.ts` | Send with missing fields | 400 error with validation message |
| I3 | Send message without auth | `sendMessage.test.ts` | Call sendMessage without session | 401 unauthorized |
| I4 | Message pagination | `sendMessage.test.ts` | Insert 50 messages, fetch with limit=20 | Returns 20 messages + nextCursor |
| I5 | Auth registration flow | `auth.test.ts` | Register user → profile created | Profile has username + public_key |
| I6 | Conversation creation | `sendMessage.test.ts` | Create conversation between 2 users | Conversation exists with both participant IDs |
| I7 | Duplicate conversation prevention | `sendMessage.test.ts` | Create same conversation twice | Second attempt returns existing conversation or error |
| I8 | Message expiration cleanup | `sendMessage.test.ts` | Insert expired message → run cleanup | Message deleted from DB |

### E2E Tests (Playwright)

| # | Test Name | File | Description | Expected Result |
|---|-----------|------|-------------|-----------------|
| E1 | User registration flow | `auth.spec.ts` | Fill form → submit → verify redirect | Lands on /chat, profile visible in sidebar |
| E2 | User login flow | `auth.spec.ts` | Login with existing credentials | Lands on /chat |
| E3 | Start new conversation | `messaging.spec.ts` | Search for user → click → chat opens | Chat window shows with empty state |
| E4 | Send and receive message | `messaging.spec.ts` | User A sends "Hello" → User B sees it | Message appears in both windows |
| E5 | Multiple messages in order | `messaging.spec.ts` | Send 5 messages rapidly | All appear in correct chronological order |
| E6 | Encryption verification | `encryption.spec.ts` | Send message → check DB via Supabase API | DB contains only ciphertext, NOT plaintext |
| E7 | Passphrase prompt on reload | `encryption.spec.ts` | Send messages → reload page | Passphrase modal appears, after entry messages are decryptable |
| E8 | Wrong passphrase rejection | `encryption.spec.ts` | Enter wrong passphrase in modal | Error shown, keys not unlocked |

### Security Tests

| # | Test Name | File | Description | Expected Result |
|---|-----------|------|-------------|-----------------|
| S1 | Private key never in network requests | `keyLeakage.test.ts` | Monitor all outgoing requests during a session | No request body/header contains private key material |
| S2 | Private key not in localStorage | `keyLeakage.test.ts` | After key generation, inspect localStorage | No private key data found |
| S3 | IV never reused | `ivReuse.test.ts` | Encrypt 1000 messages with same key | All IVs are unique |
| S4 | Ciphertext tamper detection | `tamperDetection.test.ts` | Modify 1 byte of ciphertext → decrypt | Decryption fails with auth error |
| S5 | IV tamper detection | `tamperDetection.test.ts` | Modify 1 byte of IV → decrypt | Decryption fails |
| S6 | Cross-user message isolation | `keyLeakage.test.ts` | User C tries to decrypt message between A and B | Decryption fails |
| S7 | RLS prevents unauthorized read | `keyLeakage.test.ts` | Query messages table as User C for A-to-B conversation | Returns empty result set |
| S8 | Rate limit enforcement | `keyLeakage.test.ts` | Send 50 messages in 10 seconds | After limit: 429 Too Many Requests |

---

## 🌐 Environment Variables

```env
# .env.local
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# Security
CRON_SECRET=your-secure-random-string-for-cron-jobs

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Vercel Environment Variables (Production)

Set these in Vercel Dashboard → Project → Settings → Environment Variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (mark as sensitive)
- `CRON_SECRET` (mark as sensitive)
- `NEXT_PUBLIC_APP_URL` (set to your Vercel domain)

---

## 🚀 Deployment Checklist (Vercel)

```
PRE-DEPLOY:
[ ] All unit tests pass (npm run test)
[ ] All E2E tests pass (npx playwright test)
[ ] npm run build succeeds with 0 errors and 0 warnings
[ ] .env.local.example is up to date
[ ] All Supabase migrations applied
[ ] RLS policies tested and verified
[ ] CSP headers configured
[ ] Rate limiting active
[ ] No console.log statements with sensitive data
[ ] No hardcoded API keys or secrets

DEPLOY:
[ ] Push to GitHub (main branch)
[ ] Import project in Vercel
[ ] Connect Supabase Vercel Integration
[ ] Set environment variables
[ ] Deploy
[ ] Verify custom domain (if applicable)

POST-DEPLOY:
[ ] Smoke test: Register → Login → Chat → Verify E2EE
[ ] Check Vercel Cron is registered (/api/cron/cleanup)
[ ] Verify security headers (use securityheaders.com)
[ ] Monitor error logs in Vercel dashboard
[ ] Test on mobile device
```

---

## 🎨 UI/UX Design Guidelines

### Theme
- **Dark mode by default** (moody, secure feel — like Signal)
- Primary accent: Electric blue (`#3B82F6`) or Emerald (`#10B981`)
- Background: Deep charcoal (`#0F172A`) with glassmorphism cards
- Text: White (`#F8FAFC`) / Gray (`#94A3B8`)
- Message bubbles: Sent = accent color, Received = dark glass card

### Typography
- Font: `Inter` from Google Fonts
- Headings: `font-bold`, message text: `font-normal`

### Key Visual Elements
- Lock icon on every conversation (E2EE indicator)
- Animated gradient on landing page hero
- Subtle pulse animation on online status dot
- Smooth slide-in transitions for messages
- Glass-effect sidebar on desktop, sheet on mobile
- Skeleton loading states for all async content

---

## ⚠️ Known Challenges & Mitigations

| Challenge | Mitigation |
|-----------|------------|
| Web Crypto API not available in SSR (Node.js) | All crypto operations run only in Client Components (`"use client"`) |
| IndexedDB not available in SSR | Gate IndexedDB access behind `typeof window !== 'undefined'` |
| Key loss if browser data cleared | Provide key export/backup feature in settings |
| Man-in-the-Middle on public key exchange | Display "safety number" (hash of both public keys) for manual verification |
| Supabase Realtime connection limits (free tier: 200) | Use a single multiplexed Realtime connection per client |
| Message ordering with concurrent sends | Use `created_at` timestamp from server (Supabase auto-sets) |
| Browser tab going to sleep | Reconnect Realtime subscription on visibility change |

---

## 🔥 Phase 2+ Features (Post-MVP)

### Phase 2 — Enhanced Security
- Forward secrecy via ephemeral keys per message (Double Ratchet lite)
- Safety number verification UI (QR code + numeric comparison)
- Key rotation on compromise detection
- Encrypted file attachments (images, documents)

### Phase 3 — Advanced Features
- Group chats with shared key distribution
- Voice message encryption
- Message reactions (encrypted metadata)
- Read receipts (encrypted)
- P2P via WebRTC for ultra-low latency

---

## 📋 Summary for AI Agent

> **To the AI agent executing this plan:**
>
> 1. **Read this entire document** before writing any code
> 2. **Execute phases 0-5 in strict order** — each depends on the previous
> 3. **Use the exact file paths** in the folder structure section
> 4. **Copy the SQL migrations exactly** — they include RLS policies
> 5. **Implement crypto functions FIRST** (Phase 1) and write tests for them before ANY UI work
> 6. **Use the code snippets** in the Cryptography Design section as your starting implementation
> 7. **All encryption/decryption happens client-side** in `"use client"` components
> 8. **Never send private keys** to any API endpoint or server component
> 9. **Run tests after each phase** before moving to the next
> 10. **Use Tailwind CSS** with the dark theme described in UI/UX section
> 11. **The app must `npm run build` successfully** before considering any phase complete
> 12. **Follow the test cases table exactly** — each test has a specific expected result
> 13. **Ask the user for Supabase credentials** when you reach Phase 2

---

*End of PlanningV2. This document is the single source of truth for the Secure Messaging App project.*
