# SecureChats - Zero-Knowledge E2EE Messaging App

A highly secure, real-time messaging application built with **Next.js 15**, **Supabase**, and the native **Web Cryptography API**. This project ensures that all messages are completely end-to-end encrypted (E2EE), meaning the server never sees your plaintext messages.

## Features
- 🔒 **Zero-Knowledge Architecture:** Your private keys never leave your device. They are stored locally in `IndexedDB` and encrypted with a user-defined passphrase.
- 🔑 **Hardware-Level Math:** Uses standard `ECDH P-256` for secure key exchange and `AES-256-GCM` for encrypting individual message payloads.
- ⚡ **Real-time Sync & Presence:** Powered by Supabase Realtime for instant message delivery, live typing indicators, and online presence.
- 🛡️ **Perfect Forward Secrecy (PFS):** Automatically generates a fresh, randomized cryptographic salt for every single message.
- 🎨 **Modern Interface:** Built with Tailwind CSS and Next.js App Router for a gorgeous, responsive, glassmorphic UI.

## Tech Stack
- **Frontend Framework:** Next.js 15 (App Router, Server Components)
- **Styling:** Tailwind CSS + Lucide Icons
- **State Management:** Zustand
- **Database & Auth:** Supabase (PostgreSQL, Row Level Security, Auth)
- **Cryptography:** Native `window.crypto.subtle` API

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js (v18 or higher)
- A [Supabase](https://supabase.com/) account
- Git

### 2. Configure Supabase Database
You must set up the database schema and enable Realtime before running the app.
1. Create a new Supabase project.
2. Go to the **SQL Editor** in your Supabase dashboard.
3. Copy and run the contents of `supabase_init.sql` (located in the root of this project).
   - *This creates the `profiles`, `conversations`, and `messages` tables, alongside the strict Row-Level Security (RLS) policies.*
4. Disable "Confirm Email" in the Supabase Authentication settings to bypass SMTP limits during local testing.

### 3. Environment Variables
Create a `.env.local` file in the root of the project and add your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 4. Install & Run
Run the following commands in your terminal:

```bash
# Install dependencies
npm install

# Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Testing the App Locally
Because the app relies heavily on browser-native storage (IndexedDB) for secure cryptography, you must test between two different users using isolated sessions.
1. Open normal Chrome. Register a user (e.g., "Zoro").
2. Open an Incognito Window (or another browser). Register a 2nd user (e.g., "Pain").
3. Start a new secure chat with the exact username.
4. Input your Passphrase to unlock the keys, and start chatting securely!

## Resetting Data
If you encounter testing ghost-sessions or need to clear the database, run `reset.sql` in the Supabase SQL editor to completely wipe the schema data and restart.

## License
MIT License. Created by Jayesh.
