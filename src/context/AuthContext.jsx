import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../services/firebase';
import {
  ensureUserProfile,
  getUserProfile,
  getWatchlist,
  addToWatchlist,
  removeFromWatchlist,
  updateWatchlistItem,
} from '../services/firestoreService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [watchlist, setWatchlist] = useState([]);
  const [loading, setLoading] = useState(isFirebaseConfigured);

  const loadUserWorkspace = useCallback(async (firebaseUser) => {
    if (!firebaseUser) {
      setProfile(null);
      setWatchlist([]);
      return;
    }
    try {
      const userProfile = await ensureUserProfile(firebaseUser);
      setProfile(userProfile);
      const list = await getWatchlist(firebaseUser.uid);
      setWatchlist(list);
    } catch (err) {
      console.error('Failed to sync user workspace:', err);
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await loadUserWorkspace(firebaseUser);
      } else {
        setProfile(null);
        setWatchlist([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [loadUserWorkspace]);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    const latest = await getUserProfile(user.uid);
    if (latest) setProfile(latest);
    const list = await getWatchlist(user.uid);
    setWatchlist(list);
  }, [user]);

  const signInWithEmail = async (email, password) => {
    if (!auth) throw new Error('Firebase Auth is not configured.');
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return cred.user;
  };

  const signUpWithEmail = async (email, password, displayName) => {
    if (!auth) throw new Error('Firebase Auth is not configured.');
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    if (displayName) {
      await updateProfile(cred.user, { displayName });
    }
    await loadUserWorkspace(cred.user);
    return cred.user;
  };

  const signInWithGoogle = async () => {
    if (!auth || !googleProvider) throw new Error('Firebase Auth is not configured.');
    const cred = await signInWithPopup(auth, googleProvider);
    return cred.user;
  };

  const resetPassword = async (email) => {
    if (!auth) throw new Error('Firebase Auth is not configured.');
    await sendPasswordResetEmail(auth, email);
  };

  const logout = async () => {
    if (!auth) return;
    await signOut(auth);
  };

  const isMovieInWatchlist = useCallback(
    (movieId) => watchlist.some((item) => String(item.movieId) === String(movieId)),
    [watchlist]
  );

  const toggleWatchlist = useCallback(
    async (movie) => {
      if (!user) {
        throw new Error('AUTH_REQUIRED');
      }
      const key = String(movie.id);
      if (isMovieInWatchlist(key)) {
        await removeFromWatchlist(user.uid, key);
        setWatchlist((prev) => prev.filter((item) => String(item.movieId) !== key));
        return false;
      }
      const created = await addToWatchlist(user.uid, movie);
      setWatchlist((prev) => [created, ...prev.filter((i) => String(i.movieId) !== key)]);
      return true;
    },
    [user, isMovieInWatchlist]
  );

  const setWatchlistStatus = useCallback(
    async (movieId, status) => {
      if (!user) return;
      await updateWatchlistItem(user.uid, movieId, { status });
      setWatchlist((prev) =>
        prev.map((item) => (String(item.movieId) === String(movieId) ? { ...item, status } : item))
      );
    },
    [user]
  );

  const value = {
    user,
    profile,
    watchlist,
    loading,
    isAdmin: profile?.role === 'admin',
    isFirebaseConfigured,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    resetPassword,
    logout,
    refreshProfile,
    isMovieInWatchlist,
    toggleWatchlist,
    setWatchlistStatus,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
