import { useId } from 'react';
import { EggSvgGlyph } from './EggVisuals';
import type { EggBoardData, TurnOwner } from './types';

export interface FlyingEggState {
  eggId: string;
  patternIndex: number;
  startX: number;
  startY: number;
  targetSide: TurnOwner;
}

interface NhatTrungBoardProps {
  board: EggBoardData;
  canPickEgg: boolean;
  shakingEggId: string | null;
  flyingEgg: FlyingEggState | null;
  onSelectEgg: (eggId: string) => void;
  /** Chế độ khung ngang 16:9: tự co giãn trọn vẹn theo chiều cao & chiều rộng cột giữa */
  layoutMode?: 'stage16x9' | 'portrait';
}

/**
 * Bàn chơi SVG 8 hàng tam giác ghép kín (Nông trại trứng sắc màu).
 * - Các tam giác hướng lên và hướng xuống khớp khít tuyệt đối bằng tọa độ đỉnh chuẩn.
 * - Sử dụng SVG viewBox + preserveAspectRatio="xMidYMid meet" để tự động co giãn đúng tỉ lệ
 *   trong cả khung ngang 16:9 và màn hình dọc điện thoại, không cắt xén hay biến dạng.
 * - Không ghi số đáp án lên trứng, không gợi ý đáp án bằng màu sắc hay hiệu ứng phát sáng trước khi chọn.
 */
export function NhatTrungBoard({
  board,
  canPickEgg,
  shakingEggId,
  flyingEgg,
  onSelectEgg,
  layoutMode = 'stage16x9',
}: NhatTrungBoardProps) {
  const gradientId = useId();
  const { viewBoxWidth, viewBoxHeight } = board;

  // Quả trứng bay ngang về phía giỏ trái (Bé / Đội 1) hoặc giỏ phải (TOBI / Đội 2)
  const flyDestX = flyingEgg
    ? flyingEgg.targetSide === 'left'
      ? layoutMode === 'stage16x9'
        ? 10
        : viewBoxWidth * 0.2
      : layoutMode === 'stage16x9'
        ? viewBoxWidth - 10
        : viewBoxWidth * 0.8
    : viewBoxWidth * 0.5;
  const flyDestY = layoutMode === 'stage16x9' ? viewBoxHeight * 0.34 : -24;

  return (
    <div className="w-full h-full min-h-0 flex items-center justify-center">
      <svg
        viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`}
        preserveAspectRatio="xMidYMid meet"
        className={
          layoutMode === 'stage16x9'
            ? 'block w-full h-full max-w-full max-h-full select-none'
            : 'block w-full h-full max-w-[560px] max-h-full select-none'
        }
        role="group"
        aria-label="Bàn chơi tam giác 8 hàng trò Nhặt trứng"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F5FCEB" />
            <stop offset="100%" stopColor="#FEFCE8" />
          </linearGradient>
        </defs>

        {/* Nền nông trại dịu mắt */}
        <rect
          x="4"
          y="4"
          width={viewBoxWidth - 8}
          height={viewBoxHeight - 8}
          rx="22"
          fill={`url(#${gradientId})`}
          stroke="#BEF264"
          strokeWidth="4"
        />

        {/* 80 ô tam giác ghép kín (giữ nguyên cấu trúc, vị trí số & trứng đã kiểm chứng) */}
        {board.cells.map((cell) => {
          const points = cell.vertices.map((v) => `${v.x.toFixed(1)},${v.y.toFixed(1)}`).join(' ');
          const isEgg = cell.type === 'egg';
          const isShaking = shakingEggId === cell.id;
          const isFlying = flyingEgg?.eggId === cell.id;
          const interactive = isEgg && !cell.picked && canPickEgg && !isFlying;

          const fillColor = isEgg
            ? cell.picked
              ? '#ECFDF5'
              : '#FFFDF2'
            : cell.orientation === 'up'
              ? '#FFFFFF'
              : '#F0FDF4';

          const strokeColor = isEgg
            ? isShaking
              ? '#F59E0B'
              : '#65A30D'
            : '#86EFAC';

          const labelY = cell.center.y + (cell.orientation === 'up' ? 7 : -1);
          const eggY = cell.center.y + (cell.orientation === 'up' ? 3 : -3);

          return (
            <g key={cell.id}>
              <polygon
                points={points}
                fill={fillColor}
                stroke={strokeColor}
                strokeWidth={isShaking ? 3.5 : 2.2}
                strokeLinejoin="round"
                onClick={interactive ? () => onSelectEgg(cell.id) : undefined}
                className={
                  interactive
                    ? 'cursor-pointer touch-manipulation transition-colors duration-150 hover:fill-[#FEF9C3]'
                    : ''
                }
              />

              {/* Ô CHỨA SỐ (tối ưu độ rõ cho cả số có 2 chữ số như số 10) */}
              {!isEgg && cell.value !== null && (
                <text
                  x={cell.center.x}
                  y={labelY}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#0F172A"
                  fontFamily="Nunito, sans-serif"
                  fontWeight="900"
                  fontSize={cell.value >= 10 ? 31 : 35.5}
                  letterSpacing={cell.value >= 10 ? -0.8 : undefined}
                  className="pointer-events-none select-none"
                >
                  {cell.value}
                </text>
              )}

              {/* Ô CHỨA TRỨNG */}
              {isEgg && (
                <g
                  onClick={interactive ? () => onSelectEgg(cell.id) : undefined}
                  role={interactive ? 'button' : undefined}
                  tabIndex={interactive ? 0 : undefined}
                  aria-label={
                    cell.picked
                      ? `Ô trứng ${cell.id} đã được nhặt`
                      : `Chọn quả trứng tại hàng ${cell.row + 1}`
                  }
                  onKeyDown={
                    interactive
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onSelectEgg(cell.id);
                          }
                        }
                      : undefined
                  }
                  className={
                    interactive
                      ? 'cursor-pointer touch-manipulation focus:outline-none'
                      : 'pointer-events-none'
                  }
                >
                  {cell.picked ? (
                    /* Ô tam giác đã nhặt: giữ nguyên ô, hiển thị ổ rơm trống nhẹ nhàng */
                    <ellipse
                      cx={cell.center.x}
                      cy={eggY + 4}
                      rx="13"
                      ry="6.5"
                      fill="#FEF3C7"
                      stroke="#D97706"
                      strokeWidth="1.6"
                      strokeDasharray="3 3"
                      opacity="0.7"
                    />
                  ) : !isFlying ? (
                    <g
                      className={isShaking ? 'animate-soft-shake' : ''}
                      style={{ transformOrigin: `${cell.center.x}px ${eggY}px` }}
                    >
                      {/* Vùng nhấn mở rộng giúp ngón tay học sinh lớp 1 chạm dễ dàng */}
                      <circle cx={cell.center.x} cy={eggY} r="26" fill="transparent" />
                      <EggSvgGlyph
                        patternIndex={cell.eggPatternIndex ?? 0}
                        x={cell.center.x}
                        y={eggY}
                        scale={1.18}
                      />
                    </g>
                  ) : null}
                </g>
              )}
            </g>
          );
        })}

        {/* Hiệu ứng nhiều ngôi sao lấp lánh quanh trứng & quả trứng nảy nhẹ rồi bay về giỏ */}
        {flyingEgg && (
          <g className="pointer-events-none">
            {/* Ngôi sao trung tâm và 4 ngôi sao lấp lánh tỏa quanh vị trí quả trứng */}
            <g transform={`translate(${flyingEgg.startX}, ${flyingEgg.startY})`}>
              <polygon
                points="0,-24 6,-8 22,-8 9,2 14,18 0,9 -14,18 -9,2 -22,-8 -6,-8"
                fill="#FACC15"
                stroke="#CA8A04"
                strokeWidth="2"
                className="animate-star-pop"
              />
              {[
                { dx: -28, dy: -22, s: 0.52, color: '#FDE047' },
                { dx: 30, dy: -20, s: 0.48, color: '#38BDF8' },
                { dx: -26, dy: 24, s: 0.44, color: '#FB923C' },
                { dx: 28, dy: 22, s: 0.5, color: '#FACC15' },
              ].map((st, idx) => (
                <g key={idx} transform={`translate(${st.dx}, ${st.dy}) scale(${st.s})`}>
                  <polygon
                    points="0,-16 4.5,-5 16,-5 6.5,2 10,13 0,6.5 -10,13 -6.5,2 -16,-5 -4.5,-5"
                    fill={st.color}
                    stroke="#FFFFFF"
                    strokeWidth="1.8"
                    className="animate-star-pop"
                  />
                </g>
              ))}
            </g>

            {/* Quả trứng nảy nhẹ lên trước rồi bay mềm mại về giỏ người chơi */}
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values={`${flyingEgg.startX} ${flyingEgg.startY}; ${flyingEgg.startX} ${flyingEgg.startY - 22}; ${flyDestX} ${flyDestY}`}
                keyTimes="0; 0.24; 1"
                dur="0.68s"
                fill="freeze"
                calcMode="spline"
                keySplines="0.2 0.8 0.3 1; 0.22 1 0.36 1"
              />
              <EggSvgGlyph patternIndex={flyingEgg.patternIndex} x={0} y={0} scale={1.18} />
            </g>
          </g>
        )}
      </svg>
    </div>
  );
}
