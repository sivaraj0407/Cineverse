import { useEffect, useState } from 'react';
import {
  X,
  Star,
  Clock,
  Calendar,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Tv,
  Play,
  Globe,
  Loader2,
  Users,
} from 'lucide-react';
import {
  getMovieDetails,
  getMovieWatchProviders,
  getImageUrl,
  SUPPORTED_REGIONS,
  buildOfficialOttUrl,
  normalizeTmdbMovie,
} from '../services/tmdb';

export default function MovieDetailModal({
  movie,
  region,
  onRegionChange,
  inWatchlist,
  onToggleWatchlist,
  customOverride,
  onClose,
  onSelectMovie,
}) {
  const [details, setDetails] = useState(null);
  const [providers, setProviders] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showTrailer, setShowTrailer] = useState(false);

  const isTmdb = Boolean(movie?.tmdbId);

  useEffect(() => {
    if (!movie) return;
    setShowTrailer(false);

    if (!isTmdb) {
      setDetails(null);
      setProviders(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    Promise.all([
      getMovieDetails(movie.tmdbId).catch(() => null),
      getMovieWatchProviders(movie.tmdbId, region, movie.title).catch(() => null),
    ]).then(([det, prov]) => {
      if (cancelled) return;
      setDetails(det);
      setProviders(prov);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [movie, region, isTmdb]);

  if (!movie) return null;

  const trailerVideo =
    details?.videos?.results?.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ||
    details?.videos?.results?.find((v) => v.site === 'YouTube');

  const runtime = details?.runtime || movie.runtime;
  const tagline = details?.tagline || movie.tagline;
  const genres = details?.genres?.map((g) => g.name) || movie.genres || [];
  const overview = details?.overview || movie.overview;
  const cast = details?.credits?.cast?.slice(0, 8) || [];
  const similar = details?.similar?.results?.slice(0, 4) || [];

  // Merge admin custom OTT links (if movie is custom or has an admin override by tmdbId)
  const adminOttLinks = [
    ...(movie.ottLinks || []),
    ...(customOverride?.ottLinks || []),
  ].map((item, idx) => ({
    id: `admin-${idx}`,
    name: item.platform,
    accessType: item.type || 'Stream',
    officialUrl: item.url || buildOfficialOttUrl(item.platform, movie.title),
    logoUrl: null,
    isAdminCurated: true,
  }));

  const hasAnyOtt =
    adminOttLinks.length > 0 ||
    (providers &&
      (providers.flatrate.length > 0 ||
        providers.free.length > 0 ||
        providers.rent.length > 0 ||
        providers.buy.length > 0));

  const renderProviderBadge = (p) => (
    <a
      key={`${p.accessType}-${p.id}-${p.name}`}
      href={p.officialUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-center gap-3 p-2.5 rounded-xl bg-white/5 hover:bg-[#00D4FF]/10 border border-white/10 hover:border-[#00D4FF]/50 transition-all"
    >
      {p.logoUrl ? (
        <img src={p.logoUrl} alt={p.name} className="w-9 h-9 rounded-lg object-cover shrink-0" />
      ) : (
        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#7C3AED] to-[#00D4FF] flex items-center justify-center text-xs font-bold text-white shrink-0">
          {p.name.slice(0, 2).toUpperCase()}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold text-white group-hover:text-[#00D4FF] truncate flex items-center gap-1.5">
          {p.name}
          <ExternalLink className="w-3.5 h-3.5 opacity-70 shrink-0" />
        </div>
        <div className="text-[11px] text-slate-400">
          {p.accessType} • Official Link
        </div>
      </div>
    </a>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl bg-[#0B0B14] border border-white/15 shadow-[0_0_60px_rgba(124,58,237,0.28)]"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2.5 rounded-full bg-black/70 hover:bg-black text-white border border-white/15 transition"
          aria-label="Close movie details"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Backdrop Hero */}
        <div className="relative h-56 sm:h-72 w-full overflow-hidden bg-[#121224]">
          {(movie.backdropUrl || getImageUrl(details?.backdrop_path, 'w1280')) && (
            <img
              src={movie.backdropUrl || getImageUrl(details?.backdrop_path, 'w1280')}
              alt={movie.title}
              className="w-full h-full object-cover opacity-55"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B14] via-[#0B0B14]/60 to-transparent" />
        </div>

        {/* Main Content */}
        <div className="px-5 sm:px-8 pb-8 -mt-24 relative z-10">
          <div className="flex flex-col sm:flex-row gap-6 items-start">
            {/* Poster */}
            <div className="w-36 sm:w-44 aspect-[2/3] rounded-2xl overflow-hidden border-2 border-white/15 shadow-2xl shrink-0 bg-[#141428]">
              {movie.posterUrl ? (
                <img src={movie.posterUrl} alt={movie.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-slate-400 p-3 text-center">
                  {movie.title}
                </div>
              )}
            </div>

            {/* Header Meta */}
            <div className="flex-1 pt-2 sm:pt-14">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="cine-badge bg-[#7C3AED]/25 text-purple-200 border-[#7C3AED]/50">
                  {movie.category || 'Cinema'}
                </span>
                <span className="cine-badge bg-amber-500/15 text-amber-300 border-amber-500/30">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {movie.rating ? `${movie.rating.toFixed(1)} / 10` : 'Not Rated'}
                </span>
                {movie.releaseYear && (
                  <span className="cine-badge bg-white/5 text-slate-300 border-white/10">
                    <Calendar className="w-3.5 h-3.5" /> {movie.releaseYear}
                  </span>
                )}
                {runtime > 0 && (
                  <span className="cine-badge bg-white/5 text-slate-300 border-white/10">
                    <Clock className="w-3.5 h-3.5" /> {runtime} min
                  </span>
                )}
              </div>

              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">{movie.title}</h2>
              {tagline && <p className="text-sm italic text-[#00D4FF]/90 mt-1">"{tagline}"</p>}

              <div className="flex flex-wrap gap-1.5 mt-3">
                {genres.map((g) => (
                  <span
                    key={g}
                    className="px-2.5 py-1 rounded-lg text-xs font-medium bg-white/5 border border-white/10 text-slate-300"
                  >
                    {g}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap gap-3 mt-5">
                <button
                  onClick={() => onToggleWatchlist(movie, providers?.flatrate || [])}
                  className={inWatchlist ? 'cine-btn-secondary border-[#7C3AED]/60 text-purple-200' : 'cine-btn-primary'}
                >
                  {inWatchlist ? (
                    <>
                      <BookmarkCheck className="w-4 h-4 text-[#A855F7]" /> In Watchlist
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-4 h-4" /> Add to Watchlist
                    </>
                  )}
                </button>

                {(trailerVideo || movie.trailerUrl) && (
                  <button
                    onClick={() => setShowTrailer(!showTrailer)}
                    className="cine-btn-secondary border-[#00D4FF]/35 text-[#00D4FF]"
                  >
                    <Play className="w-4 h-4" />
                    {showTrailer ? 'Hide Trailer' : 'Watch Trailer'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Embedded Trailer */}
          {showTrailer && (trailerVideo || movie.trailerUrl) && (
            <div className="mt-6 rounded-2xl overflow-hidden border border-white/15 aspect-video bg-black">
              <iframe
                title={`${movie.title} Trailer`}
                src={
                  trailerVideo
                    ? `https://www.youtube.com/embed/${trailerVideo.key}?autoplay=1`
                    : movie.trailerUrl
                }
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}

          {/* Overview */}
          <div className="mt-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-2">Synopsis</h3>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed">{overview}</p>
          </div>

          {/* OTT Availability & Official Links */}
          <div className="mt-7 p-5 rounded-2xl bg-[#111120] border border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Tv className="w-5 h-5 text-[#00D4FF]" />
                <h3 className="text-lg font-bold text-white">OTT Streaming &amp; Official Links</h3>
              </div>

              {isTmdb && (
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-slate-400" />
                  <select
                    value={region}
                    onChange={(e) => onRegionChange(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-[#090912] border border-white/15 text-xs text-slate-200 focus:outline-none focus:border-[#00D4FF]"
                  >
                    {SUPPORTED_REGIONS.map((r) => (
                      <option key={r.code} value={r.code}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {loading ? (
              <div className="flex items-center gap-2 text-sm text-slate-400 py-4">
                <Loader2 className="w-4 h-4 animate-spin text-[#00D4FF]" />
                Checking OTT availability in {region}...
              </div>
            ) : hasAnyOtt ? (
              <div className="space-y-4">
                {adminOttLinks.length > 0 && (
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-purple-300 mb-2">
                      Curated Official Streaming Links
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                      {adminOttLinks.map(renderProviderBadge)}
                    </div>
                  </div>
                )}

                {providers?.flatrate?.length > 0 && (
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-emerald-300 mb-2">
                      Stream (Included with Subscription)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                      {providers.flatrate.map(renderProviderBadge)}
                    </div>
                  </div>
                )}

                {providers?.free?.length > 0 && (
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-cyan-300 mb-2">
                      Free / Ad-Supported
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                      {providers.free.map(renderProviderBadge)}
                    </div>
                  </div>
                )}

                {(providers?.rent?.length > 0 || providers?.buy?.length > 0) && (
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-amber-300 mb-2">
                      Rent / Digital Purchase
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                      {[...(providers.rent || []), ...(providers.buy || [])].slice(0, 6).map(renderProviderBadge)}
                    </div>
                  </div>
                )}

                {providers?.tmdbLink && (
                  <div className="pt-2 flex justify-end">
                    <a
                      href={providers.tmdbLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-[#00D4FF] hover:underline"
                    >
                      View full JustWatch / TMDB provider guide for {region}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-sm text-slate-400 py-2 space-y-2">
                <p>No OTT streaming providers listed in {region} yet for this title.</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {['Netflix', 'Prime Video', 'JioHotstar'].map((plat) => (
                    <a
                      key={plat}
                      href={buildOfficialOttUrl(plat, movie.title)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-200"
                    >
                      Search on {plat} <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Cast */}
          {cast.length > 0 && (
            <div className="mt-7">
              <div className="flex items-center gap-2 mb-3">
                <Users className="w-4 h-4 text-[#A855F7]" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">Top Cast</h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {cast.map((person) => (
                  <div
                    key={person.cast_id || person.id}
                    className="flex items-center gap-2.5 p-2 rounded-xl bg-white/5 border border-white/5"
                  >
                    <img
                      src={
                        getImageUrl(person.profile_path, 'w185') ||
                        'https://via.placeholder.com/80x80/111122/7C3AED?text=Cast'
                      }
                      alt={person.name}
                      className="w-10 h-10 rounded-lg object-cover shrink-0 bg-[#141428]"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">{person.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">{person.character}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Similar Movies */}
          {similar.length > 0 && onSelectMovie && (
            <div className="mt-7">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-3">Similar Titles</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {similar.map((sim) => {
                  const norm = normalizeTmdbMovie(sim);
                  return (
                    <button
                      key={sim.id}
                      onClick={() => onSelectMovie(norm)}
                      className="text-left p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition flex items-center gap-2.5"
                    >
                      {norm.posterUrl && (
                        <img src={norm.posterUrl} alt={norm.title} className="w-10 h-14 rounded-lg object-cover shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white line-clamp-2">{norm.title}</div>
                        <div className="text-[11px] text-amber-300 mt-0.5">★ {norm.rating}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
