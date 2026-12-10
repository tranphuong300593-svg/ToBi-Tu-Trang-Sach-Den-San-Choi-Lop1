import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Info, Play, Sparkles, Star } from 'lucide-react';
import { getMediaAsset } from '../config/mediaAssets';
import { SITE_INFO, VOLUME_1_GAMES, VOLUME_2_GAMES } from '../data/games';
import type { AchievementStore } from '../types/game';
import { soundEngine } from '../utils/soundEngine';
import {
  FooterBannerPlaceholder,
  HeaderBannerPlaceholder,
  TobiSpacePoster,
} from './GameArtwork';
import { GameCard } from './GameCard';
import { MediaImage } from './MediaImage';

interface HomePageProps {
  achievements: AchievementStore;
  onOpenGame: (gameId: string) => void;
  onOpenTobiIntro: () => void;
}

export function HomePage({ achievements, onOpenGame, onOpenTobiIntro }: HomePageProps) {
  const introVideoRef = useRef<HTMLVideoElement | null>(null);
  const introVideoAsset = useMemo(() => getMediaAsset('tobi-intro'), []);
  const introPosterAsset = useMemo(() => getMediaAsset('tobi-intro-poster'), []);
  const [hasStartedVideo, setHasStartedVideo] = useState(false);

  const stopIntroVideo = () => {
    const vid = introVideoRef.current;
    if (vid) {
      vid.pause();
    }
  };

  // Tự động dừng video khi người dùng chuyển sang trang khác hoặc vào trò chơi
  useEffect(() => {
    return () => {
      const vid = introVideoRef.current;
      if (vid) {
        vid.pause();
        vid.currentTime = 0;
      }
    };
  }, []);

  const handleOpenGameFromHome = (gameId: string) => {
    stopIntroVideo();
    onOpenGame(gameId);
  };

  const handleCenterPlayClick = () => {
    soundEngine.playClick();
    const vid = introVideoRef.current;
    if (!vid || !introVideoAsset.src) return;
    setHasStartedVideo(true);
    void vid.play().catch(() => {
      setHasStartedVideo(false);
    });
  };

  return (
    <main className="w-full">
      {/* =================================================================
          1. BANNER ĐẦU TRANG (Tỉ lệ 16:9, nguyên vẹn, ưu tiên tải sớm)
         ================================================================= */}
      <section aria-label="Banner đầu trang" className="w-full bg-white border-b border-sky-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
          <div className="rounded-2xl sm:rounded-3xl overflow-hidden border border-sky-100 shadow-sm bg-white">
            <MediaImage
              assetKey="banner-header"
              alt={`${SITE_INFO.title} – ${SITE_INFO.school} – ${SITE_INFO.teacher} và TOBI`}
              aspectRatio="16:9"
              priority
              fallback={<HeaderBannerPlaceholder />}
            />
          </div>
        </div>
      </section>

      {/* =================================================================
          2. VIDEO GIỚI THIỆU NHÂN VẬT TOBI (Tỉ lệ ngang chuẩn 16:9, căn giữa)
         ================================================================= */}
      <section
        id="gioi-thieu-tobi"
        aria-label="Video giới thiệu nhân vật TOBI"
        className="w-full bg-gradient-to-b from-[#F4FAFE] via-[#EEF7FE] to-[#F8FCFF] py-8 sm:py-11 scroll-mt-20"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-col items-center">
          {/* Tiêu đề & dòng giới thiệu căn giữa phía trên video */}
          <div className="text-center max-w-2xl mx-auto space-y-1.5">
            <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-black tracking-tight text-sky-950 leading-tight">
              CÙNG TOBI KHÁM PHÁ THẾ GIỚI TOÁN HỌC
            </h2>
            <p className="text-sm sm:text-base font-semibold text-sky-700 leading-relaxed">
              Các bạn nhỏ hãy cùng TOBI bắt đầu hành trình khám phá nhé!
            </p>
          </div>

          {/* Khung video vũ trụ dễ thương, viền xanh dương pastel, tối đa 800px, luôn giữ 16:9 */}
          <div className="relative mt-5 sm:mt-6 w-full max-w-[800px] mx-auto">
            {/* Ngôi sao nhỏ trang trí bên ngoài khung (không che khuất video) */}
            <Star
              aria-hidden="true"
              className="hidden sm:block w-5 h-5 text-amber-400 fill-amber-300 absolute -top-3 -left-3 pointer-events-none drop-shadow-xs"
            />
            <Sparkles
              aria-hidden="true"
              className="hidden sm:block w-5 h-5 text-sky-400 absolute -top-3 -right-3 pointer-events-none"
            />
            <Star
              aria-hidden="true"
              className="hidden sm:block w-4 h-4 text-sky-400 fill-sky-200 absolute -bottom-2.5 -right-2.5 pointer-events-none"
            />
            <Sparkles
              aria-hidden="true"
              className="hidden sm:block w-4 h-4 text-amber-400 absolute -bottom-2.5 -left-2.5 pointer-events-none"
            />

            <div className="rounded-2xl sm:rounded-3xl p-2 sm:p-2.5 bg-gradient-to-br from-[#BAE6FD] via-[#E0F2FE] to-[#A5F3FC] border-2 border-sky-200 shadow-lg shadow-sky-200/60">
              <div className="relative w-full aspect-video rounded-xl sm:rounded-2xl overflow-hidden bg-[#082F49]">
                {introVideoAsset.src ? (
                  <>
                    <video
                      ref={introVideoRef}
                      src={introVideoAsset.src}
                      poster={introPosterAsset.src ?? undefined}
                      controls
                      playsInline
                      preload="metadata"
                      onPlay={() => setHasStartedVideo(true)}
                      onEnded={() => setHasStartedVideo(false)}
                      aria-label="Video giới thiệu nhân vật TOBI – Cùng TOBI khám phá thế giới Toán học"
                      className="w-full h-full object-contain block bg-[#082F49]"
                    />

                    {/* Nút phát video rõ ràng ở chính giữa trước khi phát */}
                    {!hasStartedVideo && (
                      <button
                        type="button"
                        onClick={handleCenterPlayClick}
                        aria-label="Phát video giới thiệu TOBI"
                        className="absolute inset-0 flex items-center justify-center bg-slate-950/25 hover:bg-slate-950/35 transition-colors cursor-pointer group"
                      >
                        <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-amber-400 group-hover:bg-amber-300 text-slate-950 ring-4 ring-white/85 shadow-xl flex items-center justify-center transition-transform duration-150 group-hover:scale-105 active:scale-95">
                          <Play className="w-8 h-8 sm:w-9 sm:h-9 fill-current ml-1" />
                        </span>
                      </button>
                    )}
                  </>
                ) : (
                  <div className="relative w-full h-full">
                    <TobiSpacePoster />
                    <div className="absolute inset-0 bg-slate-950/35 flex flex-col items-center justify-center p-4 text-center">
                      <span className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-amber-400/95 text-slate-950 ring-4 ring-white/80 shadow-lg flex items-center justify-center">
                        <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current ml-1" />
                      </span>
                      <p className="mt-3 px-4 py-1.5 rounded-xl bg-slate-950/70 text-white font-display font-bold text-xs sm:text-sm">
                        Khung video 16:9 đã sẵn sàng — vui lòng đính kèm tệp video .mp4 giới thiệu TOBI
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          3 & 4. KHO TRÒ CHƠI TOÁN 1 – TẬP MỘT & TOÁN 1 – TẬP HAI
         ================================================================= */}
      <section
        id="kho-tro-choi"
        className="w-full bg-white border-t border-sky-100 py-10 sm:py-14"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          {/* TOÁN 1 – TẬP MỘT */}
          <div id="toan-1-tap-1" className="scroll-mt-20">
            <h2 className="sr-only">Toán 1 – Tập một</h2>
            <div className="rounded-2xl overflow-hidden border border-sky-200/80 shadow-sm bg-white">
              <MediaImage
                assetKey="banner-toan-tap-1"
                alt="Toán 1 – Tập một: 06 trò chơi học tập"
                aspectRatio="auto"
                fallback={
                  <div className="p-6 text-center font-display text-2xl font-black text-sky-900">
                    TOÁN 1 – TẬP MỘT
                  </div>
                }
              />
            </div>

            <div className="mt-6 grid grid-cols-1 min-[390px]:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {VOLUME_1_GAMES.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  progress={achievements.games[game.id]}
                  onOpenGame={handleOpenGameFromHome}
                />
              ))}
            </div>
          </div>

          {/* TOÁN 1 – TẬP HAI */}
          <div id="toan-1-tap-2" className="mt-12 sm:mt-16 scroll-mt-20">
            <h2 className="sr-only">Toán 1 – Tập hai</h2>
            <div className="rounded-2xl overflow-hidden border border-teal-200/80 shadow-sm bg-white">
              <MediaImage
                assetKey="banner-toan-tap-2"
                alt="Toán 1 – Tập hai: 06 trò chơi học tập"
                aspectRatio="auto"
                fallback={
                  <div className="p-6 text-center font-display text-2xl font-black text-teal-900">
                    TOÁN 1 – TẬP HAI
                  </div>
                }
              />
            </div>

            <div className="mt-6 grid grid-cols-1 min-[390px]:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {VOLUME_2_GAMES.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  progress={achievements.games[game.id]}
                  onOpenGame={handleOpenGameFromHome}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          5 & 6. BANNER CHÂN TRANG (Tỉ lệ 16:9) & THÔNG TIN BẢN QUYỀN
         ================================================================= */}
      <footer className="w-full bg-[#F0F8FE] border-t border-sky-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-10">
          <div className="rounded-2xl sm:rounded-3xl overflow-hidden border border-sky-100 shadow-sm bg-white">
            <MediaImage
              assetKey="banner-footer"
              alt={`Banner chân trang: ${SITE_INFO.teacher} và TOBI – ${SITE_INFO.footerWish}`}
              aspectRatio="16:9"
              fallback={<FooterBannerPlaceholder />}
            />
          </div>

          <div className="mt-8 pt-6 border-t border-sky-200/80 text-center space-y-2.5 px-2">
            <div className="flex items-center justify-center gap-2 text-sky-900">
              <Star aria-hidden="true" className="w-4 h-4 text-amber-400 fill-amber-300 shrink-0" />
              <p className="font-display text-base sm:text-lg font-black tracking-tight text-sky-900">
                {SITE_INFO.title}
              </p>
              <Star aria-hidden="true" className="w-4 h-4 text-amber-400 fill-amber-300 shrink-0" />
            </div>

            <p className="max-w-3xl mx-auto text-[13px] sm:text-sm md:text-[15px] leading-relaxed font-medium text-sky-900/85 break-words">
              <BookOpen
                aria-hidden="true"
                className="inline-block w-4 h-4 mr-1.5 -mt-0.5 text-sky-600 align-middle shrink-0"
              />
              Website được thiết kế bởi cô giáo{' '}
              <span className="font-bold text-sky-950">Trần Thị Phượng</span> – Đơn vị:{' '}
              <span className="font-semibold text-sky-950">
                Trường Tiểu học Trần Đại Nghĩa, 145 Văn Tiến Dũng, phường Hòa Xuân, TP Đà Nẵng.
              </span>
            </p>

            <div className="pt-2 flex items-center justify-center">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenTobiIntro();
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-900 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <Info className="w-4 h-4 text-sky-600 shrink-0" />
                <span>GIỚI THIỆU NHÂN VẬT TOBI</span>
                <ArrowRight className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
