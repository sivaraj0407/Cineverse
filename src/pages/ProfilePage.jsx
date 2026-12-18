import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  Trophy,
  Gamepad2,
  Bookmark,
  Save,
  History,
  Flame,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { updateUserProfile, getUserQuizHistory } from '../services/firestoreService';
import { QUIZ_CATEGORIES, DIFFICULTY_CONFIG } from '../data/seedQuizData';

export default function ProfilePage() {
  const { user, profile, watchlist, isAdmin, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [photoURL, setPhotoURL] = useState(profile?.photoURL || '');
  const [favoriteCategory, setFavoriteCategory] = useState(profile?.favoriteCategory || 'Hollywood');
  const [saving, setSaving] = useState(false);

  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setPhotoURL(profile.photoURL || '');
      setFavoriteCategory(profile.favoriteCategory || 'Hollywood');
    }
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    setLoadingHistory(true);
    getUserQuizHistory(user.uid)
      .then(setHistory)
      .catch(() => setHistory([]))
      .finally(() => setLoadingHistory(false));
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      await updateUserProfile(user.uid, {
        displayName: displayName.trim() || 'Cinephile',
        photoURL: photoURL.trim(),
        favoriteCategory,
      });
      await refreshProfile();
      showToast('Profile updated in Firestore!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Top Profile Banner & Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 cine-glass rounded-3xl p-6 border border-white/15">
          <div className="flex items-center gap-4 mb-6">
            {photoURL ? (
              <img
                src={photoURL}
                alt={displayName}
                className="w-16 h-16 rounded-2xl object-cover border-2 border-[#00D4FF]/50"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#00D4FF] flex items-center justify-center text-2xl font-extrabold text-white">
                {(displayName || user?.email || 'U')[0].toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-white truncate">{profile?.displayName || 'Cinephile'}</h1>
                {isAdmin && (
                  <span className="cine-badge bg-emerald-500/15 text-emerald-300 border-emerald-500/30">
                    <ShieldCheck className="w-3 h-3" /> Admin
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 truncate">{user?.email}</p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Display Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="cine-input text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Avatar Image URL (Optional)</label>
              <input
                type="url"
                value={photoURL}
                onChange={(e) => setPhotoURL(e.target.value)}
                placeholder="https://..."
                className="cine-input text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Favorite Cinema World</label>
              <select
                value={favoriteCategory}
                onChange={(e) => setFavoriteCategory(e.target.value)}
                className="cine-input text-sm"
              >
                {QUIZ_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <button type="submit" disabled={saving} className="cine-btn-primary w-full py-2.5 text-sm">
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </div>

        {/* Metrics & Quick Links */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="cine-card p-5">
              <Trophy className="w-6 h-6 text-amber-400 mb-2" />
              <div className="text-2xl font-extrabold text-white">{profile?.bestScore || 0}</div>
              <div className="text-xs text-slate-400">Best Quiz Score</div>
            </div>
            <div className="cine-card p-5">
              <SparklesBadge />
              <div className="text-2xl font-extrabold text-[#00D4FF]">{profile?.totalScore || 0}</div>
              <div className="text-xs text-slate-400">Cumulative Pts</div>
            </div>
            <div className="cine-card p-5">
              <Gamepad2 className="w-6 h-6 text-[#A855F7] mb-2" />
              <div className="text-2xl font-extrabold text-white">{profile?.quizzesPlayed || 0}</div>
              <div className="text-xs text-slate-400">Quizzes Played</div>
            </div>
            <div className="cine-card p-5">
              <Bookmark className="w-6 h-6 text-emerald-400 mb-2" />
              <div className="text-2xl font-extrabold text-white">{watchlist.length}</div>
              <div className="text-xs text-slate-400">Saved Watchlist</div>
            </div>
          </div>

          <div className="cine-glass rounded-3xl p-6 border border-white/10 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <User className="w-5 h-5 text-[#00D4FF]" />
                Ready for another challenge?
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Play a round in {favoriteCategory} or manage your saved OTT watchlist.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link to="/watchlist" className="cine-btn-secondary text-xs">
                <Bookmark className="w-4 h-4" /> Open Watchlist
              </Link>
              <Link to="/quiz" className="cine-btn-primary text-xs">
                <Gamepad2 className="w-4 h-4" /> Play Quiz
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Quiz History */}
      <section className="cine-glass rounded-3xl p-6 border border-white/10">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <History className="w-5 h-5 text-[#A855F7]" />
            <h2 className="text-xl font-bold text-white">Quiz History</h2>
          </div>
          <span className="text-xs text-slate-400">{history.length} recorded attempts</span>
        </div>

        {loadingHistory ? (
          <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin text-[#00D4FF]" />
            Loading quiz history...
          </div>
        ) : history.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-400">
            You haven&apos;t completed a quiz while signed in yet.{' '}
            <Link to="/quiz" className="text-[#00D4FF] hover:underline">
              Start your first quiz!
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/5 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Difficulty</th>
                  <th className="px-4 py-3">Correct</th>
                  <th className="px-4 py-3">Accuracy</th>
                  <th className="px-4 py-3">Max Streak</th>
                  <th className="px-4 py-3 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {history.map((run) => {
                  const diffBadge = DIFFICULTY_CONFIG[run.difficulty]?.badgeClass || 'bg-white/10 text-slate-300';
                  const dateText = run.createdAtMs
                    ? new Date(run.createdAtMs).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : 'Recent';
                  return (
                    <tr key={run.id} className="hover:bg-white/5">
                      <td className="px-4 py-3 text-slate-400 text-xs">{dateText}</td>
                      <td className="px-4 py-3 font-semibold text-white">{run.category}</td>
                      <td className="px-4 py-3">
                        <span className={`cine-badge ${diffBadge}`}>{run.difficulty}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-300">
                        {run.correctCount} / {run.totalQuestions}
                      </td>
                      <td className="px-4 py-3 text-emerald-300 font-medium">{run.accuracy}%</td>
                      <td className="px-4 py-3 text-amber-300">
                        <span className="inline-flex items-center gap-1">
                          <Flame className="w-3.5 h-3.5" /> {run.maxStreak || 0}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-extrabold text-[#00D4FF]">{run.score}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function SparklesBadge() {
  return (
    <div className="w-6 h-6 rounded-lg bg-[#00D4FF]/15 border border-[#00D4FF]/30 flex items-center justify-center mb-2 text-[#00D4FF] text-xs font-extrabold">
      ★
    </div>
  );
}
