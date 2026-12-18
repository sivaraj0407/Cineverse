import { useEffect, useState, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Sparkles,
  Tv,
  Globe,
  SlidersHorizontal,
  Gamepad2,
  Loader2,
  AlertCircle,
  Film,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  getGenres,
  getTrendingMovies,
  searchMovies,
  discoverMovies,
  normalizeTmdbMovie,
  INDUSTRY_FILTERS,
  POPULAR_OTT_PROVIDERS,
  SUPPORTED_REGIONS,
  isTmdbConfigured,
} from '../services/tmdb';
import { getCustomMovies } from '../services/firestoreService';
import { isFirebaseConfigured } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import MovieCard from '../components/MovieCard';
import MovieDetailModal from '../components/MovieDetailModal';

export default function HomeDiscoverPage({ onOpenSetup }) {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [industry, setIndustry] = useState('all');
  const [selectedOtt, setSelectedOtt] = useState('');
  const [region, setRegion] = useState('IN');
  const [selectedGenre, setSelectedGenre] = useState('');
  const [sortBy, setSortBy] = useState('popularity.desc');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [genres, setGenres] = useState([]);
  const [tmdbMovies, setTmdbMovies] = useState([]);
  const [customMovies, setCustomMovies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeMovie, setActiveMovie] = useState(null);

  const { isMovieInWatchlist, toggleWatchlist } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Load genres and Firestore custom movies once
  useEffect(() => {
    if (isTmdbConfigured()) {
      getGenres()
        .then(setGenres)
        .catch(() => setGenres([]));
    }
    if (isFirebaseConfigured) {
      getCustomMovies()
        .then(setCustomMovies)
        .catch(() => setCustomMovies([]));
    }
  }, []);

  const genreMap = useMemo(() => {
    const map = {};
    genres.forEach((g) => {
      map[g.id] = g.name;
    });
    return map;
  }, [genres]);

  // Fetch TMDB movies whenever filters change
  const loadMovies = useCallback(async () => {
    if (!isTmdbConfigured()) {
      setTmdbMovies([]);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const indConfig = INDUSTRY_FILTERS.find((i) => i.id === industry) || INDUSTRY_FILTERS[0];
      let res;

      if (debouncedQuery) {
        res = await searchMovies(debouncedQuery, { page, region });
      } else if (
        industry === 'all' &&
        !selectedOtt &&
        !selectedGenre &&
        sortBy === 'popularity.desc'
      ) {
        res = await getTrendingMovies('week', page);
      } else {
        const combinedGenre = [indConfig.genreId, selectedGenre].filter(Boolean).join(',');
        res = await discoverMovies({
          page,
          language: indConfig.language,
          genreId: combinedGenre,
          sortBy,
          region,
          watchProviderId: selectedOtt,
        });
      }

      setTmdbMovies((res.results || []).map((m) => normalizeTmdbMovie(m, genreMap)));
      setTotalPages(Math.min(res.total_pages || 1, 20));
    } catch (err) {
      setError(err.message || 'Failed to fetch movies from TMDB.');
      setTmdbMovies([]);
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, industry, selectedOtt, selectedGenre, sortBy, region, page, genreMap]);

  useEffect(() => {
    loadMovies();
  }, [loadMovies]);

  // Merge custom Firestore movies that match active search/industry filters
  const filteredCustomMovies = useMemo(() => {
    return customMovies.filter((m) => {
      if (debouncedQuery && !m.title?.toLowerCase().includes(debouncedQuery.toLowerCase())) {
        return false;
      }
      if (industry !== 'all') {
        const mapName = {
          hollywood: 'Hollywood',
          tamil: 'Tamil',
          bollywood: 'Bollywood',
          anime: 'Anime',
        }[industry];
        if (m.category !== mapName) return false;
      }
      if (selectedOtt) {
        const ottName = POPULAR_OTT_PROVIDERS.find((p) => String(p.id) === String(selectedOtt))?.name;
        if (
          ottName &&
          !(m.ottLinks || []).some((l) =>
            l.platform?.toLowerCase().includes(ottName.split(' ')[0].toLowerCase())
          )
        ) {
          return false;
        }
      }
      return true;
    });
  }, [customMovies, debouncedQuery, industry, selectedOtt]);

  // Deduplicate if a custom movie overrides a tmdbId
  const customOverrideMap = useMemo(() => {
    const map = {};
    customMovies.forEach((m) => {
      if (m.tmdbId) map[String(m.tmdbId)] = m;
    });
    return map;
  }, [customMovies]);

  const combinedMovies = useMemo(() => {
    if (page !== 1) return tmdbMovies;
    const customTmdbIds = new Set(customMovies.filter((m) => m.tmdbId).map((m) => String(m.tmdbId)));
    const nonOverriddenTmdb = tmdbMovies.filter((m) => !customTmdbIds.has(String(m.tmdbId)));
    return [...filteredCustomMovies, ...nonOverriddenTmdb];
  }, [filteredCustomMovies, tmdbMovies, customMovies, page]);

  const handleToggleWatchlist = async (movie, ottProviders = []) => {
    try {
      const enriched = ottProviders.length > 0 ? { ...movie, ottProviders } : movie;
      const added = await toggleWatchlist(enriched);
      showToast(
        added ? `"${movie.title}" added to Watchlist.` : `"${movie.title}" removed from Watchlist.`,
        added ? 'success' : 'info'
      );
    } catch (err) {
      if (err.message === 'AUTH_REQUIRED') {
        showToast('Please sign in to save movies to your watchlist.', 'info');
        navigate('/auth');
      } else {
        showToast(err.message || 'Watchlist update failed.', 'error');
      }
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
      {/* Cinematic Hero Banner */}
      <section className="relative mt-6 mb-8 rounded-3xl overflow-hidden border border-white/10 bg-[#0B0B16] p-6 sm:p-10 shadow-2xl">
        <div className="absolute -top-32 right-0 w-96 h-96 bg-[#7C3AED]/25 blur-[110px] pointer-events-none" />
        <div className="absolute -bottom-32 left-10 w-80 h-80 bg-[#00D4FF]/20 blur-[100px] pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-[#00D4FF]/30 text-xs font-semibold text-[#00D4FF] mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              Real-Time TMDB Search &amp; Regional OTT Guide
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.1]">
              Find Where Every Movie Streams.{' '}
              <span className="bg-gradient-to-r from-[#A855F7] via-[#7C3AED] to-[#00D4FF] bg-clip-text text-transparent">
                Guess the Legends.
              </span>
            </h1>
            <p className="text-slate-300 text-sm sm:text-base mt-3 max-w-xl leading-relaxed">
              Search millions of titles across Hollywood, Tamil, Bollywood &amp; Anime, get direct official OTT links
              for Netflix, Prime Video, JioHotstar &amp; more, and challenge the Character Quiz Leaderboard.
            </p>

            {/* Hero Search Bar */}
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-5 h-5 text-[#00D4FF] absolute left-4 top-3.5" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search movies (e.g. Vikram, Interstellar, 3 Idiots, Your Name)..."
                  className="cine-input pl-12 py-3 text-sm sm:text-base bg-[#07070F]/90 border-white/20"
                />
              </div>
              <Link to="/quiz" className="cine-btn-primary py-3 px-6 shrink-0">
                <Gamepad2 className="w-5 h-5" />
                Play Character Quiz
              </Link>
            </div>
          </div>

          {/* Quick Stats / Highlights */}
          <div className="grid grid-cols-2 gap-3 lg:w-72 shrink-0">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
              <Tv className="w-5 h-5 text-[#00D4FF] mb-2" />
              <div className="text-lg font-bold text-white">8+ OTTs</div>
              <div className="text-xs text-slate-400">Netflix, Prime, JioHotstar &amp; more</div>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
              <Gamepad2 className="w-5 h-5 text-[#A855F7] mb-2" />
              <div className="text-lg font-bold text-white">4 Worlds</div>
              <div className="text-xs text-slate-400">Tamil, Hollywood, Bollywood, Anime</div>
            </div>
          </div>
        </div>
      </section>

      {/* TMDB Missing Key Notice */}
      {!isTmdbConfigured() && (
        <div className="mb-6 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-amber-200">TMDB API Key Required for Live Movie Search</h3>
              <p className="text-xs text-amber-200/80">
                Add <code className="text-white">VITE_TMDB_API_KEY</code> to <code className="text-white">.env</code> or
                paste your key in Setup APIs to unlock live TMDB movie posters, trailers, and OTT availability.
              </p>
            </div>
          </div>
          <button onClick={onOpenSetup} className="cine-btn-primary text-xs py-2">
            Configure TMDB Key
          </button>
        </div>
      )}

      {/* Filter Controls */}
      <section className="mb-8 space-y-4">
        {/* Industry Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {INDUSTRY_FILTERS.map((ind) => (
              <button
                key={ind.id}
                onClick={() => {
                  setIndustry(ind.id);
                  setPage(1);
                }}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all ${
                  industry === ind.id
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#00D4FF] text-white border-transparent shadow-[0_0_18px_rgba(124,58,237,0.4)]'
                    : 'bg-white/5 text-slate-300 border-white/10 hover:border-white/25 hover:text-white'
                }`}
              >
                {ind.label}
              </button>
            ))}
          </div>

          {/* Region + Genre + Sort */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0B0B14] border border-white/10">
              <Globe className="w-4 h-4 text-[#00D4FF]" />
              <select
                value={region}
                onChange={(e) => {
                  setRegion(e.target.value);
                  setPage(1);
                }}
                className="bg-transparent text-xs text-slate-200 focus:outline-none"
                aria-label="OTT Region"
              >
                {SUPPORTED_REGIONS.map((r) => (
                  <option key={r.code} value={r.code} className="bg-[#0B0B14]">
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            {genres.length > 0 && (
              <select
                value={selectedGenre}
                onChange={(e) => {
                  setSelectedGenre(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 rounded-xl bg-[#0B0B14] border border-white/10 text-xs text-slate-200 focus:outline-none focus:border-[#00D4FF]"
                aria-label="Filter by Genre"
              >
                <option value="">All Genres</option>
                {genres.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            )}

            <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0B0B14] border border-white/10">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#A855F7]" />
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                className="bg-transparent text-xs text-slate-200 focus:outline-none"
                aria-label="Sort Movies"
              >
                <option value="popularity.desc" className="bg-[#0B0B14]">Most Popular</option>
                <option value="vote_average.desc" className="bg-[#0B0B14]">Top Rated</option>
                <option value="primary_release_date.desc" className="bg-[#0B0B14]">Newest Releases</option>
              </select>
            </div>
          </div>
        </div>

        {/* OTT Platform Quick Filter */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-xs font-semibold text-slate-400 shrink-0 flex items-center gap-1">
            <Tv className="w-3.5 h-3.5 text-[#00D4FF]" /> OTT:
          </span>
          <button
            onClick={() => {
              setSelectedOtt('');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 border transition ${
              selectedOtt === ''
                ? 'bg-[#00D4FF]/20 border-[#00D4FF]/50 text-[#00D4FF]'
                : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            All Platforms
          </button>
          {POPULAR_OTT_PROVIDERS.map((ott) => (
            <button
              key={ott.id}
              onClick={() => {
                setSelectedOtt(String(ott.id));
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 border transition ${
                selectedOtt === String(ott.id)
                  ? 'bg-[#7C3AED]/25 border-[#A855F7]/60 text-white'
                  : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              {ott.name}
            </button>
          ))}
        </div>
      </section>

      {/* Error State */}
      {error && (
        <div className="mb-6 p-4 rounded-2xl bg-rose-500/15 border border-rose-500/35 text-rose-200 text-sm">
          {error}
        </div>
      )}

      {/* Results Grid */}
      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-10 h-10 text-[#00D4FF] animate-spin" />
          <p className="text-sm text-slate-400">Fetching cinematic catalog &amp; OTT availability...</p>
        </div>
      ) : combinedMovies.length === 0 ? (
        <div className="py-20 text-center cine-card max-w-lg mx-auto p-8">
          <Film className="w-12 h-12 text-slate-500 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white mb-1">No Movies Found</h3>
          <p className="text-sm text-slate-400">
            Try clearing your filters or searching for another title. Admins can also add curated movies in the Admin Dashboard.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
            {combinedMovies.map((movie) => (
              <MovieCard
                key={`${movie.source}-${movie.id}`}
                movie={movie}
                inWatchlist={isMovieInWatchlist(movie.id)}
                onToggleWatchlist={handleToggleWatchlist}
                onSelect={setActiveMovie}
              />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && isTmdbConfigured() && (
            <div className="mt-10 flex items-center justify-center gap-3">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="cine-btn-secondary text-sm py-2"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>
              <span className="text-sm text-slate-400 px-3">
                Page <strong className="text-white">{page}</strong> of {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="cine-btn-secondary text-sm py-2"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}

      {/* Movie Detail + OTT Links Modal */}
      {activeMovie && (
        <MovieDetailModal
          movie={activeMovie}
          region={region}
          onRegionChange={setRegion}
          inWatchlist={isMovieInWatchlist(activeMovie.id)}
          onToggleWatchlist={handleToggleWatchlist}
          customOverride={customOverrideMap[String(activeMovie.tmdbId)]}
          onClose={() => setActiveMovie(null)}
          onSelectMovie={setActiveMovie}
        />
      )}
    </div>
  );
}
