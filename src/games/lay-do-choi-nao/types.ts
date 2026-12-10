export type ToyKind = 'car' | 'bear';

export type ToyGameMode = 'vs_tobi' | 'two_teams';

export type ToyPlayerSide = 'left' | 'right';

export type ToyDiceMotion = 'idle' | 'rolling' | 'decelerating' | 'holding';

export type ToyGamePhase =
  | 'ready_to_roll'
  | 'rolling'
  | 'holding_result'
  | 'selecting'
  | 'animating_collect'
  | 'no_match_pause'
  | 'turn_transition'
  | 'finished';

export interface ToyItem {
  /** ID duy nhất cho từng món đồ chơi (kể cả khi trùng số và trùng loại) */
  readonly id: string;
  /** Loại đồ chơi: 'car' (ô tô màu vàng) hoặc 'bear' (gấu bông màu xanh lá nhạt có nơ đỏ) */
  readonly kind: ToyKind;
  /** Giá trị kết quả của đồ chơi (mức cơ bản: 43..48; mức nâng cao: N − 6 .. N − 1) */
  readonly value: number;
  /** Phép tính hiển thị trực tiếp trên đồ chơi ở mức nâng cao (ví dụ: "60 + 8", "68 − 0") */
  readonly expression?: string;
  /** Loại phép tính của đồ chơi ở mức nâng cao (mỗi kết quả gồm đúng 1 phép cộng và 1 phép trừ) */
  readonly operation?: 'add' | 'sub';
  /** Hàng cố định trên kệ (1..3) */
  readonly row: 1 | 2 | 3;
  /** Cột cố định trên kệ (1..4) */
  readonly col: 1 | 2 | 3 | 4;
}

export interface FlyingToyState {
  toy: ToyItem;
  targetSide: ToyPlayerSide;
  fromX: number;
  fromY: number;
  fromWidth: number;
  fromHeight: number;
  deltaX: number;
  deltaY: number;
}
