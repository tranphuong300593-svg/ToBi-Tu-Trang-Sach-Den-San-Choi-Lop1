import { Heart, Sparkles } from 'lucide-react';
import type { CapTheSide, CollectedPair, SiblingCard } from './types';

interface SiblingFlipCardProps {
  card: SiblingCard;
  isFlipped: boolean;
  isMatched: boolean;
  isMismatched: boolean;
  flyDirection: CapTheSide | null;
  canInteract: boolean;
  /** Bật kích thước thẻ lớn hơn cho mức Nâng cao (chỉ 1 hàng × 5 thẻ mỗi nhóm) */
  large?: boolean;
  onSelect: (card: SiblingCard) => void;
}

/**
 * Tấm thẻ lật 3D nằm ngang bo góc màu pastel cho trò chơi 03 – Cặp tấm thẻ anh em.
 * - Mặt sau của mọi thẻ cùng nhóm giống hệt nhau, tuyệt đối không để lộ nội dung.
 * - Khi đã được thu về hộp: giữ nguyên ô trống cố định tại vị trí cũ, không dồn thẻ.
 */
export function SiblingFlipCard({
  card,
  isFlipped,
  isMatched,
  isMismatched,
  flyDirection,
  canInteract,
  large = false,
  onSelect,
}: SiblingFlipCardProps) {
  const isPink = card.group === 'pink';

  // Giữ nguyên khoảng trống cố định sau khi cặp thẻ đã được thu về
  if (card.collected) {
    return (
      <div
        aria-hidden="true"
        className={`w-full h-full min-h-0 rounded-xl lg:rounded-2xl border-2 border-dashed ${
          isPink
            ? 'border-pink-200/75 bg-pink-50/35'
            : 'border-sky-200/75 bg-sky-50/35'
        } pointer-events-none select-none`}
      />
    );
  }

  const flyClass =
    flyDirection === 'left'
      ? 'cap-the-fly-left'
      : flyDirection === 'right'
        ? 'cap-the-fly-right'
        : '';

  return (
    <div
      className={`cap-the-card-scene relative w-full h-full min-h-0 select-none ${flyClass} ${
        isMismatched ? 'animate-soft-shake' : ''
      }`}
    >
      <button
        type="button"
        disabled={!canInteract || isFlipped}
        onClick={() => onSelect(card)}
        aria-label={
          isFlipped
            ? isPink
              ? `Thẻ phép tính màu hồng ${card.label}`
              : `Thẻ màu xanh dương ${card.label}`
            : isPink
              ? `Lật thẻ màu hồng số ${card.slotIndex + 1}`
              : `Lật thẻ màu xanh dương số ${card.slotIndex + 1}`
        }
        className={`w-full h-full rounded-xl lg:rounded-2xl focus:outline-2 focus:outline-offset-2 focus:outline-sky-500 transition-transform duration-150 ${
          canInteract && !isFlipped
            ? 'cursor-pointer hover:-translate-y-0.5 active:scale-95'
            : 'cursor-default'
        } ${isFlipped && !isMismatched ? 'scale-[1.03]' : ''}`}
      >
        <div className={`cap-the-card-inner ${isFlipped ? 'is-flipped' : ''}`}>
          {/* ==============================================================
              MẶT SAU THẺ (giống nhau tuyệt đối trong cùng một nhóm)
             ============================================================== */}
          <div
            className={`cap-the-card-face rounded-xl lg:rounded-2xl border-2 shadow-sm flex items-center justify-center overflow-hidden ${
              isPink
                ? 'bg-gradient-to-br from-[#FBCFE8] via-[#F9A8D4] to-[#F472B6] border-[#EC4899]/75'
                : 'bg-gradient-to-br from-[#BAE6FD] via-[#7DD3FC] to-[#38BDF8] border-[#0284C7]/75'
            }`}
          >
            {/* Viền trang trí mảnh bên trong tạo cảm giác tấm thẻ thật */}
            <div className="w-[86%] h-[82%] rounded-lg lg:rounded-xl border-2 border-dashed border-white/75 bg-white/15 flex items-center justify-center">
              <span
                className={`rounded-full flex items-center justify-center font-display font-black shadow-xs ${
                  large
                    ? 'w-11 h-11 sm:w-14 sm:h-14 lg:w-16 lg:h-16 text-2xl sm:text-3xl lg:text-4xl'
                    : 'w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 text-lg sm:text-2xl lg:text-3xl'
                } ${
                  isPink
                    ? 'bg-white/90 text-pink-600'
                    : 'bg-white/90 text-sky-700'
                }`}
              >
                ?
              </span>
            </div>
          </div>

          {/* ==============================================================
              MẶT TRƯỚC THẺ (hiển thị phép tính hoặc kết quả cực lớn, rõ nét)
             ============================================================== */}
          <div
            className={`cap-the-card-face cap-the-card-front rounded-xl lg:rounded-2xl border-[2.5px] shadow-md flex items-center justify-center px-1 ${
              isMatched
                ? 'bg-emerald-50 border-emerald-500 ring-4 ring-emerald-200/90'
                : isMismatched
                  ? 'bg-rose-50 border-rose-400 ring-2 ring-rose-200/80'
                  : isPink
                    ? 'bg-[#FFF5F9] border-pink-400'
                    : 'bg-[#F0F9FF] border-sky-400'
            }`}
          >
            <span
              className={`font-display font-black tabular-nums leading-none whitespace-nowrap ${
                large
                  ? isPink
                    ? 'text-2xl sm:text-3xl lg:text-4xl xl:text-[50px] text-pink-950'
                    : 'text-2xl sm:text-3xl lg:text-4xl xl:text-[50px] text-sky-950'
                  : isPink
                    ? 'text-xl sm:text-2xl lg:text-3xl xl:text-[42px] text-pink-950'
                    : 'text-2xl sm:text-3xl lg:text-4xl xl:text-[54px] text-sky-950'
              }`}
            >
              {card.label}
            </span>

            {/* Ngôi sao và trái tim lấp lánh khi ghép đúng cặp anh em */}
            {isMatched && (
              <>
                <Sparkles
                  className={`${
                    large
                      ? 'w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 top-1 right-1 sm:top-1.5 sm:right-1.5'
                      : 'w-3.5 h-3.5 sm:w-4 sm:h-4 lg:w-5 lg:h-5 top-0.5 right-0.5 sm:top-1 sm:right-1'
                  } text-amber-400 fill-amber-300 absolute animate-star-pop pointer-events-none`}
                />
                <Heart
                  className={`${
                    large
                      ? 'w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 bottom-1 left-1 sm:bottom-1.5 sm:left-1.5'
                      : 'w-3.5 h-3.5 sm:w-4 sm:h-4 lg:w-5 lg:h-5 bottom-0.5 left-0.5 sm:bottom-1 sm:left-1'
                  } text-pink-500 fill-pink-400 absolute animate-star-pop pointer-events-none`}
                />
              </>
            )}
          </div>
        </div>
      </button>
    </div>
  );
}

interface CollectionBoxProps {
  pairs: CollectedPair[];
  targetPairs: number;
  side: CapTheSide;
  isHighlighted: boolean;
  isAdvanced?: boolean;
}

/**
 * Hộp đựng các cặp tấm thẻ anh em đã thu được (0/2, 1/2, 2/2).
 */
export function CollectionBox({
  pairs,
  targetPairs,
  side,
  isHighlighted,
  isAdvanced = false,
}: CollectionBoxProps) {
  const isLeft = side === 'left';

  return (
    <div
      className={`flex-1 min-h-0 w-full rounded-xl lg:rounded-2xl border-2 p-1.5 lg:p-2.5 flex flex-col justify-between gap-1.5 lg:gap-2 transition-colors ${
        isLeft
          ? isHighlighted
            ? 'bg-orange-50/90 border-orange-400'
            : 'bg-white/95 border-orange-200'
          : isHighlighted
            ? 'bg-sky-50/90 border-sky-400'
            : 'bg-white/95 border-sky-200'
      }`}
    >
      {/* Tiêu đề & bộ đếm 0/2 -> 2/2 */}
      <div className="flex items-center justify-between gap-1 shrink-0">
        <span className="font-display font-extrabold text-[11px] sm:text-xs lg:text-sm text-slate-700 truncate">
          Hộp thu thẻ
        </span>
        <span
          className={`px-2 py-0.5 rounded-lg font-display font-black text-xs lg:text-base tabular-nums shrink-0 ${
            pairs.length >= targetPairs
              ? 'bg-emerald-500 text-white'
              : isLeft
                ? 'bg-orange-100 text-orange-900'
                : 'bg-sky-100 text-sky-900'
          }`}
        >
          {pairs.length}/{targetPairs}
        </span>
      </div>

      {/* 2 ô chứa các cặp thẻ anh em đã thu */}
      <div className="flex-1 min-h-0 flex flex-col justify-center gap-1.5 lg:gap-2">
        {Array.from({ length: targetPairs }, (_, slotIdx) => {
          const item = pairs[slotIdx];
          if (!item) {
            return (
              <div
                key={slotIdx}
                className="flex-1 min-h-0 rounded-lg lg:rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/60 flex items-center justify-center px-1.5 text-center"
              >
                <span className="font-display font-bold text-[10px] lg:text-xs text-slate-400">
                  Cặp thẻ {slotIdx + 1}
                </span>
              </div>
            );
          }

          if (isAdvanced) {
            return (
              <div
                key={item.id}
                className="flex-1 min-h-0 rounded-lg lg:rounded-xl border-2 border-emerald-400 bg-gradient-to-br from-pink-50 via-white to-sky-50 px-1.5 py-1 shadow-xs flex flex-col items-center justify-center gap-1 animate-star-pop"
              >
                <div className="flex items-center justify-center gap-1 flex-wrap">
                  <span className="px-1.5 py-0.5 rounded-md bg-pink-100 border border-pink-300 font-display font-black text-[11px] lg:text-sm text-pink-950 tabular-nums whitespace-nowrap">
                    {item.expressionLabel}
                  </span>
                  <span className="font-display font-black text-[11px] lg:text-sm text-emerald-700">
                    =
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-sky-100 border border-sky-300 font-display font-black text-[11px] lg:text-sm text-sky-950 tabular-nums whitespace-nowrap">
                    {item.resultLabel}
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 font-display font-black text-[10px] lg:text-xs tabular-nums leading-none">
                  Kết quả: {item.value}
                </span>
              </div>
            );
          }

          return (
            <div
              key={item.id}
              className="flex-1 min-h-0 rounded-lg lg:rounded-xl border-2 border-emerald-400 bg-gradient-to-r from-pink-50 via-white to-sky-50 px-1.5 py-1 shadow-xs flex items-center justify-center gap-1 lg:gap-1.5 animate-star-pop"
            >
              <span className="px-1.5 lg:px-2 py-0.5 rounded-md lg:rounded-lg bg-pink-100 border border-pink-300 font-display font-black text-xs lg:text-base text-pink-950 tabular-nums whitespace-nowrap">
                {item.expressionLabel}
              </span>
              <span className="font-display font-black text-xs lg:text-base text-emerald-700">=</span>
              <span className="px-1.5 lg:px-2 py-0.5 rounded-md lg:rounded-lg bg-sky-100 border border-sky-300 font-display font-black text-xs lg:text-base text-sky-950 tabular-nums whitespace-nowrap">
                {item.resultLabel}
              </span>
            </div>
          );
        })}
      </div>

      {/* Nhắc mục tiêu ngắn gọn */}
      <p className="text-[9px] sm:text-[10px] lg:text-[11px] font-bold text-center text-slate-500 shrink-0 leading-tight">
        Thu đủ {targetPairs} cặp để thắng!
      </p>
    </div>
  );
}
