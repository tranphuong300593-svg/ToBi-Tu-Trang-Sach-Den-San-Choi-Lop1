export type BatGaGameMode = 'vs_tobi' | 'two_teams';

export type BatGaPlayerSide = 'left' | 'right';

export type BatGaCellKind = 'start' | 'expression';

export type BatGaOp = '+' | '-';

export type BatGaDiceMotion = 'idle' | 'rolling' | 'decelerating' | 'holding';

export type BatGaGamePhase =
  | 'ready_to_roll'
  | 'rolling'
  | 'holding_result'
  | 'moving'
  | 'selecting_chicken'
  | 'catching'
  | 'already_caught_pause'
  | 'finished';

export interface BatGaPathCell {
  /** ID ô từ 0 đến 21 đúng thứ tự SGK */
  id: number;
  /** Vị trí hàng trên lưới 7x6 (0..6) */
  row: number;
  /** Vị trí cột trên lưới 7x6 (0..5) */
  col: number;
  kind: BatGaCellKind;
  /** Nội dung hiển thị trên ô ("XUẤT PHÁT" hoặc phép tính, không hiển thị đáp án) */
  label: string;
  leftOperand?: number;
  op?: BatGaOp;
  rightOperand?: number;
  /** Kết quả số học tách riêng (null đối với ô XUẤT PHÁT) */
  result: number | null;
  /** Vị trí lệch neo quân cờ ở mép ngoài ô để tuyệt đối không che khuất phép tính */
  pawnOuterSide: 'left' | 'right' | 'top' | 'bottom' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
}

export type ChickenKind = 'rooster' | 'hen' | 'chick';

export interface BatGaChicken {
  /** ID cố định G0..G9 */
  id: string;
  /** Giá trị số học của con gà (0..9) — dùng để đối chiếu không dùng eval */
  numberValue: number;
  /** Nội dung hiển thị trên thân gà ("0".."9" ở mức Cơ bản, phép tính ở mức Nâng cao) */
  displayLabel: string;
  /** Đánh dấu con gà mang phép tính (mức Nâng cao) hay số đơn (mức Cơ bản) */
  isExpression: boolean;
  leftOperand?: number;
  op?: BatGaOp;
  rightOperand?: number;
  kind: ChickenKind;
  /** Nhãn đọc thân thiện */
  speciesLabel: string;
  /** Vị trí cố định trong khu vực nuôi gà SVG (0..1040 x 0..760) */
  x: number;
  y: number;
  facing: 'left' | 'right';
  flapDelaySec: number;
}

export interface CatchChickenSelection {
  cellId: number;
  expressionLabel: string;
  targetNumber: number;
  wrongAttempts: number;
  lastWrongChickenId: string | null;
}

export interface ChickenFlightEffect {
  chicken: BatGaChicken;
  targetSide: BatGaPlayerSide;
  expressionLabel: string;
}

export interface BatGaMatchOutcome {
  winner: BatGaPlayerSide;
  leftCount: number;
  rightCount: number;
}
