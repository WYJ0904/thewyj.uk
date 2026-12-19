import { t } from '../core/i18n.js?release=20261219-aeris-task62-fluid-navigation';
import { calculateLongestStudyStreak, localDayKey } from "./history.js?release=20261219-aeris-task62-fluid-navigation";

export const ACHIEVEMENT_TIERS = Object.freeze({
  bronze: { get label(){ return t('awards.bronze'); }, points: 10 },
  silver: { get label(){ return t('awards.silver'); }, points: 25 },
  gold: { get label(){ return t('awards.gold'); }, points: 50 },
  platinum: { get label(){ return t('awards.platinum'); }, points: 100 },
});

export const ACHIEVEMENTS = Object.freeze([
  { id: "firstQuiz", tier: "bronze", get category(){ return t('awards.start'); }, get title(){ return t('awards.firstQuizName'); }, get desc(){ return t('awards.firstQuizDescription'); }, metric: "rounds", goal: 1 },
  { id: "firstCorrect", tier: "bronze", get category(){ return t('awards.start'); }, get title(){ return t('awards.firstCorrectName'); }, get desc(){ return t('awards.firstCorrectDescription'); }, metric: "correct", goal: 1 },
  { id: "firstDictation", tier: "bronze", get category(){ return t('awards.explore'); }, get title(){ return t('awards.firstDictationName'); }, get desc(){ return t('awards.firstDictationDescription'); }, metric: "dictationRounds", goal: 1 },
  { id: "skipSaved", tier: "bronze", get category(){ return t('awards.start'); }, get title(){ return t('awards.skipSavedName'); }, get desc(){ return t('awards.skipSavedDescription'); }, metric: "skipped", goal: 1 },
  { id: "wrongTen", tier: "silver", get category(){ return t('awards.tools'); }, get title(){ return t('awards.wrongTenName'); }, get desc(){ return t('awards.wrongTenDescription'); }, metric: "wrongWords", goal: 10 },
  { id: "perfectRound", tier: "silver", get category(){ return t('awards.skills'); }, get title(){ return t('awards.perfectRoundName'); }, get desc(){ return t('awards.perfectRoundDescription'); }, metric: "perfectRounds", goal: 1 },
  { id: "firstPdf", tier: "silver", get category(){ return t('awards.tools'); }, get title(){ return t('awards.firstPdfName'); }, get desc(){ return t('awards.firstPdfDescription'); } },
  { id: "longRound", tier: "silver", get category(){ return t('awards.steady'); }, get title(){ return t('awards.longRoundName'); }, get desc(){ return t('awards.longRoundDescription'); }, metric: "longRounds", goal: 1 },
  { id: "rounds5", tier: "bronze", get category(){ return t('awards.steady'); }, get title(){ return t('awards.rounds5Name'); }, get desc(){ return t('awards.rounds5Description'); }, metric: "rounds", goal: 5 },
  { id: "rounds25", tier: "silver", get category(){ return t('awards.steady'); }, get title(){ return t('awards.rounds25Name'); }, get desc(){ return t('awards.rounds25Description'); }, metric: "rounds", goal: 25 },
  { id: "rounds100", tier: "platinum", get category(){ return t('awards.steady'); }, get title(){ return t('awards.rounds100Name'); }, get desc(){ return t('awards.rounds100Description'); }, metric: "rounds", goal: 100 },
  { id: "words50", tier: "bronze", get category(){ return t('awards.steady'); }, get title(){ return t('awards.words50Name'); }, get desc(){ return t('awards.words50Description'); }, metric: "words", goal: 50 },
  { id: "words500", tier: "silver", get category(){ return t('awards.steady'); }, get title(){ return t('awards.words500Name'); }, get desc(){ return t('awards.words500Description'); }, metric: "words", goal: 500 },
  { id: "words2000", tier: "gold", get category(){ return t('awards.steady'); }, get title(){ return t('awards.words2000Name'); }, get desc(){ return t('awards.words2000Description'); }, metric: "words", goal: 2000 },
  { id: "correct100", tier: "bronze", get category(){ return t('awards.skills'); }, get title(){ return t('awards.correct100Name'); }, get desc(){ return t('awards.correct100Description'); }, metric: "correct", goal: 100 },
  { id: "correct1000", tier: "gold", get category(){ return t('awards.skills'); }, get title(){ return t('awards.correct1000Name'); }, get desc(){ return t('awards.correct1000Description'); }, metric: "correct", goal: 1000 },
  { id: "streak3", tier: "bronze", get category(){ return t('awards.steady'); }, get title(){ return t('awards.streak3Name'); }, get desc(){ return t('awards.streak3Description'); }, metric: "longestStreak", goal: 3 },
  { id: "streak7", tier: "silver", get category(){ return t('awards.steady'); }, get title(){ return t('awards.streak7Name'); }, get desc(){ return t('awards.streak7Description'); }, metric: "longestStreak", goal: 7 },
  { id: "streak30", tier: "gold", get category(){ return t('awards.steady'); }, get title(){ return t('awards.streak30Name'); }, get desc(){ return t('awards.streak30Description'); }, metric: "longestStreak", goal: 30 },
  { id: "perfect3", tier: "gold", get category(){ return t('awards.skills'); }, get title(){ return t('awards.perfect3Name'); }, get desc(){ return t('awards.perfect3Description'); }, metric: "perfectRounds", goal: 3 },
  { id: "dictation10", tier: "silver", get category(){ return t('awards.explore'); }, get title(){ return t('awards.dictation10Name'); }, get desc(){ return t('awards.dictation10Description'); }, metric: "dictationRounds", goal: 10 },
  { id: "review10", tier: "silver", get category(){ return t('awards.explore'); }, get title(){ return t('awards.review10Name'); }, get desc(){ return t('awards.review10Description'); }, metric: "reviewRounds", goal: 10 },
  { id: "bilingual", tier: "silver", get category(){ return t('awards.explore'); }, get title(){ return t('awards.bilingualName'); }, get desc(){ return t('awards.bilingualDescription'); }, metric: "bilingualRounds", goal: 1 },
  { id: "highAccuracy5", tier: "gold", get category(){ return t('awards.skills'); }, get title(){ return t('awards.highAccuracy5Name'); }, get desc(){ return t('awards.highAccuracy5Description'); }, metric: "highAccuracyRounds", goal: 5 },
  { id: "goalDays3", tier: "gold", get category(){ return t('awards.steady'); }, get title(){ return t('awards.goalDays3Name'); }, get desc(){ return t('awards.goalDays3Description'); }, metric: "goalDays", goal: 3 },
]);

export function achievementMetrics(records, wrongBook, goalForLanguage) {
  const languageRounds = { english: 0, japanese: 0 };
  const totals = records.reduce((result, record) => {
    result.rounds += 1;
    result.words += record.total;
    result.correct += record.correct;
    result.skipped += record.skipped;
    if (record.correct === record.total) result.perfectRounds += 1;
    if (record.total >= 20) result.longRounds += 1;
    if (record.practiceMode === "dictation") result.dictationRounds += 1;
    if (record.mode.startsWith("review-")) result.reviewRounds += 1;
    if (record.total >= 10 && record.accuracy >= 90) result.highAccuracyRounds += 1;
    languageRounds[record.language] += 1;
    return result;
  }, {
    rounds: 0, words: 0, correct: 0, skipped: 0, perfectRounds: 0,
    longRounds: 0, dictationRounds: 0, reviewRounds: 0, highAccuracyRounds: 0,
  });
  totals.wrongWords = Object.keys(wrongBook || {}).length;
  totals.longestStreak = calculateLongestStudyStreak(records);
  totals.bilingualRounds = Math.min(languageRounds.english, languageRounds.japanese);

  const dailyTotals = new Map();
  records.forEach((record) => {
    const day = localDayKey(record.finishedAt);
    const key = `${day}:${record.language}`;
    dailyTotals.set(key, (dailyTotals.get(key) || 0) + record.total);
  });
  const completedGoalDays = new Set();
  dailyTotals.forEach((total, key) => {
    const separator = key.lastIndexOf(":");
    const day = key.slice(0, separator);
    const language = key.slice(separator + 1);
    if (total >= goalForLanguage(language)) completedGoalDays.add(day);
  });
  totals.goalDays = completedGoalDays.size;
  return totals;
}
