import type { ReactNode } from 'react';
import { Lightbulb, Sparkles, X } from 'lucide-react';
import { buildMathHintPayload, type HintContext, type HintVisualAid } from '../../utils/hintSystemData';
import type { LearningFeedbackBannerState } from '../../utils/learningFeedback';
import { TobiMascot } from '../TobiMascot';

function NumberDotRow({
  count,
  colorClass,
  crossedCount = 0,
}: {
  count: number;
  colorClass: string;
  crossedCount?: number;
}) {
  const safeCount = Math.max(0, Math.min(20, count));
  const keepCount = Math.max(0, safeCount - crossedCount);

  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5">
      {Array.from({ length: safeCount }).map((_, idx) => {
        const isCrossed = idx >= keepCount;
        return (
          <span
            key={idx}
            className={`relative w-5 h-5 rounded-full border inline-flex items-center justify-center text-[10px] font-black transition-opacity ${
              isCrossed
                ? 'bg-slate-100 border-slate-300 text-slate-400 opacity-65'
                : `${colorClass} shadow-2xs`
            }`}
          >
            {isCrossed && (
              <span
                aria-hidden="true"
                className="w-3.5 h-0.5 bg-slate-500 rotate-45 rounded-full"
              />
            )}
          </span>
        );
      })}
    </div>
  );
}

export function VisualMathAidSvg({ aid }: { aid: HintVisualAid | null }) {
  if (!aid) return null;

  return (
    <div className="rounded-xl bg-sky-50/90 border border-sky-200 px-3 py-2.5 space-y-2">
      {aid.kind === 'dot_add' && (
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <div className="rounded-lg bg-white border border-sky-200 px-2.5 py-1.5 flex items-center gap-1.5">
            <NumberDotRow
              count={aid.a}
              colorClass="bg-sky-400 border-sky-600 text-white"
            />
          </div>
          {aid.b > 0 && (
            <>
              <span className="font-display font-black text-sky-700 text-base">+</span>
              <div className="rounded-lg bg-white border border-amber-200 px-2.5 py-1.5 flex items-center gap-1.5">
                <NumberDotRow
                  count={aid.b}
                  colorClass="bg-amber-400 border-amber-600 text-amber-950"
                />
              </div>
            </>
          )}
        </div>
      )}

      {aid.kind === 'dot_subtract' && (
        <div className="rounded-lg bg-white border border-sky-200 px-2.5 py-2 flex items-center justify-center">
          <NumberDotRow
            count={aid.total}
            crossedCount={aid.take}
            colorClass="bg-sky-400 border-sky-600 text-white"
          />
        </div>
      )}

      {aid.kind === 'number_line' && (
        <div className="rounded-lg bg-white border border-sky-200 px-2.5 py-2 space-y-1.5">
          {aid.steps > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-1 text-[11px] font-extrabold text-sky-800">
              <span>Từ {aid.start}</span>
              {Array.from({ length: Math.min(9, aid.steps) }).map((_, i) => (
                <span
                  key={i}
                  className={`px-1.5 py-0.5 rounded-md border text-[10px] font-black tabular-nums ${
                    aid.direction === 'forward'
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-amber-50 border-amber-300 text-amber-900'
                  }`}
                >
                  {aid.direction === 'forward' ? '+1' : '−1'}
                </span>
              ))}
            </div>
          )}
          <div className="flex items-center justify-between gap-0.5 overflow-x-auto pb-0.5">
            {Array.from({ length: aid.max + 1 }).map((_, num) => {
              const isStart = num === aid.start;
              if (aid.max > 12 && num % 2 !== 0 && !isStart && num !== aid.max) {
                return null;
              }
              return (
                <div key={num} className="flex flex-col items-center min-w-[16px]">
                  <span
                    className={`w-5 h-5 rounded-full text-[10px] font-black tabular-nums inline-flex items-center justify-center ${
                      isStart
                        ? 'bg-sky-600 text-white ring-2 ring-sky-200'
                        : 'text-slate-600 bg-slate-50'
                    }`}
                  >
                    {num}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {aid.kind === 'tens_units' && (
        <div className="rounded-lg bg-white border border-sky-200 px-3 py-2 flex flex-wrap items-center justify-center gap-3">
          <div className="flex items-center gap-1.5">
            {Array.from({ length: Math.min(9, aid.tens) }).map((_, i) => (
              <div
                key={i}
                className="w-6 h-8 rounded-md bg-amber-100 border-2 border-amber-400 flex flex-col items-center justify-center"
                title="1 chục"
              >
                <span className="text-[9px] font-black text-amber-900 leading-none">10</span>
              </div>
            ))}
          </div>
          {aid.units > 0 && (
            <div className="flex items-center gap-1">
              {Array.from({ length: aid.units }).map((_, i) => (
                <span
                  key={i}
                  className="w-2 h-7 rounded-sm bg-sky-400 border border-sky-600"
                  title="1 đơn vị"
                />
              ))}
            </div>
          )}
        </div>
      )}

      {aid.kind === 'split_combine' && (
        <div className="flex flex-col items-center gap-1 py-0.5">
          <span className="px-3 py-1 rounded-xl bg-sky-600 text-white font-display font-black text-xs tabular-nums shadow-2xs">
            {aid.totalLabel}
          </span>
          <div className="flex items-center gap-6 text-sky-400 text-xs font-black leading-none">
            <span>↙</span>
            <span>↘</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded-xl bg-white border border-sky-300 text-sky-900 font-display font-black text-xs tabular-nums">
              {aid.leftLabel}
            </span>
            <span className="px-2.5 py-1 rounded-xl bg-white border border-amber-300 text-amber-900 font-display font-black text-xs tabular-nums">
              {aid.rightLabel}
            </span>
          </div>
        </div>
      )}

      {aid.kind === 'compare_cards' && (
        <div className="flex flex-col items-center gap-1.5">
          <span
            className={`px-2.5 py-0.5 rounded-lg text-[11px] font-black ${
              aid.rule === 'larger'
                ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                : 'bg-sky-100 text-sky-900 border border-sky-300'
            }`}
          >
            {aid.rule === 'larger' ? 'Chọn bên LỚN HƠN' : 'Chọn bên BÉ HƠN'}
          </span>
          <div className="flex items-center justify-center gap-2.5">
            <span className="px-3 py-1 rounded-xl bg-white border border-slate-300 font-display font-black text-xs text-slate-900 tabular-nums">
              {aid.leftLabel}
            </span>
            <span className="text-xs font-black text-slate-400">và</span>
            <span className="px-3 py-1 rounded-xl bg-white border border-slate-300 font-display font-black text-xs text-slate-900 tabular-nums">
              {aid.rightLabel}
            </span>
          </div>
        </div>
      )}

      {aid.kind === 'clock_guide' && (
        <div className="rounded-lg bg-white border border-sky-200 px-3 py-2 flex items-center justify-center gap-3">
          <svg viewBox="0 0 64 64" className="w-11 h-11 shrink-0" aria-hidden="true">
            <circle cx="32" cy="32" r="28" fill="#FFFBEB" stroke="#0284C7" strokeWidth="3" />
            <text x="32" y="13" textAnchor="middle" fill="#0369A1" fontSize="9" fontWeight="900">
              12
            </text>
            {/* Kim dài chỉ số 12 */}
            <line
              x1="32"
              y1="32"
              x2="32"
              y2="16"
              stroke="#0284C7"
              strokeWidth="3"
              strokeLinecap="round"
            />
            {/* Kim ngắn hướng sang ký hiệu ? (không chỉ số cụ thể để tránh lộ đáp án) */}
            <line
              x1="32"
              y1="32"
              x2="44"
              y2="36"
              stroke="#EA580C"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <circle cx="32" cy="32" r="3.2" fill="#0F172A" />
          </svg>
          <div className="text-[11px] font-bold text-slate-700 space-y-0.5 text-left">
            <p className="text-orange-700 font-black">• Kim ngắn: chỉ số GIỜ</p>
            <p className="text-sky-700 font-black">• Kim dài: chỉ thẳng số 12</p>
          </div>
        </div>
      )}

      <p className="text-[11px] font-bold text-sky-900 text-center leading-snug">{aid.caption}</p>
    </div>
  );
}

interface TobiHintInlineBarProps {
  banner: LearningFeedbackBannerState | null;
  hintContext: HintContext | null;
  defaultPrompt?: ReactNode;
  isPaused?: boolean;
  onToggleHelper: (open: boolean) => void;
  compact?: boolean;
  popoverPosition?: 'bottom' | 'top';
  className?: string;
}

/**
 * Thanh gợi ý và động viên gắn gọn trong vùng câu hỏi hiện có của từng bàn chơi:
 * - Không làm xê dịch bố cục hay thu nhỏ bàn chơi.
 * - Mức 1: động viên nhẹ nhàng.
 * - Mức 2: gợi ý cách làm gắn với dữ liệu thật của câu hiện tại.
 * - Mức 3: xuất hiện nút "TOBI GIÚP BÉ" mở bảng gợi ý từng bước + minh họa lớp 1.
 */
export function TobiHintInlineBar({
  banner,
  hintContext,
  defaultPrompt,
  isPaused = false,
  onToggleHelper,
  compact = false,
  popoverPosition = 'bottom',
  className = '',
}: TobiHintInlineBarProps) {
  const showHintSystem =
    banner !== null && (banner.mood === 'retry' || banner.isMemoryTip) && hintContext !== null;

  const payload =
    showHintSystem && hintContext
      ? buildMathHintPayload(hintContext, banner.hintLevel)
      : null;

  let displayText: ReactNode = defaultPrompt ?? null;
  let pillTone = 'text-sky-950';

  if (banner) {
    if (banner.mood === 'correct') {
      displayText = banner.message;
      pillTone = 'text-emerald-800';
    } else if (banner.isMemoryTip) {
      displayText = banner.message;
      pillTone = 'text-sky-900';
    } else if (banner.hintLevel <= 1) {
      displayText = banner.message;
      pillTone = 'text-amber-900';
    } else if (banner.hintLevel === 2 && payload) {
      displayText = payload.level2Hint;
      pillTone = 'text-sky-950';
    } else if (banner.hintLevel >= 3 && payload) {
      displayText = payload.level2Hint;
      pillTone = 'text-amber-950';
    }
  }

  const canShowHelperBtn =
    Boolean(payload) &&
    banner !== null &&
    (banner.hintLevel >= 3 || (banner.isMemoryTip && Boolean(payload?.visualAid)));

  return (
    <div className={`relative flex items-center gap-2 min-w-0 w-full ${className}`}>
      <TobiMascot
        mood={banner?.mood ?? 'welcome'}
        size="xs"
        className={compact ? '!w-7 !h-7 shrink-0' : '!w-8 !h-8 shrink-0'}
      />

      <p
        className={`min-w-0 flex-1 font-display font-extrabold leading-snug ${
          compact ? 'text-[11px] sm:text-xs line-clamp-2' : 'text-xs sm:text-sm line-clamp-2'
        } ${pillTone}`}
        role="status"
        aria-live="polite"
      >
        {displayText}
      </p>

      {canShowHelperBtn && (
        <button
          type="button"
          onClick={() => onToggleHelper(!banner.helperOpen)}
          disabled={isPaused}
          className="min-h-[32px] px-2.5 py-1 rounded-xl bg-gradient-to-b from-amber-300 to-amber-400 hover:from-amber-400 hover:to-amber-500 border border-amber-500 text-slate-950 font-display font-black text-[11px] sm:text-xs inline-flex items-center gap-1 shadow-xs whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          <Lightbulb className="w-3.5 h-3.5 shrink-0 text-amber-900" />
          <span>TOBI GIÚP BÉ</span>
        </button>
      )}

      {/* Bảng gợi ý nổi từng bước + hình minh họa Toán lớp 1 (không che bàn cờ, không tự lộ đáp án) */}
      {canShowHelperBtn && banner.helperOpen && payload && !isPaused && (
        <div
          className={`absolute right-0 z-40 w-[min(92vw,390px)] rounded-2xl bg-white border-2 border-amber-300 shadow-xl p-3.5 text-left space-y-2.5 ${
            popoverPosition === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
          }`}
          role="dialog"
          aria-label="TOBI hướng dẫn từng bước"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="w-6 h-6 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <Sparkles className="w-3.5 h-3.5" />
              </span>
              <h4 className="font-display font-black text-xs sm:text-sm text-sky-950 leading-tight">
                {payload.level3Title}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => onToggleHelper(false)}
              aria-label="Đóng gợi ý TOBI"
              className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <ul className="space-y-1 text-xs font-bold text-slate-700 leading-snug">
            {payload.level3Steps.map((step, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-500 mt-1.5 shrink-0" />
                <span>{step}</span>
              </li>
            ))}
          </ul>

          <VisualMathAidSvg aid={payload.visualAid} />
        </div>
      )}
    </div>
  );
}
