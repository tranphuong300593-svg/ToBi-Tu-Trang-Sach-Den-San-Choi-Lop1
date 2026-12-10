import { useEffect, useState } from 'react';
import { Home, Pause, Play, RotateCcw } from 'lucide-react';
import { TobiMascot } from '../TobiMascot';

export interface PauseGameButtonProps {
  onClick: () => void;
  showLabel?: boolean;
  className?: string;
}

/**
 * Nút tròn TẠM DỪNG TRÒ CHƠI đặt gọn tại góc trên bên phải thanh điều khiển,
 * không che khuất bàn chơi hay làm thay đổi bố cục hiện có.
 */
export function PauseGameButton({
  onClick,
  showLabel = false,
  className = '',
}: PauseGameButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Tạm dừng trò chơi"
      title="Tạm dừng trò chơi (Esc)"
      className={`group relative inline-flex items-center justify-center rounded-full border-2 border-sky-300 bg-white hover:bg-sky-50 active:scale-95 text-sky-800 shadow-xs transition-all cursor-pointer shrink-0 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-600 ${
        showLabel ? 'h-8 sm:h-9 px-2.5 gap-1.5' : 'w-8 h-8 sm:w-9 sm:h-9'
      } ${className}`}
    >
      <Pause className="w-4 h-4 fill-current shrink-0" />
      {showLabel ? (
        <span className="hidden lg:inline font-display font-extrabold text-xs">Tạm dừng</span>
      ) : (
        <span className="pointer-events-none hidden sm:block opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity absolute top-full right-0 mt-1.5 px-2 py-0.5 rounded-lg bg-slate-900/90 text-white text-[11px] font-bold shadow-md whitespace-nowrap z-50">
          Tạm dừng
        </span>
      )}
    </button>
  );
}

export interface PauseGameModalProps {
  isOpen: boolean;
  onResume: () => void;
  onConfirmRestart: () => void;
  onConfirmExit: () => void;
}

type PauseSubDialog = 'none' | 'confirm_restart' | 'confirm_exit';

/**
 * Cửa sổ TẠM DỪNG TRÒ CHƠI dùng chung cho cả 12 trò chơi Toán 1.
 * - Bàn chơi phía sau được làm mờ nhẹ và chặn tương tác hoàn toàn.
 * - Có đủ 3 chức năng: TIẾP TỤC CHƠI, CHƠI LẠI (có xác nhận), THOÁT TRÒ CHƠI (có xác nhận).
 */
export function PauseGameModal({
  isOpen,
  onResume,
  onConfirmRestart,
  onConfirmExit,
}: PauseGameModalProps) {
  const [subDialog, setSubDialog] = useState<PauseSubDialog>('none');

  useEffect(() => {
    if (!isOpen) {
      setSubDialog('none');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      if (subDialog !== 'none') {
        setSubDialog('none');
      } else {
        onResume();
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [isOpen, onResume, subDialog]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tạm dừng trò chơi"
      className="fixed inset-0 z-[80] bg-slate-950/45 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-4 select-none"
    >
      <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto overscroll-contain rounded-3xl bg-gradient-to-b from-[#EFF8FF] via-white to-[#FFFBEB] border-2 border-sky-200 shadow-2xl p-4 sm:p-6 text-center flex flex-col items-center gap-3 sm:gap-4">
        <TobiMascot mood="welcome" size="md" />

        {subDialog === 'none' && (
          <>
            <div className="space-y-1">
              <h2 className="font-display text-xl sm:text-2xl font-black text-sky-950 tracking-tight">
                TẠM DỪNG TRÒ CHƠI
              </h2>
              <p className="font-display text-sm sm:text-base font-bold text-sky-700">
                Tô bi đang chờ bạn quay lại!
              </p>
            </div>

            <div className="w-full flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={onResume}
                className="w-full min-h-[54px] px-5 py-3 rounded-2xl bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 active:scale-[0.98] text-white font-display font-black text-base sm:text-lg inline-flex items-center justify-center gap-2.5 shadow-lg shadow-emerald-600/25 transition-all cursor-pointer whitespace-nowrap"
              >
                <Play className="w-5 h-5 fill-current shrink-0" />
                <span>TIẾP TỤC CHƠI</span>
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSubDialog('confirm_restart')}
                  className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 active:scale-[0.98] text-white font-display font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4 shrink-0" />
                  <span>CHƠI LẠI</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSubDialog('confirm_exit')}
                  className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-sky-50 hover:bg-sky-100 active:scale-[0.98] border border-sky-200 text-slate-800 font-display font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-2xs transition-all cursor-pointer whitespace-nowrap"
                >
                  <Home className="w-4 h-4 text-sky-700 shrink-0" />
                  <span>THOÁT TRÒ CHƠI</span>
                </button>
              </div>
            </div>
          </>
        )}

        {subDialog === 'confirm_restart' && (
          <div className="w-full space-y-4">
            <div className="rounded-2xl bg-amber-50/90 border border-amber-200 px-4 py-3.5">
              <p className="font-display text-base sm:text-lg font-black text-slate-900 leading-snug">
                Bạn có muốn bắt đầu lại trò chơi không?
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSubDialog('none');
                  onConfirmRestart();
                }}
                className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 active:scale-[0.98] text-white font-display font-black text-sm shadow-sm transition-all cursor-pointer whitespace-nowrap"
              >
                CHƠI LẠI
              </button>

              <button
                type="button"
                onClick={() => setSubDialog('none')}
                className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-[0.98] text-slate-800 font-display font-extrabold text-sm transition-all cursor-pointer whitespace-nowrap"
              >
                QUAY LẠI
              </button>
            </div>
          </div>
        )}

        {subDialog === 'confirm_exit' && (
          <div className="w-full space-y-4">
            <div className="rounded-2xl bg-sky-50/90 border border-sky-200 px-4 py-3.5">
              <p className="font-display text-sm sm:text-base font-black text-slate-900 leading-relaxed">
                Bạn có muốn thoát trò chơi không? Ván chơi chưa hoàn thành sẽ không được ghi nhận thành tích.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSubDialog('none');
                  onConfirmExit();
                }}
                className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-slate-700 hover:bg-slate-800 active:scale-[0.98] text-white font-display font-black text-sm shadow-sm transition-all cursor-pointer whitespace-nowrap"
              >
                THOÁT
              </button>

              <button
                type="button"
                onClick={() => {
                  setSubDialog('none');
                  onResume();
                }}
                className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 active:scale-[0.98] text-white font-display font-black text-sm shadow-sm transition-all cursor-pointer whitespace-nowrap"
              >
                TIẾP TỤC CHƠI
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
