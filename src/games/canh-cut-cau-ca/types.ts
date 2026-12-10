export type PenguinGameMode = 'vs_tobi' | 'two_teams';

export type PenguinPlayerSide = 'left' | 'right';

export type PenguinCellKind = 'start' | 'number';

export type PenguinDiceMotion = 'idle' | 'rolling' | 'decelerating' | 'holding';

export type PenguinGamePhase =
  | 'ready_to_roll'
  | 'rolling'
  | 'holding_result'
  | 'moving'
  | 'fishing'
  | 'catching'
  | 'already_caught_pause'
  | 'turn_transition'
  | 'finished';

export interface PenguinBoardCell {
  /** ID duy nhất cho từng ô trên vòng đi khép kín (0..15) */
  id: string;
  /** Thứ tự di chuyển tuần tự ngược chiều kim đồng hồ từ 0 (XUẤT PHÁT) đến 15 */
  index: number;
  kind: PenguinCellKind;
  /** Tọa độ chuẩn trong khung SVG 980 x 720 */
  x: number;
  y: number;
  /** Độ lệch vị trí đặt chim cánh cụt sát mép ngoài ô để không che khuất chữ số */
  pawnAnchor: { dx: number; dy: number };
}

export interface PenguinFishItem {
  /** ID duy nhất của con cá theo SGK (fish_42, fish_93, fish_76, fish_14, fish_58) */
  id: string;
  /** Giá trị số nguyên dùng để đối chiếu chính xác với ô số chim cánh cụt đang đứng */
  value: number;
  /** Cách đọc số bằng chữ hiển thị trên thân cá */
  label: string;
  /** Vị trí cố định trong hồ băng trung tâm SVG 980 x 720 */
  x: number;
  y: number;
  /** Hướng quay đầu của cá ('left' | 'right') cho tự nhiên giống hình SGK */
  facing: 'left' | 'right';
  /** Nhịp đung đưa lệch pha để 5 chú cá bơi nhẹ tự nhiên */
  swayPhaseSec: number;
}

export interface FishingState {
  cellId: string;
  cellIndex: number;
  targetNumber: number;
  targetLabel: string;
  wrongAttempts: number;
  lastWrongFishId: string | null;
}

export interface CatchFlightEffect {
  fishId: string;
  targetSide: PenguinPlayerSide;
  value: number;
  label: string;
  explanation?: string;
  fromX: number;
  fromY: number;
  penguinX: number;
  penguinY: number;
}

export interface PenguinMatchOutcome {
  winner: PenguinPlayerSide;
  leftCount: number;
  rightCount: number;
}
