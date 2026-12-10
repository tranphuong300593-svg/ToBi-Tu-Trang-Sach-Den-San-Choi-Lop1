export type TreasureGameMode = 'vs_tobi' | 'two_teams';

export type TreasurePlayerSide = 'left' | 'right';

export type TreasureCellKind = 'start' | 'number' | 'triangle' | 'finish';

export type TreasureDiceMotion = 'idle' | 'rolling' | 'decelerating' | 'holding';

export type TreasureGamePhase =
  | 'ready_to_roll'
  | 'rolling'
  | 'holding_result'
  | 'moving'
  | 'arrow_redirect'
  | 'answering'
  | 'turn_transition'
  | 'finished';

export interface TreasureBoardCell {
  /** ID duy nhất cho từng ô (kể cả khi nhiều ô có cùng giá trị số) */
  id: string;
  /** Thứ tự tuần tự từ 0 (XUẤT PHÁT) đến 39 (ĐẢO GIẤU VÀNG) */
  index: number;
  kind: TreasureCellKind;
  /** Tọa độ chuẩn trong khung SVG 1060 x 680 */
  x: number;
  y: number;
  /** Độ lệch vị trí đặt quân tàu để không bao giờ che số trên ô */
  pawnAnchor: { dx: number; dy: number };
  /** ID mũi tên nếu ô là 1 trong 4 ô tam giác xanh */
  arrowId?: string;
}

export interface TreasureTriangleArrow {
  id: string;
  fromCellId: string;
  fromIndex: number;
  toCellId: string;
  toIndex: number;
  /** Đường cong hướng đi (tiến lên hay quay lại theo đúng SGK) */
  direction: 'forward' | 'backward';
  /** Điểm điều khiển Bezier bậc 2 (cx, cy) tạo đường mũi tên cong mượt mà không đè lên ô số */
  controlPoint: { x: number; y: number };
}

export interface TreasureExpressionItem {
  /** Biểu thức hiển thị đúng dấu trừ toán học "−", ví dụ "16 − 4" */
  expression: string;
  /** Phép tính cộng hay trừ */
  op: '+' | '-';
  /** Kết quả đúng (phải khớp tuyệt đối giá trị ô ở mức cơ bản trong phạm vi 0..20) */
  answer: number;
}

export interface NumberReadingQuestionState {
  cellId: string;
  cellIndex: number;
  level: 'basic' | 'advanced';
  targetNumber: number;
  correctReading: string;
  /** Biểu thức phép tính ở mức nâng cao, ví dụ "16 − 4" */
  expressionText?: string;
  /** 3 phương án số (đã xáo trộn ngẫu nhiên) */
  optionNumbers: number[];
  wrongAttempts: number;
  lastWrongNumber: number | null;
  solved: boolean;
  selectedNumber: number | null;
  /** True nếu đây là câu hỏi ngay sau khi đi theo mũi tên của ô tam giác xanh */
  afterArrow: boolean;
}

export interface TreasureMatchOutcome {
  winner: TreasurePlayerSide;
}
