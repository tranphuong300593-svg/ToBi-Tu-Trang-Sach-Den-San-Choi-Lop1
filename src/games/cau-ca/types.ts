export type CauCaGameMode = 'vs_tobi' | 'two_teams';

export type CauCaPlayerSide = 'left' | 'right';

export type CauCaGamePhase =
  | 'ready_to_roll'
  | 'rolling'
  | 'decelerating'
  | 'holding_result'
  | 'selecting'
  | 'catching'
  | 'finished';

export type CauCaDiceMotion = 'idle' | 'rolling' | 'decelerating' | 'holding';

/** Hình dáng cá khớp với các loài cá trong SGK Toán 1 – Tập một */
export type PondFishShape = 'disc' | 'tropical' | 'oval';

export type CauCaOperator = '+' | '-';

export interface PondFishSpec {
  id: string;
  value: number;
  expression?: string;
  left?: number;
  op?: CauCaOperator;
  right?: number;
  row: 1 | 2 | 3 | 4;
  x: number;
  y: number;
  facing: 'left' | 'right';
  shape: PondFishShape;
  colorName: string;
  bodyLight: string;
  bodyMain: string;
  bodyDark: string;
  finColor: string;
  strokeColor: string;
}

export interface AdvancedPondFishSpec extends PondFishSpec {
  expression: string;
  left: number;
  op: CauCaOperator;
  right: number;
}

export interface DicePair {
  a: number;
  b: number;
  diff: number;
}

export interface CauCaOutcome {
  winner: CauCaPlayerSide;
  leftCount: number;
  rightCount: number;
}

export interface FlyingPondFishState {
  fish: PondFishSpec;
  targetSide: CauCaPlayerSide;
  fromX: number;
  fromY: number;
  fromWidth: number;
  fromHeight: number;
  deltaX: number;
  deltaY: number;
}
