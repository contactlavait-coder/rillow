/**
 * Server-side listings.
 *
 * The app's listing object is wide and changes shape as features land, so it is
 * stored whole in a `data` jsonb column rather than spread across fixed
 * columns. Only the fields the database actually needs to reason about --
 * ownership, moderation status, terms acceptance -- get real columns and
 * indexes. That keeps `filters.js` working against the same object shape it
 * always has, with no rewrite.
 *
 * Every function here is a no-op returning null/[] when Supabase is not
 * configured, so the browser-only path keeps working untouched.
 */
import { isSupabaseConfigured, supabaseConfig } from '../auth/supabaseProvider';

let clientPromise = null;
async function getClient() {
  if (!isSupabaseConfigured()) return null;
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) => createClient(
      supabaseConfig.url,
      supabaseConfig.anonKey,
      { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } },
    ));
  }
  return clientPromise;
}

export const listingsAreRemote = () => isSupabaseConfigured();

/** Rows the current visitor may see: everything approved, plus their own. */
export async function fetchListings() {
  const sb = await getClient();
  if (!sb) return [];
  const { data, error } = await sb
    .from('listing_posts')
    .select('id, status, data, rejected_reason, created_at')
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) throw error;
  return (data || []).map(shape);
}

/** Pending queue for moderators. RLS returns nothing for non-admins. */
export async function fetchForReview() {
  const sb = await getClient();
  if (!sb) return [];
  const { data, error } = await sb
    .from('listing_posts')
    .select('id, status, data, rejected_reason, created_at, owner_id')
    .in('status', ['pending', 'rejected'])
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map((r) => ({ ...shape(r), ownerId: r.owner_id }));
}

/**
 * Publish. `status` starts at 'pending' by default in the database, so a new
 * listing is not publicly visible until a moderator approves it, and the
 * insert policy refuses the row outright unless the terms were accepted.
 */
export async function createListing(listing) {
  const sb = await getClient();
  if (!sb) return null;
  const { data: auth } = await sb.auth.getUser();
  const user = auth?.user;
  if (!user) throw new Error('not-authenticated');

  const { data, error } = await sb
    .from('listing_posts')
    .insert({
      id: listing.id,
      owner_id: user.id,
      data: listing,
      terms_accepted_at: new Date().toISOString(),
    })
    .select('id, status, data, rejected_reason, created_at')
    .single();
  if (error) throw error;
  return shape(data);
}

/** Moderator actions. RLS enforces that only an owner or admin gets through. */
export async function setListingStatus(id, status, rejectedReason = null) {
  const sb = await getClient();
  if (!sb) return null;
  const { error } = await sb
    .from('listing_posts')
    .update({ status, rejected_reason: rejectedReason })
    .eq('id', id);
  if (error) throw error;
  return true;
}

export async function deleteListing(id) {
  const sb = await getClient();
  if (!sb) return null;
  const { error } = await sb.from('listing_posts').delete().eq('id', id);
  if (error) throw error;
  return true;
}

/** Flatten a row back into the listing object the rest of the app expects. */
function shape(row) {
  return {
    ...row.data,
    id: row.id,
    moderation: {
      status: row.status,
      rejectedReason: row.rejected_reason || '',
      createdAt: row.created_at,
    },
  };
}

/** Is the signed-in visitor a moderator? Backed by the same SQL function RLS uses. */
export async function checkIsAdmin() {
  const sb = await getClient();
  if (!sb) return false;
  const { data, error } = await sb.rpc('is_admin');
  if (error) return false;
  return Boolean(data);
}

/** Signups, newest first. RLS returns only your own row unless you are admin. */
export async function fetchProfiles() {
  const sb = await getClient();
  if (!sb) return [];
  const { data, error } = await sb
    .from('profiles')
    .select('id, name, email, phone, city, role, created_at')
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) throw error;
  return data || [];
}

/**
 * Contact form. Anyone may insert -- the RLS policy allows an anonymous write
 * but no read, so a visitor can send a message and nobody but a moderator can
 * ever read the inbox back out.
 */
export async function sendContactMessage({ name, email, phone, topic, message }) {
  const sb = await getClient();
  if (!sb) return null;
  const { error } = await sb.from('contact_messages').insert({
    name: name || null,
    email: email || null,
    phone: phone || null,
    topic: topic || null,
    message,
  });
  if (error) throw error;
  return true;
}

/** Moderator inbox, newest first. */
export async function fetchContactMessages() {
  const sb = await getClient();
  if (!sb) return [];
  const { data, error } = await sb
    .from('contact_messages')
    .select('id, name, email, phone, topic, message, handled, created_at')
    .order('created_at', { ascending: false })
    .limit(300);
  if (error) throw error;
  return data || [];
}

export async function markContactHandled(id, handled) {
  const sb = await getClient();
  if (!sb) return null;
  const { error } = await sb.from('contact_messages').update({ handled }).eq('id', id);
  if (error) throw error;
  return true;
}
