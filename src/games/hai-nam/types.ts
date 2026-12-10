export type MushroomColor =
  | 'deep_pink'
  | 'green'
  | 'orange'
  | 'blue'
  | 'light_pink'
  | 'yellow';

export type HaiNamGameMode = 'vs_tobi' | 'two_teams';

export type HaiNamPlayerSide = 'left' | 'right';

export type HaiNamOutcome = HaiNamPlayerSide | 'draw';

export type HaiNamPhase =
  | 'ready_to_roll'
  | 'rolling'
  | 'holding_result'
  | 'selecting'
  | 'animating_collect'
  | 'already_picked_pause'
  | 'turn_transition'
  | 'finished';

export type DiceMotionStage =
  | 'idle'
  | 'rolling_fast'
  | 'rolling_slow'
  | 'decelerating'
  | 'decelerating_slow'
  | 'holding';

export interface MushroomItem {
  /** ID duy nhất cho từng cây nấm */
  readonly id: string;
  /** Màu sắc cây nấm theo đúng SGK */
  readonly color: MushroomColor;
  /** Tên màu tiếng Việt cho aria-label và thông báo */
  readonly colorLabel: string;
  /** Phép trừ ghi trực tiếp trên mũ nấm */
  readonly expression: string;
  /** Kết quả phép trừ (khớp duy nhất 1 mặt xúc xắc đặc biệt) */
  readonly value: number;
  /** Vị trí phần trăm cố định theo trục ngang (%) trên thảm cỏ */
  readonly xPercent: number;
  /** Vị trí phần trăm cố định theo trục dọc (%) trên thảm cỏ */
  readonly yPercent: number;
  /** Độ trễ nhịp đung đưa nhẹ nhàng cho từng cây nấm */
  readonly swayDelaySec: number;
}

export interface FlyingMushroomState {
  mushroom: MushroomItem;
  targetSide: HaiNamPlayerSide;
  fromX: number;
  fromY: number;
  fromWidth: number;
  fromHeight: number;
  deltaX: number;
  deltaY: number;
}
