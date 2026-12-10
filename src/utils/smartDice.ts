export type SmartDiceSide = 'left' | 'right';

export interface SmartDiceTracker {
  totalTurns: number;
  turnsWithoutCollect: number;
  turnsWithoutProgressBySide: Record<SmartDiceSide, number>;
  outcomeHistory: string[];
  outcomeFrequency: Record<string, number>;
  targetValueFrequency: Record<number, number>;
  positionHistoryBySide: Record<SmartDiceSide, number[]>;
  setbackHitsBySide: Record<SmartDiceSide, number>;
}

export function createSmartDiceTracker(): SmartDiceTracker {
  return {
    totalTurns: 0,
    turnsWithoutCollect: 0,
    turnsWithoutProgressBySide: { left: 0, right: 0 },
    outcomeHistory: [],
    outcomeFrequency: {},
    targetValueFrequency: {},
    positionHistoryBySide: { left: [], right: [] },
    setbackHitsBySide: { left: 0, right: 0 },
  };
}

export function resetSmartDiceTracker(tracker: SmartDiceTracker): void {
  tracker.totalTurns = 0;
  tracker.turnsWithoutCollect = 0;
  tracker.turnsWithoutProgressBySide.left = 0;
  tracker.turnsWithoutProgressBySide.right = 0;
  tracker.outcomeHistory = [];
  tracker.outcomeFrequency = {};
  tracker.targetValueFrequency = {};
  tracker.positionHistoryBySide.left = [];
  tracker.positionHistoryBySide.right = [];
  tracker.setbackHitsBySide.left = 0;
  tracker.setbackHitsBySide.right = 0;
}

export function recordSmartDiceRoll(
  tracker: SmartDiceTracker,
  outcomeKey: string,
  targetValue?: number
): void {
  tracker.totalTurns += 1;
  tracker.turnsWithoutCollect += 1;
  tracker.outcomeHistory.push(outcomeKey);
  if (tracker.outcomeHistory.length > 40) {
    tracker.outcomeHistory.shift();
  }
  tracker.outcomeFrequency[outcomeKey] = (tracker.outcomeFrequency[outcomeKey] ?? 0) + 1;
  if (typeof targetValue === 'number' && Number.isFinite(targetValue)) {
    tracker.targetValueFrequency[targetValue] =
      (tracker.targetValueFrequency[targetValue] ?? 0) + 1;
  }
}

export function markSmartDiceCollectionProgress(tracker: SmartDiceTracker): void {
  tracker.turnsWithoutCollect = 0;
}

export function recordSmartDiceBoardMove(
  tracker: SmartDiceTracker,
  side: SmartDiceSide,
  startPos: number,
  finalLandingPos: number,
  hitSetback: boolean
): void {
  tracker.positionHistoryBySide[side].push(finalLandingPos);
  if (tracker.positionHistoryBySide[side].length > 32) {
    tracker.positionHistoryBySide[side].shift();
  }

  if (finalLandingPos <= startPos) {
    tracker.turnsWithoutProgressBySide[side] += 1;
  } else {
    tracker.turnsWithoutProgressBySide[side] = 0;
  }

  if (hitSetback) {
    tracker.setbackHitsBySide[side] += 1;
  }
}

function pickUniformRandom<T>(items: readonly T[], rng: () => number): T {
  const idx = Math.min(items.length - 1, Math.max(0, Math.floor(rng() * items.length)));
  return items[idx];
}

export interface BalancedCandidate<T> {
  item: T;
  outcomeKey: string;
  targetValue?: number;
}

/**
 * Chọn ngẫu nhiên có cân bằng từ danh sách phương án hợp lệ:
 * 1. Ưu tiên giá trị mục tiêu (targetValue) chưa xuất hiện hoặc ít xuất hiện nhất trong ván.
 * 2. Trong cùng nhóm tần suất mục tiêu, ưu tiên kết quả (outcomeKey) ít xuất hiện nhất.
 * 3. Tránh lặp lại đúng kết quả ngay lượt liền trước nếu còn phương án khác.
 * 4. Chọn ngẫu nhiên đều trong tập tốt nhất (không thiên vị bất kỳ mặt xúc xắc hay đội nào).
 */
export function selectBalancedCandidate<
  T,
  C extends BalancedCandidate<T> = BalancedCandidate<T>,
>(
  candidates: readonly C[],
  tracker: SmartDiceTracker,
  rng: () => number = Math.random
): C {
  if (candidates.length === 1) {
    return candidates[0];
  }

  let pool: C[] = [...candidates];

  // Bước 1: Nếu các phương án có targetValue, ưu tiên giá trị mục tiêu ít xuất hiện nhất
  if (pool.some((c) => typeof c.targetValue === 'number')) {
    let minTargetFreq = Number.POSITIVE_INFINITY;
    for (const c of pool) {
      if (typeof c.targetValue !== 'number') continue;
      const freq = tracker.targetValueFrequency[c.targetValue] ?? 0;
      if (freq < minTargetFreq) minTargetFreq = freq;
    }
    const targetFiltered = pool.filter(
      (c) =>
        typeof c.targetValue === 'number' &&
        (tracker.targetValueFrequency[c.targetValue] ?? 0) === minTargetFreq
    );
    if (targetFiltered.length > 0) {
      pool = targetFiltered;
    }
  }

  // Bước 2: Ưu tiên tổ hợp mặt xúc xắc (outcomeKey) ít xuất hiện nhất
  let minOutcomeFreq = Number.POSITIVE_INFINITY;
  for (const c of pool) {
    const freq = tracker.outcomeFrequency[c.outcomeKey] ?? 0;
    if (freq < minOutcomeFreq) minOutcomeFreq = freq;
  }
  const outcomeFiltered = pool.filter(
    (c) => (tracker.outcomeFrequency[c.outcomeKey] ?? 0) === minOutcomeFreq
  );
  if (outcomeFiltered.length > 0) {
    pool = outcomeFiltered;
  }

  // Bước 3: Hạn chế lặp lại liên tiếp cùng một kết quả nếu vẫn còn lựa chọn khác
  const lastOutcomeKey = tracker.outcomeHistory[tracker.outcomeHistory.length - 1];
  if (lastOutcomeKey && pool.length > 1) {
    const nonRepeating = pool.filter((c) => c.outcomeKey !== lastOutcomeKey);
    if (nonRepeating.length > 0) {
      pool = nonRepeating;
    }
  }

  return pickUniformRandom(pool, rng);
}

// ============================================================================
// NHÓM 1: TRÒ CHƠI THU THẬP VẬT PHẨM (Nhặt trứng, Câu cá, Lấy đồ chơi, Hái nấm)
// ============================================================================

export interface SmartCollectionCandidate<T> {
  item: T;
  outcomeKey: string;
  targetValue: number;
}

export interface PlanSmartCollectionOptions<T> {
  candidates: readonly SmartCollectionCandidate<T>[];
  remainingCountByValue: ReadonlyMap<number, number> | Readonly<Record<number, number>>;
  tracker?: SmartDiceTracker;
  rng?: () => number;
}

function getRemainingCount(
  mapOrRecord: ReadonlyMap<number, number> | Readonly<Record<number, number>>,
  value: number
): number {
  if (mapOrRecord instanceof Map) {
    return mapOrRecord.get(value) ?? 0;
  }
  return (mapOrRecord as Readonly<Record<number, number>>)[value] ?? 0;
}

/**
 * Thuật toán Xúc xắc thông minh cho trò chơi THU THẬP VẬT PHẨM:
 * - Chỉ giữ lại các phương án khớp với vật phẩm CÒN LẠI trên bàn chơi (số lượng >= 1).
 * - Loại bỏ hoàn toàn mọi mặt/cặp xúc xắc ứng với vật phẩm đã thu thập hết.
 * - Ưu tiên các giá trị chưa từng xuất hiện hoặc ít xuất hiện trước để ván chơi đa dạng, không bị kẹt.
 */
export function planSmartCollectionRoll<T>({
  candidates,
  remainingCountByValue,
  tracker,
  rng = Math.random,
}: PlanSmartCollectionOptions<T>): {
  chosen: T;
  targetValue: number;
  validCount: number;
} {
  const validCandidates = candidates.filter(
    (c) => getRemainingCount(remainingCountByValue, c.targetValue) > 0
  );
  const pool = validCandidates.length > 0 ? validCandidates : candidates;
  const activeTracker = tracker ?? createSmartDiceTracker();
  const selected = selectBalancedCandidate(pool, activeTracker, rng);
  recordSmartDiceRoll(activeTracker, selected.outcomeKey, selected.targetValue);

  return {
    chosen: selected.item,
    targetValue: selected.targetValue,
    validCount: validCandidates.length,
  };
}

// ============================================================================
// NHÓM 2: TRÒ CHƠI CHỌN THẺ (Sẵn sàng tái sử dụng cho trò chơi chọn thẻ tương lai)
// ============================================================================

export interface SmartCardCandidate<T> {
  item: T;
  outcomeKey: string;
  targetValue: number;
}

export function planSmartCardSelectionDie<T>({
  candidates,
  availableCardValues,
  tracker,
  rng = Math.random,
}: {
  candidates: readonly SmartCardCandidate<T>[];
  availableCardValues: ReadonlySet<number>;
  tracker?: SmartDiceTracker;
  rng?: () => number;
}): { chosen: T; targetValue: number; validCount: number } {
  const counts = new Map<number, number>();
  for (const val of availableCardValues) {
    counts.set(val, 1);
  }
  return planSmartCollectionRoll({
    candidates,
    remainingCountByValue: counts,
    tracker,
    rng,
  });
}

// ============================================================================
// NHÓM 3: TRÒ CHƠI DI CHUYỂN + THU THẬP (Cánh cụt câu cá & trò chơi cùng dạng)
// ============================================================================

export interface MoveCollectInspection {
  currentIndex: number;
  chosenFace: number;
  validFaces: number[];
  fallbackFaces: number[];
  chosenFrom: 'valid' | 'closest_fallback' | 'uniform_fallback';
}

export interface PlanSmartMoveCollectOptions {
  currentIndex: number;
  totalCells: number;
  getCellValue: (cellIndex: number) => number | null;
  remainingValues: ReadonlySet<number>;
  tracker?: SmartDiceTracker;
  rng?: () => number;
}

/**
 * Thuật toán Xúc xắc thông minh cho trò chơi DI CHUYỂN THEO ĐƯỜNG + THU THẬP VẬT PHẨM:
 * - Xác định các ô dừng trong 1..6 bước tiếp theo.
 * - Nếu có ô chứa vật phẩm còn lại: chỉ chọn trong các mặt hợp lệ đó, ưu tiên giá trị/mặt ít xuất hiện.
 * - Nếu cả 6 ô đều không có vật phẩm còn lại: dùng tìm kiếm đa lượt (BFS số lượt cần đi) để chọn
 *   mặt đưa người chơi tới vật phẩm còn lại nhanh nhất (tối ưu số lượt & số cách bắt được ở lượt kế tiếp).
 */
export function planSmartMoveAndCollectDie({
  currentIndex,
  totalCells,
  getCellValue,
  remainingValues,
  tracker,
  rng = Math.random,
}: PlanSmartMoveCollectOptions): MoveCollectInspection {
  const startIdx = ((currentIndex % totalCells) + totalCells) % totalCells;
  const activeTracker = tracker ?? createSmartDiceTracker();

  if (remainingValues.size === 0) {
    const selected = selectBalancedCandidate(
      [1, 2, 3, 4, 5, 6].map((f) => ({ item: f, outcomeKey: String(f), targetValue: f })),
      activeTracker,
      rng
    );
    recordSmartDiceRoll(activeTracker, selected.outcomeKey);
    return {
      currentIndex: startIdx,
      chosenFace: selected.item,
      validFaces: [],
      fallbackFaces: [1, 2, 3, 4, 5, 6],
      chosenFrom: 'uniform_fallback',
    };
  }

  // Kiểm tra trực tiếp 6 bước trước mặt
  const immediateValid: BalancedCandidate<number>[] = [];
  for (let face = 1; face <= 6; face += 1) {
    const landingIdx = (startIdx + face) % totalCells;
    const val = getCellValue(landingIdx);
    if (val !== null && remainingValues.has(val)) {
      immediateValid.push({
        item: face,
        outcomeKey: String(face),
        targetValue: val,
      });
    }
  }

  if (immediateValid.length > 0) {
    const selected = selectBalancedCandidate(immediateValid, activeTracker, rng);
    recordSmartDiceRoll(activeTracker, selected.outcomeKey, selected.targetValue);
    return {
      currentIndex: startIdx,
      chosenFace: selected.item,
      validFaces: immediateValid.map((c) => c.item),
      fallbackFaces: [],
      chosenFrom: 'valid',
    };
  }

  // Không có vật phẩm còn lại trong 1..6 bước -> tính số lượt tối thiểu (BFS) từ mỗi ô tới ô có vật phẩm
  const isTargetCell = new Array<boolean>(totalCells).fill(false);
  for (let i = 0; i < totalCells; i += 1) {
    const val = getCellValue(i);
    if (val !== null && remainingValues.has(val)) {
      isTargetCell[i] = true;
    }
  }

  const turnsFromCell = new Array<number>(totalCells).fill(Number.POSITIVE_INFINITY);
  for (let i = 0; i < totalCells; i += 1) {
    if (isTargetCell[i]) turnsFromCell[i] = 0;
  }

  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < totalCells; i += 1) {
      if (isTargetCell[i]) continue;
      let bestNext = Number.POSITIVE_INFINITY;
      for (let f = 1; f <= 6; f += 1) {
        const nxt = (i + f) % totalCells;
        if (turnsFromCell[nxt] + 1 < bestNext) {
          bestNext = turnsFromCell[nxt] + 1;
        }
      }
      if (bestNext < turnsFromCell[i]) {
        turnsFromCell[i] = bestNext;
        changed = true;
      }
    }
  }

  // Đánh giá 6 mặt dựa trên: (1) số lượt ít nhất để gặp cá, (2) số hướng bắt hợp lệ ở lượt kế tiếp, (3) khoảng cách tiến
  interface FallbackEval {
    face: number;
    turnsNeeded: number;
    nextCatchOptions: number;
    forwardDist: number;
  }

  const evals: FallbackEval[] = [];
  for (let face = 1; face <= 6; face += 1) {
    const landingIdx = (startIdx + face) % totalCells;
    const turnsNeeded = turnsFromCell[landingIdx];

    let nextCatchOptions = 0;
    for (let g = 1; g <= 6; g += 1) {
      if (isTargetCell[(landingIdx + g) % totalCells]) {
        nextCatchOptions += 1;
      }
    }

    let forwardDist = totalCells;
    for (let offset = 0; offset < totalCells; offset += 1) {
      if (isTargetCell[(landingIdx + offset) % totalCells]) {
        forwardDist = offset;
        break;
      }
    }

    evals.push({ face, turnsNeeded, nextCatchOptions, forwardDist });
  }

  const minTurns = Math.min(...evals.map((e) => e.turnsNeeded));
  const bestTurnEvals = evals.filter((e) => e.turnsNeeded === minTurns);
  const maxNextCatch = Math.max(...bestTurnEvals.map((e) => e.nextCatchOptions));
  const bestNextEvals = bestTurnEvals.filter((e) => e.nextCatchOptions === maxNextCatch);
  const minDist = Math.min(...bestNextEvals.map((e) => e.forwardDist));
  const bestFallbackFaces = bestNextEvals
    .filter((e) => e.forwardDist === minDist)
    .map((e) => e.face);

  const selected = selectBalancedCandidate(
    bestFallbackFaces.map((face) => ({
      item: face,
      outcomeKey: String(face),
    })),
    activeTracker,
    rng
  );
  recordSmartDiceRoll(activeTracker, selected.outcomeKey);

  return {
    currentIndex: startIdx,
    chosenFace: selected.item,
    validFaces: [],
    fallbackFaces: bestFallbackFaces,
    chosenFrom: 'closest_fallback',
  };
}

// ============================================================================
// NHÓM 4: TRÒ CHƠI ĐUA VỀ ĐÍCH (Cầu thang – Cầu trượt, Đảo giấu vàng, Đưa ong về tổ)
// ============================================================================

export interface RaceMoveSimulation {
  rawLanding: number;
  finalLanding: number;
  hitSetback: boolean;
}

export interface PlanSmartRaceDieOptions {
  currentPos: number;
  finishIndex: number;
  side: SmartDiceSide;
  simulateMove: (fromPos: number, face: number) => RaceMoveSimulation;
  tracker?: SmartDiceTracker;
  rng?: () => number;
}

/**
 * Thuật toán Xúc xắc thông minh cho trò chơi ĐUA VỀ ĐÍCH:
 * - Áp dụng hoàn toàn công bằng và đối xứng cho cả hai bên (left/right), không thiên vị bên nào.
 * - Vẫn cho phép leo thang, trượt cầu trượt, gặp ô may mắn hay mũi tên lùi một cách tự nhiên
 *   để giữ nguyên sự kịch tính.
 * - Ngăn chặn vòng lặp vô tận: nếu người chơi đã từng bị lùi (trượt/mũi tên lùi), sắp lặp lại
 *   ô cũ hoặc bị chững tiến độ, tự động loại bỏ các mặt gây lặp vòng khi còn lựa chọn tiến lên.
 * - Ưu tiên phân bổ đều các mặt 1..6 chưa xuất hiện / ít xuất hiện và tránh lặp lại liên tiếp.
 */
export function planSmartRaceDie({
  currentPos,
  finishIndex,
  side,
  simulateMove,
  tracker,
  rng = Math.random,
}: PlanSmartRaceDieOptions): number {
  const activeTracker = tracker ?? createSmartDiceTracker();

  interface EvaluatedRaceFace {
    face: number;
    rawLanding: number;
    finalLanding: number;
    hitSetback: boolean;
    netProgress: number;
    alreadyVisitedLanding: boolean;
  }

  const visitedSet = new Set(activeTracker.positionHistoryBySide[side]);
  const turnsStalled = activeTracker.turnsWithoutProgressBySide[side];
  const priorSetbacks = activeTracker.setbackHitsBySide[side];
  const isLongMatch = activeTracker.totalTurns >= 16;

  const evaluations: EvaluatedRaceFace[] = [];
  for (let face = 1; face <= 6; face += 1) {
    const sim = simulateMove(currentPos, face);
    evaluations.push({
      face,
      rawLanding: sim.rawLanding,
      finalLanding: sim.finalLanding,
      hitSetback: sim.hitSetback,
      netProgress: sim.finalLanding - currentPos,
      alreadyVisitedLanding: visitedSet.has(sim.finalLanding),
    });
  }

  let pool = evaluations;

  // Chống lặp vòng cầu trượt / mũi tên lùi vô tận:
  // Cho phép gặp bẫy lần đầu để giữ kịch tính, nhưng nếu đã từng bị lùi hoặc ô đích đã đi qua
  // hoặc đang chững bước / ván kéo dài thì lọc bỏ các mặt gây lùi khi còn lựa chọn khác.
  const nonLoopingForward = pool.filter((e) => {
    if (!e.hitSetback) return true;
    const wouldRepeatLoop =
      priorSetbacks >= 1 || e.alreadyVisitedLanding || turnsStalled >= 1 || isLongMatch;
    return !wouldRepeatLoop;
  });
  if (nonLoopingForward.length > 0) {
    pool = nonLoopingForward;
  }

  // Nếu người chơi đang bị chững nhiều lượt hoặc ván kéo dài, đảm bảo tiến về phía trước
  if (turnsStalled >= 2 || activeTracker.totalTurns >= 22) {
    const strictForward = pool.filter((e) => e.netProgress > 0);
    if (strictForward.length > 0) {
      pool = strictForward;
    }
  }

  // Nếu đang rất gần đích và có mặt chạm đích cùng mặt tiến khác, tránh đứng yên hoặc lùi
  if (currentPos < finishIndex) {
    const nonZeroMoves = pool.filter((e) => e.finalLanding !== currentPos);
    if (nonZeroMoves.length > 0) {
      pool = nonZeroMoves;
    }
  }

  const selected = selectBalancedCandidate(
    pool.map((e) => ({
      item: e,
      outcomeKey: String(e.face),
      targetValue: e.face,
    })),
    activeTracker,
    rng
  );

  recordSmartDiceRoll(activeTracker, selected.outcomeKey, selected.targetValue);
  recordSmartDiceBoardMove(
    activeTracker,
    side,
    currentPos,
    selected.item.finalLanding,
    selected.item.hitSetback
  );

  return selected.item.face;
}
