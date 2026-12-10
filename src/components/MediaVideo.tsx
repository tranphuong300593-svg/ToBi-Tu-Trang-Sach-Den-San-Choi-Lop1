import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Maximize2, Minimize2, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { getMediaAsset } from '../config/mediaAssets';
import { gameAudioMaster } from '../utils/gameAudioMaster';
import { soundEngine } from '../utils/soundEngine';

interface MediaVideoProps {
  videoKey: string;
  posterKey?: string;
  title: string;
  fallbackPoster: ReactNode;
  placeholderNote?: string;
  className?: string;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

/**
 * Khung phát video tỉ lệ 4:3 dành cho video TOBI giới thiệu và 12 video hướng dẫn.
 * - Không tự động phát âm thanh (autoPlay = false).
 * - Đầy đủ nút phát, tạm dừng, thanh tiến độ, điều chỉnh âm lượng, xem toàn màn hình.
 * - Có ảnh đại diện trước khi phát và khung giữ chỗ đẹp mắt khi chưa tải tệp .mp4.
 */
export function MediaVideo({
  videoKey,
  posterKey,
  title,
  fallbackPoster,
  placeholderNote,
  className = '',
}: MediaVideoProps) {
  const videoAsset = getMediaAsset(videoKey);
  const posterAsset = posterKey ? getMediaAsset(posterKey) : null;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [showPlaceholderMessage, setShowPlaceholderMessage] = useState(false);

  const hasRealVideo = Boolean(videoAsset.src) && !videoFailed;

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Reset state when switching between different game guide videos
  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setVideoFailed(false);
    setShowPlaceholderMessage(false);
    gameAudioMaster.setPersistentDuck(`video:${videoKey}`, false);
    return () => {
      gameAudioMaster.setPersistentDuck(`video:${videoKey}`, false);
    };
  }, [videoKey]);

  useEffect(() => {
    gameAudioMaster.setPersistentDuck(`video:${videoKey}`, isPlaying && hasRealVideo && !isMuted, 0.02);
  }, [hasRealVideo, isMuted, isPlaying, videoKey]);

  const handleTogglePlay = () => {
    if (!hasRealVideo) {
      soundEngine.playClick();
      setIsPlaying((prev) => !prev);
      setShowPlaceholderMessage((prev) => !prev);
      return;
    }

    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      void vid.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  const handleToggleMute = () => {
    soundEngine.playClick();
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
    }
  };

  const handleVolumeChange = (nextVal: number) => {
    setVolume(nextVal);
    setIsMuted(nextVal === 0);
    if (videoRef.current) {
      videoRef.current.volume = nextVal;
      videoRef.current.muted = nextVal === 0;
    }
  };

  const handleSeek = (nextTime: number) => {
    setCurrentTime(nextTime);
    if (videoRef.current) {
      videoRef.current.currentTime = nextTime;
    }
  };

  const handleToggleFullscreen = async () => {
    soundEngine.playClick();
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Một số trình duyệt di động có thể hạn chế fullscreen API
    }
  };

  return (
    <div
      ref={containerRef}
      className={`w-full overflow-hidden rounded-2xl border border-sky-200/90 bg-slate-950 shadow-sm ${className}`}
    >
      {/* Vùng hiển thị video chuẩn tỉ lệ 4:3 */}
      <div className="relative aspect-[4/3] w-full bg-[#082F49] overflow-hidden">
        {hasRealVideo && videoAsset.src ? (
          <video
            ref={videoRef}
            src={videoAsset.src}
            poster={posterAsset?.src ?? undefined}
            playsInline
            preload="metadata"
            onClick={handleTogglePlay}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
            onEnded={() => setIsPlaying(false)}
            onError={() => setVideoFailed(true)}
            className="w-full h-full object-contain bg-[#082F49] cursor-pointer"
            aria-label={title}
          />
        ) : (
          <div className="relative w-full h-full">
            {posterAsset?.src ? (
              <img
                src={posterAsset.src}
                alt={title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain bg-[#082F49]"
              />
            ) : (
              fallbackPoster
            )}

            {/* Lớp thông báo nhẹ khi học sinh nhấn phát trước khi tệp mp4 được nạp */}
            {showPlaceholderMessage && (
              <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-[2px] flex flex-col items-center justify-center p-5 text-center text-white">
                <p className="font-display text-base sm:text-xl font-extrabold text-amber-300">
                  Video TOBI đang sẵn sàng kết nối
                </p>
                <p className="mt-2 text-xs sm:text-sm text-sky-100 max-w-md leading-relaxed">
                  {placeholderNote ??
                    `Đặt tệp ${videoAsset.fileName} vào thư mục tài nguyên để phát video trực tiếp tại khung 4:3 này.`}
                </p>
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="mt-4 min-h-[44px] px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Đóng thông báo
                </button>
              </div>
            )}
          </div>
        )}

        {/* Nút phát lớn ở giữa khi video đang dừng */}
        {!isPlaying && !showPlaceholderMessage && (
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-label={`Phát video: ${title}`}
            className="absolute inset-0 flex items-center justify-center bg-slate-950/20 hover:bg-slate-950/30 transition-colors cursor-pointer group"
          >
            <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-amber-400 group-hover:bg-amber-300 text-slate-900 shadow-lg flex items-center justify-center transition-transform duration-150 group-hover:scale-105 active:scale-95">
              <Play className="w-8 h-8 sm:w-9 sm:h-9 fill-current ml-1" />
            </span>
          </button>
        )}
      </div>

      {/* Thanh điều khiển video dễ thao tác trên điện thoại và máy tính */}
      <div className="bg-slate-900 text-white px-3 py-2.5 sm:px-4 flex flex-wrap items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={handleTogglePlay}
          aria-label={isPlaying ? 'Tạm dừng video' : 'Phát video'}
          className="min-w-[44px] min-h-[44px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
        </button>

        {/* Thanh tiến độ */}
        <div className="flex-1 min-w-[110px] flex items-center gap-2">
          <span className="text-xs text-sky-200 tabular-nums shrink-0">
            {formatTime(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={duration || 100}
            step={0.1}
            value={hasRealVideo ? currentTime : 0}
            onChange={(e) => handleSeek(Number(e.target.value))}
            disabled={!hasRealVideo}
            aria-label="Tiến độ video"
            className="w-full h-2 accent-amber-400 cursor-pointer disabled:opacity-50"
          />
          <span className="text-xs text-slate-300 tabular-nums shrink-0">
            {hasRealVideo ? formatTime(duration) : videoAsset.fileName}
          </span>
        </div>

        {/* Điều chỉnh âm lượng */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={isMuted ? 'Bật âm lượng video' : 'Tắt tiếng video'}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="w-5 h-5" />
            ) : (
              <Volume2 className="w-5 h-5" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={isMuted ? 0 : volume}
            onChange={(e) => handleVolumeChange(Number(e.target.value))}
            aria-label="Âm lượng video"
            className="hidden sm:block w-16 md:w-20 h-2 accent-sky-400 cursor-pointer"
          />
        </div>

        {/* Toàn màn hình */}
        <button
          type="button"
          onClick={() => void handleToggleFullscreen()}
          aria-label={isFullscreen ? 'Thu nhỏ màn hình' : 'Xem toàn màn hình'}
          className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-100 flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
        </button>
      </div>
    </div>
  );
}
