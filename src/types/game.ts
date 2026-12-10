export type GameVolume = 1 | 2;

export type DifficultyLevel = 'basic' | 'advanced';

export type PlayModeId = 'single' | 'duo' | 'practice';

export type FeedbackMood = 'welcome' | 'encourage' | 'correct' | 'retry' | 'complete';

export interface PlayModeOption {
  id: PlayModeId;
  label: string;
  description: string;
}

export interface GameTheme {
  accentHex: string;
  secondaryHex: string;
  softBgClass: string;
  borderClass: string;
  textAccentClass: string;
  buttonBgClass: string;
  boardBackdropStyle: string;
}

export interface GameDefinition {
  /** Mã định danh độc lập của từng trò chơi (Tập 1 và Tập 2 tách biệt hoàn toàn) */
  id: string;
  /** Số thứ tự hiển thị (01 - 12) */
  order: number;
  orderLabel: string;
  /** Tập sách: 1 hoặc 2 */
  volume: GameVolume;
  volumeLabel: string;
  /** Tên trò chơi chính xác theo yêu cầu */
  title: string;
  /** Nội dung kiến thức luyện tập Toán 1 – Kết nối tri thức với cuộc sống */
  knowledgeFocus: string;
  /** Mô tả ngắn gọn cho học sinh lớp 1 */
  shortDescription: string;
  /** Key tài nguyên ảnh đại diện (game-01.png .. game-12.png) */
  thumbnailKey: string;
  /** Key tài nguyên video hướng dẫn (guide-01.mp4 .. guide-12.mp4) */
  guideVideoKey: string;
  /** Lời chào & hướng dẫn mở đầu của TOBI */
  tobiGreeting: string;
  /** Khung hướng dẫn cách chơi và luật chơi (chờ cập nhật luật chi tiết ở giai đoạn sau) */
  howToPlaySteps: string[];
  basicSummary: string;
  advancedSummary: string;
  /** Các chế độ chơi phù hợp với trò chơi */
  supportedModes: PlayModeOption[];
  /** Trạng thái lập trình trò chơi */
  isImplemented: boolean;
  /** Phong cách hình ảnh riêng của từng trò chơi */
  theme: GameTheme;
}

export interface LevelProgress {
  completed: boolean;
  plays: number;
  bestStars: number;
  lastPlayedAt: string | null;
}

export interface GameProgressRecord {
  basic: LevelProgress;
  advanced: LevelProgress;
}

export type GameBadgeStatus = 'locked' | 'unlocked' | 'upgraded';

export interface RecentPlayRecord {
  id: string;
  matchId?: string;
  gameId: string;
  level: DifficultyLevel;
  starsEarned: number;
  didWin?: boolean;
  playedAt: string;
  unlockedBadgeStatus?: 'unlocked' | 'upgraded' | null;
  unlockedMilestoneTitles?: string[];
}

export interface AchievementStore {
  games: Record<string, GameProgressRecord>;
  totalPlays: number;
  totalStars: number;
  updatedAt: string | null;
  recentPlays?: RecentPlayRecord[];
  recordedMatchIds?: string[];
}

export interface LearningBadge {
  id: string;
  title: string;
  description: string;
  earned: boolean;
  requirementLabel: string;
  awardType?: 'trophy' | 'medal' | 'crown';
}

export interface RecordCompletionOptions {
  matchId?: string;
  didWin?: boolean;
}

export interface MatchCompletionReward {
  matchId: string;
  gameId: string;
  level: DifficultyLevel;
  didWin: boolean;
  starsEarned: number;
  previousBestStars: number;
  bestStarsAfter: number;
  badgeBefore: GameBadgeStatus;
  badgeAfter: GameBadgeStatus;
  newlyUnlockedBadge: boolean;
  newlyUpgradedBadge: boolean;
  newlyUnlockedMilestones: LearningBadge[];
  completedAllChallengesNow: boolean;
  duplicateIgnored: boolean;
  isFirstCompletion?: boolean;
}
