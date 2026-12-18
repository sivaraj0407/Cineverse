import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { buildOfficialOttUrl, normalizeTmdbMovie } from '../services/tmdb';
import { calculateQuestionScore, shuffleArray } from '../utils/quizScoring';
import { STARTER_QUIZ_QUESTIONS, QUIZ_CATEGORIES, QUIZ_DIFFICULTIES } from '../data/seedQuizData';
import MovieCard from '../components/MovieCard';

describe('TMDB Service Helpers', () => {
  it('builds official OTT URLs for Netflix, Prime Video, and JioHotstar', () => {
    expect(buildOfficialOttUrl('Netflix', 'Vikram')).toBe('https://www.netflix.com/search?q=Vikram');
    expect(buildOfficialOttUrl('Amazon Prime Video', 'Jailer')).toBe(
      'https://www.primevideo.com/search/ref=atv_nb_sr?phrase=Jailer'
    );
    expect(buildOfficialOttUrl('JioHotstar', 'Leo')).toBe(
      'https://www.hotstar.com/in/explore?search_query=Leo'
    );
  });

  it('normalizes TMDB movie payloads and maps industry categories', () => {
    const tamilMovie = normalizeTmdbMovie(
      {
        id: 861754,
        title: 'Vikram',
        poster_path: '/vikram.jpg',
        vote_average: 8.432,
        release_date: '2022-06-03',
        original_language: 'ta',
        genre_ids: [28, 53],
        overview: 'Special agent investigates masked vigilantes.',
      },
      { 28: 'Action', 53: 'Thriller' }
    );

    expect(tamilMovie.category).toBe('Tamil');
    expect(tamilMovie.rating).toBe(8.4);
    expect(tamilMovie.releaseYear).toBe('2022');
    expect(tamilMovie.genres).toEqual(['Action', 'Thriller']);
    expect(tamilMovie.posterUrl).toBe('https://image.tmdb.org/t/p/w500/vikram.jpg');

    const animeMovie = normalizeTmdbMovie({
      id: 129,
      title: 'Spirited Away',
      original_language: 'ja',
      genre_ids: [16, 14],
    });
    expect(animeMovie.category).toBe('Anime');
  });
});

describe('Character Quiz Data & Scoring', () => {
  it('covers all 4 categories and all 3 difficulties in starter bank', () => {
    for (const cat of QUIZ_CATEGORIES) {
      for (const diff of QUIZ_DIFFICULTIES) {
        const matches = STARTER_QUIZ_QUESTIONS.filter(
          (q) => q.category === cat && q.difficulty === diff
        );
        expect(matches.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('calculates score with difficulty, time bonus, streak multiplier, and hint penalty', () => {
    const easyNoStreak = calculateQuestionScore({
      difficulty: 'Easy',
      secondsLeft: 10,
      currentStreak: 1,
      usedHint: false,
    });
    expect(easyNoStreak).toBe(150);

    const hardWithStreak = calculateQuestionScore({
      difficulty: 'Hard',
      secondsLeft: 6,
      currentStreak: 4,
      usedHint: false,
    });
    // (350 + 6*15) * 1.5 = 440 * 1.5 = 660
    expect(hardWithStreak).toBe(660);

    const withHintPenalty = calculateQuestionScore({
      difficulty: 'Medium',
      secondsLeft: 10,
      currentStreak: 1,
      usedHint: true,
    });
    // (200 + 10*10) * 0.8 = 240
    expect(withHintPenalty).toBe(240);
  });

  it('shuffles without mutating input array', () => {
    const orig = ['A', 'B', 'C', 'D'];
    const shuffled = shuffleArray(orig);
    expect(orig).toEqual(['A', 'B', 'C', 'D']);
    expect(shuffled.sort()).toEqual(['A', 'B', 'C', 'D']);
  });
});

describe('MovieCard Component', () => {
  it('renders movie title, rating, year, genres, and category', () => {
    render(
      <MovieCard
        movie={{
          id: '157336',
          title: 'Interstellar',
          rating: 8.7,
          releaseYear: '2014',
          category: 'Hollywood',
          genres: ['Adventure', 'Sci-Fi'],
          overview: 'Explorers travel through a wormhole in space.',
        }}
        inWatchlist={false}
        onToggleWatchlist={() => {}}
        onSelect={() => {}}
      />
    );

    expect(screen.getByRole('heading', { name: 'Interstellar' })).toBeTruthy();
    expect(screen.getByText('8.7')).toBeTruthy();
    expect(screen.getByText('2014')).toBeTruthy();
    expect(screen.getByText('Hollywood')).toBeTruthy();
    expect(screen.getByText('Sci-Fi')).toBeTruthy();
  });
});
