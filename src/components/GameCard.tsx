import { ArrowRight, Star } from 'lucide-react';
import type { GameDefinition, GameProgressRecord } from '../types/game';
import { GameCardArtwork } from './GameArtwork';
import { MediaImage } from './MediaImage';
import { soundEngine } from '../utils/soundEngine';

interface GameCardProps {
  game: GameDefinition;
  progress?: GameProgressRecord;
  onOpenGame: (gameId: string) => void;
}

export function GameCard({ game, progress, onOpenGame }: GameCardProps) {
  const totalStars = (progress?.basic.bestStars ?? 0) + (progress?.advanced.bestStars ?? 0);
  const completedCount =
    (progress?.basic.completed ? 1 : 0) + (progress?.advanced.completed ? 1 : 0);

  const handleOpen = () => {
    soundEngine.playClick();
    onOpenGame(game.id);
  };

  return (
    <article className="group flex flex-col h-full rounded-2xl bg-white border border-sky-100 shadow-[0_2px_10px_rgba(2,132,199,0.06)] hover:shadow-[0_10px_24px_rgba(2,132,199,0.12)] hover:-translate-y-1 transition-all duration-200 overflow-hidden">
      {/* Ảnh đại diện tỉ lệ 4:3 — nhấn để mở trang trò chơi */}
      <button
        type="button"
        onClick={handleOpen}
        aria-label={`Mở trò chơi ${game.orderLabel}: ${game.title}`}
        className="w-full block text-left border-b border-sky-100/80 bg-white cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-sky-600"
      >
        <MediaImage
          assetKey={game.thumbnailKey}
          alt={`Ảnh đại diện trò chơi ${game.orderLabel}: ${game.title}`}
          aspectRatio="4:3"
          fallback={<GameCardArtwork order={game.order} title={game.title} />}
        />
      </button>

      {/* Nội dung thẻ trò chơi đồng đều */}
      <div className="flex flex-col flex-1 p-3.5 sm:p-5">
        {/* Số thứ tự & tập sách dạng chữ sạch sẽ, không hộp pill */}
        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-sky-700">
          <span className="tabular-nums">Trò chơi {game.orderLabel}</span>
          {totalStars > 0 && (
            <span className="inline-flex items-center gap-1 text-amber-600 tabular-nums">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {totalStars}/6
            </span>
          )}
        </div>

        <h3 className="mt-1.5 font-display text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
          {game.title}
        </h3>

        <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed flex-1">
          {game.knowledgeFocus}
        </p>

        {completedCount > 0 && (
          <p className="mt-2 text-xs font-medium text-teal-700">
            Đã hoàn thành {completedCount}/2 mức độ
          </p>
        )}

        <button
          type="button"
          onClick={handleOpen}
          className="mt-4 w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-[0.98] text-white font-display font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer shadow-xs"
        >
          <span>Khám phá</span>
          <ArrowRight className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
        </button>
      </div>
    </article>
  );
}
