import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { readLS, writeLS } from './storage';
import { setExtraListings } from './filters';
import { createListing as createRemote, fetchListings, listingsAreRemote } from './listings/remote';

/**
 * All client-side user state in one place: saved homes, saved searches,
 * compare tray, booked viewings, recently viewed. Persisted to localStorage,
 * degrades to in-memory when storage is unavailable.
 */
const StoreCtx = createContext(null);
const MAX_COMPARE = 4;
const MAX_RECENT = 12;

export function StoreProvider({ children }) {
  const [saved, setSaved] = useState(() => readLS('rillow.saved', []));
  const [searches, setSearches] = useState(() => readLS('rillow.searches', []));
  const [compare, setCompare] = useState(() => readLS('rillow.compare', []));
  const [bookings, setBookings] = useState(() => readLS('rillow.bookings', []));
  const [recent, setRecent] = useState(() => readLS('rillow.recent', []));
  const [myListings, setMyListings] = useState(() => readLS('rillow.myListings', []));
  const [messages, setMessages] = useState(() => readLS('rillow.messages', []));
  const [toast, setToast] = useState(null);

  // Publish user listings into the search index before first paint so a
  // direct link to a just-created listing resolves on a cold load.
  const [listingsVersion, setListingsVersion] = useState(0);
  useState(() => { setExtraListings(readLS('rillow.myListings', [])); return 0; });

  // With Supabase configured, listings live on the server: pull the approved
  // set (plus this visitor's own, whatever their status) once on mount. The
  // localStorage copy stays as the offline/demo path and as an optimistic
  // cache, so a failed fetch degrades instead of emptying the site.
  const [remoteReady, setRemoteReady] = useState(!listingsAreRemote());
  useEffect(() => {
    if (!listingsAreRemote()) return undefined;
    let alive = true;
    fetchListings()
      .then((rows) => {
        if (!alive) return;
        setMyListings(rows);
        setRemoteReady(true);
      })
      .catch(() => { if (alive) setRemoteReady(true); });
    return () => { alive = false; };
  }, []);

  useEffect(() => writeLS('rillow.saved', saved), [saved]);
  useEffect(() => writeLS('rillow.searches', searches), [searches]);
  useEffect(() => writeLS('rillow.compare', compare), [compare]);
  useEffect(() => writeLS('rillow.bookings', bookings), [bookings]);
  useEffect(() => writeLS('rillow.recent', recent), [recent]);
  useEffect(() => {
    writeLS('rillow.myListings', myListings);
    setExtraListings(myListings);
    setListingsVersion((v) => v + 1);
  }, [myListings]);
  useEffect(() => writeLS('rillow.messages', messages), [messages]);

  const notify = useCallback((message, tone = 'ok') => {
    setToast({ message, tone, key: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(id);
  }, [toast]);

  const value = useMemo(() => ({
    saved,
    isSaved: (id) => saved.includes(id),
    toggleSaved: (id) => {
      setSaved((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev]));
      return !saved.includes(id);
    },
    clearSaved: () => setSaved([]),

    searches,
    saveSearch: (entry) => setSearches((prev) => [{ ...entry, id: `s-${Date.now()}` }, ...prev].slice(0, 20)),
    removeSearch: (id) => setSearches((prev) => prev.filter((s) => s.id !== id)),

    compare,
    inCompare: (id) => compare.includes(id),
    toggleCompare: (id) => {
      let result = 'added';
      setCompare((prev) => {
        if (prev.includes(id)) { result = 'removed'; return prev.filter((x) => x !== id); }
        if (prev.length >= MAX_COMPARE) { result = 'full'; return prev; }
        return [...prev, id];
      });
      return result;
    },
    clearCompare: () => setCompare([]),
    maxCompare: MAX_COMPARE,

    bookings,
    addBooking: (b) => setBookings((prev) => [{ ...b, id: `b-${Date.now()}`, created: new Date().toISOString() }, ...prev]),
    removeBooking: (id) => setBookings((prev) => prev.filter((b) => b.id !== id)),

    recent,
    pushRecent: (id) => setRecent((prev) => [id, ...prev.filter((x) => x !== id)].slice(0, MAX_RECENT)),

    myListings,
    listingsVersion,
    remoteListings: listingsAreRemote(),
    remoteReady,
    /**
     * Optimistic insert. Locally the listing appears immediately; on the
     * server it lands as 'pending' and stays invisible to everyone else until
     * a moderator approves it. If the insert fails we roll it back rather than
     * leave a listing that looks published but is not.
     */
    addListing: async (listing) => {
      if (!listingsAreRemote()) {
        setMyListings((prev) => [listing, ...prev]);
        return { ok: true, status: 'active' };
      }
      setMyListings((prev) => [{ ...listing, moderation: { status: 'pending' } }, ...prev]);
      try {
        const saved = await createRemote(listing);
        setMyListings((prev) => prev.map((l) => (l.id === listing.id ? saved : l)));
        return { ok: true, status: saved?.moderation?.status || 'pending' };
      } catch (e) {
        setMyListings((prev) => prev.filter((l) => l.id !== listing.id));
        return { ok: false, error: e.message || 'save-failed' };
      }
    },
    updateListing: (id, patch) => setMyListings((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l))),
    removeListing: (id) => setMyListings((prev) => prev.filter((l) => l.id !== id)),

    messages,
    addMessage: (m) => setMessages((prev) => [{ ...m, id: `m-${Date.now()}`, created: new Date().toISOString() }, ...prev]),

    toast,
    notify,
  }), [saved, searches, compare, bookings, recent, myListings, listingsVersion, messages, toast, notify, remoteReady]);

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreCtx);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}
