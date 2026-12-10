import { useEffect, useRef, useState } from 'react';
import { Music, SlidersHorizontal, Volume1, Volume2, VolumeX } from 'lucide-react';
import { gameAudioMaster } from '../../utils/gameAudioMaster';

export interface GameVolumeControlProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
  tone?: 'sky' | 'teal' | 'amber' | 'rose' | 'indigo' | 'emerald';
  size?: 'sm' | 'md';
  className?: string;
}

const TONE_CLASSES: Record<NonNullable<GameVolumeControlProps['tone']>, string> = {
  sky: 'border-sky-200/90 bg-white/95 text-sky-900 accent-sky-600',
  teal: 'border-teal-200/90 bg-white/95 text-teal-900 accent-teal-600',
  amber: 'border-amber-300/90 bg-white/95 text-amber-950 accent-amber-600',
  rose: 'border-rose-200/90 bg-white/95 text-rose-950 accent-rose-600',
  indigo: 'border-indigo-200/90 bg-white/95 text-indigo-950 accent-indigo-600',
  emerald: 'border-emerald-200/90 bg-white/95 text-emerald-950 accent-emerald-600',
};

/**
 * Bộ điều chỉnh âm thanh kép dùng chung trong thanh tiêu đề của toàn bộ 12 trò chơi TOBI:
 * 1. Nút Bật/Tắt + thanh kéo âm lượng NHẠC NỀN (mặc định 14%, độc lập hoàn toàn với hiệu ứng).
 * 2. Nút Bật/Tắt + thanh kéo âm lượng ÂM THANH HIỆU ỨNG (mặc định 90%, đồng bộ toàn website).
 */
export function GameVolumeControl({
  soundEnabled,
  onToggleSound,
  tone = 'sky',
  size = 'md',
  className = '',
}: GameVolumeControlProps) {
  const [sfxVolume, setSfxVolume] = useState<number>(() => gameAudioMaster.getSfxVolume());
  const [musicVolume, setMusicVolume] = useState<number>(() => gameAudioMaster.getMusicVolume());
  const [musicEnabled, setMusicEnabled] = useState<boolean>(() => gameAudioMaster.isMusicEnabled());
  const [mobileMixerOpen, setMobileMixerOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return gameAudioMaster.subscribe(() => {
      setSfxVolume(gameAudioMaster.getSfxVolume());
      setMusicVolume(gameAudioMaster.getMusicVolume());
      setMusicEnabled(gameAudioMaster.isMusicEnabled());
    });
  }, []);

  useEffect(() => {
    if (!mobileMixerOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setMobileMixerOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [mobileMixerOpen]);

  const isSfxAudible = soundEnabled && sfxVolume > 0.01;
  const sfxPercent = isSfxAudible ? Math.round(sfxVolume * 100) : 0;

  const isMusicAudible = musicEnabled && musicVolume > 0.005;
  const musicPercent = isMusicAudible ? Math.round(musicVolume * 100) : 0;

  const handleSfxSliderChange = (rawVal: string) => {
    const next = Number(rawVal) / 100;
    gameAudioMaster.setSfxVolume(next);
    if (next > 0.01 && !soundEnabled) {
      onToggleSound();
    } else if (next <= 0.01 && soundEnabled) {
      onToggleSound();
    }
  };

  const handleSfxMuteClick = () => {
    if (!soundEnabled && sfxVolume <= 0.01) {
      gameAudioMaster.setSfxVolume(0.9);
    }
    onToggleSound();
  };

  const handleMusicSliderChange = (rawVal: string) => {
    const next = Number(rawVal) / 100;
    gameAudioMaster.setMusicVolume(next);
    if (next <= 0.005 && gameAudioMaster.isMusicEnabled()) {
      gameAudioMaster.setMusicEnabled(false);
    }
  };

  const handleMusicMuteClick = () => {
    gameAudioMaster.toggleMusicEnabled();
  };

  const SfxIcon = !isSfxAudible ? VolumeX : sfxVolume < 0.45 ? Volume1 : Volume2;
  const paddingClass = size === 'sm' ? 'px-1.5 py-0.5' : 'px-2 py-1';

  return (
    <div
      ref={rootRef}
      className={`relative inline-flex items-center gap-1.5 sm:gap-2 rounded-xl border ${paddingClass} shadow-xs transition-colors ${TONE_CLASSES[tone]} ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Kênh 1: Nhạc nền (độc lập với hiệu ứng) */}
      <div className="inline-flex items-center gap-1">
        <button
          type="button"
          onClick={handleMusicMuteClick}
          aria-label={isMusicAudible ? 'Tắt nhạc nền' : 'Bật nhạc nền'}
          title={isMusicAudible ? `Tắt nhạc nền (${musicPercent}%)` : 'Bật nhạc nền'}
          className={`relative inline-flex items-center justify-center w-6 h-6 rounded-md transition cursor-pointer shrink-0 active:scale-95 ${
            isMusicAudible ? 'hover:bg-slate-900/5' : 'opacity-55 hover:bg-slate-900/5'
          }`}
        >
          <Music className="w-3.5 h-3.5 shrink-0" />
          {!isMusicAudible && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute w-4 h-[1.75px] bg-current rotate-45 rounded-full"
            />
          )}
        </button>

        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={musicPercent}
          onChange={(e) => handleMusicSliderChange(e.target.value)}
          aria-label="Điều chỉnh âm lượng nhạc nền"
          title={`Nhạc nền: ${musicPercent}%`}
          className="hidden md:block w-12 lg:w-14 h-1.5 cursor-pointer rounded-full touch-manipulation"
        />

        <span className="hidden xl:inline-block min-w-[28px] text-right text-[10px] font-extrabold tabular-nums opacity-80">
          {musicPercent}%
        </span>
      </div>

      <span className="h-4 w-px bg-slate-900/15 shrink-0" aria-hidden="true" />

      {/* Kênh 2: Âm thanh hiệu ứng (SFX) */}
      <div className="inline-flex items-center gap-1">
        <button
          type="button"
          onClick={handleSfxMuteClick}
          aria-label={isSfxAudible ? 'Tắt âm thanh hiệu ứng' : 'Bật âm thanh hiệu ứng'}
          title={isSfxAudible ? `Tắt hiệu ứng (${sfxPercent}%)` : 'Bật hiệu ứng'}
          className="inline-flex items-center justify-center w-6 h-6 rounded-md hover:bg-slate-900/5 active:scale-95 transition cursor-pointer shrink-0"
        >
          <SfxIcon className="w-4 h-4 shrink-0" />
        </button>

        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={sfxPercent}
          onChange={(e) => handleSfxSliderChange(e.target.value)}
          aria-label="Điều chỉnh âm lượng hiệu ứng"
          title={`Hiệu ứng: ${sfxPercent}%`}
          className="hidden sm:block w-12 lg:w-16 h-1.5 cursor-pointer rounded-full touch-manipulation"
        />

        <span className="hidden xl:inline-block min-w-[30px] text-right text-[10px] font-extrabold tabular-nums opacity-85">
          {sfxPercent}%
        </span>
      </div>

      {/* Nút mở bảng chỉnh thanh kéo nhanh trên màn hình nhỏ */}
      <button
        type="button"
        onClick={() => setMobileMixerOpen((prev) => !prev)}
        aria-label="Mở bảng chỉnh âm lượng nhạc nền và hiệu ứng"
        title="Chỉnh âm lượng chi tiết"
        className="md:hidden inline-flex items-center justify-center w-6 h-6 rounded-md hover:bg-slate-900/5 active:scale-95 transition cursor-pointer shrink-0"
      >
        <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
      </button>

      {mobileMixerOpen && (
        <div className="md:hidden absolute right-0 top-full mt-1.5 z-50 w-56 rounded-2xl border border-slate-200 bg-white/98 p-3 shadow-xl text-slate-800 space-y-2.5">
          <div>
            <div className="flex items-center justify-between text-xs font-bold mb-1">
              <span className="inline-flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5 text-sky-600" />
                Nhạc nền
              </span>
              <span className="tabular-nums text-sky-700">{musicPercent}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={musicPercent}
              onChange={(e) => handleMusicSliderChange(e.target.value)}
              aria-label="Thanh trượt nhạc nền"
              className="w-full h-2 cursor-pointer rounded-full accent-sky-600"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-bold mb-1">
              <span className="inline-flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                Hiệu ứng
              </span>
              <span className="tabular-nums text-emerald-700">{sfxPercent}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={sfxPercent}
              onChange={(e) => handleSfxSliderChange(e.target.value)}
              aria-label="Thanh trượt âm thanh hiệu ứng"
              className="w-full h-2 cursor-pointer rounded-full accent-emerald-600"
            />
          </div>
        </div>
      )}
    </div>
  );
}
