import type { ReactNode } from 'react';
import { RotateCw, Smartphone, Sparkles } from 'lucide-react';

export type ClassroomSide = 'left' | 'right';
export type ClassroomPlayMode = 'vs_tobi' | 'two_teams';

export const CLASSROOM_SIDE_THEME = {
  left: {
    hex: '#EA580C',
    hexLight: '#FB923C',
    activeCard:
      'bg-gradient-to-b from-orange-50 via-white to-amber-50/70 border-orange-500 ring-4 ring-orange-200/90 shadow-md',
    inactiveCard: 'bg-white/90 border-orange-200/80 opacity-80 shadow-2xs',
    badgeActive: 'bg-orange-600 text-white shadow-xs',
    badgeInactive: 'bg-slate-100 text-slate-500',
    headerBanner: 'bg-orange-100 border-orange-400 text-orange-950',
    nameText: 'text-orange-950',
    statText: 'text-orange-700',
    progressBg: 'bg-orange-100',
    progressFill: 'bg-gradient-to-r from-amber-500 to-orange-600',
    counterBox: 'bg-orange-100/90 border-orange-300 text-orange-950',
    rollButton:
      'bg-gradient-to-b from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white shadow-orange-500/30 ring-2 ring-orange-200',
  },
  right: {
    hex: '#0284C7',
    hexLight: '#38BDF8',
    activeCard:
      'bg-gradient-to-b from-sky-50 via-white to-blue-50/75 border-sky-500 ring-4 ring-sky-200/90 shadow-md',
    inactiveCard: 'bg-white/90 border-sky-200/80 opacity-80 shadow-2xs',
    badgeActive: 'bg-sky-600 text-white shadow-xs',
    badgeInactive: 'bg-slate-100 text-slate-500',
    headerBanner: 'bg-sky-100 border-sky-400 text-sky-950',
    nameText: 'text-sky-950',
    statText: 'text-sky-700',
    progressBg: 'bg-sky-100',
    progressFill: 'bg-gradient-to-r from-sky-400 to-blue-600',
    counterBox: 'bg-sky-100/90 border-sky-300 text-sky-950',
    rollButton:
      'bg-gradient-to-b from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white shadow-sky-600/30 ring-2 ring-sky-200',
  },
} as const;

export function getPlayerCardFrameClasses(
  side: ClassroomSide,
  isActive: boolean,
  finished = false
): string {
  if (finished) {
    return side === 'left'
      ? 'bg-white/95 border-orange-300 shadow-xs'
      : 'bg-white/95 border-sky-300 shadow-xs';
  }
  const palette = CLASSROOM_SIDE_THEME[side];
  return isActive ? palette.activeCard : palette.inactiveCard;
}

export function getTurnAnnouncementLabel({
  side,
  mode,
  leftName,
  rightName,
  finished = false,
}: {
  side: ClassroomSide;
  mode: ClassroomPlayMode;
  leftName?: string;
  rightName?: string;
  finished?: boolean;
}): string {
  if (finished) return 'Kết thúc ván chơi';
  if (side === 'left') {
    if (mode === 'vs_tobi') return 'ĐẾN LƯỢT BẠN!';
    const trimmed = leftName?.trim();
    if (!trimmed || trimmed === 'Đội Gà Con') return 'ĐẾN LƯỢT ĐỘI GÀ CON!';
    return `ĐẾN LƯỢT ${trimmed.toUpperCase()}!`;
  }
  if (mode === 'vs_tobi') return 'ĐẾN LƯỢT TOBI!';
  const trimmed = rightName?.trim();
  if (!trimmed || trimmed === 'Đội Thỏ Trắng') return 'ĐẾN LƯỢT ĐỘI THỎ TRẮNG!';
  return `ĐẾN LƯỢT ${trimmed.toUpperCase()}!`;
}

export function getCardTurnBadgeLabel({
  side,
  mode,
  isActive,
  finished = false,
  isThinking = false,
  customName,
}: {
  side: ClassroomSide;
  mode: ClassroomPlayMode;
  isActive: boolean;
  finished?: boolean;
  isThinking?: boolean;
  customName?: string;
}): string {
  if (finished) return 'Hoàn thành';
  if (isThinking) return 'TOBI đang suy nghĩ...';
  if (!isActive) return 'Chờ lượt';
  return getTurnAnnouncementLabel({
    side,
    mode,
    leftName: side === 'left' ? customName : undefined,
    rightName: side === 'right' ? customName : undefined,
    finished: false,
  });
}

export function StageTurnBanner({
  side,
  mode,
  leftName,
  rightName,
  finished = false,
  icon,
  className = '',
}: {
  side: ClassroomSide;
  mode: ClassroomPlayMode;
  leftName?: string;
  rightName?: string;
  finished?: boolean;
  icon?: ReactNode;
  className?: string;
}) {
  const label = getTurnAnnouncementLabel({ side, mode, leftName, rightName, finished });
  const toneClass = finished
    ? 'bg-amber-100 border-amber-400 text-amber-950'
    : CLASSROOM_SIDE_THEME[side].headerBanner;

  return (
    <div
      className={`px-3 lg:px-4 py-1 rounded-xl border-2 font-display font-black text-xs sm:text-sm lg:text-base whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors ${toneClass} ${className}`}
    >
      {icon ?? <Sparkles className="w-3.5 h-3.5 lg:w-4 lg:h-4 shrink-0" />}
      <span>{label}</span>
    </div>
  );
}

export function PlayerTurnBadge({
  side,
  mode,
  isActive,
  finished = false,
  isThinking = false,
  customName,
  className = '',
}: {
  side: ClassroomSide;
  mode: ClassroomPlayMode;
  isActive: boolean;
  finished?: boolean;
  isThinking?: boolean;
  customName?: string;
  className?: string;
}) {
  const label = getCardTurnBadgeLabel({
    side,
    mode,
    isActive,
    finished,
    isThinking,
    customName,
  });
  const palette = CLASSROOM_SIDE_THEME[side];

  return (
    <span
      className={`inline-flex items-center justify-center px-2 py-0.5 rounded-lg font-display font-black text-[10px] sm:text-[11px] lg:text-xs leading-tight whitespace-nowrap transition-colors ${
        isActive && !finished ? palette.badgeActive : palette.badgeInactive
      } ${className}`}
    >
      {label}
    </span>
  );
}

export function ClassroomPortraitBanner({
  message = 'Xoay ngang màn hình để xem bàn chơi thật to và rõ nhé!',
  className = '',
}: {
  message?: string;
  className?: string;
}) {
  return (
    <div
      className={`shrink-0 rounded-xl bg-amber-100/95 border border-amber-300 px-3 py-1.5 flex items-center justify-center gap-2 text-amber-950 text-xs font-bold ${className}`}
    >
      <Smartphone className="w-4 h-4 shrink-0" />
      <RotateCw className="w-3.5 h-3.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
