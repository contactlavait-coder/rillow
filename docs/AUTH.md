# Accounts and authentication

Rillow has one auth surface (`src/lib/auth/index.jsx`) and two interchangeable
backends behind it. Which one is live is decided at build time by whether
Supabase credentials are present, and the UI tells the user which they are on.

| | Browser provider (default) | Supabase provider |
|---|---|---|
| File | `src/lib/auth/localProvider.js` | `src/lib/auth/supabaseProvider.js` |
| Accounts work across devices | no | yes |
| Password storage | PBKDF2-SHA256, 150k iterations, per-user random salt, via WebCrypto | Supabase GoTrue (bcrypt, server-side) |
| Needs a service | no | yes |
| Shown to the user as | "Demo mode: your account lives only in this browser" | "Accounts run on Supabase" |

The app never sees a password after the call: `signUp` / `signIn` return a
normalised user object — `{ id, email, name, phone, city, role, createdAt }` —
and everything downstream works against that shape regardless of provider.

## Turning on the real backend

1. Create a project at supabase.com.
2. Run this migration in the SQL editor:

   ```sql
   create table public.profiles (
     id         uuid primary key references auth.users on delete cascade,
     name       text,
     phone      text,
     city       text,
     role       text default 'user',
     created_at timestamptz default now()
   );

   alter table public.profiles enable row level security;

   create policy "own profile"
     on public.profiles
     for all
     using (auth.uid() = id)
     with check (auth.uid() = id);
   ```

3. In Netlify → Site configuration → Environment variables, add:

   ```
   VITE_SUPABASE_URL       = https://<project>.supabase.co
   VITE_SUPABASE_ANON_KEY  = <anon public key>
   ```

4. Redeploy. `isSupabaseConfigured()` flips, the Supabase client is imported as
   its own chunk, and every sign-in becomes a real one. No code change.

Locally, put the same two variables in a `.env.local` file at the project root.

Only the **anon** key belongs in these variables — it is designed to be public
and is what row-level security is written against. The service-role key must
never appear in a client build.

## What is not implemented

- **Password reset.** Supabase provides `resetPasswordForEmail`; wiring it needs
  a redirect page, which this build does not have. The browser provider cannot
  offer reset at all — there is no channel to send a link over, and the UI does
  not pretend otherwise.
- **Email confirmation.** If Supabase is configured with confirmations on,
  `signUp` throws `confirm-email` and the UI shows "check your inbox". The flow
  after clicking the link works because `detectSessionInUrl` is enabled.
- **OAuth providers.** `signInWithOAuth` would slot into the same provider
  interface; no UI exists for it.
- **Server-side listing storage.** Listings a user publishes are held in
  `localStorage` under `rillow.myListings` even when Supabase is configured.
  Moving them server-side means a `listings` table plus swapping the store's
  `addListing` for an insert — see `docs/DATA.md`.

## Storage keys

| Key | Contents |
|---|---|
| `rillow.auth.users` | browser-provider accounts (salt + digest, never a password) |
| `rillow.auth.session` | `{ userId, expires }`, 30-day window |
| `rillow.myListings` | listings published by this visitor |
| `rillow.messages` | contact-form submissions |
| `rillow.saved` / `.searches` / `.compare` / `.bookings` / `.recent` | product state |

All of it goes through `src/lib/storage.js`, which probes for a usable
`localStorage` and falls back to an in-memory map — private-mode Safari and
blocked-storage browsers degrade instead of throwing.
