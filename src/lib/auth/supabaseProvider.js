/**
 * Supabase auth provider — the real backend path.
 *
 * Activates automatically when VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are
 * present at build time (Netlify → Site configuration → Environment variables).
 * With no credentials the app falls back to the browser-only provider and says
 * so in the UI, so the site never hard-fails on a missing service.
 *
 * The client library is imported dynamically so it only enters the bundle as a
 * separate chunk, and only downloads when a project is actually configured.
 *
 * Expected schema — see docs/AUTH.md for the full migration:
 *
 *   create table public.profiles (
 *     id uuid primary key references auth.users on delete cascade,
 *     name text, phone text, city text,
 *     role text default 'user',
 *     created_at timestamptz default now()
 *   );
 *   alter table public.profiles enable row level security;
 *   create policy "own profile" on public.profiles
 *     for all using (auth.uid() = id) with check (auth.uid() = id);
 */
export const supabaseConfig = {
  url: import.meta.env?.VITE_SUPABASE_URL || '',
  anonKey: import.meta.env?.VITE_SUPABASE_ANON_KEY || '',
};

export const isSupabaseConfigured = () => Boolean(supabaseConfig.url && supabaseConfig.anonKey);

let clientPromise = null;
async function getClient() {
  if (!isSupabaseConfigured()) throw new Error('supabase-not-configured');
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) => createClient(
      supabaseConfig.url,
      supabaseConfig.anonKey,
      { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } },
    ));
  }
  return clientPromise;
}

/** Map a Supabase user + profile row onto the shape the app uses everywhere. */
function shape(user, profile) {
  return {
    id: user.id,
    email: user.email,
    name: profile?.name || user.user_metadata?.name || (user.email || '').split('@')[0],
    phone: profile?.phone || user.user_metadata?.phone || '',
    city: profile?.city || '',
    role: profile?.role || 'user',
    createdAt: user.created_at,
  };
}

async function loadProfile(sb, id) {
  const { data } = await sb.from('profiles').select('name, phone, city, role').eq('id', id).maybeSingle();
  return data || null;
}

/** Translate Supabase errors into the same codes the local provider throws. */
function translate(error) {
  const msg = (error?.message || '').toLowerCase();
  if (msg.includes('already registered') || msg.includes('already exists')) return new Error('email-taken');
  if (msg.includes('invalid login')) return new Error('bad-credentials');
  if (msg.includes('password')) return new Error('weak-password');
  if (msg.includes('email')) return new Error('invalid-email');
  return new Error(error?.message || 'auth-failed');
}

export const supabaseProvider = {
  id: 'supabase',
  label: 'Supabase',

  async getSession() {
    const sb = await getClient();
    const { data } = await sb.auth.getSession();
    const user = data?.session?.user;
    if (!user) return null;
    return shape(user, await loadProfile(sb, user.id));
  },

  /** Live session changes (other tab, token refresh, magic-link return). */
  async onChange(cb) {
    const sb = await getClient();
    const { data } = sb.auth.onAuthStateChange(async (_event, session) => {
      const user = session?.user;
      cb(user ? shape(user, await loadProfile(sb, user.id)) : null);
    });
    return () => data?.subscription?.unsubscribe?.();
  },

  async signUp({ email, password, name, phone, city }) {
    const sb = await getClient();
    const { data, error } = await sb.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      // city travels in the metadata too: with email confirmation enabled there
      // is no session at signup, so the upsert below never runs and the
      // on_auth_user_created trigger is what actually writes the profile row.
      options: { data: { name, phone, city } },
    });
    if (error) throw translate(error);
    const user = data.user;
    // With email confirmation switched on, Supabase returns a user but no
    // session. There is no authenticated context yet, so the profile row is
    // written by the on_auth_user_created trigger instead of the upsert below,
    // and the visitor must be told to check their inbox rather than be treated
    // as signed in.
    if (!user || !data.session) throw new Error('confirm-email');
    await sb.from('profiles').upsert({ id: user.id, name, phone, city, role: 'user' });
    return shape(user, { name, phone, city, role: 'user' });
  },

  async signIn({ email, password }) {
    const sb = await getClient();
    const { data, error } = await sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error) throw translate(error);
    return shape(data.user, await loadProfile(sb, data.user.id));
  },

  async signOut() {
    const sb = await getClient();
    await sb.auth.signOut();
  },

  async updateProfile(patch) {
    const sb = await getClient();
    const { data } = await sb.auth.getUser();
    const user = data?.user;
    if (!user) throw new Error('not-authenticated');
    const row = { id: user.id, ...patch };
    const { error } = await sb.from('profiles').upsert(row);
    if (error) throw translate(error);
    return shape(user, await loadProfile(sb, user.id));
  },

  async changePassword({ next }) {
    const sb = await getClient();
    const { error } = await sb.auth.updateUser({ password: next });
    if (error) throw translate(error);
    return true;
  },
};
