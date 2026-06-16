# Task Manager

A real-time task manager built with **Next.js (App Router)**, **Supabase**, and **TypeScript**.

## Features

- 🔐 **Auth** — Login & Register via Supabase Auth
- 🌙 **Dark theme** UI, mobile responsive
- ✅ **Dashboard** — list your tasks (title, status, created date), add tasks, click a task to toggle `todo` ⇄ `done`
- ⚡ **Realtime** — open the app in two tabs; changes in one appear instantly in the other (Supabase Realtime)
- 🛡️ **Row Level Security** — users only ever see their own tasks
- 🚧 **Middleware auth protection** — protected routes are guarded in `middleware.ts`, not client-side
- 🧩 **TypeScript** with `strict` + `noImplicitAny` (no `any`)

## Tech

- Next.js 15 (App Router, Server Components)
- `@supabase/ssr` for cookie-based auth across server, client, and middleware
- Supabase Postgres + Auth + Realtime

## Database schema

```sql
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) > 0 and char_length(title) <= 500),
  status text not null default 'todo' check (status in ('todo','done')),
  created_at timestamptz not null default now()
);
```

RLS is enabled with policies restricting `select / insert / update / delete` to
`auth.uid() = user_id`. The table is added to the `supabase_realtime` publication.

## Local development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy env and fill in your Supabase project values:
   ```bash
   cp .env.example .env.local
   ```
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://<your-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
   ```
3. Run:
   ```bash
   npm run dev
   ```
   Open http://localhost:3000

## Deploy (Vercel)

1. Push to GitHub and import the repo in Vercel.
2. Add the two environment variables above in **Project Settings → Environment Variables**.
3. Deploy.

## Project structure

```
app/
  layout.tsx
  page.tsx              # redirects to /dashboard (middleware guards it)
  login/                # login + register (client)
  dashboard/            # protected; server fetch + realtime client list
lib/
  supabase/
    client.ts           # browser client
    server.ts           # server client (cookies)
    middleware.ts       # session refresh + auth redirects
  database.types.ts     # generated Supabase types
  types.ts
middleware.ts           # route protection
```
