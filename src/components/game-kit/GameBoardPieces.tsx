import { ArrowRightLeft, Layers, PackageCheck } from 'lucide-react';

interface GamePawnProps {
  color?: 'blue' | 'teal' | 'amber';
  label: string;
  active?: boolean;
}

const PAWN_COLORS = {
  blue: { body: '#0284C7', head: '#38BDF8', ring: 'ring-sky-300' },
  teal: { body: '#0D9488', head: '#2DD4BF', ring: 'ring-teal-300' },
  amber: { body: '#D97706', head: '#FACC15', ring: 'ring-amber-300' },
};

/**
 * Thành phần dùng chung: Quân cờ cho các trò chơi bàn cờ (Cầu thang – Cầu trượt, Đảo giấu vàng...).
 */
export function GamePawn({ color = 'blue', label, active = false }: GamePawnProps) {
  const palette = PAWN_COLORS[color];
  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-slate-200 ${
        active ? `ring-2 ${palette.ring}` : ''
      }`}
    >
      <svg viewBox="0 0 36 44" className="w-6 h-7 shrink-0" aria-hidden="true">
        <ellipse cx="18" cy="39" rx="12" ry="4" fill="#0F172A" fillOpacity="0.12" />
        <path d="M8 38 C8 26, 28 26, 28 38 Z" fill={palette.body} />
        <circle cx="18" cy="15" r="9" fill={palette.head} stroke="#FFFFFF" strokeWidth="2" />
      </svg>
      <span className="text-sm font-bold text-slate-800 whitespace-nowrap">{label}</span>
    </div>
  );
}

interface TurnIndicatorProps {
  players: string[];
  activePlayerIndex: number;
  onSwitchTurn?: () => void;
}

/**
 * Thành phần dùng chung: Hệ thống chuyển lượt giữa 1 hoặc 2 người chơi.
 */
export function TurnIndicator({ players, activePlayerIndex, onSwitchTurn }: TurnIndicatorProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-white border border-sky-100 p-3">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
        <ArrowRightLeft className="w-4 h-4 text-sky-600 shrink-0" />
        <span>Lượt hiện tại:</span>
      </div>
      <div className="flex items-center gap-2">
        {players.map((player, index) => {
          const isActive = index === activePlayerIndex;
          return (
            <span
              key={player}
              className={`px-3 py-1.5 rounded-xl text-sm font-bold transition-colors ${
                isActive
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {player}
            </span>
          );
        })}
      </div>
      {onSwitchTurn && players.length > 1 && (
        <button
          type="button"
          onClick={onSwitchTurn}
          className="ml-auto min-h-[40px] px-3.5 py-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-bold transition-colors cursor-pointer"
        >
          Chuyển lượt
        </button>
      )}
    </div>
  );
}

/**
 * Thành phần dùng chung: Bộ đếm lượt chơi.
 */
export function TurnCounter({
  currentTurn,
  totalTurns,
}: {
  currentTurn: number;
  totalTurns?: number;
}) {
  return (
    <div className="inline-flex items-center gap-2.5 rounded-xl bg-white border border-slate-200 px-3.5 py-2">
      <Layers className="w-4 h-4 text-sky-600 shrink-0" />
      <div className="text-sm">
        <span className="text-slate-500">Lượt chơi: </span>
        <span className="font-display font-extrabold text-slate-900 tabular-nums">
          {currentTurn}
          {typeof totalTurns === 'number' ? ` / ${totalTurns}` : ''}
        </span>
      </div>
    </div>
  );
}

/**
 * Thành phần dùng chung: Bộ đếm vật phẩm (trứng, cá, nấm, ong, đồ chơi...).
 */
export function ItemCounter({
  itemName,
  collected,
  target,
}: {
  itemName: string;
  collected: number;
  target: number;
}) {
  return (
    <div className="inline-flex items-center gap-2.5 rounded-xl bg-white border border-slate-200 px-3.5 py-2">
      <PackageCheck className="w-4 h-4 text-teal-600 shrink-0" />
      <div className="text-sm">
        <span className="text-slate-500">{itemName}: </span>
        <span className="font-display font-extrabold text-teal-700 tabular-nums">
          {collected} / {target}
        </span>
      </div>
    </div>
  );
}
