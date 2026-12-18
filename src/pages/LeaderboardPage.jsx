import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Medal, Flame, Loader2, Gamepad2, AlertTriangle } from 'lucide-react';
import { QUIZ_CATEGORIES, QUIZ_DIFFICULTIES, DIFFICULTY_CONFIG } from '../data/seedQuizData';
import { getLeaderboard } from '../services/firestoreService';
import { isFirebaseConfigured } from '../services/firebase';
import { useAuth } from '../context/AuthContext';

export default function LeaderboardPage() {
  const { user } = useAuth();
  const [category, setCategory] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError('');
    getLeaderboard({ category, difficulty, maxEntries: 50 })
      .then((data) => {
        if (!cancelled) setEntries(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load leaderboard.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [category, difficulty]);

  const topThree = entries.slice(0, 3);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-xs font-semibold text-amber-300 mb-2">
            <Trophy className="w-3.5 h-3.5" />
            Hall of Fame
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white">Global Leaderboard</h1>
          <p className="text-sm text-slate-400 mt-1">
            Top character quiz scores synced live from Firebase Firestore.
          </p>
        </div>

        <Link to="/quiz" className="cine-btn-primary">
          <Gamepad2 className="w-4 h-4" />
          Compete Now
        </Link>
      </div>

      {/* Filters */}
      <div className="cine-glass rounded-2xl p-4 mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5">
          {['All', ...QUIZ_CATEGORIES].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                category === cat
                  ? 'bg-gradient-to-r from-[#7C3AED] to-[#00D4FF] text-white border-transparent'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['All', ...QUIZ_DIFFICULTIES].map((diff) => (
            <button
              key={diff}
              onClick={() => setDifficulty(diff)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                difficulty === diff
                  ? 'bg-[#00D4FF]/20 border-[#00D4FF]/60 text-[#00D4FF]'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              {diff}
            </button>
          ))}
        </div>
      </div>

      {!isFirebaseConfigured ? (
        <div className="p-8 cine-card text-center">
          <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white mb-1">Firebase Required for Live Leaderboard</h3>
          <p className="text-sm text-slate-400">
            Connect your Firebase project in <code className="text-[#00D4FF]">.env</code> or Setup APIs to track and rank scores.
          </p>
        </div>
      ) : loading ? (
        <div className="py-20 flex flex-col items-center gap-3">
          <Loader2 className="w-9 h-9 text-[#00D4FF] animate-spin" />
          <p className="text-sm text-slate-400">Loading leaderboard rankings...</p>
        </div>
      ) : error ? (
        <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/35 text-rose-200 text-sm">
          {error}
        </div>
      ) : entries.length === 0 ? (
        <div className="p-12 cine-card text-center">
          <Trophy className="w-12 h-12 text-slate-500 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white mb-1">No Scores Yet</h3>
          <p className="text-sm text-slate-400 mb-5">
            Be the first player to set a record in {category === 'All' ? 'any category' : category}!
          </p>
          <Link to="/quiz" className="cine-btn-primary">
            Play Character Quiz
          </Link>
        </div>
      ) : (
        <>
          {/* Top 3 Podium */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            {topThree.map((entry, idx) => {
              const medalColors = [
                'from-amber-400/25 to-yellow-600/10 border-amber-400/50 text-amber-300',
                'from-slate-300/20 to-slate-500/10 border-slate-300/40 text-slate-200',
                'from-orange-400/20 to-amber-700/10 border-orange-400/40 text-orange-300',
              ][idx];

              return (
                <div
                  key={entry.id}
                  className={`p-5 rounded-2xl border bg-gradient-to-b ${medalColors} relative overflow-hidden`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="inline-flex items-center gap-1.5 text-sm font-extrabold">
                      <Medal className="w-5 h-5" /> #{idx + 1}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-black/40 border border-white/10 text-slate-200">
                      {entry.category} • {entry.difficulty}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    {entry.userPhoto ? (
                      <img src={entry.userPhoto} alt={entry.userName} className="w-11 h-11 rounded-xl object-cover" />
                    ) : (
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#00D4FF] flex items-center justify-center font-bold text-white">
                        {(entry.userName || 'P')[0].toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">{entry.userName}</div>
                      <div className="text-xs text-slate-300">
                        {entry.accuracy}% accuracy • {entry.maxStreak} streak
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 text-2xl font-extrabold text-white">{entry.score} pts</div>
                </div>
              );
            })}
          </div>

          {/* Full Rankings Table */}
          <div className="cine-glass rounded-2xl border border-white/10 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/5 text-xs uppercase text-slate-400">
                  <tr>
                    <th className="px-4 py-3.5">Rank</th>
                    <th className="px-4 py-3.5">Player</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Difficulty</th>
                    <th className="px-4 py-3.5">Accuracy</th>
                    <th className="px-4 py-3.5">Streak</th>
                    <th className="px-4 py-3.5 text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {entries.map((entry, idx) => {
                    const isMe = user && entry.uid === user.uid;
                    const diffStyle = DIFFICULTY_CONFIG[entry.difficulty]?.badgeClass || 'bg-white/10 text-slate-300';
                    return (
                      <tr
                        key={entry.id}
                        className={`hover:bg-white/5 transition ${isMe ? 'bg-[#7C3AED]/15' : ''}`}
                      >
                        <td className="px-4 py-3.5 font-bold text-slate-300">#{idx + 1}</td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#7C3AED] to-[#00D4FF] flex items-center justify-center text-xs font-bold text-white shrink-0">
                              {(entry.userName || 'P')[0].toUpperCase()}
                            </div>
                            <span className="font-semibold text-white">
                              {entry.userName} {isMe && <span className="text-[11px] text-[#00D4FF]">(You)</span>}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-slate-300">{entry.category}</td>
                        <td className="px-4 py-3.5">
                          <span className={`cine-badge ${diffStyle}`}>{entry.difficulty}</span>
                        </td>
                        <td className="px-4 py-3.5 text-emerald-300 font-medium">{entry.accuracy}%</td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center gap-1 text-amber-300">
                            <Flame className="w-3.5 h-3.5" /> {entry.maxStreak || 0}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right font-extrabold text-[#00D4FF]">
                          {entry.score}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
