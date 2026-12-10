import { GAMES, getGameById } from '../data/games';
import type {
  AchievementStore,
  DifficultyLevel,
  GameBadgeStatus,
  GameDefinition,
  GameProgressRecord,
  LearningBadge,
  MatchCompletionReward,
  RecentPlayRecord,
  RecordCompletionOptions,
} from '../types/game';

export type { GameBadgeStatus, RecordCompletionOptions };

const STORAGE_KEY = 'tobi_toan1_achievements_v1';
const MAX_RECENT_PLAYS = 50;
const MAX_RECORDED_MATCH_IDS = 120;

export function createMatchId(gameId: string, level: DifficultyLevel): string {
  return `match-${gameId}-${level}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Quy tắc tính sao chuẩn (Mục 4):
 * - Hoàn thành trò chơi: tối thiểu 1 sao.
 * - Đúng ngay lần đầu >= 70% nhiệm vụ học tập có thể đánh giá: 2 sao.
 * - Đúng ngay lần đầu >= 90% nhiệm vụ học tập có thể đánh giá: 3 sao.
 * - Nếu ván chơi chưa có nhiệm vụ học tập đủ để đánh giá (evaluatedTasks <= 0): ghi nhận 1 sao hoàn thành.
 */
export function calculateStudentFirstTryStars(params: {
  evaluatedTasks: number;
  firstTryCorrectTasks: number;
}): 1 | 2 | 3 {
  const { evaluatedTasks, firstTryCorrectTasks } = params;
  if (!Number.isFinite(evaluatedTasks) || evaluatedTasks <= 0) {
    return 1;
  }
  const safeCorrect = Math.max(0, Math.min(evaluatedTasks, firstTryCorrectTasks));
  const ratePercent = (safeCorrect / evaluatedTasks) * 100;
  if (ratePercent >= 90) return 3;
  if (ratePercent >= 70) return 2;
  return 1;
}

/**
 * Quy tắc tính sao riêng cho trò chơi ghép thẻ có yếu tố ghi nhớ (Cặp tấm thẻ anh em):
 * - Không coi việc lật hai thẻ không khớp là trả lời sai kiến thức.
 * - Dựa trên việc hoàn thành ván chơi và số cặp thẻ đúng học sinh tự tìm được.
 */
export function calculateMemoryCardStars(params: {
  matchedPairsByStudent: number;
  targetPairsToWin: number;
}): 1 | 2 | 3 {
  const { matchedPairsByStudent, targetPairsToWin } = params;
  if (matchedPairsByStudent >= targetPairsToWin) return 3;
  if (matchedPairsByStudent >= 1) return 2;
  return 1;
}

function createEmptyGameRecord(): GameProgressRecord {
  return {
    basic: {
      completed: false,
      plays: 0,
      bestStars: 0,
      lastPlayedAt: null,
    },
    advanced: {
      completed: false,
      plays: 0,
      bestStars: 0,
      lastPlayedAt: null,
    },
  };
}

function recomputeTotalStars(games: Record<string, GameProgressRecord>): number {
  let sum = 0;
  for (const game of GAMES) {
    const rec = games[game.id];
    if (!rec) continue;
    sum += Math.min(3, Math.max(0, rec.basic.bestStars));
    sum += Math.min(3, Math.max(0, rec.advanced.bestStars));
  }
  return sum;
}

export function createInitialAchievements(): AchievementStore {
  const games: Record<string, GameProgressRecord> = {};
  for (const game of GAMES) {
    games[game.id] = createEmptyGameRecord();
  }
  return {
    games,
    totalPlays: 0,
    totalStars: 0,
    updatedAt: null,
    recentPlays: [],
    recordedMatchIds: [],
  };
}

function sanitizeRecentPlays(rawPlays: unknown): RecentPlayRecord[] {
  if (!Array.isArray(rawPlays)) return [];
  const valid: RecentPlayRecord[] = [];
  for (const item of rawPlays) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<RecentPlayRecord>;
    if (
      typeof rec.gameId === 'string' &&
      getGameById(rec.gameId) &&
      (rec.level === 'basic' || rec.level === 'advanced') &&
      typeof rec.playedAt === 'string' &&
      rec.playedAt.length > 0
    ) {
      valid.push({
        id:
          typeof rec.id === 'string' && rec.id.length > 0
            ? rec.id
            : `${rec.gameId}-${rec.level}-${rec.playedAt}`,
        matchId: typeof rec.matchId === 'string' ? rec.matchId : undefined,
        gameId: rec.gameId,
        level: rec.level,
        starsEarned: Math.min(3, Math.max(0, Number(rec.starsEarned) || 0)),
        didWin: typeof rec.didWin === 'boolean' ? rec.didWin : undefined,
        playedAt: rec.playedAt,
        unlockedBadgeStatus:
          rec.unlockedBadgeStatus === 'unlocked' || rec.unlockedBadgeStatus === 'upgraded'
            ? rec.unlockedBadgeStatus
            : null,
        unlockedMilestoneTitles: Array.isArray(rec.unlockedMilestoneTitles)
          ? rec.unlockedMilestoneTitles.filter((t): t is string => typeof t === 'string')
          : undefined,
      });
    }
  }
  return valid
    .sort((a, b) => new Date(b.playedAt).getTime() - new Date(a.playedAt).getTime())
    .slice(0, MAX_RECENT_PLAYS);
}

export function loadAchievements(): AchievementStore {
  const fallback = createInitialAchievements();
  if (typeof window === 'undefined') {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AchievementStore>;
    const mergedGames: Record<string, GameProgressRecord> = {};
    for (const game of GAMES) {
      const existing = parsed.games?.[game.id];
      mergedGames[game.id] = {
        basic: {
          completed: Boolean(existing?.basic?.completed),
          plays: Number(existing?.basic?.plays) || 0,
          bestStars: Math.min(3, Math.max(0, Number(existing?.basic?.bestStars) || 0)),
          lastPlayedAt: existing?.basic?.lastPlayedAt ?? null,
        },
        advanced: {
          completed: Boolean(existing?.advanced?.completed),
          plays: Number(existing?.advanced?.plays) || 0,
          bestStars: Math.min(3, Math.max(0, Number(existing?.advanced?.bestStars) || 0)),
          lastPlayedAt: existing?.advanced?.lastPlayedAt ?? null,
        },
      };
    }
    const recordedMatchIds = Array.isArray(parsed.recordedMatchIds)
      ? parsed.recordedMatchIds
          .filter((id): id is string => typeof id === 'string' && id.length > 0)
          .slice(0, MAX_RECORDED_MATCH_IDS)
      : [];

    return {
      games: mergedGames,
      totalPlays: Number(parsed.totalPlays) || 0,
      totalStars: recomputeTotalStars(mergedGames),
      updatedAt: parsed.updatedAt ?? null,
      recentPlays: sanitizeRecentPlays(parsed.recentPlays),
      recordedMatchIds,
    };
  } catch {
    return fallback;
  }
}

export function saveAchievements(store: AchievementStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage
  }
}

export function recordGameCompletionWithReward(
  current: AchievementStore,
  gameId: string,
  level: DifficultyLevel,
  starsEarned: number,
  options: RecordCompletionOptions = {}
): { store: AchievementStore; reward: MatchCompletionReward } {
  const clampedStars = Math.min(3, Math.max(1, Math.round(starsEarned)));
  const matchId = options.matchId ?? createMatchId(gameId, level);
  const didWin = options.didWin ?? true;

  const existingRecord = current.games[gameId] ?? createEmptyGameRecord();
  const prevLevel = existingRecord[level];
  const badgeBefore = getGameBadgeStatus(existingRecord);

  // Chống ghi nhận trùng lặp theo mã định danh ván chơi
  if (current.recordedMatchIds?.includes(matchId)) {
    return {
      store: current,
      reward: {
        matchId,
        gameId,
        level,
        didWin,
        starsEarned: clampedStars,
        previousBestStars: prevLevel.bestStars,
        bestStarsAfter: prevLevel.bestStars,
        badgeBefore,
        badgeAfter: badgeBefore,
        newlyUnlockedBadge: false,
        newlyUpgradedBadge: false,
        newlyUnlockedMilestones: [],
        completedAllChallengesNow: false,
        duplicateIgnored: true,
        isFirstCompletion: false,
      },
    };
  }

  const prevSummary = computeAchievementSummary(current);
  const prevEarnedMilestoneIds = new Set(
    prevSummary.badges.filter((b) => b.earned).map((b) => b.id)
  );

  // Chỉ lưu số sao cao nhất của từng mức độ, không ghi đè thấp hơn và không cộng dồn khi chơi lại
  const nextBestStars = Math.max(prevLevel.bestStars, clampedStars);
  const nowIso = new Date().toISOString();

  const updatedGames: Record<string, GameProgressRecord> = {
    ...current.games,
    [gameId]: {
      ...existingRecord,
      [level]: {
        completed: true,
        plays: prevLevel.plays + 1,
        bestStars: nextBestStars,
        lastPlayedAt: nowIso,
      },
    },
  };

  const badgeAfter = getGameBadgeStatus(updatedGames[gameId]);
  const newlyUnlockedBadge = badgeBefore === 'locked' && badgeAfter !== 'locked';
  const newlyUpgradedBadge = badgeBefore !== 'upgraded' && badgeAfter === 'upgraded';

  const provisionalStore: AchievementStore = {
    games: updatedGames,
    totalPlays: current.totalPlays + 1,
    totalStars: recomputeTotalStars(updatedGames),
    updatedAt: nowIso,
    recentPlays: current.recentPlays ?? [],
    recordedMatchIds: [matchId, ...(current.recordedMatchIds ?? [])].slice(
      0,
      MAX_RECORDED_MATCH_IDS
    ),
  };

  const nextSummary = computeAchievementSummary(provisionalStore);
  const newlyUnlockedMilestones = nextSummary.badges.filter(
    (b) => b.earned && !prevEarnedMilestoneIds.has(b.id)
  );

  const prevCompletedChallenges =
    prevSummary.basicCompletedCount + prevSummary.advancedCompletedCount;
  const nextCompletedChallenges =
    nextSummary.basicCompletedCount + nextSummary.advancedCompletedCount;
  const completedAllChallengesNow =
    prevCompletedChallenges < GAMES.length * 2 && nextCompletedChallenges === GAMES.length * 2;

  const unlockedBadgeStatus: 'unlocked' | 'upgraded' | null = newlyUpgradedBadge
    ? 'upgraded'
    : newlyUnlockedBadge
      ? 'unlocked'
      : null;

  const newPlay: RecentPlayRecord = {
    id: `${gameId}-${level}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    matchId,
    gameId,
    level,
    starsEarned: clampedStars,
    didWin,
    playedAt: nowIso,
    unlockedBadgeStatus,
    unlockedMilestoneTitles:
      newlyUnlockedMilestones.length > 0
        ? newlyUnlockedMilestones.map((m) => m.title)
        : undefined,
  };

  const nextStore: AchievementStore = {
    ...provisionalStore,
    recentPlays: [newPlay, ...(current.recentPlays ?? [])].slice(0, MAX_RECENT_PLAYS),
  };

  saveAchievements(nextStore);

  return {
    store: nextStore,
    reward: {
      matchId,
      gameId,
      level,
      didWin,
      starsEarned: clampedStars,
      previousBestStars: prevLevel.bestStars,
      bestStarsAfter: nextBestStars,
      badgeBefore,
      badgeAfter,
      newlyUnlockedBadge,
      newlyUpgradedBadge,
      newlyUnlockedMilestones,
      completedAllChallengesNow,
      duplicateIgnored: false,
      isFirstCompletion: prevLevel.plays === 0,
    },
  };
}

export function recordGameCompletion(
  current: AchievementStore,
  gameId: string,
  level: DifficultyLevel,
  starsEarned: number,
  options: RecordCompletionOptions = {}
): AchievementStore {
  return recordGameCompletionWithReward(current, gameId, level, starsEarned, options).store;
}

export function clearAchievements(): AchievementStore {
  const fresh = createInitialAchievements();
  saveAchievements(fresh);
  return fresh;
}

export interface AchievementSummary {
  completedGamesCount: number;
  basicCompletedCount: number;
  advancedCompletedCount: number;
  completedChallengesCount: number;
  totalGames: number;
  totalChallenges: number;
  totalPlays: number;
  totalStars: number;
  maxPossibleStars: number;
  badges: LearningBadge[];
}

export function computeAchievementSummary(store: AchievementStore): AchievementSummary {
  let completedGamesCount = 0;
  let basicCompletedCount = 0;
  let advancedCompletedCount = 0;

  for (const game of GAMES) {
    const rec = store.games[game.id];
    if (!rec) continue;
    const basicDone = rec.basic.completed;
    const advDone = rec.advanced.completed;
    if (basicDone) basicCompletedCount += 1;
    if (advDone) advancedCompletedCount += 1;
    if (basicDone || advDone) {
      completedGamesCount += 1;
    }
  }

  const completedChallengesCount = basicCompletedCount + advancedCompletedCount;
  const totalChallenges = GAMES.length * 2;
  const totalStars = recomputeTotalStars(store.games);

  // 6 DANH HIỆU ĐẶC BIỆT (Mục 8 - tách biệt khỏi 12 huy hiệu trò chơi)
  const badges: LearningBadge[] = [
    {
      id: 'first-step',
      title: 'BƯỚC CHÂN ĐẦU TIÊN',
      description: 'Hoàn thành trò chơi đầu tiên.',
      earned: completedGamesCount >= 1,
      requirementLabel: `${Math.min(completedGamesCount, 1)}/1 trò chơi`,
      awardType: 'medal',
    },
    {
      id: 'diligent-learner',
      title: 'BÉ CHĂM HỌC',
      description: 'Hoàn thành ít nhất một mức độ của 6 trò chơi khác nhau.',
      earned: completedGamesCount >= 6,
      requirementLabel: `${Math.min(completedGamesCount, 6)}/6 trò chơi`,
      awardType: 'medal',
    },
    {
      id: 'math1-explorer',
      title: 'NHÀ KHÁM PHÁ TOÁN 1',
      description: 'Hoàn thành ít nhất một mức độ của cả 12 trò chơi.',
      earned: completedGamesCount >= GAMES.length,
      requirementLabel: `${completedGamesCount}/${GAMES.length} trò chơi`,
      awardType: 'trophy',
    },
    {
      id: 'math-star',
      title: 'NGÔI SAO TOÁN HỌC',
      description: 'Đạt tổng cộng 36 ngôi sao.',
      earned: totalStars >= 36,
      requirementLabel: `${Math.min(totalStars, 36)}/36 sao`,
      awardType: 'medal',
    },
    {
      id: 'little-mathematician',
      title: 'NHÀ TOÁN HỌC NHÍ',
      description: 'Hoàn thành đủ 24 thử thách cơ bản và nâng cao.',
      earned: completedChallengesCount >= totalChallenges,
      requirementLabel: `${completedChallengesCount}/${totalChallenges} thử thách`,
      awardType: 'trophy',
    },
    {
      id: 'tobi-superstar',
      title: 'SIÊU SAO TOBI',
      description: 'Đạt đủ 72 ngôi sao.',
      earned: totalStars >= 72,
      requirementLabel: `${totalStars}/72 sao`,
      awardType: 'crown',
    },
  ];

  return {
    completedGamesCount,
    basicCompletedCount,
    advancedCompletedCount,
    completedChallengesCount,
    totalGames: GAMES.length,
    totalChallenges,
    totalPlays: store.totalPlays,
    totalStars,
    maxPossibleStars: GAMES.length * 6,
    badges,
  };
}

export interface ParentGameStatusRow {
  game: GameDefinition;
  basicCompleted: boolean;
  basicStars: number;
  advancedCompleted: boolean;
  advancedStars: number;
  totalStars: number;
  badgeStatus: GameBadgeStatus;
}

export interface ParentRecentPlayItem {
  id: string;
  game: GameDefinition;
  level: DifficultyLevel;
  starsEarned: number;
  didWin?: boolean;
  playedAt: string;
  badgeStatus: GameBadgeStatus;
  unlockedBadgeStatus?: 'unlocked' | 'upgraded' | null;
  unlockedMilestoneTitles?: string[];
}

export interface ParentNextSuggestion {
  game: GameDefinition;
  targetLevel: DifficultyLevel;
  reason: string;
}

export interface ParentProgressSummary {
  exploredGamesCount: number;
  totalGames: number;
  completedChallengesCount: number;
  totalChallenges: number;
  basicCompletedCount: number;
  advancedCompletedCount: number;
  totalStars: number;
  maxStars: number;
  unlockedGameBadgesCount: number;
  upgradedGameBadgesCount: number;
  allChallengesPercent: number;
  basicPercent: number;
  advancedPercent: number;
  hasAnyActivity: boolean;
  gameRows: ParentGameStatusRow[];
  recentPlays: ParentRecentPlayItem[];
  allRecentPlays: ParentRecentPlayItem[];
  suggestions: ParentNextSuggestion[];
  specialMilestones: LearningBadge[];
}

export function getGameBadgeStatus(record: GameProgressRecord | undefined): GameBadgeStatus {
  if (!record) return 'locked';
  if (record.basic.completed && record.advanced.completed) return 'upgraded';
  if (record.basic.completed || record.advanced.completed) return 'unlocked';
  return 'locked';
}

export function computeParentProgressSummary(store: AchievementStore): ParentProgressSummary {
  const base = computeAchievementSummary(store);
  const totalGames = GAMES.length;
  const totalChallenges = totalGames * 2;
  const completedChallengesCount = base.basicCompletedCount + base.advancedCompletedCount;

  let unlockedGameBadgesCount = 0;
  let upgradedGameBadgesCount = 0;

  const gameRows: ParentGameStatusRow[] = GAMES.map((game) => {
    const rec = store.games[game.id];
    const basicCompleted = Boolean(rec?.basic.completed);
    const advancedCompleted = Boolean(rec?.advanced.completed);
    const basicStars = rec?.basic.bestStars ?? 0;
    const advancedStars = rec?.advanced.bestStars ?? 0;
    const badgeStatus = getGameBadgeStatus(rec);

    if (badgeStatus !== 'locked') {
      unlockedGameBadgesCount += 1;
    }
    if (badgeStatus === 'upgraded') {
      upgradedGameBadgesCount += 1;
    }

    return {
      game,
      basicCompleted,
      basicStars,
      advancedCompleted,
      advancedStars,
      totalStars: basicStars + advancedStars,
      badgeStatus,
    };
  });

  // Lịch sử các lượt chơi gần đây nhất (ưu tiên recentPlays thực tế, dự phòng tổng hợp từ lastPlayedAt)
  const storedRecent = sanitizeRecentPlays(store.recentPlays);
  let effectiveRecent: RecentPlayRecord[] = storedRecent;

  if (effectiveRecent.length === 0) {
    const fallbackList: RecentPlayRecord[] = [];
    for (const game of GAMES) {
      const rec = store.games[game.id];
      if (rec?.basic.completed && rec.basic.lastPlayedAt) {
        fallbackList.push({
          id: `${game.id}-basic-${rec.basic.lastPlayedAt}`,
          gameId: game.id,
          level: 'basic',
          starsEarned: rec.basic.bestStars,
          playedAt: rec.basic.lastPlayedAt,
        });
      }
      if (rec?.advanced.completed && rec.advanced.lastPlayedAt) {
        fallbackList.push({
          id: `${game.id}-advanced-${rec.advanced.lastPlayedAt}`,
          gameId: game.id,
          level: 'advanced',
          starsEarned: rec.advanced.bestStars,
          playedAt: rec.advanced.lastPlayedAt,
        });
      }
    }
    effectiveRecent = fallbackList
      .sort((a, b) => new Date(b.playedAt).getTime() - new Date(a.playedAt).getTime())
      .slice(0, MAX_RECENT_PLAYS);
  }

  const allRecentPlays: ParentRecentPlayItem[] = [];
  for (const item of effectiveRecent) {
    const game = getGameById(item.gameId);
    if (!game) continue;
    allRecentPlays.push({
      id: item.id,
      game,
      level: item.level,
      starsEarned: item.starsEarned,
      didWin: item.didWin,
      playedAt: item.playedAt,
      badgeStatus: getGameBadgeStatus(store.games[item.gameId]),
      unlockedBadgeStatus: item.unlockedBadgeStatus ?? null,
      unlockedMilestoneTitles: item.unlockedMilestoneTitles,
    });
  }
  const recentPlays = allRecentPlays.slice(0, 5);

  // Gợi ý tối đa 3 trò chơi / mức độ phù hợp tiếp theo dựa trên tiến độ thực tế
  const suggestions: ParentNextSuggestion[] = [];
  const usedGameIds = new Set<string>();

  // Ưu tiên 1: Trò chơi chưa từng hoàn thành mức nào
  for (const row of gameRows) {
    if (suggestions.length >= 3) break;
    if (!row.basicCompleted && !row.advancedCompleted) {
      suggestions.push({
        game: row.game,
        targetLevel: 'basic',
        reason: 'Trò chơi mới đang chờ bé mở khóa huy hiệu đầu tiên!',
      });
      usedGameIds.add(row.game.id);
    }
  }

  // Ưu tiên 2: Trò chơi đã xong một mức độ, gợi ý hoàn thành mức còn lại để nâng cấp huy hiệu vàng
  for (const row of gameRows) {
    if (suggestions.length >= 3) break;
    if (usedGameIds.has(row.game.id)) continue;
    if (row.basicCompleted && !row.advancedCompleted) {
      suggestions.push({
        game: row.game,
        targetLevel: 'advanced',
        reason: 'Bé đã hoàn thành Cơ bản — thử sức mức Nâng cao để nâng cấp huy hiệu vàng nhé!',
      });
      usedGameIds.add(row.game.id);
    } else if (!row.basicCompleted && row.advancedCompleted) {
      suggestions.push({
        game: row.game,
        targetLevel: 'basic',
        reason: 'Bé đã vượt qua Nâng cao — hoàn thành thêm mức Cơ bản để nâng cấp huy hiệu vàng nhé!',
      });
      usedGameIds.add(row.game.id);
    }
  }

  // Ưu tiên 3: Trò chơi đã hoàn thành nhưng có thể luyện tập thêm để cải thiện số sao
  for (const row of gameRows) {
    if (suggestions.length >= 3) break;
    if (usedGameIds.has(row.game.id)) continue;
    if (row.basicCompleted && row.basicStars < 3) {
      suggestions.push({
        game: row.game,
        targetLevel: 'basic',
        reason: 'Chơi lại nhẹ nhàng mức Cơ bản để chinh phục trọn vẹn 3 ngôi sao nhé!',
      });
      usedGameIds.add(row.game.id);
    } else if (row.advancedCompleted && row.advancedStars < 3) {
      suggestions.push({
        game: row.game,
        targetLevel: 'advanced',
        reason: 'Luyện tập lại mức Nâng cao để đạt đủ 3 ngôi sao sáng lấp lánh nhé!',
      });
      usedGameIds.add(row.game.id);
    }
  }

  return {
    exploredGamesCount: base.completedGamesCount,
    totalGames,
    completedChallengesCount,
    totalChallenges,
    basicCompletedCount: base.basicCompletedCount,
    advancedCompletedCount: base.advancedCompletedCount,
    totalStars: base.totalStars,
    maxStars: base.maxPossibleStars,
    unlockedGameBadgesCount,
    upgradedGameBadgesCount,
    allChallengesPercent: Math.round((completedChallengesCount / totalChallenges) * 100),
    basicPercent: Math.round((base.basicCompletedCount / totalGames) * 100),
    advancedPercent: Math.round((base.advancedCompletedCount / totalGames) * 100),
    hasAnyActivity: base.totalPlays > 0 || base.completedGamesCount > 0,
    gameRows,
    recentPlays,
    allRecentPlays,
    suggestions,
    specialMilestones: base.badges,
  };
}

export const AchievementService = {
  createMatchId,
  calculateStudentFirstTryStars,
  calculateMemoryCardStars,
  loadAchievements,
  saveAchievements,
  recordGameCompletionWithReward,
  recordGameCompletion,
  clearAchievements,
  computeAchievementSummary,
  computeParentProgressSummary,
  getGameBadgeStatus,
};

