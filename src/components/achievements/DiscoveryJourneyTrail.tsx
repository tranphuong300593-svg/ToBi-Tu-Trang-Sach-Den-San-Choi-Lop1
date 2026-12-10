import { Flag, Sparkles, Star } from 'lucide-react';
import { TobiMascot } from '../TobiMascot';

interface DiscoveryJourneyTrailProps {
  completedChallenges: number;
  totalChallenges: number;
}

const JOURNEY_MILESTONES = [
  { threshold: 0, label: '0/24', title: 'Bắt đầu hành trình' },
  { threshold: 6, label: '6/24', title: 'Bé chăm chỉ' },
  { threshold: 12, label: '12/24', title: 'Bé tiến bộ' },
  { threshold: 18, label: '18/24', title: 'Bé tài năng' },
  { threshold: 24, label: '24/24', title: 'Bé chinh phục Toán 1' },
] as const;

/**
 * Con đường khám phá Toán 1 uốn lượn với 5 cột mốc và vị trí robot TOBI theo tiến độ thực tế.
 */
export function DiscoveryJourneyTrail({
  completedChallenges,
  totalChallenges,
}: DiscoveryJourneyTrailProps) {
  const safeTotal = Math.max(1, totalChallenges);
  const clamped = Math.min(safeTotal, Math.max(0, completedChallenges));
  const percent = Math.round((clamped / safeTotal) * 100);

  // Giữ vị trí TOBI nằm gọn trong 6%..94% chiều rộng đường chạy trên máy tính
  const tobiPercent = 6 + (percent / 100) * 88;

  return (
    <section
      aria-labelledby="journey-trail-heading"
      className="rounded-[34px] bg-gradient-to-br from-[#EFF6FF] via-white to-[#F5F3FF] border-2 border-sky-200 p-5 sm:p-8 shadow-sm space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2
            id="journey-trail-heading"
            className="font-display text-xl sm:text-2xl font-black text-sky-950"
          >
            HÀNH TRÌNH CHINH PHỤC TOÁN 1
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Mỗi thử thách hoàn thành sẽ đưa TOBI tiến gần hơn tới vạch đích Toán 1!
          </p>
        </div>

        <div className="inline-flex items-center gap-3 self-start sm:self-auto rounded-full bg-amber-50 border-2 border-amber-300 px-4 py-2">
          <span className="font-display text-lg sm:text-xl font-black text-amber-900 tabular-nums">
            {clamped}/{safeTotal} thử thách
          </span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="font-display text-lg sm:text-xl font-black text-sky-700 tabular-nums">
            {percent}%
          </span>
        </div>
      </div>

      {/* Giao diện đường hành trình uốn lượn trên máy tính bảng & máy tính */}
      <div className="hidden md:block relative pt-16 pb-4 px-4">
        {/* Robot TOBI đứng tại vị trí tiến độ hiện tại */}
        <div
          className="absolute top-0 -translate-x-1/2 z-20 flex flex-col items-center transition-[left] duration-500 ease-out"
          style={{ left: `${tobiPercent}%` }}
        >
          <div className="rounded-full bg-white border-2 border-amber-300 shadow-md p-1">
            <TobiMascot mood={clamped >= safeTotal ? 'complete' : 'encourage'} size="xs" />
          </div>
          <span className="mt-1 text-[11px] font-display font-black text-sky-900 bg-white/95 px-2 py-0.5 rounded-full border border-sky-200 shadow-2xs whitespace-nowrap">
            TOBI ({clamped}/{safeTotal})
          </span>
        </div>

        {/* Đường uốn lượn nền + đường tiến độ sáng màu vàng ánh kim / xanh */}
        <div className="relative h-20 flex items-center">
          <svg
            viewBox="0 0 1000 100"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="w-full h-full"
          >
            <defs>
              <linearGradient id="tobiJourneyFill" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="50%" stopColor="#A855F7" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
              <clipPath id="tobiJourneyClip">
                <rect x="0" y="0" width={Math.max(40, (percent / 100) * 1000)} height="100" />
              </clipPath>
            </defs>

            {/* Nền đường chưa đi */}
            <path
              d="M 40 55 Q 170 15 280 55 T 500 55 T 720 55 T 960 55"
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="18"
              strokeLinecap="round"
            />
            <path
              d="M 40 55 Q 170 15 280 55 T 500 55 T 720 55 T 960 55"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.5"
              strokeDasharray="10 10"
              strokeLinecap="round"
            />

            {/* Phần đường đã chinh phục */}
            {clamped > 0 && (
              <path
                d="M 40 55 Q 170 15 280 55 T 500 55 T 720 55 T 960 55"
                fill="none"
                stroke="url(#tobiJourneyFill)"
                strokeWidth="18"
                strokeLinecap="round"
                clipPath="url(#tobiJourneyClip)"
              />
            )}
          </svg>
        </div>

        {/* 5 Cột mốc dưới con đường */}
        <div className="grid grid-cols-5 gap-3 mt-1">
          {JOURNEY_MILESTONES.map((milestone, idx) => {
            const reached = clamped >= milestone.threshold;
            const isFinal = idx === JOURNEY_MILESTONES.length - 1;
            return (
              <div key={milestone.label} className="flex flex-col items-center text-center gap-1.5">
                <span
                  className={`w-11 h-11 rounded-full border-2 flex items-center justify-center shadow-xs transition-colors ${
                    reached
                      ? isFinal
                        ? 'bg-gradient-to-br from-amber-300 to-amber-500 border-white text-slate-950'
                        : 'bg-sky-600 border-white text-white'
                      : 'bg-white border-slate-300 text-slate-400'
                  }`}
                >
                  {isFinal ? (
                    <Flag className="w-5 h-5" />
                  ) : reached ? (
                    <Star className="w-5 h-5 fill-current" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                </span>
                <span
                  className={`font-display text-sm font-black tabular-nums ${
                    reached ? 'text-sky-950' : 'text-slate-500'
                  }`}
                >
                  {milestone.label}
                </span>
                <span
                  className={`text-xs font-bold leading-snug ${
                    reached ? 'text-purple-900' : 'text-slate-500'
                  }`}
                >
                  {milestone.title}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Giao diện đường hành trình dọc gọn gàng trên điện thoại */}
      <div className="md:hidden space-y-3">
        <div className="rounded-2xl bg-white border border-sky-200 p-3.5 flex items-center gap-3">
          <TobiMascot mood={clamped >= safeTotal ? 'complete' : 'encourage'} size="xs" />
          <div className="min-w-0 flex-1">
            <div className="h-3 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 via-purple-500 to-amber-400 transition-all duration-500"
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="mt-1.5 text-xs font-bold text-sky-900 tabular-nums">
              TOBI đã đi được {clamped}/{safeTotal} thử thách ({percent}%)
            </p>
          </div>
        </div>

        <div className="space-y-2.5 pl-2">
          {JOURNEY_MILESTONES.map((milestone, idx) => {
            const reached = clamped >= milestone.threshold;
            const isFinal = idx === JOURNEY_MILESTONES.length - 1;
            return (
              <div
                key={milestone.label}
                className={`rounded-2xl border p-3 flex items-center gap-3 ${
                  reached
                    ? 'bg-white border-amber-300 shadow-2xs'
                    : 'bg-slate-50/80 border-slate-200'
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                    reached
                      ? isFinal
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-sky-600 text-white'
                      : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {isFinal ? <Flag className="w-4 h-4" /> : <Star className="w-4 h-4 fill-current" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-sm font-black text-slate-900">
                    {milestone.label} · {milestone.title}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
