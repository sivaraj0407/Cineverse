import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, CheckCircle2, Clock, Trash2, Star, ExternalLink, Film } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import MovieDetailModal from '../components/MovieDetailModal';

export default function WatchlistPage() {
  const { watchlist, toggleWatchlist, setWatchlistStatus, isMovieInWatchlist } = useAuth();
  const { showToast } = useToast();

  const [filterStatus, setFilterStatus] = useState('all'); // 'all' | 'to_watch' | 'watched'
  const [region, setRegion] = useState('IN');
  const [selectedMovie, setSelectedMovie] = useState(null);

  const filtered = watchlist.filter((item) => {
    if (filterStatus === 'all') return true;
    return item.status === filterStatus;
  });

  const handleRemove = async (e, item) => {
    e.stopPropagation();
    try {
      await toggleWatchlist({ id: item.movieId, ...item });
      showToast(`Removed "${item.title}" from watchlist.`, 'info');
    } catch (err) {
      showToast(err.message || 'Could not remove movie.', 'error');
    }
  };

  const handleToggleStatus = async (e, item) => {
    e.stopPropagation();
    const nextStatus = item.status === 'watched' ? 'to_watch' : 'watched';
    try {
      await setWatchlistStatus(item.movieId, nextStatus);
      showToast(
        nextStatus === 'watched' ? `Marked "${item.title}" as Watched!` : `Moved "${item.title}" to To Watch.`,
        'success'
      );
    } catch (err) {
      showToast(err.message || 'Could not update status.', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#7C3AED]/20 border border-[#7C3AED]/40 text-xs font-semibold text-purple-200 mb-2">
            <Bookmark className="w-3.5 h-3.5 text-[#00D4FF]" />
            Synced with Firestore
          </div>
          <h1 className="text-3xl font-extrabold text-white">Your Watchlist</h1>
          <p className="text-sm text-slate-400 mt-1">
            Track movies you want to stream and jump straight to their OTT platforms.
          </p>
        </div>

        <div className="flex gap-2">
          {[
            { id: 'all', label: `All (${watchlist.length})` },
            { id: 'to_watch', label: 'To Watch' },
            { id: 'watched', label: 'Watched' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterStatus(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                filterStatus === tab.id
                  ? 'bg-gradient-to-r from-[#7C3AED] to-[#00D4FF] text-white border-transparent'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="cine-card max-w-lg mx-auto p-10 text-center">
          <Film className="w-12 h-12 text-slate-500 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white mb-1">Your Watchlist is Empty</h3>
          <p className="text-sm text-slate-400 mb-5">
            Discover movies across Hollywood, Tamil, Bollywood &amp; Anime and bookmark titles to stream later.
          </p>
          <Link to="/" className="cine-btn-primary">
            Explore Movies
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <div
              key={item.movieId}
              onClick={() =>
                setSelectedMovie({
                  id: item.movieId,
                  tmdbId: item.tmdbId,
                  source: item.source,
                  title: item.title,
                  posterUrl: item.posterUrl,
                  backdropUrl: item.backdropUrl,
                  rating: item.rating,
                  releaseYear: item.releaseYear,
                  genres: item.genres,
                  category: item.category,
                  overview: item.overview,
                })
              }
              className="cine-card p-4 flex gap-4 cursor-pointer group"
            >
              <div className="w-24 aspect-[2/3] rounded-xl overflow-hidden bg-[#0A0A14] shrink-0">
                {item.posterUrl ? (
                  <img src={item.posterUrl} alt={item.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-500 p-2 text-center">
                    {item.title}
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-white group-hover:text-[#00D4FF] transition line-clamp-1">
                      {item.title}
                    </h3>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 shrink-0">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {item.rating || 'NR'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {item.category} {item.releaseYear ? `• ${item.releaseYear}` : ''}
                  </div>
                  <p className="text-xs text-slate-400 line-clamp-2 mt-2">{item.overview}</p>

                  {item.ottProviders?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {item.ottProviders.slice(0, 2).map((p, idx) => (
                        <a
                          key={idx}
                          href={p.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#00D4FF]/15 text-[#00D4FF] border border-[#00D4FF]/30 text-[11px] hover:bg-[#00D4FF]/25"
                        >
                          {p.name} <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 mt-2 border-t border-white/10">
                  <button
                    onClick={(e) => handleToggleStatus(e, item)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                      item.status === 'watched'
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:border-[#00D4FF]/40'
                    }`}
                  >
                    {item.status === 'watched' ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Watched
                      </>
                    ) : (
                      <>
                        <Clock className="w-3.5 h-3.5" /> To Watch
                      </>
                    )}
                  </button>

                  <button
                    onClick={(e) => handleRemove(e, item)}
                    title="Remove from watchlist"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedMovie && (
        <MovieDetailModal
          movie={selectedMovie}
          region={region}
          onRegionChange={setRegion}
          inWatchlist={isMovieInWatchlist(selectedMovie.id)}
          onToggleWatchlist={(m) => toggleWatchlist(m)}
          onClose={() => setSelectedMovie(null)}
        />
      )}
    </div>
  );
}
