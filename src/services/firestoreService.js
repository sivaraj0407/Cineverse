import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  increment,
} from 'firebase/firestore';
import { db } from './firebase';
import { STARTER_QUIZ_QUESTIONS } from '../data/seedQuizData';
import { getMovieCredits, getImageUrl, isTmdbConfigured, searchPeople } from './tmdb';

function requireDb() {
  if (!db) {
    throw new Error('Firebase Firestore is not configured. Configure your Firebase credentials first.');
  }
  return db;
}

function getConfiguredAdminEmails() {
  const raw = import.meta.env.VITE_ADMIN_EMAILS || '';
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

// ==================== USER PROFILES ====================

export async function ensureUserProfile(firebaseUser) {
  const database = requireDb();
  const userRef = doc(database, 'users', firebaseUser.uid);
  const snap = await getDoc(userRef);

  const adminEmails = getConfiguredAdminEmails();
  const isPresetAdmin = firebaseUser.email && adminEmails.includes(firebaseUser.email.toLowerCase());

  if (!snap.exists()) {
    // Check if this is the very first user in the database so initial setup can grant admin easily
    let isFirstUser = false;
    try {
      const existingUsers = await getDocs(query(collection(database, 'users'), limit(1)));
      isFirstUser = existingUsers.empty;
    } catch {
      isFirstUser = false;
    }

    const profile = {
      uid: firebaseUser.uid,
      email: firebaseUser.email || '',
      displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Cinephile',
      photoURL: firebaseUser.photoURL || '',
      role: isPresetAdmin || isFirstUser ? 'admin' : 'user',
      favoriteCategory: 'Hollywood',
      totalScore: 0,
      quizzesPlayed: 0,
      bestScore: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(userRef, profile);
    return { ...profile, id: firebaseUser.uid };
  }

  const data = snap.data();
  if (isPresetAdmin && data.role !== 'admin') {
    await updateDoc(userRef, { role: 'admin', updatedAt: serverTimestamp() });
    return { ...data, role: 'admin', id: snap.id };
  }

  return { ...data, id: snap.id };
}

export async function getUserProfile(uid) {
  const database = requireDb();
  const snap = await getDoc(doc(database, 'users', uid));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export async function updateUserProfile(uid, updates) {
  const database = requireDb();
  const userRef = doc(database, 'users', uid);
  await updateDoc(userRef, {
    ...updates,
    updatedAt: serverTimestamp(),
  });
  return getUserProfile(uid);
}

export async function getAllUsers() {
  const database = requireDb();
  const snap = await getDocs(collection(database, 'users'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function updateUserRole(uid, role) {
  const database = requireDb();
  await updateDoc(doc(database, 'users', uid), {
    role,
    updatedAt: serverTimestamp(),
  });
}

// ==================== WATCHLIST ====================

export async function getWatchlist(uid) {
  const database = requireDb();
  const colRef = collection(database, 'users', uid, 'watchlist');
  const snap = await getDocs(colRef);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.addedAtMs || 0) - (a.addedAtMs || 0));
}

export async function addToWatchlist(uid, movie) {
  const database = requireDb();
  const key = String(movie.id);
  const itemRef = doc(database, 'users', uid, 'watchlist', key);
  const payload = {
    movieId: key,
    tmdbId: movie.tmdbId || null,
    source: movie.source || 'tmdb',
    title: movie.title,
    posterUrl: movie.posterUrl || '',
    backdropUrl: movie.backdropUrl || '',
    rating: movie.rating || 0,
    releaseYear: movie.releaseYear || '',
    genres: movie.genres || [],
    category: movie.category || 'Hollywood',
    overview: movie.overview || '',
    ottProviders: movie.ottProviders || [],
    status: 'to_watch',
    addedAtMs: Date.now(),
    addedAt: serverTimestamp(),
  };
  await setDoc(itemRef, payload, { merge: true });
  return { id: key, ...payload };
}

export async function updateWatchlistItem(uid, movieKey, updates) {
  const database = requireDb();
  await updateDoc(doc(database, 'users', uid, 'watchlist', String(movieKey)), updates);
}

export async function removeFromWatchlist(uid, movieKey) {
  const database = requireDb();
  await deleteDoc(doc(database, 'users', uid, 'watchlist', String(movieKey)));
}

// ==================== ADMIN MOVIES & OTT LINKS ====================

export async function getCustomMovies() {
  const database = requireDb();
  const snap = await getDocs(collection(database, 'movies'));
  return snap.docs
    .map((d) => ({ id: d.id, source: 'custom', ...d.data() }))
    .sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
}

export async function saveCustomMovie(movieData, movieDocId = null) {
  const database = requireDb();
  const payload = {
    ...movieData,
    rating: Number(movieData.rating) || 0,
    updatedAtMs: Date.now(),
    updatedAt: serverTimestamp(),
  };

  if (movieDocId) {
    await setDoc(doc(database, 'movies', movieDocId), payload, { merge: true });
    return movieDocId;
  }

  const ref = await addDoc(collection(database, 'movies'), {
    ...payload,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function deleteCustomMovie(movieDocId) {
  const database = requireDb();
  await deleteDoc(doc(database, 'movies', movieDocId));
}

// ==================== QUIZ QUESTIONS ====================

export async function getQuizQuestions({ category = 'All', difficulty = 'All' } = {}) {
  const database = requireDb();
  const snap = await getDocs(collection(database, 'quizQuestions'));
  let items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

  if (category && category !== 'All') {
    items = items.filter((q) => q.category === category);
  }
  if (difficulty && difficulty !== 'All') {
    items = items.filter((q) => q.difficulty === difficulty);
  }

  return items;
}

export async function saveQuizQuestion(questionData, questionId = null) {
  const database = requireDb();
  const payload = {
    characterName: questionData.characterName.trim(),
    movieTitle: questionData.movieTitle.trim(),
    actorName: (questionData.actorName || '').trim(),
    category: questionData.category,
    difficulty: questionData.difficulty,
    imageUrl: (questionData.imageUrl || '').trim(),
    options: questionData.options.map((o) => o.trim()),
    correctAnswer: questionData.correctAnswer.trim(),
    hint: (questionData.hint || '').trim(),
    explanation: (questionData.explanation || '').trim(),
    tmdbMovieId: questionData.tmdbMovieId || null,
    updatedAtMs: Date.now(),
    updatedAt: serverTimestamp(),
  };

  if (questionId) {
    await setDoc(doc(database, 'quizQuestions', questionId), payload, { merge: true });
    return questionId;
  }

  const ref = await addDoc(collection(database, 'quizQuestions'), {
    ...payload,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function deleteQuizQuestion(questionId) {
  const database = requireDb();
  await deleteDoc(doc(database, 'quizQuestions', questionId));
}

async function resolveCharacterImageFromTmdb(q) {
  if (!isTmdbConfigured()) return '';
  try {
    if (q.tmdbMovieId) {
      const credits = await getMovieCredits(q.tmdbMovieId);
      const cast = credits.cast || [];
      const targetActor = (q.actorName || '').toLowerCase();
      const targetChar = (q.characterName || '').toLowerCase().split('(')[0].trim();

      const matched =
        cast.find((c) => targetActor && c.name?.toLowerCase().includes(targetActor)) ||
        cast.find((c) => targetChar && c.character?.toLowerCase().includes(targetChar)) ||
        cast[0];

      if (matched?.profile_path) {
        return getImageUrl(matched.profile_path, 'w500');
      }
    }

    if (q.actorName) {
      const res = await searchPeople(q.actorName);
      const person = (res.results || []).find((p) => p.profile_path);
      if (person?.profile_path) {
        return getImageUrl(person.profile_path, 'w500');
      }
    }
  } catch {
    // Ignore lookup failure and leave empty so card fallback handles it
  }
  return '';
}

export async function seedStarterQuizQuestions(createdByUid = 'system') {
  const database = requireDb();
  const existing = await getQuizQuestions();
  const existingKeys = new Set(existing.map((q) => `${q.characterName}::${q.category}`));

  let added = 0;
  for (const item of STARTER_QUIZ_QUESTIONS) {
    const key = `${item.characterName}::${item.category}`;
    if (existingKeys.has(key)) continue;

    const resolvedImg = await resolveCharacterImageFromTmdb(item);
    await addDoc(collection(database, 'quizQuestions'), {
      ...item,
      imageUrl: resolvedImg,
      createdBy: createdByUid,
      updatedAtMs: Date.now(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    added += 1;
  }
  return added;
}

// ==================== QUIZ HISTORY & LEADERBOARD ====================

export async function recordQuizResult({
  uid,
  userName,
  userPhoto,
  category,
  difficulty,
  score,
  correctCount,
  totalQuestions,
  accuracy,
  maxStreak,
  timeSpentSeconds,
  answers = [],
}) {
  const database = requireDb();
  const timestampMs = Date.now();

  const historyPayload = {
    uid,
    userName,
    userPhoto: userPhoto || '',
    category,
    difficulty,
    score,
    correctCount,
    totalQuestions,
    accuracy,
    maxStreak,
    timeSpentSeconds,
    answers,
    createdAtMs: timestampMs,
    createdAt: serverTimestamp(),
  };

  const historyRef = await addDoc(collection(database, 'quizHistory'), historyPayload);

  // Publish score to public leaderboard
  await addDoc(collection(database, 'leaderboard'), {
    uid,
    userName,
    userPhoto: userPhoto || '',
    category,
    difficulty,
    score,
    correctCount,
    totalQuestions,
    accuracy,
    maxStreak,
    timeSpentSeconds,
    createdAtMs: timestampMs,
    createdAt: serverTimestamp(),
  });

  // Update aggregate stats on user profile
  const userRef = doc(database, 'users', uid);
  const userSnap = await getDoc(userRef);
  const prevBest = userSnap.exists() ? userSnap.data().bestScore || 0 : 0;

  await updateDoc(userRef, {
    totalScore: increment(score),
    quizzesPlayed: increment(1),
    bestScore: Math.max(prevBest, score),
    updatedAt: serverTimestamp(),
  });

  return historyRef.id;
}

export async function getUserQuizHistory(uid) {
  const database = requireDb();
  const q = query(collection(database, 'quizHistory'), where('uid', '==', uid));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
}

export async function getLeaderboard({ category = 'All', difficulty = 'All', maxEntries = 50 } = {}) {
  const database = requireDb();
  const q = query(collection(database, 'leaderboard'), orderBy('score', 'desc'), limit(150));
  const snap = await getDocs(q);
  let entries = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

  if (category && category !== 'All') {
    entries = entries.filter((e) => e.category === category);
  }
  if (difficulty && difficulty !== 'All') {
    entries = entries.filter((e) => e.difficulty === difficulty);
  }

  return entries.slice(0, maxEntries);
}
