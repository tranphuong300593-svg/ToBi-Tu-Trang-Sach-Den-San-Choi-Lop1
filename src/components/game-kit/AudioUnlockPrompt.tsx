import { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { gameAudioMaster } from '../../utils/gameAudioMaster';

export interface AudioUnlockPromptProps {
  soundEnabled?: boolean;
  className?: string;
}

/**
 * Thông báo nhỏ thân thiện khi trình duyệt trên điện thoại / iPad Safari
 * đang tạm chặn Web Audio cho tới khi người dùng chạm màn hình.
 * Không chặn thao tác bàn chơi và tự biến mất ngay khi chạm để mở khóa âm thanh.
 */
export function AudioUnlockPrompt({
  soundEnabled = true,
  className = '',
}: AudioUnlockPromptProps) {
  const [needsUnlock, setNeedsUnlock] = useState<boolean>(() =>
    gameAudioMaster.needsGestureUnlock()
  );

  useEffect(() => {
    const refresh = () => {
      setNeedsUnlock(gameAudioMaster.needsGestureUnlock());
    };
    refresh();
    return gameAudioMaster.subscribe(refresh);
  }, []);

  if (!soundEnabled || !needsUnlock) return null;

  return (
    <div
      className={`pointer-events-none fixed bottom-2.5 left-1/2 -translate-x-1/2 z-40 px-3 max-w-[92vw] ${className}`}
    >
      <button
        type="button"
        onClick={() => gameAudioMaster.unlockFromGesture()}
        className="pointer-events-auto inline-flex items-center gap-2 rounded-2xl border-2 border-amber-300 bg-white/95 backdrop-blur-xs px-3.5 py-2 text-xs sm:text-sm font-display font-black text-amber-950 shadow-lg hover:bg-amber-50 active:scale-95 transition-transform cursor-pointer whitespace-nowrap min-h-[44px]"
      >
        <Volume2 className="w-4 h-4 text-amber-600 shrink-0" />
        <span>Chạm để bật âm thanh cùng Tô bi nhé!</span>
      </button>
    </div>
  );
}
