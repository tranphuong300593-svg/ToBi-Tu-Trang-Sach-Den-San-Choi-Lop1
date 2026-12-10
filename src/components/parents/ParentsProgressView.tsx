import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Compass,
  Gamepad2,
  Lock,
  Play,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Trophy,
} from 'lucide-react';
import type { AchievementStore } from '../../types/game';
import {
  computeParentProgressSummary,
  type GameBadgeStatus,
  type ParentGameStatusRow,
} from '../../utils/achievements';
import { soundEngine } from '../../utils/soundEngine';
import { StarRewardStrip } from '../game-kit';
import { MediaImage } from '../MediaImage';

interface ParentsProgressViewProps {
  achievements: AchievementStore;
  onBackToParentsOverview: () => void;
  onOpenGame: (gameId: string) => void;
  onViewAchievements: () => void;
}

function formatPlayedDate(isoDate: string): string {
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

function renderBadgeStatusCell(status: GameBadgeStatus) {
  if (status === 'upgraded') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800 whitespace-nowrap">
        <Award className="w-4 h-4 text-amber-500 shrink-0" />
        <span>Đã nâng cấp</span>
      </span>
    );
  }
  if (status === 'unlocked') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-800 whitespace-nowrap">
        <Award className="w-4 h-4 text-sky-600 shrink-0" />
        <span>Đã mở khóa</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 whitespace-nowrap">
      <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      <span>Chưa mở khóa</span>
    </span>
  );
}

export function ParentsProgressView({
  achievements,
  onBackToParentsOverview,
  onOpenGame,
  onViewAchievements,
}: ParentsProgressViewProps) {
  const summary = computeParentProgressSummary(achievements);
  const volume1Rows = summary.gameRows.filter((r) => r.game.volume === 1);
  const volume2Rows = summary.gameRows.filter((r) => r.game.volume === 2);

  const renderLevelCell = (completed: boolean, stars: number) => {
    if (!completed) {
      return <span className="text-xs font-semibold text-slate-400">Chưa hoàn thành</span>;
    }
    return (
      <div className="inline-flex items-center gap-1.5">
        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
        <span className="text-xs font-extrabold text-emerald-800">Hoàn thành</span>
        <span className="text-xs font-bold text-amber-700 tabular-nums">({stars}/3 ★)</span>
      </div>
    );
  };

  const renderVolumeTracker = (
    title: string,
    subtitle: string,
    rows: ParentGameStatusRow[],
    accent: 'sky' | 'amber'
  ) => {
    const wrapperBorder =
      accent === 'sky' ? 'border-sky-200 bg-sky-50/45' : 'border-amber-200 bg-[#FFFBEB]/60';
    const headerTitle = accent === 'sky' ? 'text-sky-950' : 'text-amber-950';
    const theadClass =
      accent === 'sky' ? 'bg-sky-100/80 text-sky-950' : 'bg-amber-100/80 text-amber-950';

    return (
      <div className={`rounded-3xl border-2 p-5 sm:p-6 space-y-4 ${wrapperBorder}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className={`font-display text-lg sm:text-xl font-black ${headerTitle}`}>{title}</h3>
            <p className="text-xs sm:text-sm text-slate-600">{subtitle}</p>
          </div>
          <span className="text-xs sm:text-sm font-bold text-slate-600 tabular-nums">
            {rows.filter((r) => r.basicCompleted || r.advancedCompleted).length}/{rows.length} trò chơi
            đã khám phá
          </span>
        </div>

        {/* Bảng rõ ràng trên máy tính & máy tính bảng */}
        <div className="hidden md:block rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className={`text-xs font-extrabold uppercase tracking-wide ${theadClass}`}>
                <th className="py-3.5 px-4">Tên trò chơi</th>
                <th className="py-3.5 px-4">Mức cơ bản</th>
                <th className="py-3.5 px-4">Mức nâng cao</th>
                <th className="py-3.5 px-4 text-center">Tổng số sao</th>
                <th className="py-3.5 px-4">Huy hiệu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {rows.map((row) => (
                <tr key={row.game.id} className="hover:bg-sky-50/40 transition-colors">
                  <td className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onOpenGame(row.game.id);
                      }}
                      className="text-left group cursor-pointer inline-flex items-center gap-2 font-display font-extrabold text-slate-900 hover:text-sky-700"
                    >
                      <span className="text-xs font-black text-sky-700 tabular-nums">
                        {row.game.orderLabel}.
                      </span>
                      <span className="group-hover:underline">{row.game.title}</span>
                    </button>
                  </td>
                  <td className="py-3.5 px-4">
                    {renderLevelCell(row.basicCompleted, row.basicStars)}
                  </td>
                  <td className="py-3.5 px-4">
                    {renderLevelCell(row.advancedCompleted, row.advancedStars)}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span className="inline-flex items-center justify-center gap-1 font-display font-extrabold text-amber-800 tabular-nums">
                      <Star className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0" />
                      <span>{row.totalStars} / 6</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-4">{renderBadgeStatusCell(row.badgeStatus)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Thẻ xếp dọc gọn gàng trên điện thoại (không cuộn ngang) */}
        <div className="md:hidden space-y-3">
          {rows.map((row) => (
            <article
              key={row.game.id}
              className="rounded-2xl bg-white border border-slate-200 p-4 shadow-2xs space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenGame(row.game.id);
                  }}
                  className="text-left font-display font-black text-base text-slate-900 hover:text-sky-700 cursor-pointer"
                >
                  <span className="text-sky-700 mr-1.5 tabular-nums">{row.game.orderLabel}.</span>
                  <span className="underline decoration-sky-200 underline-offset-2">
                    {row.game.title}
                  </span>
                </button>
                <span className="inline-flex items-center gap-1 font-display font-extrabold text-xs text-amber-800 tabular-nums shrink-0">
                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                  <span>{row.totalStars}/6</span>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-2.5 space-y-1">
                  <p className="font-bold text-slate-600">Mức cơ bản</p>
                  {renderLevelCell(row.basicCompleted, row.basicStars)}
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-2.5 space-y-1">
                  <p className="font-bold text-slate-600">Mức nâng cao</p>
                  {renderLevelCell(row.advancedCompleted, row.advancedStars)}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                <span className="text-xs font-semibold text-slate-500">Huy hiệu:</span>
                {renderBadgeStatusCell(row.badgeStatus)}
              </div>
            </article>
          ))}
        </div>
      </div>
    );
  };

  return (
    <main className="w-full bg-gradient-to-b from-[#F0F8FF] via-[#FFFDF7] to-[#F4FAFE] pb-14">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 space-y-8">
        {/* Thanh quay lại Góc phụ huynh */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onBackToParentsOverview();
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-900 text-sm font-bold inline-flex items-center gap-2 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
          >
            <ChevronLeft className="w-4 h-4 shrink-0" />
            <span>Quay lại Góc phụ huynh</span>
          </button>

          <p className="text-xs sm:text-sm font-bold text-amber-800">
            Góc phụ huynh · Theo dõi thành tích
          </p>
        </div>

        {/* Tiêu đề & thông báo đồng bộ lưu trữ trên thiết bị */}
        <header className="rounded-3xl bg-white border-2 border-amber-200 p-6 sm:p-8 shadow-sm space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
                CÙNG NHÌN LẠI HÀNH TRÌNH CỦA CON
              </h1>
              <p className="mt-1 text-sm sm:text-base text-slate-600 leading-relaxed">
                Số liệu được đồng bộ trực tiếp từ mục <strong className="text-sky-800">THÀNH TÍCH CỦA BÉ</strong> giúp
                cha mẹ nắm bắt chính xác tiến độ của con.
              </p>
            </div>
            <div className="rounded-2xl bg-sky-50 border border-sky-200 px-4 py-2.5 flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-sky-900 shrink-0">
              <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Lưu tự động trên thiết bị này, không cần đăng nhập</span>
            </div>
          </div>
        </header>

        {/* Trạng thái trống thân thiện khi con chưa hoàn thành trò chơi nào */}
        {!summary.hasAnyActivity && (
          <section
            aria-label="Thông báo hành trình mới"
            className="rounded-3xl bg-gradient-to-r from-amber-50 via-white to-sky-50 border-2 border-amber-200 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4"
          >
            <div className="flex items-center gap-4 text-center sm:text-left flex-col sm:flex-row">
              <span className="w-13 h-13 rounded-2xl bg-amber-100 border border-amber-300 text-amber-600 flex items-center justify-center shrink-0">
                <Sparkles className="w-6 h-6" />
              </span>
              <p className="font-display text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                Hành trình khám phá Toán học của con đang chờ bắt đầu. Cha mẹ hãy cùng con trải
                nghiệm trò chơi đầu tiên nhé!
              </p>
            </div>

            {summary.suggestions[0] && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenGame(summary.suggestions[0].game.id);
                }}
                className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-display font-extrabold text-sm inline-flex items-center gap-2 shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>Chơi trò đầu tiên</span>
              </button>
            )}
          </section>
        )}

        {/* =================================================================
            5.1. 4 THẺ CHỈ SỐ TỔNG QUAN
           ================================================================= */}
        <section
          aria-label="Chỉ số tổng quan hành trình của con"
          className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5"
        >
          <div className="rounded-3xl bg-sky-50/90 border-2 border-sky-200 p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
            <span className="w-11 h-11 rounded-2xl bg-sky-600 text-white flex items-center justify-center shadow-2xs">
              <Gamepad2 className="w-5 h-5" />
            </span>
            <div className="mt-3.5">
              <p className="text-xs sm:text-sm font-bold text-sky-900">TRÒ CHƠI ĐÃ KHÁM PHÁ</p>
              <p className="mt-1 font-display text-2xl sm:text-3xl font-black text-sky-950 tabular-nums">
                {summary.exploredGamesCount}/{summary.totalGames}
              </p>
            </div>
          </div>

          <div className="rounded-3xl bg-emerald-50/85 border-2 border-emerald-200 p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
            <span className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-2xs">
              <Target className="w-5 h-5" />
            </span>
            <div className="mt-3.5">
              <p className="text-xs sm:text-sm font-bold text-emerald-900">
                THỬ THÁCH ĐÃ HOÀN THÀNH
              </p>
              <p className="mt-1 font-display text-2xl sm:text-3xl font-black text-emerald-950 tabular-nums">
                {summary.completedChallengesCount}/{summary.totalChallenges}
              </p>
            </div>
          </div>

          <div className="rounded-3xl bg-amber-50/95 border-2 border-amber-300 p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
            <span className="w-11 h-11 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-2xs">
              <Star className="w-5 h-5 fill-current" />
            </span>
            <div className="mt-3.5">
              <p className="text-xs sm:text-sm font-bold text-amber-900">NGÔI SAO ĐẠT ĐƯỢC</p>
              <p className="mt-1 font-display text-2xl sm:text-3xl font-black text-amber-950 tabular-nums">
                {summary.totalStars}/{summary.maxStars}
              </p>
            </div>
          </div>

          <div className="rounded-3xl bg-white border-2 border-amber-200 p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
            <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-2xs">
              <Award className="w-5 h-5" />
            </span>
            <div className="mt-3.5">
              <p className="text-xs sm:text-sm font-bold text-slate-700">HUY HIỆU ĐÃ MỞ KHÓA</p>
              <p className="mt-1 font-display text-2xl sm:text-3xl font-black text-slate-900 tabular-nums">
                {summary.unlockedGameBadgesCount}/{summary.totalGames}
              </p>
              {summary.upgradedGameBadgesCount > 0 && (
                <p className="mt-0.5 text-xs font-bold text-amber-700 tabular-nums">
                  {summary.upgradedGameBadgesCount} huy hiệu đã nâng cấp
                </p>
              )}
            </div>
          </div>
        </section>

        {/* =================================================================
            5.2. 3 THANH TIẾN TRÌNH TRỰC QUAN
           ================================================================= */}
        <section
          aria-label="Tiến độ hoàn thành thử thách"
          className="rounded-3xl bg-white border-2 border-sky-200 p-5 sm:p-7 shadow-sm space-y-5"
        >
          <h2 className="font-display text-lg sm:text-xl font-black text-slate-900">
            TIẾN ĐỘ HOÀN THÀNH CÁC MỨC THỬ THÁCH
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Thanh 1: Tất cả 24 thử thách */}
            <div className="rounded-2xl bg-slate-50/80 border border-slate-200 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-extrabold text-sm text-slate-900">
                  Tất cả 24 thử thách
                </span>
                <span className="font-display font-black text-base text-slate-900 tabular-nums">
                  {summary.allChallengesPercent}%
                </span>
              </div>
              <div
                className="h-3.5 w-full rounded-full bg-slate-200 overflow-hidden p-0.5"
                role="progressbar"
                aria-valuenow={summary.allChallengesPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Tiến độ hoàn thành tất cả 24 thử thách"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-300"
                  style={{ width: `${summary.allChallengesPercent}%` }}
                />
              </div>
              <p className="text-xs font-bold text-slate-600 tabular-nums">
                Đã hoàn thành {summary.completedChallengesCount}/{summary.totalChallenges} thử thách
              </p>
            </div>

            {/* Thanh 2: 12 thử thách Mức Cơ bản */}
            <div className="rounded-2xl bg-sky-50/80 border border-sky-200 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-extrabold text-sm text-sky-950">
                  Mức Cơ bản – Bé làm quen
                </span>
                <span className="font-display font-black text-base text-sky-800 tabular-nums">
                  {summary.basicPercent}%
                </span>
              </div>
              <div
                className="h-3.5 w-full rounded-full bg-sky-100 overflow-hidden p-0.5"
                role="progressbar"
                aria-valuenow={summary.basicPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Tiến độ hoàn thành 12 thử thách Mức Cơ bản"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-blue-600 transition-all duration-300"
                  style={{ width: `${summary.basicPercent}%` }}
                />
              </div>
              <p className="text-xs font-bold text-sky-800 tabular-nums">
                Đã hoàn thành {summary.basicCompletedCount}/{summary.totalGames} thử thách cơ bản
              </p>
            </div>

            {/* Thanh 3: 12 thử thách Mức Nâng cao */}
            <div className="rounded-2xl bg-amber-50/85 border border-amber-200 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-extrabold text-sm text-amber-950">
                  Mức Nâng cao – Bé chinh phục
                </span>
                <span className="font-display font-black text-base text-amber-800 tabular-nums">
                  {summary.advancedPercent}%
                </span>
              </div>
              <div
                className="h-3.5 w-full rounded-full bg-amber-100 overflow-hidden p-0.5"
                role="progressbar"
                aria-valuenow={summary.advancedPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Tiến độ hoàn thành 12 thử thách Mức Nâng cao"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all duration-300"
                  style={{ width: `${summary.advancedPercent}%` }}
                />
              </div>
              <p className="text-xs font-bold text-amber-900 tabular-nums">
                Đã hoàn thành {summary.advancedCompletedCount}/{summary.totalGames} thử thách nâng
                cao
              </p>
            </div>
          </div>
        </section>

        {/* =================================================================
            5.3. BẢNG THEO DÕI TIẾN ĐỘ 12 TRÒ CHƠI (TẬP 1 & TẬP 2)
           ================================================================= */}
        <section aria-labelledby="progress-table-heading" className="space-y-5">
          <div>
            <h2
              id="progress-table-heading"
              className="font-display text-xl sm:text-2xl font-black text-slate-900"
            >
              THEO DÕI TIẾN ĐỘ 12 TRÒ CHƠI
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Nhấn trực tiếp vào tên bất kỳ trò chơi nào để mở màn hình hướng dẫn và cùng con luyện
              tập.
            </p>
          </div>

          {renderVolumeTracker(
            'TOÁN 1 – TẬP 1',
            '6 trò chơi luyện tập số và phép cộng, trừ trong phạm vi 10',
            volume1Rows,
            'sky'
          )}

          {renderVolumeTracker(
            'TOÁN 1 – TẬP 2',
            '6 trò chơi luyện tập số đến 100, phép tính không nhớ và xem đồng hồ',
            volume2Rows,
            'amber'
          )}
        </section>

        {/* =================================================================
            5.4. LỊCH SỬ LUYỆN TẬP GẦN ĐÂY (5 LƯỢT MỚI NHẤT)
           ================================================================= */}
        <section
          aria-labelledby="recent-progress-heading"
          className="rounded-3xl bg-white border-2 border-sky-200 p-5 sm:p-7 shadow-sm space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2
                id="recent-progress-heading"
                className="font-display text-xl sm:text-2xl font-black text-slate-900"
              >
                NHỮNG BƯỚC TIẾN GẦN ĐÂY
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                5 lượt hoàn thành gần đây nhất của con trên thiết bị này.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onViewAchievements();
              }}
              className="self-start sm:self-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 font-display font-extrabold text-sm inline-flex items-center gap-2 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trophy className="w-4 h-4 shrink-0" />
              <span>XEM CHI TIẾT THÀNH TÍCH</span>
            </button>
          </div>

          {summary.recentPlays.length === 0 ? (
            <div className="rounded-2xl bg-sky-50/70 border border-sky-200 p-5 text-center space-y-2">
              <p className="font-display font-bold text-base text-sky-950">
                Chưa có lượt hoàn thành nào được ghi nhận
              </p>
              <p className="text-sm text-slate-600">
                Mỗi khi con hoàn thành một ván ở chế độ Chơi cùng TOBI, kết quả sẽ hiển thị tại đây
                theo thứ tự mới nhất.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {summary.recentPlays.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/55 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-20 sm:w-24 rounded-xl overflow-hidden border border-slate-200 bg-white shrink-0">
                      <MediaImage
                        assetKey={item.game.thumbnailKey}
                        alt={item.game.title}
                        aspectRatio="4:3"
                        fallback={
                          <div className="w-full h-full flex items-center justify-center p-2 text-center font-display font-bold text-[11px] text-sky-900 bg-sky-50">
                            {item.game.orderLabel}
                          </div>
                        }
                      />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <h3 className="font-display font-black text-base text-slate-900 truncate">
                        {item.game.orderLabel}. {item.game.title}
                      </h3>
                      <p className="text-xs sm:text-sm font-semibold text-slate-700">
                        {item.level === 'basic'
                          ? 'Mức Cơ bản – Bé làm quen'
                          : 'Mức Nâng cao – Bé chinh phục'}
                      </p>
                      <p className="inline-flex items-center gap-1.5 text-xs text-slate-500 tabular-nums">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>{formatPlayedDate(item.playedAt)}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 pl-1 sm:pl-0">
                    <StarRewardStrip earned={item.starsEarned} total={3} size="sm" />
                    {renderBadgeStatusCell(item.badgeStatus)}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* =================================================================
            5.5. GỢI Ý BƯỚC TIẾP THEO TÍCH CỰC (TỐI ĐA 3 TRÒ CHƠI)
           ================================================================= */}
        <section
          aria-labelledby="next-challenges-heading"
          className="rounded-3xl bg-gradient-to-b from-white to-sky-50/70 border-2 border-sky-200 p-5 sm:p-7 shadow-sm space-y-5"
        >
          <div>
            <h2
              id="next-challenges-heading"
              className="font-display text-xl sm:text-2xl font-black text-sky-950"
            >
              CÙNG CON CHINH PHỤC THỬ THÁCH MỚI
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Gợi ý nhẹ nhàng dựa trên tiến độ hiện tại để cha mẹ cùng con lựa chọn bước đi phù hợp
              tiếp theo.
            </p>
          </div>

          {summary.suggestions.length === 0 ? (
            <div className="rounded-2xl bg-amber-50 border-2 border-amber-200 p-6 text-center space-y-3">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-2xs">
                <Trophy className="w-6 h-6" />
              </div>
              <h3 className="font-display text-xl font-black text-amber-950">
                Tuyệt vời! Con đã hoàn thành trọn vẹn cả 24 thử thách với 72/72 ngôi sao!
              </h3>
              <p className="max-w-xl mx-auto text-sm sm:text-base text-slate-700 leading-relaxed">
                Cha mẹ hãy dành cho con một tràng pháo tay thật lớn và cùng con chơi lại bất kỳ trò
                chơi yêu thích nào để duy trì niềm vui học Toán mỗi ngày nhé!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
              {summary.suggestions.map((suggestion) => (
                <article
                  key={`${suggestion.game.id}-${suggestion.targetLevel}`}
                  className="rounded-2xl bg-white border-2 border-sky-200 p-4 shadow-2xs flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="rounded-xl overflow-hidden border border-slate-200/80 bg-slate-50">
                      <MediaImage
                        assetKey={suggestion.game.thumbnailKey}
                        alt={suggestion.game.title}
                        aspectRatio="4:3"
                        fallback={
                          <div className="w-full h-full flex items-center justify-center p-4 text-center font-display font-bold text-sm text-sky-900 bg-sky-50">
                            {suggestion.game.title}
                          </div>
                        }
                      />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-sky-700 tabular-nums">
                        TRÒ CHƠI {suggestion.game.orderLabel} ·{' '}
                        {suggestion.targetLevel === 'basic' ? 'MỨC CƠ BẢN' : 'MỨC NÂNG CAO'}
                      </p>
                      <h3 className="mt-0.5 font-display text-lg font-black text-slate-900">
                        {suggestion.game.title}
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
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-display font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Compass className="w-4 h-4 shrink-0" />
                    <span>CHƠI CÙNG CON</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                </article>
              ))}
            </div>
          )}

          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onBackToParentsOverview();
              }}
              className="min-h-[46px] px-6 py-2.5 rounded-2xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-900 font-display font-extrabold text-sm sm:text-base inline-flex items-center gap-2 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4 shrink-0" />
              <span>Quay lại Góc phụ huynh</span>
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
