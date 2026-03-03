# ⚡ DANGER Messenger

Real-time messenger built with Next.js 14 App Router, Supabase, and TailwindCSS.

## Quick Start

### 1. Supabase Setup

1. Create project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** → paste and run `supabase/schema.sql`
3. Go to **Database → Replication** → enable realtime for `messages` and `reactions` tables
4. Go to **Authentication → Settings** → set your Site URL

### 2. Environment Variables

Create `.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Find these in Supabase: **Settings → API**

### 3. Run locally

```bash
npm install
npm run dev
```

### 4. Deploy to Vercel

1. Push to GitHub
2. Import on [vercel.com](https://vercel.com)
3. Add the two env vars in Vercel project settings
4. Deploy ✅

## Features

- ⚡ Real-time messages (Supabase Realtime)
- 💬 Direct messages + 📢 Channels
- ⭐ Favorite messages
- 😊 Emoji reactions
- 📷 Image sharing
- 🔍 User search by @username
- ⚙️ Profile editor (avatar, bio, status)
- 📱 Mobile responsive

## Architecture

```
lib/database.types.ts  ← single source of truth for all DB types
lib/supabase.ts        ← client-side only (createClientComponentClient)
lib/supabase-server.ts ← server-side only (createServerComponentClient + cookies)

app/                   ← Next.js App Router pages
components/            ← React client components
supabase/schema.sql    ← idempotent DB schema (safe to re-run)
```
