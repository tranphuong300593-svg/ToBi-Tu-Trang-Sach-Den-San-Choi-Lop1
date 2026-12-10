import { useCallback, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  HeartHandshake,
  Trophy,
} from 'lucide-react';
import { SITE_INFO } from '../data/games';
import type { AchievementStore } from '../types/game';
import { soundEngine } from '../utils/soundEngine';
import { MediaImage } from './MediaImage';
import { TobiMascot } from './TobiMascot';
import { ParentsGuideView } from './parents/ParentsGuideView';
import { ParentsProgressView } from './parents/ParentsProgressView';
import {
  ParentGuideIllustration,
  ParentProgressIllustration,
  TeacherPhuongPortrait,
} from './parents/ParentsVisuals';

export type ParentsSubView = 'overview' | 'guide' | 'progress';

interface ParentsCornerPageProps {
  achievements: AchievementStore;
  onBackHome: () => void;
  onViewAchievements: () => void;
  onExploreGames: () => void;
  onOpenGame: (gameId: string) => void;
}

const THANK_YOU_BANNER_SRC = '/assets/aistudio/image_37a84649.webp';

export function ParentsCornerPage({
  achievements,
  onBackHome,
  onViewAchievements,
  onExploreGames,
  onOpenGame,
}: ParentsCornerPageProps) {
  const [subView, setSubView] = useState<ParentsSubView>('overview');

  const switchSubView = useCallback((next: ParentsSubView) => {
    setSubView(next);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  if (subView === 'guide') {
    return (
      <ParentsGuideView
        onBackToParentsOverview={() => switchSubView('overview')}
        onOpenGame={onOpenGame}
      />
    );
  }

  if (subView === 'progress') {
    return (
      <ParentsProgressView
        achievements={achievements}
        onBackToParentsOverview={() => switchSubView('overview')}
        onOpenGame={onOpenGame}
        onViewAchievements={onViewAchievements}
      />
    );
  }

  return (
    <main className="w-full bg-gradient-to-b from-[#EFF8FF] via-[#FFFDF7] to-[#F4FAFE] pb-14">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 space-y-7 sm:space-y-9">
        {/* Thanh quay về trang chủ gọn gàng phía trên banner */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onBackHome();
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-900 text-sm font-bold inline-flex items-center gap-2 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
          >
            <ChevronLeft className="w-4 h-4 shrink-0" />
            <span>Quay về trang chủ</span>
          </button>

          <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-sky-800">
            <HeartHandshake className="w-4 h-4 text-sky-600 shrink-0" />
            <span>{SITE_INFO.school}</span>
          </span>
        </div>

        {/* Giữ nguyên Banner GÓC PHỤ HUYNH (bo góc mềm mại, không chèn chữ đè) */}
        <section aria-label="Banner Góc phụ huynh – Đồng hành cùng con">
          <div className="rounded-2xl sm:rounded-3xl overflow-hidden border border-sky-200/80 shadow-sm bg-white">
            <MediaImage
              key="banner-phu-huynh"
              assetKey="banner-phu-huynh"
              alt="Góc phụ huynh – Đồng hành cùng con"
              aspectRatio="auto"
              priority
              fallback={
                <div className="p-8 text-center font-display text-3xl font-black text-sky-900">
                  Góc phụ huynh – Đồng hành cùng con
                </div>
              }
            />
          </div>
        </section>

        {/* Tiêu đề & phụ đề mở đầu trang Góc phụ huynh */}
        <header className="text-center max-w-3xl mx-auto space-y-2 px-2">
          <h1 className="font-display text-2xl sm:text-3xl md:text-[34px] font-black tracking-tight text-sky-950 leading-tight">
            ĐỒNG HÀNH CÙNG CON – HỌC TOÁN MỖI NGÀY
          </h1>
          <p className="font-display text-base sm:text-lg font-extrabold text-amber-700">
            “Mỗi ngày một chút – Mỗi ngày một tiến bộ!”
          </p>
        </header>

        {/* =================================================================
            1. LỜI NGỎ GỬI PHỤ HUYNH (CÔ GIÁO TRẦN THỊ PHƯỢNG & TOBI)
           ================================================================= */}
        <section
          aria-labelledby="parents-letter-heading"
          className="rounded-3xl bg-gradient-to-br from-[#FFFDF7] via-white to-[#F0F8FF] border-2 border-amber-200/90 p-5 sm:p-8 shadow-sm"
        >
          <div className="flex flex-col lg:flex-row items-center lg:items-start gap-6 sm:gap-8">
            {/* Hình ảnh cô giáo Trần Thị Phượng mặc áo dài hồng & robot TOBI có sẵn trên website */}
            <div className="flex flex-col items-center gap-3 shrink-0">
              <div className="flex items-end justify-center gap-3">
                <TeacherPhuongPortrait className="w-32 h-36 sm:w-36 sm:h-40" />
                <div className="pb-1">
                  <TobiMascot mood="welcome" size="sm" floating />
                </div>
              </div>
              <div className="text-center">
                <p className="font-display text-sm font-black text-sky-950">
                  Cô giáo Trần Thị Phượng
                </p>
                <p className="text-xs font-semibold text-slate-600">{SITE_INFO.school}</p>
              </div>
            </div>

            {/* Nội dung Lời ngỏ gửi phụ huynh */}
            <div className="flex-1 space-y-3.5 text-slate-700">
              <h2
                id="parents-letter-heading"
                className="font-display text-xl sm:text-2xl font-black text-sky-950 text-center lg:text-left"
              >
                Lời ngỏ gửi phụ huynh
              </h2>

              <div className="space-y-3 text-sm sm:text-base leading-relaxed">
                <p className="font-bold text-slate-900">Kính gửi quý phụ huynh,</p>
                <p>
                  Với mong muốn giúp các em học sinh lớp 1 tiếp cận môn Toán một cách nhẹ nhàng, tự
                  nhiên và đầy hứng thú, cô giáo <strong className="text-sky-950">Trần Thị Phượng</strong>{' '}
                  – <strong className="text-sky-950">Trường Tiểu học Trần Đại Nghĩa</strong> đã
                  thiết kế website{' '}
                  <strong className="text-sky-900">“TOBI – TỪ TRANG SÁCH ĐẾN SÂN CHƠI”</strong>.
                </p>
                <p>
                  Thay vì học Toán theo cách khô khan hay áp lực, website biến những trò chơi quen
                  thuộc trong sách giáo khoa Toán 1 thành những hành trình khám phá sinh động cùng
                  người bạn đồng hành TOBI.
                </p>
                <p>
                  Sự quan tâm, lắng nghe và động viên mỗi ngày của cha mẹ chính là nguồn động lực
                  lớn nhất giúp các con tự tin, chủ động và yêu thích môn Toán ngay từ những bước
                  đầu tiên.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            2. HAI KHUNG CHỨC NĂNG CHÍNH (SONG SONG, KÍCH THƯỚC BẰNG NHAU)
           ================================================================= */}
        <section aria-label="Hai mục chính của Góc phụ huynh">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 items-stretch">
            {/* Thẻ 1: HƯỚNG DẪN ĐỒNG HÀNH */}
            <article className="rounded-3xl bg-gradient-to-b from-[#EFF8FF] to-white border-2 border-sky-200 p-6 sm:p-7 shadow-sm flex flex-col justify-between gap-6">
              <div className="flex flex-col items-center text-center space-y-3.5">
                <ParentGuideIllustration className="w-36 h-28" />
                <h2 className="font-display text-xl sm:text-2xl font-black text-sky-950">
                  HƯỚNG DẪN ĐỒNG HÀNH
                </h2>
                <p className="text-sm sm:text-base font-medium text-slate-700 leading-relaxed max-w-sm">
                  Cùng con học Toán đúng cách, vui vẻ và hiệu quả.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  switchSubView('guide');
                }}
                className="w-full min-h-[48px] px-6 py-3 rounded-2xl bg-sky-600 hover:bg-sky-700 active:scale-[0.99] text-white font-display font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer whitespace-nowrap"
              >
                <span>XEM HƯỚNG DẪN</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </article>

            {/* Thẻ 2: THEO DÕI THÀNH TÍCH */}
            <article className="rounded-3xl bg-gradient-to-b from-[#FFFBEB] to-white border-2 border-amber-200 p-6 sm:p-7 shadow-sm flex flex-col justify-between gap-6">
              <div className="flex flex-col items-center text-center space-y-3.5">
                <ParentProgressIllustration className="w-36 h-28" />
                <h2 className="font-display text-xl sm:text-2xl font-black text-amber-950">
                  THEO DÕI THÀNH TÍCH
                </h2>
                <p className="text-sm sm:text-base font-medium text-slate-700 leading-relaxed max-w-sm">
                  Cùng nhìn lại những bước tiến của con mỗi ngày.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  switchSubView('progress');
                }}
                className="w-full min-h-[48px] px-6 py-3 rounded-2xl bg-amber-400 hover:bg-amber-500 active:scale-[0.99] text-slate-950 font-display font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer whitespace-nowrap"
              >
                <span>XEM THÀNH TÍCH</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </article>
          </div>
        </section>

        {/* =================================================================
            3. BANNER CẢM ƠN CUỐI TRANG & 2 NÚT HÀNH ĐỘNG ĐẶT BÊN DƯỚI
           ================================================================= */}
        <section aria-label="Lời cảm ơn quý phụ huynh và điều hướng hành động" className="space-y-5">
          <div className="rounded-2xl sm:rounded-3xl overflow-hidden border border-sky-200/80 shadow-sm bg-white">
            <img
              src={THANK_YOU_BANNER_SRC}
              alt="Lời cảm ơn quý phụ huynh đã luôn đồng hành cùng các con từ cô giáo Trần Thị Phượng – Trường Tiểu học Trần Đại Nghĩa và nhân vật TOBI"
              className="w-full h-auto block"
              loading="lazy"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onExploreGames();
              }}
              className="min-h-[54px] px-6 py-3.5 rounded-2xl bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 active:scale-[0.99] text-white font-display font-black text-base sm:text-lg inline-flex items-center justify-center gap-2.5 shadow-sm transition-all cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-5 h-5 shrink-0" />
              <span>CÙNG CON KHÁM PHÁ</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                switchSubView('progress');
              }}
              className="min-h-[54px] px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-500 hover:to-orange-500 active:scale-[0.99] text-slate-950 font-display font-black text-base sm:text-lg inline-flex items-center justify-center gap-2.5 shadow-sm transition-all cursor-pointer whitespace-nowrap"
            >
              <Trophy className="w-5 h-5 text-amber-900 shrink-0" />
              <span>XEM THÀNH TÍCH CỦA CON</span>
            </button>
          </div>
        </section>

        <footer className="pt-2 text-center text-xs sm:text-sm text-slate-500">
          <p className="font-semibold text-slate-700">{SITE_INFO.title}</p>
          <p className="mt-0.5">
            {SITE_INFO.school} · Thiết kế và phát triển nội dung: Cô giáo Trần Thị Phượng
          </p>
        </footer>
      </div>
    </main>
  );
}
