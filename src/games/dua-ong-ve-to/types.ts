export type BeeGameMode = 'vs_tobi' | 'two_teams';

export type BeePlayerSide = 'left' | 'right';

export type BeeCellKind = 'start' | 'clock' | 'lucky' | 'finish';

export type BeeDiceMotion = 'idle' | 'rolling' | 'decelerating' | 'holding';

export type BeeGamePhase =
  | 'ready_to_roll'
  | 'rolling'
  | 'holding_result'
  | 'moving'
  | 'lucky_flight'
  | 'answering'
  | 'turn_transition'
  | 'finished';

export interface BeeBoardCell {
  id: string;
  index: number;
  kind: BeeCellKind;
  /** Chỉ có giá trị từ 1 đến 12 khi kind === 'clock' */
  hour?: number;
  /** Số thứ tự ô may mắn (1 hoặc 2) khi kind === 'lucky' */
  luckyNumber?: 1 | 2;
  /** Tọa độ tâm ô trong hệ SVG viewBox 960 x 600 */
  x: number;
  y: number;
  /** Vị trí đậu gợi ý của quân ong (để không bao giờ che kim & chữ số đồng hồ) */
  pawnAnchor: {
    dx: number;
    dy: number;
  };
  label: string;
}

export type ClockQuestionKind =
  | 'basic_read'
  | 'read_clock_situation'
  | 'choose_matching_clock';

export interface ClockQuestionState {
  kind: ClockQuestionKind;
  cellIndex: number;
  cellId: string;
  correctHour: number;
  prompt: string;
  activityEmoji?: string;
  options: number[];
  wrongAttempts: number;
  lastWrongHour: number | null;
  solved: boolean;
  selectedHour: number | null;
}

export interface BeeMatchOutcome {
  winner: BeePlayerSide;
  viaLucky: boolean;
}
