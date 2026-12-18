import { Star, Bookmark, BookmarkCheck, PlayCircle, Tv } from 'lucide-react';

export default function MovieCard({ movie, inWatchlist, onToggleWatchlist, onSelect }) {
  const poster = movie.posterUrl;
  const ottPreview = movie.ottLinks?.slice(0, 2) || [];

  const handleWatchlistClick = (e) => {
    e.stopPropagation();
    onToggleWatchlist(movie);
  };

  return (
    <article
      onClick={() => onSelect(movie)}
      className="cine-card group cursor-pointer overflow-hidden flex flex-col h-full relative"
    >
      {/* Poster Container */}
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#0A0A14]">
        {poster ? (
          <img
            src={poster}
            alt={movie.title}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-[#141428] to-[#080812]">
            <PlayCircle className="w-10 h-10 text-[#7C3AED]/60 mb-2" />
            <span className="text-xs text-slate-400 font-medium">{movie.title}</span>
          </div>
        )}

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B14] via-transparent to-black/40 opacity-90" />

        {/* Top Row: Rating & Watchlist */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-md border border-amber-400/30 text-xs font-bold text-amber-300">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            {movie.rating ? movie.rating.toFixed(1) : 'NR'}
          </span>

          <button
            type="button"
            onClick={handleWatchlistClick}
            title={inWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'}
            className={`p-2 rounded-full backdrop-blur-md border transition-all ${
              inWatchlist
                ? 'bg-[#7C3AED] border-[#A855F7] text-white shadow-[0_0_16px_rgba(124,58,237,0.6)]'
                : 'bg-black/65 border-white/15 text-slate-200 hover:border-[#00D4FF] hover:text-[#00D4FF]'
            }`}
          >
            {inWatchlist ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
          </button>
        </div>

        {/* Bottom Badges on Poster */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#7C3AED]/75 text-white border border-white/15 backdrop-blur-md">
            {movie.category || 'Movie'}
          </span>
          {movie.releaseYear && (
            <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-black/70 text-slate-200 border border-white/10">
              {movie.releaseYear}
            </span>
          )}
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 flex flex-col flex-1 justify-between gap-2.5">
        <div>
          <h3 className="font-display font-bold text-base text-white line-clamp-1 group-hover:text-[#00D4FF] transition-colors">
            {movie.title}
          </h3>

          {movie.genres?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {movie.genres.slice(0, 3).map((g) => (
                <span
                  key={g}
                  className="text-[11px] px-2 py-0.5 rounded-md bg-white/5 text-slate-300 border border-white/5"
                >
                  {g}
                </span>
              ))}
            </div>
          )}

          <p className="text-xs text-slate-400 line-clamp-2 mt-2 leading-relaxed">
            {movie.overview || 'Click to inspect cast, trailer, and official OTT streaming links.'}
          </p>
        </div>

        <div className="pt-2 border-t border-white/5 flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 text-[#00D4FF] font-medium">
            <Tv className="w-3.5 h-3.5" />
            {ottPreview.length > 0
              ? ottPreview.map((o) => o.platform).join(', ')
              : 'Check OTT Links'}
          </span>
          <span className="text-slate-500 group-hover:text-slate-300 transition-colors">Details →</span>
        </div>
      </div>
    </article>
  );
}
