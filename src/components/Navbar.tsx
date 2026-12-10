import { useState } from 'react';
import { Menu, Volume2, VolumeX, X } from 'lucide-react';
import { SITE_INFO } from '../data/games';
import { TobiMascot } from './TobiMascot';
import { soundEngine } from '../utils/soundEngine';

export type NavTarget =
  | 'home'
  | 'tap-1'
  | 'tap-2'
  | 'thanh-tich'
  | 'goc-phu-huynh';

interface NavbarProps {
  activeTarget: NavTarget | 'game';
  soundEnabled: boolean;
  onToggleSound: () => void;
  onNavigate: (target: NavTarget) => void;
}

const NAV_ITEMS: Array<{ id: NavTarget; label: string }> = [
  { id: 'home', label: 'Trang chủ' },
  { id: 'tap-1', label: 'Toán 1 – Tập một' },
  { id: 'tap-2', label: 'Toán 1 – Tập hai' },
  { id: 'thanh-tich', label: 'Thành tích của bé' },
  { id: 'goc-phu-huynh', label: 'Góc phụ huynh' },
];

export function Navbar({
  activeTarget,
  soundEnabled,
  onToggleSound,
  onNavigate,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (target: NavTarget) => {
    soundEngine.playClick();
    setMobileOpen(false);
    onNavigate(target);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-sky-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Logo TOBI */}
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="flex items-center gap-2 shrink-0 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-600 rounded-xl"
          aria-label={SITE_INFO.title}
        >
          <TobiMascot size="xs" />
          <span className="font-display text-xl sm:text-2xl font-black tracking-tight text-sky-700">
            {SITE_INFO.shortBrand}
          </span>
        </button>

        {/* 6 mục điều hướng 1 dòng trên máy tính */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden lg:flex items-center gap-4 xl:gap-6 text-[13px] xl:text-sm font-semibold text-slate-600"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTarget === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLinkClick(item.id)}
                className={`relative py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-sky-700 font-bold'
                    : 'text-slate-600 hover:text-sky-700'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-sky-600"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Nút âm thanh trên máy tính & nút menu thu gọn trên điện thoại */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Tắt âm thanh hiệu ứng' : 'Bật âm thanh hiệu ứng'}
            className="hidden lg:inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100 text-sky-800 text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            {soundEnabled ? (
              <>
                <Volume2 className="w-4 h-4 text-sky-600" />
                <span>Âm thanh</span>
              </>
            ) : (
              <>
                <VolumeX className="w-4 h-4 text-slate-500" />
                <span>Đã tắt</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setMobileOpen((prev) => !prev);
            }}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Đóng danh mục điều hướng' : 'Mở danh mục điều hướng'}
            className="lg:hidden min-w-[44px] min-h-[44px] rounded-xl border border-sky-200 bg-sky-50 text-sky-800 flex items-center justify-center transition-colors hover:bg-sky-100 cursor-pointer"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Menu thu gọn trên điện thoại & máy tính bảng */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-sky-100 bg-white shadow-lg">
          <nav
            aria-label="Điều hướng điện thoại"
            className="max-w-6xl mx-auto px-4 py-3 flex flex-col gap-1.5"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTarget === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLinkClick(item.id)}
                  className={`w-full min-h-[48px] px-4 rounded-xl text-left text-base font-bold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-sky-600 text-white shadow-2xs'
                      : 'text-slate-700 hover:bg-sky-50 hover:text-sky-800'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <div className="pt-2 mt-1 border-t border-slate-100">
              <button
                type="button"
                onClick={onToggleSound}
                className="w-full min-h-[48px] px-4 rounded-xl bg-sky-50 text-sky-900 font-bold text-sm flex items-center justify-between cursor-pointer"
              >
                <span>Âm thanh tương tác</span>
                <span className="inline-flex items-center gap-1.5 text-sky-700">
                  {soundEnabled ? (
                    <>
                      <Volume2 className="w-4 h-4" /> Đang bật
                    </>
                  ) : (
                    <>
                      <VolumeX className="w-4 h-4" /> Đang tắt
                    </>
                  )}
                </span>
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
