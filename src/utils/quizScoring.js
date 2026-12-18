import { DIFFICULTY_CONFIG } from '../data/seedQuizData';

export function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function calculateQuestionScore({ difficulty = 'Medium', secondsLeft = 0, currentStreak = 0, usedHint = false }) {
  const cfg = DIFFICULTY_CONFIG[difficulty] || DIFFICULTY_CONFIG.Medium;
  const base = cfg.basePoints;
  const timeBonus = Math.max(0, Math.round(secondsLeft)) * cfg.timeBonusMultiplier;
  const streakMultiplier = currentStreak >= 4 ? 1.5 : currentStreak >= 2 ? 1.25 : 1;
  const hintPenalty = usedHint ? 0.8 : 1;

  return Math.round((base + timeBonus) * streakMultiplier * hintPenalty);
}
