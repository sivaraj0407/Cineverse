const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';
const TMDB_KEY_STORAGE = 'cineverse_tmdb_api_key';

export function getTmdbApiKey() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const localKey = window.localStorage.getItem(TMDB_KEY_STORAGE);
      if (localKey && localKey.trim()) return localKey.trim();
    }
  } catch {
    // ignore storage errors
  }
  const envKey = import.meta.env.VITE_TMDB_API_KEY || '';
  if (envKey.startsWith('your_')) return '';
  return envKey.trim();
}

export function saveRuntimeTmdbKey(key) {
  if (typeof window !== 'undefined' && window.localStorage) {
    if (key && key.trim()) {
      window.localStorage.setItem(TMDB_KEY_STORAGE, key.trim());
    } else {
      window.localStorage.removeItem(TMDB_KEY_STORAGE);
    }
  }
}

export function isTmdbConfigured() {
  return Boolean(getTmdbApiKey());
}

export function getImageUrl(path, size = 'w500') {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${TMDB_IMAGE_BASE}/${size}${path}`;
}

async function tmdbFetch(endpoint, params = {}) {
  const apiKey = getTmdbApiKey();
  if (!apiKey) {
    throw new Error('TMDB API key is not configured. Add VITE_TMDB_API_KEY to .env or configure it in Setup.');
  }

  const url = new URL(`${TMDB_BASE_URL}${endpoint}`);
  const isBearerToken = apiKey.length > 60 && apiKey.includes('.');
  if (!isBearerToken) {
    url.searchParams.set('api_key', apiKey);
  }

  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      url.searchParams.set(k, String(v));
    }
  });

  const headers = {
    Accept: 'application/json',
  };
  if (isBearerToken) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const response = await fetch(url.toString(), { headers });
  if (!response.ok) {
    const errPayload = await response.json().catch(() => ({}));
    throw new Error(errPayload.status_message || `TMDB request failed (${response.status})`);
  }
  return response.json();
}

/**
 * Maps known OTT provider names / IDs to their official streaming domain search/home URLs.
 * Exact movie-level overrides from Firestore take priority when available.
 */
export function buildOfficialOttUrl(providerName = '', movieTitle = '', fallbackLink = '') {
  const name = providerName.toLowerCase();
  const q = encodeURIComponent(movieTitle || '');

  if (name.includes('netflix')) {
    return q ? `https://www.netflix.com/search?q=${q}` : 'https://www.netflix.com/';
  }
  if (name.includes('amazon') || name.includes('prime video')) {
    return q ? `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=${q}` : 'https://www.primevideo.com/';
  }
  if (name.includes('jiohotstar') || name.includes('hotstar') || name.includes('jio')) {
    return q ? `https://www.hotstar.com/in/explore?search_query=${q}` : 'https://www.hotstar.com/';
  }
  if (name.includes('disney')) {
    return q ? `https://www.disneyplus.com/search?q=${q}` : 'https://www.disneyplus.com/';
  }
  if (name.includes('apple tv')) {
    return q ? `https://tv.apple.com/search?term=${q}` : 'https://tv.apple.com/';
  }
  if (name.includes('zee5')) {
    return q ? `https://www.zee5.com/search?q=${q}` : 'https://www.zee5.com/';
  }
  if (name.includes('sonyliv') || name.includes('sony liv')) {
    return q ? `https://www.sonyliv.com/search?searchTerm=${q}` : 'https://www.sonyliv.com/';
  }
  if (name.includes('sun nxt')) {
    return q ? `https://www.sunnxt.com/search?q=${q}` : 'https://www.sunnxt.com/';
  }
  if (name.includes('aha')) {
    return q ? `https://www.aha.video/search?q=${q}` : 'https://www.aha.video/';
  }
  if (name.includes('crunchyroll')) {
    return q ? `https://www.crunchyroll.com/search?q=${q}` : 'https://www.crunchyroll.com/';
  }
  if (name.includes('hulu')) {
    return q ? `https://www.hulu.com/search?q=${q}` : 'https://www.hulu.com/';
  }
  if (name === 'max' || name.includes('hbo')) {
    return q ? `https://play.max.com/search?q=${q}` : 'https://www.max.com/';
  }
  if (name.includes('paramount')) {
    return q ? `https://www.paramountplus.com/search/?q=${q}` : 'https://www.paramountplus.com/';
  }
  if (name.includes('youtube')) {
    return q ? `https://www.youtube.com/results?search_query=${q}+full+movie` : 'https://www.youtube.com/movies';
  }
  if (name.includes('google play')) {
    return q ? `https://play.google.com/store/search?q=${q}&c=movies` : 'https://play.google.com/store/movies';
  }
  if (name.includes('mubi')) {
    return q ? `https://mubi.com/en/search/films?query=${q}` : 'https://mubi.com/';
  }
  return fallbackLink || `https://www.themoviedb.org/search?query=${q}`;
}

export const SUPPORTED_REGIONS = [
  { code: 'IN', label: 'India (IN)' },
  { code: 'US', label: 'United States (US)' },
  { code: 'GB', label: 'United Kingdom (GB)' },
  { code: 'CA', label: 'Canada (CA)' },
  { code: 'AU', label: 'Australia (AU)' },
  { code: 'JP', label: 'Japan (JP)' },
];

export const INDUSTRY_FILTERS = [
  { id: 'all', label: 'All Industries', language: '', genreId: '' },
  { id: 'hollywood', label: 'Hollywood', language: 'en', genreId: '' },
  { id: 'tamil', label: 'Tamil (Kollywood)', language: 'ta', genreId: '' },
  { id: 'bollywood', label: 'Bollywood (Hindi)', language: 'hi', genreId: '' },
  { id: 'anime', label: 'Anime', language: 'ja', genreId: '16' },
];

export const POPULAR_OTT_PROVIDERS = [
  { id: 8, name: 'Netflix', color: '#E50914' },
  { id: 119, name: 'Amazon Prime Video', color: '#00A8E1' },
  { id: 122, name: 'JioHotstar', color: '#0F79AF' },
  { id: 350, name: 'Apple TV+', color: '#A3AAAE' },
  { id: 232, name: 'Zee5', color: '#8230C6' },
  { id: 237, name: 'SonyLIV', color: '#3B82F6' },
  { id: 309, name: 'Sun NXT', color: '#F59E0B' },
  { id: 283, name: 'Crunchyroll', color: '#F47521' },
];

export async function getGenres() {
  const data = await tmdbFetch('/genre/movie/list', { language: 'en-US' });
  return data.genres || [];
}

export async function searchMovies(query, { page = 1, year = '', region = 'IN' } = {}) {
  return tmdbFetch('/search/movie', {
    query,
    page,
    year,
    region,
    include_adult: false,
    language: 'en-US',
  });
}

export async function getTrendingMovies(timeWindow = 'week', page = 1) {
  return tmdbFetch(`/trending/movie/${timeWindow}`, { page, language: 'en-US' });
}

export async function discoverMovies({
  page = 1,
  language = '',
  genreId = '',
  sortBy = 'popularity.desc',
  region = 'IN',
  watchProviderId = '',
  year = '',
  minRating = '',
} = {}) {
  const params = {
    page,
    sort_by: sortBy,
    include_adult: false,
    language: 'en-US',
    with_original_language: language,
    with_genres: genreId,
    primary_release_year: year,
    'vote_average.gte': minRating,
    'vote_count.gte': language ? 20 : 100,
  };

  if (watchProviderId) {
    params.with_watch_providers = watchProviderId;
    params.watch_region = region;
  }

  return tmdbFetch('/discover/movie', params);
}

export async function getMovieDetails(movieId) {
  return tmdbFetch(`/movie/${movieId}`, {
    append_to_response: 'credits,videos,similar,release_dates',
    language: 'en-US',
  });
}

export async function getMovieWatchProviders(movieId, region = 'IN', movieTitle = '') {
  const data = await tmdbFetch(`/movie/${movieId}/watch/providers`);
  const results = data.results || {};
  const regional = results[region] || null;

  if (!regional) {
    return {
      region,
      tmdbLink: null,
      flatrate: [],
      rent: [],
      buy: [],
      free: [],
      availableRegions: Object.keys(results),
    };
  }

  const mapList = (list = [], accessType) =>
    list.map((p) => ({
      id: p.provider_id,
      name: p.provider_name,
      logoUrl: getImageUrl(p.logo_path, 'w154'),
      accessType,
      officialUrl: buildOfficialOttUrl(p.provider_name, movieTitle, regional.link),
    }));

  return {
    region,
    tmdbLink: regional.link || null,
    flatrate: mapList(regional.flatrate, 'Stream'),
    free: mapList([...(regional.free || []), ...(regional.ads || [])], 'Free'),
    rent: mapList(regional.rent, 'Rent'),
    buy: mapList(regional.buy, 'Buy'),
    availableRegions: Object.keys(results),
  };
}

export async function getMovieCredits(movieId) {
  return tmdbFetch(`/movie/${movieId}/credits`, { language: 'en-US' });
}

export async function searchPeople(query, page = 1) {
  return tmdbFetch('/search/person', { query, page, include_adult: false, language: 'en-US' });
}

export function normalizeTmdbMovie(movie, genreMap = {}) {
  const genreNames = movie.genres
    ? movie.genres.map((g) => g.name)
    : (movie.genre_ids || []).map((id) => genreMap[id]).filter(Boolean);

  const lang = movie.original_language || 'en';
  let category = 'Hollywood';
  if (lang === 'ta') category = 'Tamil';
  else if (lang === 'hi') category = 'Bollywood';
  else if (lang === 'ja' && (movie.genre_ids?.includes(16) || genreNames.includes('Animation'))) {
    category = 'Anime';
  }

  return {
    id: String(movie.id),
    tmdbId: movie.id,
    source: 'tmdb',
    title: movie.title || movie.original_title || 'Untitled',
    posterUrl: getImageUrl(movie.poster_path, 'w500'),
    backdropUrl: getImageUrl(movie.backdrop_path, 'w1280'),
    rating: typeof movie.vote_average === 'number' ? Number(movie.vote_average.toFixed(1)) : 0,
    voteCount: movie.vote_count || 0,
    releaseDate: movie.release_date || '',
    releaseYear: movie.release_date ? movie.release_date.slice(0, 4) : '',
    genres: genreNames,
    category,
    originalLanguage: lang,
    overview: movie.overview || 'No synopsis available.',
  };
}
