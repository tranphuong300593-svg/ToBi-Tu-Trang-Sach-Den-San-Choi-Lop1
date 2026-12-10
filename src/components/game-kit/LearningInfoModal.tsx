import { useEffect, useState } from 'react';
import {
  BookOpen,
  GraduationCap,
  Info,
  Lightbulb,
  Puzzle,
  Star,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import { getMediaAsset } from '../../config/mediaAssets';
import {
  GENERAL_PLAY_COMPETENCY_NOTE,
  getLearningInfoForGame,
} from '../../data/learningInfo';
import type { GameDefinition } from '../../types/game';
import { TobiVectorSvg } from '../TobiMascot';

export interface LearningInfoButtonProps {
  onClick: () => void;
  className?: string;
}

/**
 * Nút "ⓘ THÔNG TIN HỌC TẬP" nhỏ gọn, màu xanh dương nhẹ, bo góc mềm mại
 * đặt trên màn hình video hướng dẫn (phía trên bên phải khu vực hướng dẫn).
 */
export function LearningInfoButton({ onClick, className = '' }: LearningInfoButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Mở thông tin học tập của trò chơi"
      title="Xem thông tin học tập dành cho giáo viên và phụ huynh"
      className={`min-h-[40px] px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 active:scale-[0.98] border border-sky-200 text-sky-900 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 ${className}`}
    >
      <Info className="w-4 h-4 text-sky-600 shrink-0" />
      <span>THÔNG TIN HỌC TẬP</span>
    </button>
  );
}

export interface LearningInfoModalProps {
  game: GameDefinition;
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Cửa sổ THÔNG TIN HỌC TẬP dùng chung cho toàn bộ 12 trò chơi Toán 1.
 * - Hiển thị ảnh đại diện hiện có, tên trò chơi, tập sách và 6 mục thông tin chuẩn SGK.
 * - Tự động cuộn dọc bên trong cửa sổ nếu nội dung vượt quá chiều cao màn hình,
 *   không làm phát sinh thanh cuộn bên ngoài màn hình hướng dẫn.
 */
export function LearningInfoModal({ game, isOpen, onClose }: LearningInfoModalProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [game.id]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const info = getLearningInfoForGame(game.id);
  if (!info) return null;

  const thumbAsset = getMediaAsset(game.thumbnailKey);
  const showThumb = Boolean(thumbAsset.src) && !imgFailed;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Thông tin học tập trò chơi ${info.title}`}
      onClick={onClose}
      className="fixed inset-0 z-[85] bg-slate-950/50 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-5 select-text"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl max-h-[90dvh] rounded-3xl bg-white border-2 ${info.theme.headerBorderClass} shadow-2xl flex flex-col overflow-hidden`}
      >
        {/* Phần đầu: Ảnh đại diện hiện có + Tên trò chơi + Tập sách + Biểu tượng học tập */}
        <header
          className={`shrink-0 bg-gradient-to-br ${info.theme.headerBgClass} border-b ${info.theme.headerBorderClass} px-4 py-3.5 sm:px-6 sm:py-4 flex items-center gap-3.5 sm:gap-4`}
        >
          <div className="w-16 h-12 sm:w-20 sm:h-14 rounded-2xl border border-white/90 bg-white shadow-sm overflow-hidden shrink-0 flex items-center justify-center">
            {showThumb && thumbAsset.src ? (
              <img
                src={thumbAsset.src}
                alt={`Ảnh minh họa trò chơi ${info.title}`}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-sky-500 to-teal-500 flex items-center justify-center p-1.5">
                <TobiVectorSvg mood="welcome" />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-600">
              <GraduationCap className={`w-4 h-4 shrink-0 ${info.theme.accentTextClass}`} />
              <span>{info.volumeLabel}</span>
              <span aria-hidden="true">·</span>
              <span className={info.theme.accentTextClass}>Thông tin học tập</span>
            </div>
            <h2 className="mt-0.5 font-display text-lg sm:text-2xl font-black text-slate-900 leading-tight truncate">
              {info.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ thông tin học tập"
            className="w-9 h-9 rounded-xl bg-white/90 hover:bg-white border border-slate-200 text-slate-600 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Phần nội dung cuộn dọc mượt mà bên trong cửa sổ */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 space-y-4 text-slate-800 text-sm sm:text-[15px] leading-relaxed">
          {/* A. Nguồn học liệu */}
          <section className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className={`w-7 h-7 rounded-lg ${info.theme.sectionIconBgClass} flex items-center justify-center shrink-0`}>
                <BookOpen className="w-4 h-4" />
              </span>
              <h3 className="font-display font-black text-base text-slate-900">
                A. Nguồn học liệu
              </h3>
            </div>
            <p className="pl-9 text-slate-700 font-medium">{info.sourceTextbook}</p>
          </section>

          <hr className="border-slate-100" />

          {/* B. Kiến thức trọng tâm */}
          <section className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className={`w-7 h-7 rounded-lg ${info.theme.sectionIconBgClass} flex items-center justify-center shrink-0`}>
                <Lightbulb className="w-4 h-4" />
              </span>
              <h3 className="font-display font-black text-base text-slate-900">
                B. Kiến thức trọng tâm
              </h3>
            </div>
            <p className="pl-9 text-slate-700 font-medium">{info.keyKnowledge}</p>
          </section>

          <hr className="border-slate-100" />

          {/* C. Mục tiêu học tập */}
          <section className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className={`w-7 h-7 rounded-lg ${info.theme.sectionIconBgClass} flex items-center justify-center shrink-0`}>
                <Target className="w-4 h-4" />
              </span>
              <h3 className="font-display font-black text-base text-slate-900">
                C. Mục tiêu học tập
              </h3>
            </div>
            <ul className="pl-9 space-y-1 text-slate-700 list-disc list-inside">
              {info.learningObjectives.map((obj) => (
                <li key={obj}>{obj}</li>
              ))}
            </ul>
          </section>

          <hr className="border-slate-100" />

          {/* D & E: Mức độ cơ bản & nâng cao */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <section className="rounded-2xl bg-sky-50/75 border border-sky-200/80 p-3.5 space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                  <Star className="w-4 h-4 fill-sky-500 text-sky-600" />
                </span>
                <h3 className="font-display font-black text-sm sm:text-base text-sky-950">
                  D. Mức độ cơ bản – Bé làm quen
                </h3>
              </div>
              <p className="text-slate-700 text-sm leading-relaxed">{info.basicTask}</p>
            </section>

            <section className="rounded-2xl bg-amber-50/80 border border-amber-200/80 p-3.5 space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <Trophy className="w-4 h-4 fill-amber-400 text-amber-600" />
                </span>
                <h3 className="font-display font-black text-sm sm:text-base text-amber-950">
                  E. Mức độ nâng cao – Bé chinh phục
                </h3>
              </div>
              <p className="text-slate-700 text-sm leading-relaxed">{info.advancedTask}</p>
            </section>
          </div>

          <hr className="border-slate-100" />

          {/* F. Năng lực hướng tới */}
          <section className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className={`w-7 h-7 rounded-lg ${info.theme.sectionIconBgClass} flex items-center justify-center shrink-0`}>
                <Puzzle className="w-4 h-4" />
              </span>
              <h3 className="font-display font-black text-base text-slate-900">
                F. Năng lực hướng tới
              </h3>
            </div>
            <ul className="pl-9 space-y-1 text-slate-700 list-disc list-inside">
              {info.competencies.map((comp) => (
                <li key={comp}>{comp}</li>
              ))}
            </ul>
          </section>

          {/* Chú thích năng lực chung theo hai hình thức chơi */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200/90 px-4 py-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
            {GENERAL_PLAY_COMPETENCY_NOTE}
          </div>
        </div>

        {/* Chân cửa sổ: Nút ĐÓNG */}
        <footer className="shrink-0 border-t border-slate-100 bg-slate-50/70 px-4 py-3 sm:px-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className={`min-h-[44px] px-6 py-2 rounded-xl font-display font-black text-sm shadow-xs transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap ${info.theme.buttonPrimaryClass}`}
          >
            ĐÓNG
          </button>
        </footer>
      </div>
    </div>
  );
}
