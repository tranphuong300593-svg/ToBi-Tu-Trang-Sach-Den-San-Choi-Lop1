import { Check, RotateCcw } from 'lucide-react';
import { soundEngine } from '../../utils/soundEngine';

export type CardState = 'idle' | 'selected' | 'correct' | 'retry' | 'matched';

interface BaseCardProps {
  state?: CardState;
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
}

const STATE_STYLES: Record<CardState, string> = {
  idle: 'bg-white border-sky-200 text-slate-800 hover:border-sky-400 hover:-translate-y-0.5',
  selected: 'bg-sky-50 border-sky-600 text-sky-900 ring-2 ring-sky-200',
  correct: 'bg-emerald-50 border-emerald-500 text-emerald-900 animate-star-pop',
  retry: 'bg-amber-50 border-amber-400 text-amber-900 animate-soft-shake',
  matched: 'bg-teal-50/70 border-teal-300 text-teal-800 opacity-80',
};

interface NumberCardProps extends BaseCardProps {
  value: number | string;
  caption?: string;
}

/**
 * Thành phần dùng chung: Thẻ số cỡ lớn, chữ tròn rõ ràng cho học sinh lớp 1.
 */
export function NumberCard({
  value,
  caption,
  state = 'idle',
  disabled = false,
  onClick,
  className = '',
}: NumberCardProps) {
  const handleClick = () => {
    if (disabled) return;
    soundEngine.playClick();
    onClick?.();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      className={`relative min-w-[76px] min-h-[96px] sm:min-w-[88px] sm:min-h-[112px] px-4 py-3 rounded-2xl border-2 shadow-sm flex flex-col items-center justify-center transition-all duration-150 cursor-pointer disabled:cursor-default ${STATE_STYLES[state]} ${className}`}
    >
      <span className="font-display text-3xl sm:text-4xl font-black tabular-nums leading-none">
        {value}
      </span>
      {caption && <span className="mt-1.5 text-xs font-medium text-slate-600">{caption}</span>}
      {state === 'correct' && (
        <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
          <Check className="w-3.5 h-3.5" /> Đúng
        </span>
      )}
      {state === 'retry' && (
        <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-amber-800">
          <RotateCcw className="w-3.5 h-3.5" /> Thử lại
        </span>
      )}
    </button>
  );
}

interface OperationCardProps extends BaseCardProps {
  expression: string;
  helperLabel?: string;
}

/**
 * Thành phần dùng chung: Thẻ phép tính (ví dụ: 4 + 5, 30 + 20, 18 - 6).
 */
export function OperationCard({
  expression,
  helperLabel,
  state = 'idle',
  disabled = false,
  onClick,
  className = '',
}: OperationCardProps) {
  const handleClick = () => {
    if (disabled) return;
    soundEngine.playClick();
    onClick?.();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      className={`relative min-h-[72px] px-5 py-3.5 rounded-2xl border-2 shadow-sm flex flex-col items-center justify-center transition-all duration-150 cursor-pointer disabled:cursor-default ${STATE_STYLES[state]} ${className}`}
    >
      <span className="font-display text-2xl sm:text-3xl font-extrabold tabular-nums tracking-wide">
        {expression}
      </span>
      {helperLabel && <span className="mt-1 text-xs font-medium text-slate-600">{helperLabel}</span>}
      {state === 'correct' && (
        <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
          <Check className="w-3.5 h-3.5" /> Chính xác
        </span>
      )}
      {state === 'retry' && (
        <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-amber-800">
          <RotateCcw className="w-3.5 h-3.5" /> Suy nghĩ thêm
        </span>
      )}
    </button>
  );
}
