import { useEffect, useState, useCallback } from 'react';
import {
  ShieldCheck,
  Film,
  Gamepad2,
  Users,
  Plus,
  Trash2,
  Edit3,
  Search,
  Sparkles,
  Tv,
  Loader2,
  Save,
  X,
  DatabaseZap,
} from 'lucide-react';
import {
  getCustomMovies,
  saveCustomMovie,
  deleteCustomMovie,
  getQuizQuestions,
  saveQuizQuestion,
  deleteQuizQuestion,
  seedStarterQuizQuestions,
  getAllUsers,
  updateUserRole,
} from '../services/firestoreService';
import {
  searchMovies as tmdbSearchMovies,
  searchPeople as tmdbSearchPeople,
  getImageUrl,
  normalizeTmdbMovie,
  isTmdbConfigured,
} from '../services/tmdb';
import { QUIZ_CATEGORIES, QUIZ_DIFFICULTIES } from '../data/seedQuizData';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const EMPTY_MOVIE = {
  tmdbId: '',
  title: '',
  posterUrl: '',
  backdropUrl: '',
  rating: 8.0,
  releaseYear: '2024',
  category: 'Hollywood',
  genresText: 'Action, Sci-Fi',
  overview: '',
  trailerUrl: '',
  ottLinks: [{ platform: 'Netflix', type: 'Stream', url: 'https://www.netflix.com/' }],
};

const EMPTY_QUESTION = {
  characterName: '',
  movieTitle: '',
  actorName: '',
  category: 'Tamil',
  difficulty: 'Easy',
  imageUrl: '',
  option1: '',
  option2: '',
  option3: '',
  option4: '',
  correctAnswerIndex: 0,
  hint: '',
  explanation: '',
};

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('movies'); // 'movies' | 'quiz' | 'users'
  const [movies, setMovies] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Movie Form State
  const [editingMovieId, setEditingMovieId] = useState(null);
  const [movieForm, setMovieForm] = useState(EMPTY_MOVIE);
  const [tmdbQuery, setTmdbQuery] = useState('');
  const [tmdbResults, setTmdbResults] = useState([]);
  const [savingMovie, setSavingMovie] = useState(false);

  // Quiz Form State
  const [editingQuestionId, setEditingQuestionId] = useState(null);
  const [questionForm, setQuestionForm] = useState(EMPTY_QUESTION);
  const [quizFilterCat, setQuizFilterCat] = useState('All');
  const [personQuery, setPersonQuery] = useState('');
  const [personResults, setPersonResults] = useState([]);
  const [savingQuestion, setSavingQuestion] = useState(false);
  const [seedingQuiz, setSeedingQuiz] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [m, q, u] = await Promise.all([
        getCustomMovies(),
        getQuizQuestions(),
        getAllUsers().catch(() => []),
      ]);
      setMovies(m);
      setQuestions(q);
      setUsers(u);
    } catch (err) {
      showToast(err.message || 'Failed to load admin data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // ==================== MOVIE HANDLERS ====================
  const handleTmdbImportSearch = async (e) => {
    e.preventDefault();
    if (!tmdbQuery.trim() || !isTmdbConfigured()) return;
    try {
      const res = await tmdbSearchMovies(tmdbQuery.trim());
      setTmdbResults((res.results || []).slice(0, 6).map((m) => normalizeTmdbMovie(m)));
    } catch (err) {
      showToast(err.message || 'TMDB search failed.', 'error');
    }
  };

  const applyTmdbMovie = (m) => {
    setMovieForm((prev) => ({
      ...prev,
      tmdbId: m.tmdbId || '',
      title: m.title,
      posterUrl: m.posterUrl || '',
      backdropUrl: m.backdropUrl || '',
      rating: m.rating || 7.5,
      releaseYear: m.releaseYear || '',
      category: m.category || 'Hollywood',
      genresText: (m.genres || []).join(', ') || 'Drama',
      overview: m.overview || '',
    }));
    setTmdbResults([]);
    showToast(`Imported "${m.title}" metadata from TMDB.`, 'info');
  };

  const handleAddOttRow = () => {
    setMovieForm((prev) => ({
      ...prev,
      ottLinks: [...prev.ottLinks, { platform: 'Prime Video', type: 'Stream', url: 'https://www.primevideo.com/' }],
    }));
  };

  const handleUpdateOttRow = (idx, field, val) => {
    setMovieForm((prev) => ({
      ...prev,
      ottLinks: prev.ottLinks.map((row, i) => (i === idx ? { ...row, [field]: val } : row)),
    }));
  };

  const handleRemoveOttRow = (idx) => {
    setMovieForm((prev) => ({
      ...prev,
      ottLinks: prev.ottLinks.filter((_, i) => i !== idx),
    }));
  };

  const handleSaveMovie = async (e) => {
    e.preventDefault();
    setSavingMovie(true);
    try {
      const payload = {
        tmdbId: movieForm.tmdbId ? Number(movieForm.tmdbId) : null,
        title: movieForm.title.trim(),
        posterUrl: movieForm.posterUrl.trim(),
        backdropUrl: movieForm.backdropUrl.trim(),
        rating: Number(movieForm.rating) || 0,
        releaseYear: movieForm.releaseYear.trim(),
        category: movieForm.category,
        genres: movieForm.genresText
          .split(',')
          .map((g) => g.trim())
          .filter(Boolean),
        overview: movieForm.overview.trim(),
        trailerUrl: movieForm.trailerUrl.trim(),
        ottLinks: movieForm.ottLinks.filter((l) => l.platform.trim() && l.url.trim()),
        createdBy: user?.uid || 'admin',
      };

      await saveCustomMovie(payload, editingMovieId);
      showToast(editingMovieId ? 'Movie updated in Firestore!' : 'Movie added to Firestore!', 'success');
      setEditingMovieId(null);
      setMovieForm(EMPTY_MOVIE);
      await loadAll();
    } catch (err) {
      showToast(err.message || 'Could not save movie.', 'error');
    } finally {
      setSavingMovie(false);
    }
  };

  const handleEditMovie = (m) => {
    setEditingMovieId(m.id);
    setMovieForm({
      tmdbId: m.tmdbId || '',
      title: m.title || '',
      posterUrl: m.posterUrl || '',
      backdropUrl: m.backdropUrl || '',
      rating: m.rating || 0,
      releaseYear: m.releaseYear || '',
      category: m.category || 'Hollywood',
      genresText: (m.genres || []).join(', '),
      overview: m.overview || '',
      trailerUrl: m.trailerUrl || '',
      ottLinks: m.ottLinks?.length ? m.ottLinks : [{ platform: 'Netflix', type: 'Stream', url: '' }],
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteMovie = async (id) => {
    try {
      await deleteCustomMovie(id);
      showToast('Movie deleted from Firestore.', 'info');
      setMovies((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      showToast(err.message || 'Could not delete movie.', 'error');
    }
  };

  // ==================== QUIZ HANDLERS ====================
  const handleSearchPerson = async (e) => {
    e.preventDefault();
    if (!personQuery.trim() || !isTmdbConfigured()) return;
    try {
      const res = await tmdbSearchPeople(personQuery.trim());
      setPersonResults((res.results || []).filter((p) => p.profile_path).slice(0, 6));
    } catch (err) {
      showToast(err.message || 'TMDB person search failed.', 'error');
    }
  };

  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    const options = [
      questionForm.option1.trim(),
      questionForm.option2.trim(),
      questionForm.option3.trim(),
      questionForm.option4.trim(),
    ];
    if (options.some((o) => !o)) {
      showToast('Please provide all 4 answer options.', 'error');
      return;
    }

    setSavingQuestion(true);
    try {
      const correctAnswer = options[Number(questionForm.correctAnswerIndex)] || options[0];
      await saveQuizQuestion(
        {
          characterName: questionForm.characterName || correctAnswer,
          movieTitle: questionForm.movieTitle,
          actorName: questionForm.actorName,
          category: questionForm.category,
          difficulty: questionForm.difficulty,
          imageUrl: questionForm.imageUrl,
          options,
          correctAnswer,
          hint: questionForm.hint,
          explanation: questionForm.explanation,
        },
        editingQuestionId
      );
      showToast(editingQuestionId ? 'Question updated!' : 'Quiz question added!', 'success');
      setEditingQuestionId(null);
      setQuestionForm(EMPTY_QUESTION);
      await loadAll();
    } catch (err) {
      showToast(err.message || 'Could not save quiz question.', 'error');
    } finally {
      setSavingQuestion(false);
    }
  };

  const handleEditQuestion = (q) => {
    const opts = q.options || ['', '', '', ''];
    const correctIdx = Math.max(0, opts.indexOf(q.correctAnswer));
    setEditingQuestionId(q.id);
    setQuestionForm({
      characterName: q.characterName || '',
      movieTitle: q.movieTitle || '',
      actorName: q.actorName || '',
      category: q.category || 'Tamil',
      difficulty: q.difficulty || 'Easy',
      imageUrl: q.imageUrl || '',
      option1: opts[0] || '',
      option2: opts[1] || '',
      option3: opts[2] || '',
      option4: opts[3] || '',
      correctAnswerIndex: correctIdx,
      hint: q.hint || '',
      explanation: q.explanation || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteQuestion = async (id) => {
    try {
      await deleteQuizQuestion(id);
      showToast('Question deleted.', 'info');
      setQuestions((prev) => prev.filter((q) => q.id !== id));
    } catch (err) {
      showToast(err.message || 'Could not delete question.', 'error');
    }
  };

  const handleSeedStarterQuiz = async () => {
    setSeedingQuiz(true);
    try {
      const added = await seedStarterQuizQuestions(user?.uid || 'admin');
      showToast(
        added > 0
          ? `Seeded ${added} character quiz questions to Firestore!`
          : 'All starter questions are already in Firestore.',
        'success'
      );
      await loadAll();
    } catch (err) {
      showToast(err.message || 'Seeding failed.', 'error');
    } finally {
      setSeedingQuiz(false);
    }
  };

  const handleToggleUserRole = async (targetUser) => {
    const nextRole = targetUser.role === 'admin' ? 'user' : 'admin';
    try {
      await updateUserRole(targetUser.uid || targetUser.id, nextRole);
      showToast(`Updated ${targetUser.displayName} to ${nextRole}.`, 'success');
      setUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id ? { ...u, role: nextRole } : u))
      );
    } catch (err) {
      showToast(err.message || 'Role update failed.', 'error');
    }
  };

  const filteredQuestions = questions.filter((q) =>
    quizFilterCat === 'All' ? true : q.category === quizFilterCat
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-xs font-semibold text-emerald-300 mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            Admin Control Center
          </div>
          <h1 className="text-3xl font-extrabold text-white">CineVerse Admin Dashboard</h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage curated movies, official OTT streaming links, character quiz questions, and user roles.
          </p>
        </div>

        {/* Summary Pills */}
        <div className="flex flex-wrap gap-3">
          <div className="px-4 py-2.5 rounded-2xl bg-white/5 border border-white/10">
            <div className="text-xs text-slate-400">Curated Movies</div>
            <div className="text-lg font-bold text-white">{movies.length}</div>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-white/5 border border-white/10">
            <div className="text-xs text-slate-400">Quiz Questions</div>
            <div className="text-lg font-bold text-[#00D4FF]">{questions.length}</div>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-white/5 border border-white/10">
            <div className="text-xs text-slate-400">Users</div>
            <div className="text-lg font-bold text-[#A855F7]">{users.length}</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        <button
          onClick={() => setActiveTab('movies')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
            activeTab === 'movies'
              ? 'bg-gradient-to-r from-[#7C3AED] to-[#00D4FF] text-white'
              : 'bg-white/5 text-slate-300 hover:text-white'
          }`}
        >
          <Film className="w-4 h-4" /> Movies &amp; OTT Links
        </button>
        <button
          onClick={() => setActiveTab('quiz')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
            activeTab === 'quiz'
              ? 'bg-gradient-to-r from-[#7C3AED] to-[#00D4FF] text-white'
              : 'bg-white/5 text-slate-300 hover:text-white'
          }`}
        >
          <Gamepad2 className="w-4 h-4" /> Quiz Questions
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
            activeTab === 'users'
              ? 'bg-gradient-to-r from-[#7C3AED] to-[#00D4FF] text-white'
              : 'bg-white/5 text-slate-300 hover:text-white'
          }`}
        >
          <Users className="w-4 h-4" /> Users &amp; Roles
        </button>
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-slate-400">
          <Loader2 className="w-6 h-6 animate-spin text-[#00D4FF]" />
          Loading Firestore collections...
        </div>
      ) : activeTab === 'movies' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Movie Form */}
          <div className="lg:col-span-5 cine-glass rounded-3xl p-6 border border-white/15 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">
                {editingMovieId ? 'Edit Movie' : 'Add Movie & OTT Links'}
              </h2>
              {editingMovieId && (
                <button
                  onClick={() => {
                    setEditingMovieId(null);
                    setMovieForm(EMPTY_MOVIE);
                  }}
                  className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" /> Cancel
                </button>
              )}
            </div>

            {/* TMDB Quick Importer */}
            {isTmdbConfigured() && (
              <form onSubmit={handleTmdbImportSearch} className="space-y-2">
                <label className="block text-xs font-semibold text-[#00D4FF]">
                  Quick Import from TMDB
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tmdbQuery}
                    onChange={(e) => setTmdbQuery(e.target.value)}
                    placeholder="Search TMDB movie title..."
                    className="cine-input text-xs py-2"
                  />
                  <button type="submit" className="cine-btn-secondary text-xs py-2 px-3 shrink-0">
                    <Search className="w-3.5 h-3.5" /> Find
                  </button>
                </div>
                {tmdbResults.length > 0 && (
                  <div className="max-h-44 overflow-y-auto space-y-1.5 p-2 rounded-xl bg-black/50 border border-white/10">
                    {tmdbResults.map((m) => (
                      <button
                        type="button"
                        key={m.id}
                        onClick={() => applyTmdbMovie(m)}
                        className="w-full text-left flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-white/10 transition"
                      >
                        {m.posterUrl && (
                          <img src={m.posterUrl} alt={m.title} className="w-7 h-10 rounded object-cover" />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white truncate">{m.title}</div>
                          <div className="text-[10px] text-slate-400">
                            {m.releaseYear} • ★ {m.rating}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </form>
            )}

            <form onSubmit={handleSaveMovie} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Movie Title *</label>
                  <input
                    type="text"
                    required
                    value={movieForm.title}
                    onChange={(e) => setMovieForm({ ...movieForm, title: e.target.value })}
                    className="cine-input text-xs py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Category</label>
                  <select
                    value={movieForm.category}
                    onChange={(e) => setMovieForm({ ...movieForm, category: e.target.value })}
                    className="cine-input text-xs py-2"
                  >
                    {QUIZ_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Rating</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="10"
                    value={movieForm.rating}
                    onChange={(e) => setMovieForm({ ...movieForm, rating: e.target.value })}
                    className="cine-input text-xs py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Year</label>
                  <input
                    type="text"
                    value={movieForm.releaseYear}
                    onChange={(e) => setMovieForm({ ...movieForm, releaseYear: e.target.value })}
                    className="cine-input text-xs py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">TMDB ID</label>
                  <input
                    type="text"
                    value={movieForm.tmdbId}
                    onChange={(e) => setMovieForm({ ...movieForm, tmdbId: e.target.value })}
                    placeholder="Optional"
                    className="cine-input text-xs py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">Poster Image URL</label>
                <input
                  type="url"
                  value={movieForm.posterUrl}
                  onChange={(e) => setMovieForm({ ...movieForm, posterUrl: e.target.value })}
                  placeholder="https://image.tmdb.org/t/p/w500/..."
                  className="cine-input text-xs py-2"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">Genres (comma-separated)</label>
                <input
                  type="text"
                  value={movieForm.genresText}
                  onChange={(e) => setMovieForm({ ...movieForm, genresText: e.target.value })}
                  className="cine-input text-xs py-2"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">Synopsis / Overview</label>
                <textarea
                  rows={3}
                  value={movieForm.overview}
                  onChange={(e) => setMovieForm({ ...movieForm, overview: e.target.value })}
                  className="cine-input text-xs py-2"
                />
              </div>

              {/* Official OTT Links */}
              <div className="pt-2 border-t border-white/10 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#00D4FF] flex items-center gap-1.5">
                    <Tv className="w-3.5 h-3.5" /> Official OTT Links
                  </label>
                  <button
                    type="button"
                    onClick={handleAddOttRow}
                    className="text-xs text-purple-300 hover:text-white inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Platform
                  </button>
                </div>

                {movieForm.ottLinks.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                    <input
                      type="text"
                      value={row.platform}
                      onChange={(e) => handleUpdateOttRow(idx, 'platform', e.target.value)}
                      placeholder="Netflix"
                      className="cine-input col-span-4 text-xs py-1.5 px-2"
                    />
                    <select
                      value={row.type}
                      onChange={(e) => handleUpdateOttRow(idx, 'type', e.target.value)}
                      className="cine-input col-span-3 text-xs py-1.5 px-2"
                    >
                      <option value="Stream">Stream</option>
                      <option value="Rent">Rent</option>
                      <option value="Buy">Buy</option>
                      <option value="Free">Free</option>
                    </select>
                    <input
                      type="url"
                      value={row.url}
                      onChange={(e) => handleUpdateOttRow(idx, 'url', e.target.value)}
                      placeholder="https://..."
                      className="cine-input col-span-4 text-xs py-1.5 px-2"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveOttRow(idx)}
                      className="col-span-1 p-1.5 text-slate-400 hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <button type="submit" disabled={savingMovie} className="cine-btn-primary w-full py-2.5 text-sm">
                <Save className="w-4 h-4" />
                {savingMovie ? 'Saving...' : editingMovieId ? 'Update Movie' : 'Save Movie'}
              </button>
            </form>
          </div>

          {/* Movies List */}
          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-lg font-bold text-white">Firestore Movies ({movies.length})</h2>
            {movies.length === 0 ? (
              <div className="cine-card p-8 text-center text-sm text-slate-400">
                No custom movies added yet. Use the form (or TMDB Quick Import) to add curated titles &amp; direct OTT links.
              </div>
            ) : (
              <div className="space-y-3">
                {movies.map((m) => (
                  <div key={m.id} className="cine-card p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      {m.posterUrl ? (
                        <img src={m.posterUrl} alt={m.title} className="w-12 h-16 rounded-lg object-cover shrink-0" />
                      ) : (
                        <div className="w-12 h-16 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                          <Film className="w-5 h-5 text-slate-500" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">{m.title}</div>
                        <div className="text-xs text-slate-400">
                          {m.category} • {m.releaseYear} • ★ {m.rating}
                        </div>
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          {(m.ottLinks || []).map((l, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 rounded bg-[#00D4FF]/15 text-[#00D4FF] text-[10px] font-semibold"
                            >
                              {l.platform}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => handleEditMovie(m)}
                        className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-[#00D4FF]"
                        title="Edit"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteMovie(m.id)}
                        className="p-2 rounded-xl bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : activeTab === 'quiz' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Quiz Question Form */}
          <div className="lg:col-span-5 cine-glass rounded-3xl p-6 border border-white/15 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">
                {editingQuestionId ? 'Edit Quiz Question' : 'Add Character Question'}
              </h2>
              {editingQuestionId && (
                <button
                  onClick={() => {
                    setEditingQuestionId(null);
                    setQuestionForm(EMPTY_QUESTION);
                  }}
                  className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" /> Cancel
                </button>
              )}
            </div>

            {/* TMDB Character/Actor Portrait Picker */}
            {isTmdbConfigured() && (
              <form onSubmit={handleSearchPerson} className="space-y-2">
                <label className="block text-xs font-semibold text-[#00D4FF]">
                  Pick Character / Actor Portrait from TMDB
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={personQuery}
                    onChange={(e) => setPersonQuery(e.target.value)}
                    placeholder="Actor name (e.g. Kamal Haasan)..."
                    className="cine-input text-xs py-2"
                  />
                  <button type="submit" className="cine-btn-secondary text-xs py-2 px-3 shrink-0">
                    <Search className="w-3.5 h-3.5" /> Find
                  </button>
                </div>
                {personResults.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 p-2 rounded-xl bg-black/50 border border-white/10">
                    {personResults.map((p) => {
                      const img = getImageUrl(p.profile_path, 'w500');
                      return (
                        <button
                          type="button"
                          key={p.id}
                          onClick={() => {
                            setQuestionForm((prev) => ({
                              ...prev,
                              imageUrl: img,
                              actorName: prev.actorName || p.name,
                            }));
                            setPersonResults([]);
                            showToast(`Selected portrait for ${p.name}`, 'info');
                          }}
                          className="text-center p-1 rounded-lg hover:bg-white/10 transition"
                        >
                          <img src={img} alt={p.name} className="w-full h-20 object-cover rounded-lg mb-1" />
                          <div className="text-[10px] text-slate-200 truncate">{p.name}</div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </form>
            )}

            <form onSubmit={handleSaveQuestion} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Category</label>
                  <select
                    value={questionForm.category}
                    onChange={(e) => setQuestionForm({ ...questionForm, category: e.target.value })}
                    className="cine-input text-xs py-2"
                  >
                    {QUIZ_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Difficulty</label>
                  <select
                    value={questionForm.difficulty}
                    onChange={(e) => setQuestionForm({ ...questionForm, difficulty: e.target.value })}
                    className="cine-input text-xs py-2"
                  >
                    {QUIZ_DIFFICULTIES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Character Name *</label>
                  <input
                    type="text"
                    required
                    value={questionForm.characterName}
                    onChange={(e) => setQuestionForm({ ...questionForm, characterName: e.target.value })}
                    className="cine-input text-xs py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Movie Title *</label>
                  <input
                    type="text"
                    required
                    value={questionForm.movieTitle}
                    onChange={(e) => setQuestionForm({ ...questionForm, movieTitle: e.target.value })}
                    className="cine-input text-xs py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Actor / VA Name</label>
                  <input
                    type="text"
                    value={questionForm.actorName}
                    onChange={(e) => setQuestionForm({ ...questionForm, actorName: e.target.value })}
                    className="cine-input text-xs py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Character Image URL</label>
                  <input
                    type="url"
                    value={questionForm.imageUrl}
                    onChange={(e) => setQuestionForm({ ...questionForm, imageUrl: e.target.value })}
                    placeholder="https://..."
                    className="cine-input text-xs py-2"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <label className="block text-xs font-semibold text-slate-300">4 Answer Options *</label>
                {[1, 2, 3, 4].map((num, idx) => (
                  <div key={num} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correctOpt"
                      checked={Number(questionForm.correctAnswerIndex) === idx}
                      onChange={() => setQuestionForm({ ...questionForm, correctAnswerIndex: idx })}
                      title="Mark as correct answer"
                    />
                    <input
                      type="text"
                      required
                      value={questionForm[`option${num}`]}
                      onChange={(e) => setQuestionForm({ ...questionForm, [`option${num}`]: e.target.value })}
                      placeholder={`Option ${num}${idx === Number(questionForm.correctAnswerIndex) ? ' (Correct)' : ''}`}
                      className="cine-input text-xs py-1.5"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">Hint (Optional)</label>
                <input
                  type="text"
                  value={questionForm.hint}
                  onChange={(e) => setQuestionForm({ ...questionForm, hint: e.target.value })}
                  className="cine-input text-xs py-2"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">Explanation (Shown after answer)</label>
                <input
                  type="text"
                  value={questionForm.explanation}
                  onChange={(e) => setQuestionForm({ ...questionForm, explanation: e.target.value })}
                  className="cine-input text-xs py-2"
                />
              </div>

              <button type="submit" disabled={savingQuestion} className="cine-btn-primary w-full py-2.5 text-sm">
                <Save className="w-4 h-4" />
                {savingQuestion ? 'Saving...' : editingQuestionId ? 'Update Question' : 'Add Question'}
              </button>
            </form>
          </div>

          {/* Quiz Questions List */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {['All', ...QUIZ_CATEGORIES].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setQuizFilterCat(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                      quizFilterCat === cat
                        ? 'bg-[#7C3AED] text-white border-transparent'
                        : 'bg-white/5 border-white/10 text-slate-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <button
                onClick={handleSeedStarterQuiz}
                disabled={seedingQuiz}
                className="cine-btn-secondary text-xs py-2 border-[#00D4FF]/40 text-[#00D4FF]"
              >
                <DatabaseZap className="w-4 h-4" />
                {seedingQuiz ? 'Seeding...' : 'Seed Starter Quiz Bank'}
              </button>
            </div>

            {filteredQuestions.length === 0 ? (
              <div className="cine-card p-8 text-center text-sm text-slate-400 space-y-3">
                <Sparkles className="w-8 h-8 text-[#00D4FF] mx-auto" />
                <p>
                  No quiz questions in Firestore for this filter yet. Click{' '}
                  <strong className="text-white">Seed Starter Quiz Bank</strong> to populate 32 Tamil, Hollywood,
                  Bollywood, and Anime questions!
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[750px] overflow-y-auto pr-1">
                {filteredQuestions.map((q) => (
                  <div key={q.id} className="cine-card p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      {q.imageUrl ? (
                        <img
                          src={q.imageUrl}
                          alt={q.characterName}
                          className="w-12 h-14 rounded-lg object-cover shrink-0 bg-[#141428]"
                        />
                      ) : (
                        <div className="w-12 h-14 rounded-lg bg-white/5 flex items-center justify-center text-xs text-slate-500 shrink-0">
                          No Img
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">{q.characterName}</div>
                        <div className="text-xs text-slate-400 truncate">
                          {q.movieTitle} • {q.category} • {q.difficulty}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => handleEditQuestion(q)}
                        className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-[#00D4FF]"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteQuestion(q.id)}
                        className="p-2 rounded-xl bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Users Tab */
        <div className="cine-glass rounded-2xl border border-white/10 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/5 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3.5">User</th>
                  <th className="px-4 py-3.5">Email</th>
                  <th className="px-4 py-3.5">Quizzes</th>
                  <th className="px-4 py-3.5">Best Score</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-white/5">
                    <td className="px-4 py-3.5 font-semibold text-white">{u.displayName}</td>
                    <td className="px-4 py-3.5 text-slate-400">{u.email}</td>
                    <td className="px-4 py-3.5 text-slate-300">{u.quizzesPlayed || 0}</td>
                    <td className="px-4 py-3.5 text-[#00D4FF] font-bold">{u.bestScore || 0}</td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`cine-badge ${
                          u.role === 'admin'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : 'bg-white/5 text-slate-300 border-white/10'
                        }`}
                      >
                        {u.role || 'user'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        onClick={() => handleToggleUserRole(u)}
                        disabled={u.uid === user?.uid}
                        className="cine-btn-secondary text-xs py-1.5 px-3"
                      >
                        {u.role === 'admin' ? 'Demote to User' : 'Make Admin'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
