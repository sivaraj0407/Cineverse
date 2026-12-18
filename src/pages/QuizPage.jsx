import { useEffect, useState, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Gamepad2,
  Flame,
  Clock,
  Lightbulb,
  Sparkles,
  Trophy,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Loader2,
  Scissors,
  ArrowRight,
  UserCheck,
} from 'lucide-react';
import {
  QUIZ_CATEGORIES,
  QUIZ_DIFFICULTIES,
  DIFFICULTY_CONFIG,
  STARTER_QUIZ_QUESTIONS,
} from '../data/seedQuizData';
import { getQuizQuestions, recordQuizResult } from '../services/firestoreService';
import { isFirebaseConfigured } from '../services/firebase';
import { getMovieCredits, getImageUrl, isTmdbConfigured, searchPeople } from '../services/tmdb';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { shuffleArray, calculateQuestionScore } from '../utils/quizScoring';

const QUESTIONS_PER_ROUND = 6;

const CATEGORY_STYLES = {
  Tamil: {
    subtitle: 'Kollywood Icons & LCU Legends',
    gradient: 'from-amber-500/25 via-orange-600/15 to-transparent border-amber-500/35',
    accent: 'text-amber-300',
  },
  Hollywood: {
    subtitle: 'Blockbuster Heroes & Villains',
    gradient: 'from-[#00D4FF]/25 via-blue-600/15 to-transparent border-[#00D4FF]/35',
    accent: 'text-[#00D4FF]',
  },
  Bollywood: {
    subtitle: 'Iconic Hindi Cinema Characters',
    gradient: 'from-rose-500/25 via-pink-600/15 to-transparent border-rose-500/35',
    accent: 'text-rose-300',
  },
  Anime: {
    subtitle: 'Legendary Anime Film Protagonists',
    gradient: 'from-[#7C3AED]/30 via-purple-600/15 to-transparent border-[#A855F7]/40',
    accent: 'text-purple-300',
  },
};

export default function QuizPage() {
  const { user, profile, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [selectedCategory, setSelectedCategory] = useState('Hollywood');
  const [selectedDifficulty, setSelectedDifficulty] = useState('Medium');

  const [phase, setPhase] = useState('lobby'); // 'lobby' | 'loading' | 'playing' | 'results'
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [shuffledOptions, setShuffledOptions] = useState([]);
  const [eliminatedOptions, setEliminatedOptions] = useState([]);
  const [fiftyFiftyUsed, setFiftyFiftyUsed] = useState(false);

  const [timeLeft, setTimeLeft] = useState(15);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isTimeUp, setIsTimeUp] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [answersLog, setAnswersLog] = useState([]);
  const [totalTimeSpent, setTotalTimeSpent] = useState(0);
  const [savingResult, setSavingResult] = useState(false);
  const [savedToDb, setSavedToDb] = useState(false);
  const [imageBroken, setImageBroken] = useState(false);

  const timerRef = useRef(null);
  const diffConfig = DIFFICULTY_CONFIG[selectedDifficulty] || DIFFICULTY_CONFIG.Medium;
  const activeQuestion = questions[currentIndex] || null;

  const resolveImageIfNeeded = async (q) => {
    if (q.imageUrl) return q;
    if (!isTmdbConfigured()) return q;
    try {
      if (q.tmdbMovieId) {
        const credits = await getMovieCredits(q.tmdbMovieId);
        const cast = credits.cast || [];
        const actorLower = (q.actorName || '').toLowerCase();
        const charLower = (q.characterName || '').toLowerCase().split('(')[0].trim();
        const match =
          cast.find((c) => actorLower && c.name?.toLowerCase().includes(actorLower)) ||
          cast.find((c) => charLower && c.character?.toLowerCase().includes(charLower)) ||
          cast[0];
        if (match?.profile_path) {
          return { ...q, imageUrl: getImageUrl(match.profile_path, 'w500') };
        }
      }
      if (q.actorName) {
        const res = await searchPeople(q.actorName);
        const person = (res.results || []).find((p) => p.profile_path);
        if (person?.profile_path) {
          return { ...q, imageUrl: getImageUrl(person.profile_path, 'w500') };
        }
      }
    } catch {
      // Fall back gracefully
    }
    return q;
  };

  const prepareQuestion = useCallback(
    (q) => {
      setShuffledOptions(shuffleArray(q.options || []));
      setEliminatedOptions([]);
      setSelectedOption(null);
      setIsTimeUp(false);
      setShowHint(false);
      setImageBroken(false);
      setTimeLeft(diffConfig.secondsPerQuestion);
    },
    [diffConfig.secondsPerQuestion]
  );

  const startQuiz = async () => {
    setPhase('loading');
    try {
      let pool = [];
      if (isFirebaseConfigured) {
        pool = await getQuizQuestions({
          category: selectedCategory,
          difficulty: selectedDifficulty,
        });

        // If exact difficulty in category has fewer than 3 questions, expand within category
        if (pool.length < 3) {
          const catPool = await getQuizQuestions({ category: selectedCategory, difficulty: 'All' });
          if (catPool.length > pool.length) {
            pool = catPool;
          }
        }
      }

      // Fallback to starter bank if Firestore has not been seeded yet
      let usedFallback = false;
      if (pool.length === 0) {
        usedFallback = true;
        pool = STARTER_QUIZ_QUESTIONS.filter(
          (q) =>
            (selectedCategory === 'All' || q.category === selectedCategory) &&
            q.difficulty === selectedDifficulty
        );
        if (pool.length < 3) {
          pool = STARTER_QUIZ_QUESTIONS.filter(
            (q) => selectedCategory === 'All' || q.category === selectedCategory
          );
        }
      }

      if (usedFallback && isFirebaseConfigured) {
        showToast('Using starter question bank (seed Firestore in Admin Dashboard to customize).', 'info', 4500);
      }

      const chosen = shuffleArray(pool).slice(0, QUESTIONS_PER_ROUND);
      const enriched = await Promise.all(chosen.map(resolveImageIfNeeded));

      setQuestions(enriched);
      setCurrentIndex(0);
      setScore(0);
      setStreak(0);
      setMaxStreak(0);
      setAnswersLog([]);
      setTotalTimeSpent(0);
      setFiftyFiftyUsed(false);
      setSavedToDb(false);
      prepareQuestion(enriched[0]);
      setPhase('playing');
    } catch (err) {
      showToast(err.message || 'Could not start quiz.', 'error');
      setPhase('lobby');
    }
  };

  // Countdown timer
  useEffect(() => {
    if (phase !== 'playing' || selectedOption !== null || isTimeUp) {
      clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          setIsTimeUp(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [phase, selectedOption, isTimeUp]);

  // Handle time expiry
  useEffect(() => {
    if (phase === 'playing' && isTimeUp && selectedOption === null && activeQuestion) {
      setStreak(0);
      setTotalTimeSpent((t) => t + diffConfig.secondsPerQuestion);
      setAnswersLog((prev) => [
        ...prev,
        {
          characterName: activeQuestion.characterName,
          movieTitle: activeQuestion.movieTitle,
          selected: 'Time Expired',
          correctAnswer: activeQuestion.correctAnswer,
          isCorrect: false,
          pointsEarned: 0,
        },
      ]);
    }
  }, [isTimeUp, phase, selectedOption, activeQuestion, diffConfig.secondsPerQuestion]);

  const handleSelectOption = (option) => {
    if (selectedOption !== null || isTimeUp || !activeQuestion) return;

    clearInterval(timerRef.current);
    setSelectedOption(option);

    const isCorrect = option === activeQuestion.correctAnswer;
    const elapsed = diffConfig.secondsPerQuestion - timeLeft;
    setTotalTimeSpent((t) => t + Math.max(1, elapsed));

    let pointsEarned = 0;
    if (isCorrect) {
      const nextStreak = streak + 1;
      pointsEarned = calculateQuestionScore({
        difficulty: selectedDifficulty,
        secondsLeft: timeLeft,
        currentStreak: nextStreak,
        usedHint: showHint,
      });
      setScore((s) => s + pointsEarned);
      setStreak(nextStreak);
      setMaxStreak((m) => Math.max(m, nextStreak));
    } else {
      setStreak(0);
    }

    setAnswersLog((prev) => [
      ...prev,
      {
        characterName: activeQuestion.characterName,
        movieTitle: activeQuestion.movieTitle,
        selected: option,
        correctAnswer: activeQuestion.correctAnswer,
        isCorrect,
        pointsEarned,
      },
    ]);
  };

  const handleUseFiftyFifty = () => {
    if (fiftyFiftyUsed || selectedOption !== null || isTimeUp || !activeQuestion) return;
    const wrongOptions = shuffledOptions.filter((o) => o !== activeQuestion.correctAnswer);
    const toEliminate = shuffleArray(wrongOptions).slice(0, 2);
    setEliminatedOptions(toEliminate);
    setFiftyFiftyUsed(true);
  };

  const finishQuiz = async (finalLog) => {
    setPhase('results');
    if (!user || !isFirebaseConfigured) return;

    const correctCount = finalLog.filter((a) => a.isCorrect).length;
    const totalQuestions = questions.length;
    const accuracy = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    setSavingResult(true);
    try {
      await recordQuizResult({
        uid: user.uid,
        userName: profile?.displayName || user.displayName || user.email?.split('@')[0] || 'Player',
        userPhoto: profile?.photoURL || user.photoURL || '',
        category: selectedCategory,
        difficulty: selectedDifficulty,
        score,
        correctCount,
        totalQuestions,
        accuracy,
        maxStreak,
        timeSpentSeconds: totalTimeSpent,
        answers: finalLog,
      });
      setSavedToDb(true);
      await refreshProfile();
      showToast('Score saved to Quiz History & Leaderboard!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not save quiz score.', 'error');
    } finally {
      setSavingResult(false);
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < questions.length) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      prepareQuestion(questions[nextIdx]);
    } else {
      finishQuiz(answersLog);
    }
  };

  // ==================== LOBBY VIEW ====================
  if (phase === 'lobby') {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#7C3AED]/20 border border-[#A855F7]/40 text-xs font-semibold text-purple-200 mb-3">
            <Gamepad2 className="w-4 h-4 text-[#00D4FF]" />
            CineVerse Arena
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white">
            Movie Character{' '}
            <span className="bg-gradient-to-r from-[#A855F7] to-[#00D4FF] bg-clip-text text-transparent">
              Guessing Quiz
            </span>
          </h1>
          <p className="text-slate-400 text-sm sm:text-base mt-3">
            Identify iconic cinema &amp; anime characters from their portraits before the clock hits zero. Build streaks
            to climb the global Firestore leaderboard.
          </p>
        </div>

        {/* Category Picker */}
        <section className="mb-8">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-3">
            1. Choose Cinema Category
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {QUIZ_CATEGORIES.map((cat) => {
              const st = CATEGORY_STYLES[cat];
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`text-left p-5 rounded-2xl border bg-gradient-to-br transition-all ${st.gradient} ${
                    active
                      ? 'ring-2 ring-[#00D4FF] shadow-[0_0_24px_rgba(0,212,255,0.25)] scale-[1.01]'
                      : 'opacity-80 hover:opacity-100'
                  }`}
                >
                  <div className={`text-lg font-extrabold ${st.accent}`}>{cat}</div>
                  <p className="text-xs text-slate-300 mt-1">{st.subtitle}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Difficulty Picker */}
        <section className="mb-9">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-3">
            2. Select Difficulty Level
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {QUIZ_DIFFICULTIES.map((diff) => {
              const cfg = DIFFICULTY_CONFIG[diff];
              const active = selectedDifficulty === diff;
              return (
                <button
                  key={diff}
                  onClick={() => setSelectedDifficulty(diff)}
                  className={`p-5 rounded-2xl border text-left transition-all ${
                    active
                      ? 'bg-[#15152A] border-[#00D4FF] shadow-[0_0_24px_rgba(0,212,255,0.2)]'
                      : 'bg-[#0C0C18] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className={`cine-badge ${cfg.badgeClass}`}>{diff}</span>
                    <span className="text-xs font-semibold text-slate-300">
                      {cfg.secondsPerQuestion}s / Q
                    </span>
                  </div>
                  <div className="text-sm font-bold text-white">{cfg.basePoints} Base Pts</div>
                  <p className="text-xs text-slate-400 mt-1">
                    +{cfg.timeBonusMultiplier} pts/sec left • {cfg.allowHint ? 'Hints Allowed' : 'No Hints + Mystery Blur'}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <button onClick={startQuiz} className="cine-btn-primary px-8 py-3.5 text-base w-full sm:w-auto">
            <Sparkles className="w-5 h-5" />
            Start {selectedCategory} ({selectedDifficulty}) Quiz
          </button>
          <Link to="/leaderboard" className="cine-btn-secondary px-6 py-3.5 text-sm w-full sm:w-auto">
            <Trophy className="w-4 h-4 text-amber-400" />
            View Leaderboard
          </Link>
        </div>
      </div>
    );
  }

  // ==================== LOADING VIEW ====================
  if (phase === 'loading') {
    return (
      <div className="min-h-[65vh] flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-10 h-10 text-[#00D4FF] animate-spin" />
        <p className="text-sm text-slate-300">Loading {selectedCategory} character challenges...</p>
      </div>
    );
  }

  // ==================== RESULTS VIEW ====================
  if (phase === 'results') {
    const correctCount = answersLog.filter((a) => a.isCorrect).length;
    const accuracy = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <div className="cine-glass rounded-3xl p-6 sm:p-9 border border-white/15 text-center shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#00D4FF] flex items-center justify-center mx-auto mb-4 shadow-[0_0_30px_rgba(124,58,237,0.5)]">
            <Trophy className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white">Quiz Complete!</h2>
          <p className="text-sm text-slate-400 mt-1">
            {selectedCategory} • {selectedDifficulty} Mode
          </p>

          {/* Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-7">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
              <div className="text-2xl font-extrabold text-[#00D4FF]">{score}</div>
              <div className="text-xs text-slate-400">Final Score</div>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
              <div className="text-2xl font-extrabold text-emerald-400">{accuracy}%</div>
              <div className="text-xs text-slate-400">
                Accuracy ({correctCount}/{questions.length})
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
              <div className="text-2xl font-extrabold text-amber-400">{maxStreak}</div>
              <div className="text-xs text-slate-400">Best Streak</div>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
              <div className="text-2xl font-extrabold text-purple-300">{totalTimeSpent}s</div>
              <div className="text-xs text-slate-400">Total Time</div>
            </div>
          </div>

          {/* Auth / Save Status */}
          {!user ? (
            <div className="mb-6 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-3 text-left">
              <div className="text-xs text-amber-200">
                Sign in to save your score to your Quiz History and compete on the Global Leaderboard!
              </div>
              <Link to="/auth" className="cine-btn-primary text-xs py-2">
                <UserCheck className="w-4 h-4" /> Sign In to Save
              </Link>
            </div>
          ) : (
            <div className="mb-6 text-xs text-slate-400">
              {savingResult && 'Saving result to Firestore...'}
              {savedToDb && '✓ Saved to your Quiz History & Global Leaderboard'}
            </div>
          )}

          {/* Review List */}
          <div className="text-left space-y-2.5 mb-7 max-h-72 overflow-y-auto pr-1">
            {answersLog.map((item, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                  item.isCorrect
                    ? 'bg-emerald-500/10 border-emerald-500/30'
                    : 'bg-rose-500/10 border-rose-500/30'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white truncate">{item.correctAnswer}</div>
                  <div className="text-xs text-slate-400 truncate">
                    {item.movieTitle} • You chose: <span className="text-slate-200">{item.selected}</span>
                  </div>
                </div>
                <div className="text-xs font-bold shrink-0">
                  {item.isCorrect ? (
                    <span className="text-emerald-300">+{item.pointsEarned} pts</span>
                  ) : (
                    <span className="text-rose-300">0 pts</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button onClick={startQuiz} className="cine-btn-primary">
              <RotateCcw className="w-4 h-4" /> Play Again
            </button>
            <button onClick={() => setPhase('lobby')} className="cine-btn-secondary">
              Change Category / Difficulty
            </button>
            <Link to="/leaderboard" className="cine-btn-secondary">
              <Trophy className="w-4 h-4 text-amber-400" /> Leaderboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ==================== PLAYING VIEW ====================
  const answered = selectedOption !== null || isTimeUp;
  const timerPercent = Math.round((timeLeft / diffConfig.secondsPerQuestion) * 100);
  const blurActive = diffConfig.blurPx > 0 && !answered;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      {/* HUD */}
      <div className="cine-glass rounded-2xl p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="cine-badge bg-[#7C3AED]/25 text-purple-200 border-[#7C3AED]/50">
            {selectedCategory}
          </span>
          <span className={`cine-badge ${diffConfig.badgeClass}`}>{selectedDifficulty}</span>
          <span className="text-xs font-semibold text-slate-400">
            Question {currentIndex + 1} / {questions.length}
          </span>
        </div>

        <div className="flex items-center gap-5">
          {streak > 0 && (
            <div className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 animate-pulse">
              <Flame className="w-4 h-4 text-orange-400" />
              {streak} Streak
            </div>
          )}

          <div className="text-sm font-bold text-[#00D4FF]">Score: {score}</div>

          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border text-sm font-bold ${
              timeLeft <= 5 && !answered
                ? 'bg-rose-500/20 border-rose-500/50 text-rose-300 animate-pulse'
                : 'bg-white/5 border-white/15 text-white'
            }`}
          >
            <Clock className="w-4 h-4" />
            {timeLeft}s
          </div>
        </div>

        {/* Timer Progress Bar */}
        <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div
            className={`h-full transition-all duration-1000 ease-linear ${
              timeLeft <= 5
                ? 'bg-rose-500'
                : 'bg-gradient-to-r from-[#7C3AED] to-[#00D4FF]'
            }`}
            style={{ width: `${timerPercent}%` }}
          />
        </div>
      </div>

      {/* Main Quiz Arena */}
      {activeQuestion && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Character Image Card */}
          <div className="md:col-span-5 cine-glass rounded-3xl p-4 border border-white/15">
            <div className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#0D0D1B]">
              {activeQuestion.imageUrl && !imageBroken ? (
                <img
                  src={activeQuestion.imageUrl}
                  alt="Mystery Movie Character"
                  onError={() => setImageBroken(true)}
                  className={`w-full h-full object-cover transition-all duration-500 ${
                    blurActive ? 'blur-sm scale-105' : ''
                  }`}
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#1B1236] via-[#0E0E1F] to-[#071B2B]">
                  <Sparkles className="w-12 h-12 text-[#00D4FF] mb-3" />
                  <div className="text-sm font-bold text-white">Mystery Character</div>
                  <div className="text-xs text-slate-400 mt-1">
                    From <span className="text-[#00D4FF]">{activeQuestion.movieTitle}</span>
                  </div>
                  {activeQuestion.actorName && (
                    <div className="mt-2 px-3 py-1 rounded-full bg-white/10 text-[11px] text-purple-200">
                      Portrayed by {activeQuestion.actorName}
                    </div>
                  )}
                </div>
              )}

              <div className="absolute bottom-3 left-3 right-3 px-3 py-2 rounded-xl bg-black/75 backdrop-blur-md border border-white/10">
                <div className="text-[11px] uppercase tracking-wider text-slate-400">Movie / Film</div>
                <div className="text-sm font-bold text-white truncate">{activeQuestion.movieTitle}</div>
              </div>
            </div>

            {/* Lifelines */}
            <div className="flex gap-2 mt-3">
              {diffConfig.allowHint && activeQuestion.hint && (
                <button
                  onClick={() => setShowHint(true)}
                  disabled={showHint || answered}
                  className="cine-btn-secondary text-xs flex-1 py-2"
                >
                  <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                  {showHint ? 'Hint Shown' : 'Hint (-20%)'}
                </button>
              )}
              <button
                onClick={handleUseFiftyFifty}
                disabled={fiftyFiftyUsed || answered}
                className="cine-btn-secondary text-xs flex-1 py-2"
              >
                <Scissors className="w-3.5 h-3.5 text-[#00D4FF]" />
                {fiftyFiftyUsed ? '50/50 Used' : '50/50 Lifeline'}
              </button>
            </div>

            {showHint && activeQuestion.hint && (
              <div className="mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
                💡 <strong>Hint:</strong> {activeQuestion.hint}
              </div>
            )}
          </div>

          {/* Options & Feedback */}
          <div className="md:col-span-7 space-y-4">
            <div className="cine-glass rounded-3xl p-6 border border-white/15">
              <h2 className="text-xl sm:text-2xl font-bold text-white mb-1">
                Who is this character?
              </h2>
              <p className="text-xs text-slate-400 mb-5">
                Select the matching character name before time runs out.
              </p>

              <div className="space-y-3">
                {shuffledOptions.map((option, idx) => {
                  const eliminated = eliminatedOptions.includes(option);
                  const isSelected = selectedOption === option;
                  const isCorrectOpt = option === activeQuestion.correctAnswer;

                  let styleClass =
                    'bg-[#0D0D1A] border-white/15 text-slate-200 hover:border-[#00D4FF]/60 hover:bg-[#141428]';

                  if (eliminated) {
                    styleClass = 'bg-white/[0.02] border-white/5 text-slate-600 opacity-40 cursor-not-allowed line-through';
                  } else if (answered) {
                    if (isCorrectOpt) {
                      styleClass = 'bg-emerald-500/20 border-emerald-400 text-emerald-100 shadow-[0_0_20px_rgba(16,185,129,0.25)]';
                    } else if (isSelected && !isCorrectOpt) {
                      styleClass = 'bg-rose-500/20 border-rose-400 text-rose-100';
                    } else {
                      styleClass = 'bg-[#0D0D1A]/60 border-white/10 text-slate-400';
                    }
                  }

                  return (
                    <button
                      key={option}
                      disabled={eliminated || answered}
                      onClick={() => handleSelectOption(option)}
                      className={`w-full p-4 rounded-2xl border text-left flex items-center justify-between gap-3 transition-all ${styleClass}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center text-xs font-bold shrink-0">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="font-semibold text-sm sm:text-base truncate">{option}</span>
                      </div>

                      {answered && isCorrectOpt && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                      )}
                      {answered && isSelected && !isCorrectOpt && (
                        <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {answered && (
                <div className="mt-6 pt-5 border-t border-white/10 space-y-4 animate-fade-up">
                  <div
                    className={`p-4 rounded-2xl border ${
                      selectedOption === activeQuestion.correctAnswer
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                        : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                    }`}
                  >
                    <div className="font-bold text-sm mb-1">
                      {isTimeUp
                        ? "Time's Up!"
                        : selectedOption === activeQuestion.correctAnswer
                          ? 'Spot On! Great Cinema Instinct!'
                          : `Wrong Answer — It was ${activeQuestion.correctAnswer}`}
                    </div>
                    {activeQuestion.explanation && (
                      <p className="text-xs opacity-90">{activeQuestion.explanation}</p>
                    )}
                  </div>

                  <button onClick={handleNext} className="cine-btn-primary w-full py-3">
                    {currentIndex + 1 < questions.length ? 'Next Question' : 'See Final Results'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
