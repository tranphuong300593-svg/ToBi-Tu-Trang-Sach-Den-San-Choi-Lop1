import { CheckCircle2, HelpCircle, RotateCcw, Sparkles, Star, Trophy } from 'lucide-react';
import { TOBI_FEEDBACK_MESSAGES } from '../../data/games';
import type { FeedbackMood } from '../../types/game';
import { TobiMascot } from '../TobiMascot';

/**
 * Thành phần dùng chung: Khung phản hồi của TOBI.
 * Luôn sử dụng lời động viên tích cực, thân thiện theo đúng bộ câu phản hồi quy định.
 */
export function TobiFeedbackPanel({
  mood = 'welcome',
  message,
  subtext,
}: {
  mood?: FeedbackMood;
  message?: string;
  subtext?: string;
}) {
  const defaultMsg =
    mood === 'correct'
      ? TOBI_FEEDBACK_MESSAGES.correct
      : mood === 'retry'
        ? TOBI_FEEDBACK_MESSAGES.tryAgain
        : mood === 'complete'
          ? TOBI_FEEDBACK_MESSAGES.complete
          : mood === 'encourage'
            ? TOBI_FEEDBACK_MESSAGES.encourage
            : TOBI_FEEDBACK_MESSAGES.keepGoing;

  const containerStyle =
    mood === 'correct' || mood === 'complete'
      ? 'bg-emerald-50 border-emerald-200'
      : mood === 'retry'
        ? 'bg-amber-50 border-amber-200'
        : 'bg-sky-50 border-sky-200';

  const statusLabel =
    mood === 'correct'
      ? 'Trả lời chính xác'
      : mood === 'complete'
        ? 'Hoàn thành thử thách'
        : mood === 'retry'
          ? 'TOBI gợi ý nhẹ nhàng'
          : 'Lời nhắn từ TOBI';

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 flex items-center gap-4 transition-colors duration-200 ${containerStyle}`}
      role="status"
      aria-live="polite"
    >
      <TobiMascot mood={mood} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
          {mood === 'correct' || mood === 'complete' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : mood === 'retry' ? (
            <HelpCircle className="w-4 h-4 text-amber-600 shrink-0" />
          ) : (
            <Sparkles className="w-4 h-4 text-sky-600 shrink-0" />
          )}
          <span>{statusLabel}</span>
        </div>
        <p className="mt-1 font-display text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
          {message ?? defaultMsg}
        </p>
        {subtext && <p className="mt-1 text-xs sm:text-sm text-slate-600">{subtext}</p>}
      </div>
    </div>
  );
}

/**
 * Thành phần dùng chung: Hiệu ứng nhận ngôi sao (0 đến 3 sao).
 */
export function StarRewardStrip({
  earned,
  total = 3,
  size = 'md',
}: {
  earned: number;
  total?: number;
  size?: 'sm' | 'md' | 'lg';
}) {
  const iconSize = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-8 h-8' : 'w-6 h-6';
  return (
    <div className="inline-flex items-center gap-1.5" aria-label={`Đạt ${earned} trên ${total} ngôi sao`}>
      {Array.from({ length: total }).map((_, idx) => {
        const filled = idx < earned;
        return (
          <Star
            key={idx}
            className={`${iconSize} transition-transform ${
              filled
                ? 'text-amber-400 fill-amber-400 animate-star-pop'
                : 'text-slate-300 fill-slate-100'
            }`}
          />
        );
      })}
    </div>
  );
}

const CONFETTI_PIECES = [
  { left: '5%', color: '#0284C7', delay: '0ms', size: 'w-3 h-3 rounded-sm' },
  { left: '12%', color: '#FACC15', delay: '110ms', size: 'w-3.5 h-2.5 rounded-full' },
  { left: '19%', color: '#14B8A6', delay: '50ms', size: 'w-3 h-3 rounded-sm' },
  { left: '27%', color: '#FB7185', delay: '170ms', size: 'w-2.5 h-3.5 rounded-sm' },
  { left: '35%', color: '#38BDF8', delay: '90ms', size: 'w-3 h-3 rounded-full' },
  { left: '43%', color: '#F59E0B', delay: '30ms', size: 'w-3.5 h-3 rounded-sm' },
  { left: '51%', color: '#0D9488', delay: '150ms', size: 'w-3 h-3 rounded-sm' },
  { left: '59%', color: '#A855F7', delay: '75ms', size: 'w-2.5 h-3.5 rounded-full' },
  { left: '67%', color: '#FDE047', delay: '130ms', size: 'w-3 h-3 rounded-sm' },
  { left: '75%', color: '#0EA5E9', delay: '45ms', size: 'w-3.5 h-2.5 rounded-sm' },
  { left: '83%', color: '#10B981', delay: '165ms', size: 'w-3 h-3 rounded-full' },
  { left: '91%', color: '#F97316', delay: '85ms', size: 'w-3 h-3 rounded-sm' },
];

/**
 * Thành phần dùng chung: Hiệu ứng pháo giấy nhẹ nhàng khi hoàn thành thử thách.
 */
export function ConfettiBurst({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-20" aria-hidden="true">
      {CONFETTI_PIECES.map((piece, idx) => (
        <span
          key={idx}
          style={{
            left: piece.left,
            backgroundColor: piece.color,
            animationDelay: piece.delay,
          }}
          className={`absolute top-0 ${piece.size} animate-confetti-fall`}
        />
      ))}
    </div>
  );
}

interface ResultDialogProps {
  open: boolean;
  gameTitle: string;
  levelLabel: string;
  starsEarned: number;
  summaryText?: string;
  onReplay: () => void;
  onClose: () => void;
}

/**
 * Thành phần dùng chung: Hộp thoại thông báo kết quả tích cực khi hoàn thành thử thách.
 */
export function ResultDialog({
  open,
  gameTitle,
  levelLabel,
  starsEarned,
  summaryText,
  onReplay,
  onClose,
}: ResultDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="result-dialog-title"
    >
      <div className="relative w-full max-w-md rounded-3xl bg-white border border-sky-100 shadow-xl p-6 sm:p-7 text-center overflow-hidden">
        <ConfettiBurst active={open} />
        <div className="relative z-10 flex flex-col items-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mb-3">
            <Trophy className="w-6 h-6" />
          </div>
          <TobiMascot mood="complete" size="md" />
          <h3
            id="result-dialog-title"
            className="mt-3 font-display text-2xl font-black text-slate-900"
          >
            {TOBI_FEEDBACK_MESSAGES.complete}
          </h3>
          <p className="mt-1 text-sm font-medium text-sky-700">
            {gameTitle} · {levelLabel}
          </p>
          <div className="mt-4">
            <StarRewardStrip earned={starsEarned} total={3} size="lg" />
          </div>
          {summaryText && (
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">{summaryText}</p>
          )}
          <div className="mt-6 w-full grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onReplay}
              className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Chơi lại
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] px-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 font-bold text-sm transition-colors cursor-pointer"
            >
              Đóng lại
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
