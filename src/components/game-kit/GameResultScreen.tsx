import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Award,
  CheckCircle2,
  Clock3,
  Crown,
  Gamepad2,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { getGameBadgeConfig } from '../../data/gameBadges';
import type { DifficultyLevel, MatchCompletionReward } from '../../types/game';
import { soundEngine } from '../../utils/soundEngine';
import { TobiMascot } from '../TobiMascot';
import { CircularGameBadge, SpecialMilestoneMedal } from '../achievements/AchievementMedals';
import { ConfettiBurst } from './FeedbackEffects';

export interface ResultSideSummary {
  name: string;
  avatar?: ReactNode;
  /** Thông số chính (ví dụ: "6/6 trứng", "5/5 cá", "Ô 29/29 · ĐÍCH") */
  countLabel: string;
  subLabel?: string;
}

export interface ResultLearningStats {
  evaluatedTasks: number;
  firstTryCorrectTasks: number;
  activeElapsedMs: number;
  /** Bật cho trò chơi ghi nhớ Cặp tấm thẻ anh em (không gắn nhãn lỗi kiến thức) */
  hideErrorMetric?: boolean;
  memoryPairsLabel?: string;
}

export interface GameResultScreenProps {
  open: boolean;
  gameId: string;
  gameTitle: string;
  level: DifficultyLevel;
  mode: 'vs_tobi' | 'two_teams';
  outcome: 'left' | 'right' | 'draw';
  leftSide: ResultSideSummary;
  rightSide: ResultSideSummary;
  learningStats: ResultLearningStats;
  starsEarned: number;
  bestStarsBefore?: number;
  isFirstCompletion?: boolean;
  reward: MatchCompletionReward | null;
  soundEnabled?: boolean;
  accentHex?: string;
  onReplay: () => void;
  onViewAchievements?: () => void;
  onChangeLevel?: () => void;
  onExploreOtherGames: () => void;
}

export function formatActiveDuration(ms: number): string {
  const totalSec = Math.max(1, Math.round(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins <= 0) {
    return `${secs} giây`;
  }
  return `${mins} phút ${secs < 10 ? `0${secs}` : secs} giây`;
}

/**
 * Màn hình kết thúc trò chơi đồng bộ cho toàn bộ 12 trò chơi Toán 1:
 * - Thiết kế như buổi lễ trao thưởng thân thiện, vừa vặn trong 1 màn hình (không cuộn).
 * - Không bao giờ dùng câu chữ tiêu cực khi chưa thắng.
 * - Chống phát lại âm thanh sao/chiến thắng khi re-render hoặc đổi bật/tắt loa cho cùng ván.
 */
export function GameResultScreen({
  open,
  gameId,
  gameTitle,
  level,
  mode,
  outcome,
  leftSide,
  rightSide,
  learningStats,
  starsEarned,
  bestStarsBefore = 0,
  isFirstCompletion = false,
  reward,
  soundEnabled = true,
  accentHex = '#0284C7',
  onReplay,
  onViewAchievements,
  onChangeLevel,
  onExploreOtherGames,
}: GameResultScreenProps) {
  const effectiveStars =
    mode === 'vs_tobi' ? Math.min(3, Math.max(1, reward?.starsEarned ?? starsEarned)) : 0;
  const previousBestStars =
    mode === 'vs_tobi'
      ? reward && !reward.duplicateIgnored
        ? reward.previousBestStars
        : bestStarsBefore
      : 0;
  const bestStarsDisplay =
    mode === 'vs_tobi'
      ? Math.max(previousBestStars, reward?.bestStarsAfter ?? effectiveStars, effectiveStars)
      : 0;

  const firstTimeCompleted =
    mode === 'vs_tobi' &&
    ((reward && !reward.duplicateIgnored && reward.isFirstCompletion) ||
      (previousBestStars === 0 && isFirstCompletion));

  const isNewRecord =
    mode === 'vs_tobi' && !firstTimeCompleted && effectiveStars > previousBestStars;

  const [revealedCount, setRevealedCount] = useState<number>(0);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const playedStarMatchesRef = useRef<Set<string>>(new Set());

  const matchIdentity =
    reward?.matchId ??
    `${gameId}-${level}-${mode}-${outcome}-${learningStats.evaluatedTasks}-${learningStats.activeElapsedMs}`;

  useEffect(() => {
    if (!open || mode !== 'vs_tobi') {
      setRevealedCount(0);
      return;
    }

    const shouldPlayStarAudio = !playedStarMatchesRef.current.has(matchIdentity);
    if (shouldPlayStarAudio) {
      playedStarMatchesRef.current.add(matchIdentity);
    }

    setRevealedCount(0);
    const timers: number[] = [];
    for (let i = 1; i <= effectiveStars; i += 1) {
      const id = window.setTimeout(() => {
        setRevealedCount(i);
        if (shouldPlayStarAudio && soundEnabledRef.current) {
          soundEngine.playStar();
        }
      }, 320 + i * 240);
      timers.push(id);
    }

    return () => {
      for (const id of timers) {
        window.clearTimeout(id);
      }
    };
  }, [open, mode, effectiveStars, matchIdentity]);

  if (!open) return null;

  const levelLabel = level === 'basic' ? 'Cơ bản' : 'Nâng cao';
  const durationLabel = formatActiveDuration(learningStats.activeElapsedMs);
  const retriedCount = Math.max(0, learningStats.evaluatedTasks - learningStats.firstTryCorrectTasks);

  let heroTitle = '';
  let heroHighlight = '';
  let heroMessage = '';
  let mascotMood: 'complete' | 'encourage' = 'complete';

  if (mode === 'vs_tobi') {
    if (outcome === 'left') {
      heroTitle = 'CHÚC MỪNG BẠN!';
      heroHighlight = 'BÉ THẬT TUYỆT VỜI!';
      heroMessage = 'Bạn đã hoàn thành thử thách thật xuất sắc! Tô bi rất tự hào về bạn!';
      mascotMood = 'complete';
    } else if (outcome === 'draw') {
      heroTitle = 'CẢ HAI ĐỀU TUYỆT VỜI!';
      heroHighlight = 'THẬT NGANG TÀI NGANG SỨC!';
      heroMessage =
        'Bạn và Tô bi đã có một thử thách thật thú vị. Cùng tiếp tục khám phá nhé!';
      mascotMood = 'complete';
    } else {
      heroTitle = 'BẠN ĐÃ RẤT CỐ GẮNG!';
      heroHighlight = 'TINH THẦN LUYỆN TẬP TUYỆT VỜI!';
      heroMessage = 'Mỗi lần luyện tập là một lần tiến bộ. Cùng Tô bi thử lại nhé!';
      mascotMood = 'encourage';
    }
  } else {
    if (outcome === 'draw') {
      heroTitle = 'HAI ĐỘI ĐỀU TUYỆT VỜI!';
      heroHighlight = 'PHẦN THI THẬT SÔI NỔI!';
      heroMessage = 'Cả hai đội đã có một phần thi thật vui vẻ và ngang tài ngang sức!';
    } else {
      const winnerName = outcome === 'left' ? leftSide.name : rightSide.name;
      heroTitle = 'CHÚC MỪNG ĐỘI CHIẾN THẮNG!';
      heroHighlight = winnerName.toUpperCase();
      heroMessage = 'Chúc mừng đội chiến thắng! Cả hai đội đã có một phần thi thật tuyệt vời!';
    }
    mascotMood = 'complete';
  }

  let progressNote = 'Cùng Tô bi tiếp tục luyện tập nhé!';
  let progressTone = 'bg-sky-50 border-sky-200 text-sky-900';

  if (firstTimeCompleted) {
    progressNote = 'Chúc mừng bạn đã hoàn thành thử thách đầu tiên!';
    progressTone = 'bg-emerald-50 border-emerald-200 text-emerald-900';
  } else if (isNewRecord) {
    progressNote = 'KỈ LỤC MỚI CỦA BÉ! Bạn đã tiến bộ hơn lần trước rồi!';
    progressTone = 'bg-gradient-to-r from-amber-50 to-yellow-50 border-amber-300 text-amber-950';
  } else if (effectiveStars === previousBestStars && previousBestStars > 0) {
    progressNote = 'Bạn đang luyện tập rất chăm chỉ!';
    progressTone = 'bg-sky-50 border-sky-200 text-sky-900';
  }

  const badgeCfg = reward ? getGameBadgeConfig(reward.gameId) : undefined;
  const showGameBadgeCard =
    mode === 'vs_tobi' &&
    Boolean(reward && !reward.duplicateIgnored && (reward.newlyUnlockedBadge || reward.newlyUpgradedBadge));
  const showMilestoneCard =
    mode === 'vs_tobi' &&
    Boolean(reward && !reward.duplicateIgnored && reward.newlyUnlockedMilestones.length > 0);

  const showConfetti =
    outcome === 'left' || outcome === 'draw' || (mode === 'two_teams' && outcome === 'right');

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-result-title"
    >
      <div className="relative w-full max-w-2xl lg:max-w-[740px] max-h-[95dvh] rounded-[28px] bg-gradient-to-b from-white via-[#F9FCFF] to-[#FFFDF4] border-2 border-amber-200 shadow-2xl p-3 sm:p-5 overflow-y-auto overscroll-contain flex flex-col justify-between gap-2 sm:gap-3">
        <ConfettiBurst active={showConfetti} />

        <div className="relative z-10 flex flex-col gap-2 sm:gap-3 min-h-0">
          {/* 1. Thanh thông tin trò chơi & mức độ + thời gian chơi thực tế */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="px-2.5 py-0.5 rounded-lg text-[11px] sm:text-xs font-display font-black text-white whitespace-nowrap shadow-2xs"
                style={{ backgroundColor: accentHex }}
              >
                {gameTitle}
              </span>
              <span className="px-2.5 py-0.5 rounded-lg bg-sky-100 text-sky-900 border border-sky-200 text-[11px] sm:text-xs font-extrabold whitespace-nowrap">
                Mức độ: {levelLabel}
              </span>
            </div>

            <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap tabular-nums">
              <Clock3 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              <span>Thời gian: {durationLabel}</span>
            </span>
          </div>

          {/* 2. Khung chúc mừng / động viên trung tâm với TOBI & Cúp */}
          <div className="rounded-2xl bg-gradient-to-r from-sky-50 via-white to-amber-50/80 border border-sky-200/90 px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center gap-3 sm:gap-4">
            <div className="relative shrink-0 flex items-center">
              <TobiMascot mood={mascotMood} size="sm" className="!w-14 !h-14 sm:!w-16 sm:!h-16" />
              {(outcome === 'left' || mode === 'two_teams') && (
                <span
                  aria-hidden="true"
                  className="-ml-3 mt-6 w-8 h-8 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 border-2 border-white text-amber-950 flex items-center justify-center shadow-sm"
                >
                  <Trophy className="w-4 h-4" />
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1 text-left">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2
                  id="game-result-title"
                  className="font-display text-lg sm:text-2xl font-black text-slate-900 leading-tight"
                >
                  {heroTitle}
                </h2>
                <span className="px-2 py-0.5 rounded-md bg-amber-100 border border-amber-300 text-amber-900 font-display font-black text-[10px] sm:text-xs whitespace-nowrap">
                  {heroHighlight}
                </span>
              </div>
              <p className="mt-0.5 font-display text-xs sm:text-sm font-bold text-sky-900 leading-snug">
                “{heroMessage}”
              </p>
            </div>
          </div>

          {/* 3. Ngôi sao trung tâm (Chơi cùng TOBI) */}
          {mode === 'vs_tobi' && (
            <div className="rounded-2xl bg-gradient-to-b from-amber-50/90 to-white border-2 border-amber-200 px-3.5 py-2.5 flex flex-col sm:flex-row items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 sm:gap-2.5">
                {[1, 2, 3].map((idx) => {
                  const active = idx <= revealedCount;
                  return (
                    <Star
                      key={idx}
                      className={`w-8 h-8 sm:w-10 sm:h-10 transition-all duration-300 ${
                        active
                          ? `text-amber-400 fill-amber-400 scale-110 ${
                              isNewRecord ? 'drop-shadow-[0_0_8px_rgba(251,191,36,0.75)]' : 'drop-shadow-xs'
                            }`
                          : 'text-slate-300 fill-slate-100 scale-95'
                      }`}
                    />
                  );
                })}
              </div>

              <div className="flex flex-col items-center sm:items-end text-center sm:text-right gap-1">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold tabular-nums">
                  <span className="text-amber-950">
                    Lượt này: <strong className="font-black">{effectiveStars}/3 sao</strong>
                  </span>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-sky-900">
                    Cao nhất: <strong className="font-black">{bestStarsDisplay}/3 sao</strong>
                  </span>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-lg border text-[11px] sm:text-xs font-extrabold inline-flex items-center gap-1 ${progressTone}`}
                >
                  {isNewRecord && <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
                  <span>{progressNote}</span>
                </span>
              </div>
            </div>
          )}

          {/* 4. Đối sánh kết quả 2 bên + Ghi nhận quá trình học tập */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            {/* Cột trái: Kết quả 2 bên */}
            <div className="sm:col-span-6 grid grid-cols-2 gap-2">
              {[
                { key: 'left' as const, data: leftSide, isWinner: outcome === 'left' },
                { key: 'right' as const, data: rightSide, isWinner: outcome === 'right' },
              ].map((sideItem) => {
                const isWinner = sideItem.isWinner;
                const isDraw = outcome === 'draw';
                const cardTone = isWinner
                  ? 'bg-gradient-to-b from-amber-50 to-white border-amber-400 shadow-xs'
                  : sideItem.key === 'left'
                    ? 'bg-orange-50/55 border-orange-200'
                    : 'bg-sky-50/55 border-sky-200';

                return (
                  <div
                    key={sideItem.key}
                    className={`rounded-2xl border-2 p-2.5 flex flex-col items-center text-center justify-between gap-1 ${cardTone}`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0 max-w-full">
                      {sideItem.data.avatar && (
                        <span className="shrink-0">{sideItem.data.avatar}</span>
                      )}
                      <span className="font-display font-black text-xs sm:text-sm text-slate-900 truncate">
                        {sideItem.data.name}
                      </span>
                    </div>

                    <p className="font-display font-black text-base sm:text-lg text-sky-950 tabular-nums leading-tight">
                      {sideItem.data.countLabel}
                    </p>

                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-black inline-flex items-center gap-1 whitespace-nowrap ${
                        isWinner
                          ? 'bg-amber-400 text-slate-950'
                          : isDraw
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-white/90 border border-slate-200 text-slate-700'
                      }`}
                    >
                      {isWinner && <Crown className="w-3 h-3 shrink-0" />}
                      <span>
                        {isWinner
                          ? 'Hoàn thành xuất sắc!'
                          : isDraw
                            ? 'Tuyệt vời!'
                            : 'Cố gắng rất tốt!'}
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Cột phải: Ghi nhận quá trình học tập */}
            <div className="sm:col-span-6 rounded-2xl bg-white border border-slate-200 p-2.5 sm:p-3 flex flex-col justify-center gap-1.5">
              <div className="flex items-center justify-between text-xs font-black text-slate-700">
                <span className="inline-flex items-center gap-1 text-sky-900">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Ghi nhận học tập</span>
                </span>
                <span className="text-[11px] font-bold text-slate-500 tabular-nums">
                  {durationLabel}
                </span>
              </div>

              {mode === 'two_teams' ? (
                <div className="rounded-xl bg-sky-50 border border-sky-200 px-2.5 py-2 text-[11px] sm:text-xs font-bold text-sky-900 leading-snug">
                  Chế độ Hai đội chơi vui nhộn cùng Đội Gà Con và Đội Thỏ Trắng — kết quả thi đấu
                  không cộng vào thành tích cá nhân.
                </div>
              ) : learningStats.hideErrorMetric ? (
                <div className="grid grid-cols-2 gap-1.5 text-center">
                  <div className="rounded-xl bg-sky-50 border border-sky-100 px-2 py-1.5">
                    <p className="text-[10px] font-bold text-slate-600">Lượt ghép hoàn thành</p>
                    <p className="font-display font-black text-sm text-sky-950 tabular-nums">
                      {learningStats.memoryPairsLabel ?? `${learningStats.evaluatedTasks} cặp`}
                    </p>
                  </div>
                  <div className="rounded-xl bg-emerald-50 border border-emerald-100 px-2 py-1.5">
                    <p className="text-[10px] font-bold text-slate-600">Trạng thái</p>
                    <p className="font-display font-black text-xs text-emerald-900">
                      Hoàn thành ván chơi
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-1.5 text-center">
                  <div className="rounded-xl bg-sky-50 border border-sky-100 px-1.5 py-1.5">
                    <p className="text-[10px] font-bold text-slate-600 leading-tight">Nhiệm vụ</p>
                    <p className="font-display font-black text-sm sm:text-base text-sky-950 tabular-nums">
                      {learningStats.evaluatedTasks}
                    </p>
                  </div>
                  <div className="rounded-xl bg-emerald-50 border border-emerald-100 px-1.5 py-1.5">
                    <p className="text-[10px] font-bold text-slate-600 leading-tight">
                      Đúng lần đầu
                    </p>
                    <p className="font-display font-black text-sm sm:text-base text-emerald-800 tabular-nums">
                      {learningStats.firstTryCorrectTasks}
                    </p>
                  </div>
                  <div className="rounded-xl bg-amber-50 border border-amber-100 px-1.5 py-1.5">
                    <p className="text-[10px] font-bold text-slate-600 leading-tight">
                      Cần thử lại
                    </p>
                    <p className="font-display font-black text-sm sm:text-base text-amber-900 tabular-nums">
                      {retriedCount}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 5. Huy hiệu trò chơi hoặc Danh hiệu đặc biệt vừa mở khóa (nếu có) */}
          {(showGameBadgeCard || showMilestoneCard) && reward && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {showGameBadgeCard && (
                <div
                  className={`rounded-2xl border-2 px-3 py-2 flex items-center gap-2.5 text-left ${
                    reward.newlyUpgradedBadge
                      ? 'bg-gradient-to-r from-amber-50 to-yellow-50 border-amber-300'
                      : 'bg-gradient-to-r from-sky-50 to-purple-50 border-sky-200'
                  } ${showMilestoneCard ? '' : 'sm:col-span-2'}`}
                >
                  <div className="shrink-0">
                    <CircularGameBadge
                      gameId={reward.gameId}
                      status={reward.badgeAfter}
                      size="sm"
                      glowEffect
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] sm:text-xs font-black uppercase tracking-wide text-amber-800">
                      {reward.newlyUpgradedBadge
                        ? 'HUY HIỆU CỦA BÉ ĐÃ ĐƯỢC NÂNG CẤP!'
                        : 'BÉ VỪA NHẬN ĐƯỢC HUY HIỆU MỚI!'}
                    </p>
                    <p className="font-display text-xs sm:text-sm font-black text-slate-900 truncate">
                      {badgeCfg?.badgeTitle ?? 'Huy hiệu trò chơi'}
                    </p>
                  </div>
                </div>
              )}

              {showMilestoneCard && (
                <div
                  className={`rounded-2xl bg-gradient-to-r from-purple-50 via-amber-50/70 to-white border-2 border-purple-200 px-3 py-2 flex items-center gap-2.5 text-left ${
                    showGameBadgeCard ? '' : 'sm:col-span-2'
                  }`}
                >
                  <div className="shrink-0">
                    <SpecialMilestoneMedal
                      awardType={reward.newlyUnlockedMilestones[0].awardType}
                      earned
                      size="sm"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] sm:text-xs font-black uppercase tracking-wide text-purple-800">
                      CHÚC MỪNG BÉ ĐẠT DANH HIỆU MỚI!
                    </p>
                    <p className="font-display text-xs sm:text-sm font-black text-slate-900 truncate">
                      {reward.newlyUnlockedMilestones.map((m) => m.title).join(' · ')}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 6. Ba nút hành động gọn, cùng 1 hàng trên màn hình lớn */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 shrink-0">
          <button
            type="button"
            onClick={onReplay}
            className="min-h-[44px] px-3 py-2 rounded-2xl bg-gradient-to-b from-sky-500 to-sky-600 hover:from-sky-600 hover:to-sky-700 active:scale-[0.98] text-white font-display font-black text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>CHƠI LẠI</span>
          </button>

          {mode === 'vs_tobi' ? (
            <button
              type="button"
              onClick={onViewAchievements ?? onExploreOtherGames}
              className="min-h-[44px] px-3 py-2 rounded-2xl bg-gradient-to-b from-amber-400 to-orange-400 hover:from-amber-500 hover:to-orange-500 active:scale-[0.98] text-slate-950 font-display font-black text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap shrink-0"
            >
              <Award className="w-4 h-4 shrink-0" />
              <span>XEM THÀNH TÍCH</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onChangeLevel ?? onReplay}
              className="min-h-[44px] px-3 py-2 rounded-2xl bg-gradient-to-b from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 active:scale-[0.98] text-slate-950 font-display font-black text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              <span>ĐỔI MỨC ĐỘ</span>
            </button>
          )}

          <button
            type="button"
            onClick={onExploreOtherGames}
            className="min-h-[44px] px-3 py-2 rounded-2xl bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 active:scale-[0.98] text-white font-display font-black text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap shrink-0"
          >
            <Gamepad2 className="w-4 h-4 shrink-0" />
            <span>KHÁM PHÁ TRÒ CHƠI KHÁC</span>
          </button>
        </div>
      </div>
    </div>
  );
}
