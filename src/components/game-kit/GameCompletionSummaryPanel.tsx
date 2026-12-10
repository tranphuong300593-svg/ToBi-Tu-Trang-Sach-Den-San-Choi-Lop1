import { useEffect, useRef, useState } from 'react';
import { Award, Compass, Crown, RotateCcw, Sparkles, Star, Trophy } from 'lucide-react';
import { getGameBadgeConfig } from '../../data/gameBadges';
import type { MatchCompletionReward } from '../../types/game';
import { soundEngine } from '../../utils/soundEngine';
import {
  CircularGameBadge,
  SpecialMilestoneMedal,
} from '../achievements/AchievementMedals';

interface GameCompletionSummaryPanelProps {
  mode: 'vs_tobi' | 'two_teams';
  reward: MatchCompletionReward | null;
  starsEarned: number;
  bestStarsBefore?: number;
  didWin: boolean;
  soundEnabled?: boolean;
  onReplay: () => void;
  onViewAchievements?: () => void;
  onExploreOtherGames: () => void;
}

export function GameCompletionSummaryPanel({
  mode,
  reward,
  starsEarned,
  bestStarsBefore = 0,
  didWin,
  soundEnabled = true,
  onReplay,
  onViewAchievements,
  onExploreOtherGames,
}: GameCompletionSummaryPanelProps) {
  const effectiveStars = mode === 'vs_tobi' ? Math.min(3, Math.max(1, reward?.starsEarned ?? starsEarned)) : 0;
  const effectiveBest =
    mode === 'vs_tobi'
      ? Math.max(bestStarsBefore, reward?.bestStarsAfter ?? effectiveStars, effectiveStars)
      : 0;

  const [revealedCount, setRevealedCount] = useState<number>(0);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const playedMatchesRef = useRef<Set<string>>(new Set());

  // Ngôi sao xuất hiện lần lượt kèm âm thanh trong trẻo nhẹ nhàng (chỉ ở chế độ Chơi cùng TOBI)
  useEffect(() => {
    if (mode !== 'vs_tobi') return;
    const matchKey = reward?.matchId ?? `panel-${effectiveStars}-${didWin}`;
    const shouldPlay = !playedMatchesRef.current.has(matchKey);
    if (shouldPlay) {
      playedMatchesRef.current.add(matchKey);
    }
    setRevealedCount(0);
    const timers: number[] = [];
    for (let i = 1; i <= effectiveStars; i += 1) {
      const id = window.setTimeout(() => {
        setRevealedCount(i);
        if (shouldPlay && soundEnabledRef.current) {
          soundEngine.playStar();
        }
      }, 450 + i * 260);
      timers.push(id);
    }
    return () => {
      for (const id of timers) {
        window.clearTimeout(id);
      }
    };
  }, [didWin, effectiveStars, mode, reward?.matchId]);

  const badgeCfg = reward ? getGameBadgeConfig(reward.gameId) : undefined;
  const tobiMessage = didWin
    ? 'Chúc mừng bạn! Bạn đã hoàn thành thử thách thật tuyệt vời!'
    : 'Bạn đã rất cố gắng! Mỗi lần luyện tập là một lần tiến bộ. Cùng Tô bi tiếp tục cố gắng nhé!';

  if (mode === 'two_teams') {
    return (
      <div className="w-full space-y-4">
        <p className="rounded-2xl bg-sky-50 border border-sky-200 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-sky-900 leading-relaxed">
          Chế độ Hai đội chơi vui nhộn cùng Đội Gà Con và Đội Thỏ Trắng — kết quả thi đấu không cộng
          vào thành tích cá nhân.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onReplay}
            className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-gradient-to-b from-sky-500 to-sky-600 hover:from-sky-600 hover:to-sky-700 text-white font-display font-black text-sm sm:text-base inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>CHƠI LẠI</span>
          </button>

          <button
            type="button"
            onClick={onExploreOtherGames}
            className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 font-display font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Compass className="w-4 h-4 shrink-0" />
            <span>KHÁM PHÁ TRÒ CHƠI KHÁC</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-3.5">
      {/* Lời động viên của TOBI */}
      <p className="font-display text-sm sm:text-base font-extrabold text-sky-950 leading-snug">
        “{tobiMessage}”
      </p>

      {/* Ngôi sao đạt được lượt này & Số sao cao nhất */}
      <div className="rounded-2xl bg-gradient-to-b from-amber-50 to-white border-2 border-amber-200 p-3.5 space-y-2">
        <div className="flex items-center justify-center gap-2">
          {[1, 2, 3].map((idx) => {
            const active = idx <= revealedCount;
            return (
              <Star
                key={idx}
                className={`w-8 h-8 sm:w-9 sm:h-9 transition-all duration-300 ${
                  active
                    ? 'text-amber-400 fill-amber-400 scale-110 drop-shadow-xs'
                    : 'text-slate-200 fill-slate-100 scale-95'
                }`}
              />
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs sm:text-sm font-bold">
          <span className="text-amber-900 tabular-nums">
            Lượt này: <strong className="font-black">{effectiveStars}/3 sao</strong>
          </span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="text-sky-800 tabular-nums">
            Cao nhất mức độ này: <strong className="font-black">{effectiveBest}/3 sao</strong>
          </span>
        </div>
      </div>

      {/* Hiệu ứng mở khóa / nâng cấp huy hiệu trò chơi nếu có */}
      {reward && (reward.newlyUnlockedBadge || reward.newlyUpgradedBadge) && (
        <div
          className={`rounded-2xl border-2 p-3 flex items-center gap-3 text-left ${
            reward.newlyUpgradedBadge
              ? 'bg-gradient-to-r from-amber-50 via-yellow-50 to-white border-amber-300'
              : 'bg-gradient-to-r from-sky-50 via-white to-purple-50 border-sky-200'
          }`}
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
            <p className="text-xs font-black uppercase tracking-wide inline-flex items-center gap-1 text-amber-800">
              {reward.newlyUpgradedBadge ? (
                <>
                  <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>Nâng cấp huy hiệu vàng!</span>
                </>
              ) : (
                <>
                  <Award className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>Mở khóa huy hiệu mới!</span>
                </>
              )}
            </p>
            <p className="font-display text-sm sm:text-base font-black text-slate-900 leading-snug">
              {badgeCfg?.badgeTitle ?? 'Huy hiệu trò chơi'}
            </p>
            <p className="text-xs font-semibold text-slate-600">
              {reward.newlyUpgradedBadge ? 'Bé đã chinh phục!' : 'Bé đã khám phá!'}
            </p>
          </div>
        </div>
      )}

      {/* Danh hiệu đặc biệt vừa đạt được nếu có */}
      {reward && reward.newlyUnlockedMilestones.length > 0 && (
        <div className="rounded-2xl bg-gradient-to-r from-purple-50 via-amber-50/70 to-white border-2 border-purple-200 p-3 flex items-center gap-3 text-left">
          <SpecialMilestoneMedal
            awardType={reward.newlyUnlockedMilestones[0].awardType}
            earned
            size="sm"
          />
          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-wide text-purple-800 inline-flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>Danh hiệu đặc biệt mới!</span>
            </p>
            <p className="font-display text-sm sm:text-base font-black text-slate-900">
              {reward.newlyUnlockedMilestones.map((m) => m.title).join(' · ')}
            </p>
          </div>
        </div>
      )}

      {/* Chúc mừng đặc biệt khi hoàn thành trọn bộ 24 thử thách */}
      {reward?.completedAllChallengesNow && (
        <div className="rounded-2xl bg-gradient-to-r from-amber-100 to-purple-100 border border-amber-300 px-3.5 py-2.5 text-xs sm:text-sm font-black text-purple-950 inline-flex items-center justify-center gap-1.5 w-full">
          <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
          <span>Tuyệt vời! Bạn đã hoàn thành trọn vẹn hành trình 24 thử thách Toán 1!</span>
        </div>
      )}

      {/* 3 nút chức năng chuẩn: CHƠI LẠI, XEM THÀNH TÍCH, KHÁM PHÁ TRÒ CHƠI KHÁC */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
        <button
          type="button"
          onClick={onReplay}
          className="min-h-[46px] px-3.5 py-2 rounded-2xl bg-gradient-to-b from-sky-500 to-sky-600 hover:from-sky-600 hover:to-sky-700 text-white font-display font-black text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4 shrink-0" />
          <span>CHƠI LẠI</span>
        </button>

        {onViewAchievements && (
          <button
            type="button"
            onClick={onViewAchievements}
            className="min-h-[46px] px-3.5 py-2 rounded-2xl bg-gradient-to-b from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-950 font-display font-black text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
          >
            <Trophy className="w-4 h-4 shrink-0" />
            <span>XEM THÀNH TÍCH</span>
          </button>
        )}

        <button
          type="button"
          onClick={onExploreOtherGames}
          className={`min-h-[46px] px-3.5 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
            onViewAchievements ? '' : 'sm:col-span-2'
          }`}
        >
          <Compass className="w-4 h-4 shrink-0" />
          <span>KHÁM PHÁ TRÒ CHƠI KHÁC</span>
        </button>
      </div>
    </div>
  );
}
