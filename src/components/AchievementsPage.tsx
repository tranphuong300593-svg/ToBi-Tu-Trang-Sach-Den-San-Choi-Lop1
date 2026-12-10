import { useState } from 'react';
import {
  Award,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Clock,
  Compass,
  Flag,
  Gamepad2,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import { SITE_INFO } from '../data/games';
import { getGameBadgeConfig } from '../data/gameBadges';
import type {
  AchievementStore,
  LearningBadge,
} from '../types/game';
import {
  computeParentProgressSummary,
  type ParentGameStatusRow,
} from '../utils/achievements';
import { soundEngine } from '../utils/soundEngine';
import { MediaImage } from './MediaImage';
import { TobiMascot } from './TobiMascot';
import {
  CircularGameBadge,
  SpecialMilestoneMedal,
  TobiCloudEncouragement,
} from './achievements/AchievementMedals';
import { DiscoveryJourneyTrail } from './achievements/DiscoveryJourneyTrail';

interface AchievementsPageProps {
  achievements: AchievementStore;
  onBackHome: () => void;
  onExploreGames: () => void;
  onOpenGame: (gameId: string) => void;
  onResetAchievements: () => void;
}

function formatHistoryDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Vừa hoàn thành';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function getBadgeStatusText(status: ParentGameStatusRow['badgeStatus']): string {
  if (status === 'upgraded') return 'Bé đã chinh phục!';
  if (status === 'unlocked') return 'Bé đã khám phá!';
  return 'Cùng khám phá nào!';
}

function MiniStarsRow({ earned }: { earned: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${earned} trên 3 sao`}>
      {[0, 1, 2].map((idx) => (
        <Star
          key={idx}
          className={`w-3.5 h-3.5 ${
            idx < earned
              ? 'text-amber-400 fill-amber-400'
              : 'text-slate-300 fill-transparent'
          }`}
        />
      ))}
    </span>
  );
}

export function AchievementsPage({
  achievements,
  onBackHome,
  onExploreGames,
  onOpenGame,
  onResetAchievements,
}: AchievementsPageProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [selectedBadgeRow, setSelectedBadgeRow] = useState<ParentGameStatusRow | null>(null);
  const [selectedMilestone, setSelectedMilestone] = useState<LearningBadge | null>(null);
  const [visibleHistoryCount, setVisibleHistoryCount] = useState(5);

  const summary = computeParentProgressSummary(achievements);
  const vol1Rows = summary.gameRows.filter((r) => r.game.volume === 1);
  const vol2Rows = summary.gameRows.filter((r) => r.game.volume === 2);
  const displayedHistory = summary.allRecentPlays.slice(0, visibleHistoryCount);

  const renderBadgeCollectionSection = (
    title: string,
    subtitle: string,
    rows: ParentGameStatusRow[],
    volumeAccent: 'blue' | 'purple'
  ) => {
    const surfaceClass =
      volumeAccent === 'blue'
        ? 'bg-gradient-to-b from-[#EFF6FF] to-white border-sky-200'
        : 'bg-gradient-to-b from-[#FAF5FF] to-white border-purple-200';
    const headingClass = volumeAccent === 'blue' ? 'text-sky-950' : 'text-purple-950';

    return (
      <div className={`rounded-[32px] border-2 p-5 sm:p-7 shadow-sm space-y-6 ${surfaceClass}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200/70">
          <div>
            <h3 className={`font-display text-lg sm:text-xl font-black ${headingClass}`}>{title}</h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{subtitle}</p>
          </div>
          <span className="text-xs sm:text-sm font-extrabold text-sky-900 tabular-nums">
            Đã mở khóa: {rows.filter((r) => r.badgeStatus !== 'locked').length}/{rows.length} huy hiệu
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4 sm:gap-5">
          {rows.map((row) => {
            const cfg = getGameBadgeConfig(row.game.id);
            const statusText = getBadgeStatusText(row.badgeStatus);
            const statusColor =
              row.badgeStatus === 'upgraded'
                ? 'text-amber-700'
                : row.badgeStatus === 'unlocked'
                  ? 'text-sky-700'
                  : 'text-slate-500';

            return (
              <button
                key={row.game.id}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setSelectedBadgeRow(row);
                }}
                className="group rounded-3xl bg-white border-2 border-slate-200/80 hover:border-amber-300 hover:shadow-md p-3.5 flex flex-col items-center text-center justify-between gap-3 transition-all cursor-pointer"
              >
                <div className="pt-2 transition-transform duration-200 group-hover:scale-105">
                  <CircularGameBadge gameId={row.game.id} status={row.badgeStatus} size="md" />
                </div>

                <div className="space-y-1 w-full">
                  <p className="font-display text-xs sm:text-[13px] font-black text-slate-900 leading-snug">
                    {cfg?.badgeTitle ?? row.game.title}
                  </p>
                  <p className="text-xs font-semibold text-slate-600 leading-snug">
                    {row.game.title}
                  </p>
                  <p className={`text-[11px] font-extrabold ${statusColor}`}>{statusText}</p>
                </div>

                <div className="w-full pt-2 border-t border-slate-100 space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-sky-800">CƠ BẢN</span>
                    <MiniStarsRow earned={row.basicStars} />
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-amber-800">NÂNG CAO</span>
                    <MiniStarsRow earned={row.advancedStars} />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <main className="w-full bg-gradient-to-b from-[#EFF6FF] via-[#FAF5FF] to-[#FFFDF4] pb-14">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 space-y-8 sm:space-y-10">
        {/* Thanh điều hướng quay lại trang chủ */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onBackHome();
            }}
            className="min-h-[44px] px-4 py-2 rounded-full bg-white hover:bg-sky-50 border-2 border-sky-200 text-sky-900 text-sm font-bold inline-flex items-center gap-2 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
          >
            <ChevronLeft className="w-4 h-4 shrink-0" />
            <span>Quay lại trang chủ</span>
          </button>

          <span className="text-xs sm:text-sm font-bold text-purple-900">
            {SITE_INFO.school} · Thành tích của bé
          </span>
        </div>

        {/* Giữ nguyên ảnh banner Thành tích đã cung cấp */}
        <section aria-label="Banner Thành tích của bé">
          <div className="rounded-[24px] overflow-hidden border-2 border-sky-200/80 shadow-sm bg-white">
            <MediaImage
              key="banner-thanh-tich"
              assetKey="banner-thanh-tich"
              alt="Thành tích của bé – Hành trình chinh phục Toán học cùng TOBI"
              aspectRatio="auto"
              priority
              fallback={
                <div className="p-8 text-center font-display text-3xl font-black text-sky-900">
                  THÀNH TÍCH CỦA BÉ
                </div>
              }
            />
          </div>
        </section>

        {/* Chủ đề & Lời chào của TOBI */}
        <section
          aria-label="Lời chào của TOBI"
          className="rounded-[34px] bg-white border-2 border-purple-200 p-5 sm:p-7 shadow-sm space-y-4"
        >
          <div className="text-center space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-sky-950">
              HÀNH TRÌNH CHINH PHỤC TOÁN HỌC CÙNG TOBI
            </h1>
            <p className="text-xs sm:text-sm font-bold text-purple-700">
              Bộ sưu tập ngôi sao, huy hiệu và danh hiệu của bé
            </p>
          </div>

          <div className="rounded-3xl bg-gradient-to-r from-sky-50 via-purple-50/70 to-amber-50/80 border border-sky-200/80 p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-4">
            <TobiMascot mood={summary.hasAnyActivity ? 'complete' : 'welcome'} size="sm" />
            <p className="font-display text-base sm:text-lg font-extrabold text-slate-900 leading-relaxed text-center sm:text-left">
              “Chào bạn nhỏ! Đây là nơi lưu giữ những thành tích tuyệt vời của bạn. Mỗi ngôi sao,
              mỗi huy hiệu đều ghi dấu sự cố gắng của bạn. Cùng Tô bi khám phá nhé!”
            </p>
          </div>
        </section>

        {/* =================================================================
            2. BẢNG TỔNG QUAN THÀNH TÍCH (4 HUY CHƯƠNG TRÒN ĐỀU NHAU)
           ================================================================= */}
        <section aria-labelledby="treasure-heading" className="space-y-5">
          <div className="text-center">
            <h2
              id="treasure-heading"
              className="font-display text-xl sm:text-2xl font-black text-sky-950"
            >
              KHO BÁU THÀNH TÍCH CỦA BÉ
            </h2>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {/* Khung 1: TRÒ CHƠI ĐÃ KHÁM PHÁ */}
            <div className="flex flex-col items-center">
              <div className="w-40 h-40 sm:w-48 sm:h-48 rounded-full bg-gradient-to-b from-sky-400 to-blue-600 p-1.5 shadow-lg shadow-sky-200/80">
                <div className="w-full h-full rounded-full bg-gradient-to-b from-[#EFF8FF] to-white border-4 border-white flex flex-col items-center justify-center text-center p-3">
                  <span className="w-10 h-10 rounded-full bg-sky-600 text-white flex items-center justify-center shadow-2xs">
                    <Gamepad2 className="w-5 h-5" />
                  </span>
                  <p className="mt-2 font-display text-2xl sm:text-3xl font-black text-sky-950 tabular-nums leading-none">
                    {summary.exploredGamesCount}/{summary.totalGames}
                  </p>
                  <p className="mt-1.5 font-display text-[11px] sm:text-xs font-black text-sky-900 leading-tight px-1">
                    TRÒ CHƠI ĐÃ KHÁM PHÁ
                  </p>
                </div>
              </div>
            </div>

            {/* Khung 2: THỬ THÁCH ĐÃ CHINH PHỤC */}
            <div className="flex flex-col items-center">
              <div className="w-40 h-40 sm:w-48 sm:h-48 rounded-full bg-gradient-to-b from-emerald-400 to-green-600 p-1.5 shadow-lg shadow-emerald-200/80">
                <div className="w-full h-full rounded-full bg-gradient-to-b from-[#ECFDF5] to-white border-4 border-white flex flex-col items-center justify-center text-center p-3">
                  <span className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-2xs">
                    <Flag className="w-5 h-5" />
                  </span>
                  <p className="mt-2 font-display text-2xl sm:text-3xl font-black text-emerald-950 tabular-nums leading-none">
                    {summary.completedChallengesCount}/{summary.totalChallenges}
                  </p>
                  <p className="mt-1.5 font-display text-[11px] sm:text-xs font-black text-emerald-900 leading-tight px-1">
                    THỬ THÁCH ĐÃ CHINH PHỤC
                  </p>
                </div>
              </div>
            </div>

            {/* Khung 3: NGÔI SAO CỦA BÉ */}
            <div className="flex flex-col items-center">
              <div className="w-40 h-40 sm:w-48 sm:h-48 rounded-full bg-gradient-to-b from-yellow-300 via-amber-400 to-amber-500 p-1.5 shadow-lg shadow-amber-200/80">
                <div className="w-full h-full rounded-full bg-gradient-to-b from-[#FEFCE8] to-white border-4 border-white flex flex-col items-center justify-center text-center p-3">
                  <span className="w-10 h-10 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-2xs">
                    <Star className="w-5 h-5 fill-current" />
                  </span>
                  <p className="mt-2 font-display text-2xl sm:text-3xl font-black text-amber-950 tabular-nums leading-none">
                    {summary.totalStars}/{summary.maxStars}
                  </p>
                  <p className="mt-1.5 font-display text-[11px] sm:text-xs font-black text-amber-900 leading-tight px-1">
                    NGÔI SAO CỦA BÉ
                  </p>
                </div>
              </div>
            </div>

            {/* Khung 4: HUY HIỆU CỦA BÉ */}
            <div className="flex flex-col items-center">
              <div className="w-40 h-40 sm:w-48 sm:h-48 rounded-full bg-gradient-to-b from-purple-300 to-purple-600 p-1.5 shadow-lg shadow-purple-200/80">
                <div className="w-full h-full rounded-full bg-gradient-to-b from-[#FAF5FF] to-white border-4 border-white flex flex-col items-center justify-center text-center p-3">
                  <span className="w-10 h-10 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-2xs">
                    <Award className="w-5 h-5" />
                  </span>
                  <p className="mt-2 font-display text-2xl sm:text-3xl font-black text-purple-950 tabular-nums leading-none">
                    {summary.unlockedGameBadgesCount}/{summary.totalGames}
                  </p>
                  <p className="mt-1.5 font-display text-[11px] sm:text-xs font-black text-purple-900 leading-tight px-1">
                    HUY HIỆU CỦA BÉ
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            3. HÀNH TRÌNH CHINH PHỤC TOÁN 1 (CON ĐƯỜNG KHÁM PHÁ)
           ================================================================= */}
        <DiscoveryJourneyTrail
          completedChallenges={summary.completedChallengesCount}
          totalChallenges={summary.totalChallenges}
        />

        {/* =================================================================
            5 & 6 & 7. BỘ SƯU TẬP 12 HUY HIỆU CỦA BÉ
           ================================================================= */}
        <section aria-labelledby="badges-collection-heading" className="space-y-6">
          <div className="text-center space-y-1">
            <h2
              id="badges-collection-heading"
              className="font-display text-xl sm:text-2xl font-black text-sky-950"
            >
              BỘ SƯU TẬP HUY HIỆU CỦA BÉ
            </h2>
            <p className="text-sm text-slate-600">
              Hoàn thành 1 mức để mở khóa huy hiệu bạc, hoàn thành cả 2 mức để nâng cấp lên huy
              hiệu vàng ánh kim! Nhấn vào từng huy hiệu để xem chi tiết.
            </p>
          </div>

          {renderBadgeCollectionSection(
            'TOÁN 1 – TẬP 1',
            '6 huy hiệu luyện tập các số và phép cộng, trừ trong phạm vi 10',
            vol1Rows,
            'blue'
          )}

          {renderBadgeCollectionSection(
            'TOÁN 1 – TẬP 2',
            '6 huy hiệu luyện tập các số đến 100, phép tính không nhớ và xem đồng hồ',
            vol2Rows,
            'purple'
          )}
        </section>

        {/* =================================================================
            8. DANH HIỆU ĐẶC BIỆT ("NHỮNG CỘT MỐC ĐÁNG NHỚ")
           ================================================================= */}
        <section
          aria-labelledby="special-milestones-heading"
          className="rounded-[34px] bg-gradient-to-b from-white to-[#FAF5FF] border-2 border-purple-200 p-5 sm:p-7 shadow-sm space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2
                id="special-milestones-heading"
                className="font-display text-xl sm:text-2xl font-black text-purple-950"
              >
                NHỮNG CỘT MỐC ĐÁNG NHỚ
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                6 danh hiệu đặc biệt ghi dấu những bước trưởng thành lớn của bạn nhỏ. Nhấn vào từng
                danh hiệu để xem điều kiện đạt được!
              </p>
            </div>
            <span className="font-display text-sm font-black text-purple-800 tabular-nums">
              Đã đạt: {summary.specialMilestones.filter((m) => m.earned).length}/
              {summary.specialMilestones.length} danh hiệu
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {summary.specialMilestones.map((milestone) => (
              <button
                key={milestone.id}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setSelectedMilestone(milestone);
                }}
                className={`rounded-3xl border-2 p-4 flex flex-col items-center text-center justify-between gap-3 transition-all cursor-pointer ${
                  milestone.earned
                    ? 'bg-gradient-to-b from-amber-50 via-yellow-50/70 to-white border-amber-300 shadow-sm hover:shadow-md'
                    : 'bg-slate-50/80 border-slate-200 hover:border-purple-300'
                }`}
              >
                <SpecialMilestoneMedal awardType={milestone.awardType} earned={milestone.earned} />

                <div className="space-y-1">
                  <p className="font-display text-xs sm:text-[13px] font-black text-slate-900 leading-snug">
                    {milestone.title}
                  </p>
                  <p
                    className={`text-[11px] font-extrabold tabular-nums ${
                      milestone.earned ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    {milestone.earned ? 'Đã đạt được!' : milestone.requirementLabel}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* =================================================================
            9. LỊCH SỬ HỌC TẬP ("NHỮNG BƯỚC TIẾN CỦA BÉ")
           ================================================================= */}
        <section
          aria-labelledby="learning-history-heading"
          className="rounded-[34px] bg-white border-2 border-sky-200 p-5 sm:p-7 shadow-sm space-y-5"
        >
          <div>
            <h2
              id="learning-history-heading"
              className="font-display text-xl sm:text-2xl font-black text-sky-950"
            >
              NHỮNG BƯỚC TIẾN CỦA BÉ
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Các lượt chơi cá nhân cùng TOBI được sắp xếp từ mới nhất đến cũ nhất.
            </p>
          </div>

          {summary.allRecentPlays.length === 0 ? (
            <div className="rounded-3xl bg-gradient-to-r from-sky-50 via-purple-50/60 to-amber-50/70 border border-sky-200 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
                <TobiMascot mood="welcome" size="sm" />
                <p className="font-display text-base sm:text-lg font-extrabold text-slate-900 leading-relaxed">
                  “Hành trình của bạn đang chờ bắt đầu. Cùng Tô bi khám phá trò chơi đầu tiên nhé!”
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onExploreGames();
                }}
                className="min-h-[48px] px-6 py-2.5 rounded-full bg-amber-400 hover:bg-amber-500 text-slate-950 font-display font-black text-sm sm:text-base inline-flex items-center gap-2 shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>BẮT ĐẦU KHÁM PHÁ</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {displayedHistory.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-sky-100 bg-sky-50/40 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-20 sm:w-24 rounded-xl overflow-hidden border border-sky-200/80 bg-white shrink-0">
                      <MediaImage
                        assetKey={item.game.thumbnailKey}
                        alt={item.game.title}
                        aspectRatio="4:3"
                        fallback={
                          <div className="w-full h-full flex items-center justify-center p-2 text-center font-display font-bold text-xs text-sky-900 bg-sky-50">
                            {item.game.orderLabel}
                          </div>
                        }
                      />
                    </div>

                    <div className="min-w-0 space-y-1">
                      <h3 className="font-display font-black text-base text-slate-900 truncate">
                        {item.game.orderLabel}. {item.game.title}
                      </h3>
                      <p className="text-xs sm:text-sm font-bold text-sky-800">
                        {item.level === 'basic'
                          ? 'Mức Cơ bản – Bé làm quen'
                          : 'Mức Nâng cao – Bé chinh phục'}
                      </p>
                      <p className="inline-flex items-center gap-1.5 text-xs text-slate-500 tabular-nums">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>{formatHistoryDate(item.playedAt)}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-start sm:items-end gap-1.5 shrink-0">
                    <div className="inline-flex items-center gap-1.5">
                      <MiniStarsRow earned={item.starsEarned} />
                      <span className="text-xs font-extrabold text-amber-800 tabular-nums">
                        {item.starsEarned}/3 sao
                      </span>
                    </div>

                    {item.unlockedBadgeStatus === 'upgraded' && (
                      <span className="text-xs font-extrabold text-amber-700 inline-flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        <span>Nâng cấp huy hiệu vàng!</span>
                      </span>
                    )}
                    {item.unlockedBadgeStatus === 'unlocked' && (
                      <span className="text-xs font-extrabold text-sky-700 inline-flex items-center gap-1">
                        <Award className="w-3.5 h-3.5 shrink-0" />
                        <span>Mở khóa huy hiệu mới!</span>
                      </span>
                    )}
                    {item.unlockedMilestoneTitles && item.unlockedMilestoneTitles.length > 0 && (
                      <span className="text-xs font-extrabold text-purple-800 inline-flex items-center gap-1">
                        <Trophy className="w-3.5 h-3.5 shrink-0" />
                        <span>Danh hiệu: {item.unlockedMilestoneTitles[0]}</span>
                      </span>
                    )}
                  </div>
                </article>
              ))}

              {summary.allRecentPlays.length > 5 && (
                <div className="flex justify-center pt-2">
                  {visibleHistoryCount < summary.allRecentPlays.length ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setVisibleHistoryCount((prev) => prev + 5);
                      }}
                      className="min-h-[44px] px-6 py-2 rounded-full bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 font-display font-extrabold text-sm inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>XEM THÊM</span>
                      <ChevronDown className="w-4 h-4 shrink-0" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setVisibleHistoryCount(5);
                      }}
                      className="min-h-[44px] px-6 py-2 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-display font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Thu gọn</span>
                      <ChevronUp className="w-4 h-4 shrink-0" />
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        {/* =================================================================
            10. GỢI Ý THỬ THÁCH TIẾP THEO ("HUY HIỆU NÀO ĐANG CHỜ BÉ?")
           ================================================================= */}
        <section
          aria-labelledby="next-badges-heading"
          className="rounded-[34px] bg-gradient-to-b from-white to-[#FFFBEB] border-2 border-amber-200 p-5 sm:p-7 shadow-sm space-y-5"
        >
          <div>
            <h2
              id="next-badges-heading"
              className="font-display text-xl sm:text-2xl font-black text-amber-950"
            >
              HUY HIỆU NÀO ĐANG CHỜ BÉ?
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Những gợi ý phù hợp nhất dành riêng cho hành trình của bạn nhỏ ngay lúc này.
            </p>
          </div>

          {summary.suggestions.length === 0 ? (
            <div className="rounded-3xl bg-white border-2 border-amber-300 p-6 text-center space-y-3">
              <div className="flex justify-center">
                <TobiMascot mood="complete" size="sm" floating />
              </div>
              <h3 className="font-display text-xl font-black text-amber-950">
                Tuyệt vời! Bạn đã chinh phục trọn vẹn cả 12 huy hiệu và 72/72 ngôi sao Toán 1!
              </h3>
              <p className="max-w-xl mx-auto text-sm sm:text-base text-slate-700 leading-relaxed">
                Bạn nhỏ hãy tiếp tục chọn bất kỳ trò chơi nào mình yêu thích để ôn luyện thật vui
                mỗi ngày cùng cô Phượng và TOBI nhé!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {summary.suggestions.map((suggestion) => {
                const cfg = getGameBadgeConfig(suggestion.game.id);
                const row = summary.gameRows.find((r) => r.game.id === suggestion.game.id);
                const badgeStatus = row?.badgeStatus ?? 'locked';
                return (
                  <article
                    key={`${suggestion.game.id}-${suggestion.targetLevel}`}
                    className="rounded-3xl bg-white border-2 border-amber-200 p-5 shadow-2xs flex flex-col items-center text-center justify-between gap-4"
                  >
                    <div className="flex flex-col items-center gap-3">
                      <CircularGameBadge
                        gameId={suggestion.game.id}
                        status={badgeStatus}
                        size="md"
                        glowEffect
                      />
                      <div>
                        <p className="text-xs font-extrabold text-purple-800">
                          {cfg?.badgeTitle ?? suggestion.game.title}
                        </p>
                        <h3 className="mt-0.5 font-display text-lg font-black text-slate-900">
                          {suggestion.game.orderLabel}. {suggestion.game.title}
                        </h3>
                        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                          {suggestion.reason}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onOpenGame(suggestion.game.id);
                      }}
                      className="w-full min-h-[46px] px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-950 font-display font-black text-sm inline-flex items-center justify-center gap-2 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Compass className="w-4 h-4 shrink-0" />
                      <span>CHINH PHỤC NGAY</span>
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* =================================================================
            16. LỜI ĐỘNG VIÊN CUỐI TRANG (ĐÁM MÂY MỀM MẠI + TOBI ÔM NGÔI SAO)
           ================================================================= */}
        <TobiCloudEncouragement
          onExploreGames={() => {
            soundEngine.playClick();
            onExploreGames();
          }}
        />

        {/* =================================================================
            14. GHI CHÚ LƯU TRỮ TRÌNH DUYỆT & ĐẶT LẠI THÀNH TÍCH
           ================================================================= */}
        <section
          aria-label="Thông tin lưu trữ thành tích"
          className="rounded-3xl bg-white/90 border border-slate-200 p-5 space-y-4 text-center"
        >
          <p className="max-w-3xl mx-auto text-xs sm:text-sm text-slate-600 leading-relaxed">
            “Thành tích được lưu trên trình duyệt của thiết bị đang sử dụng. Kết quả có thể không
            đồng bộ khi đổi thiết bị hoặc xóa dữ liệu trình duyệt. Nếu nhiều học sinh sử dụng chung
            một trình duyệt, thành tích có thể phản ánh kết quả chơi chung trên thiết bị đó.”
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {!confirmingReset ? (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setConfirmingReset(true);
                }}
                className="min-h-[42px] px-4 py-2 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Đặt lại thành tích trên máy</span>
              </button>
            ) : (
              <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-2xl bg-amber-50 border border-amber-300 px-4 py-2">
                <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
                <span className="text-xs font-bold text-amber-950">
                  Xóa toàn bộ ngôi sao và huy hiệu trên trình duyệt này?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onResetAchievements();
                    setVisibleHistoryCount(5);
                    setConfirmingReset(false);
                  }}
                  className="min-h-[34px] px-3 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer"
                >
                  Đồng ý
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="min-h-[34px] px-3 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Hủy
                </button>
              </div>
            )}
          </div>
        </section>

        <footer className="pt-1 text-center text-xs sm:text-sm text-slate-500">
          <p className="font-semibold text-slate-700">{SITE_INFO.title}</p>
          <p className="mt-0.5">
            {SITE_INFO.school} · Thiết kế và phát triển nội dung: Cô giáo Trần Thị Phượng
          </p>
        </footer>
      </div>

      {/* =================================================================
          MODAL CHI TIẾT HUY HIỆU (MỤC 7)
         ================================================================= */}
      {selectedBadgeRow && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="badge-modal-title"
          onClick={() => setSelectedBadgeRow(null)}
        >
          <div
            className="relative w-full max-w-md rounded-[32px] bg-white border-2 border-amber-200 p-6 sm:p-7 shadow-2xl text-center space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedBadgeRow(null)}
              aria-label="Đóng khung thông tin huy hiệu"
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="pt-2 flex justify-center">
              <CircularGameBadge
                gameId={selectedBadgeRow.game.id}
                status={selectedBadgeRow.badgeStatus}
                size="lg"
                glowEffect
              />
            </div>

            <div className="space-y-1">
              <p className="text-xs font-extrabold text-purple-700">
                {getGameBadgeConfig(selectedBadgeRow.game.id)?.badgeTitle}
              </p>
              <h3
                id="badge-modal-title"
                className="font-display text-2xl font-black text-slate-900"
              >
                {selectedBadgeRow.game.title}
              </h3>
              <p className="text-sm font-extrabold text-amber-700">
                {getBadgeStatusText(selectedBadgeRow.badgeStatus)}
              </p>
            </div>

            <div className="rounded-2xl bg-sky-50/80 border border-sky-200 p-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sky-900">Mức Cơ bản – Bé làm quen</span>
                <div className="inline-flex items-center gap-1.5">
                  <MiniStarsRow earned={selectedBadgeRow.basicStars} />
                  <span className="font-black text-slate-900 tabular-nums">
                    {selectedBadgeRow.basicStars}/3
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-amber-900">Mức Nâng cao – Bé chinh phục</span>
                <div className="inline-flex items-center gap-1.5">
                  <MiniStarsRow earned={selectedBadgeRow.advancedStars} />
                  <span className="font-black text-slate-900 tabular-nums">
                    {selectedBadgeRow.advancedStars}/3
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-purple-50/75 border border-purple-200 p-3.5 flex items-center gap-3 text-left">
              <TobiMascot mood={selectedBadgeRow.badgeStatus === 'locked' ? 'encourage' : 'complete'} size="xs" />
              <p className="text-xs sm:text-sm font-bold text-purple-950 leading-relaxed">
                {selectedBadgeRow.badgeStatus === 'upgraded'
                  ? 'Siêu quá! Bạn đã chinh phục cả hai mức độ và nâng cấp huy hiệu vàng lấp lánh rồi!'
                  : selectedBadgeRow.badgeStatus === 'unlocked'
                    ? 'Tuyệt vời! Bạn đã mở khóa huy hiệu bạc. Thử sức thêm mức còn lại để nâng cấp huy hiệu vàng nhé!'
                    : 'Cùng xem video hướng dẫn của TOBI và chinh phục trò chơi này để mở khóa huy hiệu nhé!'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                const id = selectedBadgeRow.game.id;
                setSelectedBadgeRow(null);
                onOpenGame(id);
              }}
              className="w-full min-h-[50px] px-6 py-3 rounded-full bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 text-white font-display font-black text-base inline-flex items-center justify-center gap-2 shadow-md cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current shrink-0" />
              <span>{selectedBadgeRow.badgeStatus === 'locked' ? 'CHƠI NGAY' : 'CHƠI LẠI'}</span>
            </button>
          </div>
        </div>
      )}

      {/* =================================================================
          MODAL CHI TIẾT DANH HIỆU ĐẶC BIỆT (MỤC 8)
         ================================================================= */}
      {selectedMilestone && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="milestone-modal-title"
          onClick={() => setSelectedMilestone(null)}
        >
          <div
            className="relative w-full max-w-md rounded-[32px] bg-white border-2 border-purple-200 p-6 sm:p-7 shadow-2xl text-center space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedMilestone(null)}
              aria-label="Đóng thông tin danh hiệu"
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="pt-2 flex justify-center">
              <SpecialMilestoneMedal
                awardType={selectedMilestone.awardType}
                earned={selectedMilestone.earned}
                size="lg"
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-extrabold text-purple-700">DANH HIỆU ĐẶC BIỆT</p>
              <h3
                id="milestone-modal-title"
                className="font-display text-2xl font-black text-slate-900"
              >
                {selectedMilestone.title}
              </h3>
              <p
                className={`text-sm font-extrabold ${
                  selectedMilestone.earned ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {selectedMilestone.earned
                  ? 'Chúc mừng bạn nhỏ đã đạt danh hiệu này!'
                  : `Tiến độ hiện tại: ${selectedMilestone.requirementLabel}`}
              </p>
            </div>

            <div className="rounded-2xl bg-amber-50/80 border border-amber-200 p-4 space-y-1">
              <p className="text-xs font-extrabold uppercase tracking-wide text-amber-800">
                Điều kiện để đạt được
              </p>
              <p className="text-sm sm:text-base font-bold text-slate-900">
                {selectedMilestone.description}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setSelectedMilestone(null);
              }}
              className="w-full min-h-[46px] px-6 py-2.5 rounded-full bg-purple-600 hover:bg-purple-700 text-white font-display font-black text-sm cursor-pointer"
            >
              ĐÃ HIỂU
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
