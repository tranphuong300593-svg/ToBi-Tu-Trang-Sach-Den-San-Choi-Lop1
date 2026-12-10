import { useCallback, useRef, useState } from 'react';
import type { FeedbackMood } from '../types/game';
import { soundEngine } from './soundEngine';

export type ActiveSide = 'left' | 'right';
export type HintEscalationLevel = 0 | 1 | 2 | 3;

export const RIGHT_FIRST_TRY_POOL = [
  'Chính xác!',
  'Tuyệt vời!',
  'Bạn làm tốt lắm!',
  'Giỏi quá!',
  'Thật xuất sắc!',
  'Tô bi rất tự hào về bạn!',
] as const;

export const RIGHT_AFTER_RETRY_POOL = [
  'Bạn đã làm được rồi!',
  'Sự kiên trì của bạn thật tuyệt vời!',
  'Bạn đã tìm ra cách làm rồi!',
  'Cố gắng thêm một chút là thành công!',
] as const;

export const RIGHT_AFTER_HINT_POOL = [
  'Bạn đã biết cách giải rồi đấy!',
  'Tuyệt vời! Bạn đã tự tìm được kết quả!',
  'Mỗi lần luyện tập là một lần tiến bộ!',
] as const;

export const WRONG_LEVEL1_POOL = [
  'Bạn thử lại nhé!',
  'Cố lên, bạn làm được mà!',
  'Hãy quan sát kĩ hơn nhé!',
  'Suýt đúng rồi! Cùng thử lại nào!',
] as const;

/** Dùng cho kiểm tra tự động đảm bảo không có câu chữ tiêu cực */
export const FORBIDDEN_NEGATIVE_PHRASES = [
  'bạn đã thua',
  'bạn thất bại',
  'bạn chơi kém',
  'bạn chưa giỏi',
  'bạn chậm hơn tobi',
  'sai rồi',
  'thua cuộc',
  'kém quá',
  'quá tệ',
] as const;

function pickRotated(pool: readonly string[], lastText: string | null, cursor: number): string {
  if (pool.length === 0) return '';
  if (pool.length === 1) return pool[0];
  let idx = cursor % pool.length;
  if (pool[idx] === lastText) {
    idx = (idx + 1) % pool.length;
  }
  return pool[idx];
}

export interface TaskAttemptRecord {
  taskKey: string;
  wrongAttempts: number;
  usedHint: boolean;
}

export interface LearningFeedbackBannerState {
  side: ActiveSide;
  taskKey: string;
  mood: FeedbackMood;
  message: string;
  hintLevel: HintEscalationLevel;
  wrongAttempts: number;
  usedHint: boolean;
  helperOpen: boolean;
  isMemoryTip?: boolean;
}

export interface LearningStatsSnapshot {
  evaluatedTasks: number;
  firstTryCorrectTasks: number;
  retriedTasks: number;
}

export interface RecordWrongAttemptInput {
  side: ActiveSide;
  taskKey: string;
  isHuman: boolean;
  playSound?: boolean;
}

export interface RecordCorrectAttemptInput {
  side: ActiveSide;
  taskKey: string;
  isHuman: boolean;
  countTowardsEval?: boolean;
  playSound?: boolean;
}

export function computeHintEscalationLevel(wrongAttempts: number): HintEscalationLevel {
  if (wrongAttempts <= 0) return 0;
  if (wrongAttempts === 1) return 1;
  if (wrongAttempts === 2) return 2;
  return 3;
}

export function selectRightFeedbackMessage(params: {
  wrongAttempts: number;
  usedHint: boolean;
  lastMessage: string | null;
  cursor: number;
}): string {
  const { wrongAttempts, usedHint, lastMessage, cursor } = params;
  if (usedHint) {
    return pickRotated(RIGHT_AFTER_HINT_POOL, lastTextOrNull(lastMessage), cursor);
  }
  if (wrongAttempts > 0) {
    return pickRotated(RIGHT_AFTER_RETRY_POOL, lastTextOrNull(lastMessage), cursor);
  }
  return pickRotated(RIGHT_FIRST_TRY_POOL, lastTextOrNull(lastMessage), cursor);
}

function lastTextOrNull(text: string | null | undefined): string | null {
  return text ?? null;
}

/**
 * Controller dùng chung cho cả 12 trò chơi:
 * - Theo dõi số nhiệm vụ học tập đã đánh giá & số nhiệm vụ đúng ngay lần đầu.
 * - Theo dõi số lần chọn nhầm theo từng nhiệm vụ & từng bên ('left' | 'right'),
 *   không cộng dồn nhầm sang lượt của TOBI hoặc câu mới.
 * - Quản lý thang gợi ý 3 mức:
 *   + Mức 1: động viên nhẹ nhàng ("Bạn thử lại nhé!"...)
 *   + Mức 2: gợi ý hướng suy nghĩ bằng lời gắn dữ liệu thật của câu hiện tại
 *   + Mức 3: mở gợi ý từng bước + nút "TOBI GIÚP BÉ" hiển thị trực quan lớp 1
 */
export function useLearningFeedbackController() {
  const evaluatedTasksRef = useRef(0);
  const firstTryCorrectTasksRef = useRef(0);
  const cursorRef = useRef(0);
  const lastRightMsgRef = useRef<string | null>(null);
  const lastWrongMsgRef = useRef<string | null>(null);

  const sideTaskRef = useRef<Record<ActiveSide, TaskAttemptRecord>>({
    left: { taskKey: '', wrongAttempts: 0, usedHint: false },
    right: { taskKey: '', wrongAttempts: 0, usedHint: false },
  });

  const [stats, setStats] = useState<LearningStatsSnapshot>({
    evaluatedTasks: 0,
    firstTryCorrectTasks: 0,
    retriedTasks: 0,
  });

  const [banner, setBanner] = useState<LearningFeedbackBannerState | null>(null);

  const syncStatsState = useCallback(() => {
    const evaluated = evaluatedTasksRef.current;
    const firstTry = firstTryCorrectTasksRef.current;
    setStats({
      evaluatedTasks: evaluated,
      firstTryCorrectTasks: firstTry,
      retriedTasks: Math.max(0, evaluated - firstTry),
    });
  }, []);

  const recordWrongAttempt = useCallback(
    ({ side, taskKey, isHuman, playSound = true }: RecordWrongAttemptInput): HintEscalationLevel => {
      if (!isHuman) return 0;
      const current = sideTaskRef.current[side];
      const isSameTask = current.taskKey === taskKey && taskKey.length > 0;
      const nextWrong = isSameTask ? current.wrongAttempts + 1 : 1;
      const usedHint = isSameTask ? current.usedHint : false;
      sideTaskRef.current[side] = {
        taskKey,
        wrongAttempts: nextWrong,
        usedHint,
      };
      const level = computeHintEscalationLevel(nextWrong);
      cursorRef.current += 1;
      const msg = pickRotated(WRONG_LEVEL1_POOL, lastWrongMsgRef.current, cursorRef.current);
      lastWrongMsgRef.current = msg;

      if (playSound) {
        soundEngine.playGentleRetry();
      }

      setBanner((prev) => ({
        side,
        taskKey,
        mood: 'retry',
        message: msg,
        hintLevel: level,
        wrongAttempts: nextWrong,
        usedHint,
        helperOpen: isSameTask && prev?.taskKey === taskKey && prev.side === side ? prev.helperOpen : false,
        isMemoryTip: false,
      }));

      return level;
    },
    []
  );

  const recordCorrectAttempt = useCallback(
    ({
      side,
      taskKey,
      isHuman,
      countTowardsEval = true,
      playSound = false,
    }: RecordCorrectAttemptInput): string | null => {
      const current = sideTaskRef.current[side];
      const isSameTask = current.taskKey === taskKey && taskKey.length > 0;
      const wrongAttempts = isSameTask ? current.wrongAttempts : 0;
      const usedHint = isSameTask ? current.usedHint : false;

      // Xóa trạng thái sai của nhiệm vụ vừa giải xong
      sideTaskRef.current[side] = { taskKey: '', wrongAttempts: 0, usedHint: false };

      if (!isHuman) {
        setBanner(null);
        return null;
      }

      if (countTowardsEval) {
        evaluatedTasksRef.current += 1;
        if (wrongAttempts === 0) {
          firstTryCorrectTasksRef.current += 1;
        }
        syncStatsState();
      }

      cursorRef.current += 1;
      const praise = selectRightFeedbackMessage({
        wrongAttempts,
        usedHint,
        lastMessage: lastRightMsgRef.current,
        cursor: cursorRef.current,
      });
      lastRightMsgRef.current = praise;

      if (playSound) {
        soundEngine.playCorrect();
      }

      setBanner({
        side,
        taskKey,
        mood: 'correct',
        message: praise,
        hintLevel: 0,
        wrongAttempts: 0,
        usedHint: false,
        helperOpen: false,
        isMemoryTip: false,
      });

      return praise;
    },
    [syncStatsState]
  );

  /** Ghi nhận phản hồi nhẹ nhàng không phạt cho trò chơi ghép thẻ ghi nhớ */
  const recordMemoryTip = useCallback(
    (side: ActiveSide, taskKey: string, message: string, usedHint = false) => {
      setBanner((prev) => ({
        side,
        taskKey,
        mood: 'encourage',
        message,
        hintLevel: 0,
        wrongAttempts: 0,
        usedHint,
        helperOpen: prev?.taskKey === taskKey && prev.side === side ? prev.helperOpen : false,
        isMemoryTip: true,
      }));
    },
    []
  );

  const setHelperOpen = useCallback((open: boolean) => {
    setBanner((prev) => {
      if (!prev) return prev;
      if (open) {
        const current = sideTaskRef.current[prev.side];
        if (current.taskKey === prev.taskKey) {
          sideTaskRef.current[prev.side] = { ...current, usedHint: true };
        }
      }
      return {
        ...prev,
        usedHint: open ? true : prev.usedHint,
        helperOpen: open,
      };
    });
  }, []);

  const clearBanner = useCallback(() => {
    setBanner(null);
  }, []);

  const clearSideTask = useCallback((side: ActiveSide) => {
    sideTaskRef.current[side] = { taskKey: '', wrongAttempts: 0, usedHint: false };
    setBanner((prev) => (prev && prev.side === side ? null : prev));
  }, []);

  const resetMatch = useCallback(() => {
    evaluatedTasksRef.current = 0;
    firstTryCorrectTasksRef.current = 0;
    sideTaskRef.current = {
      left: { taskKey: '', wrongAttempts: 0, usedHint: false },
      right: { taskKey: '', wrongAttempts: 0, usedHint: false },
    };
    lastRightMsgRef.current = null;
    lastWrongMsgRef.current = null;
    setStats({ evaluatedTasks: 0, firstTryCorrectTasks: 0, retriedTasks: 0 });
    setBanner(null);
  }, []);

  const getStatsSnapshot = useCallback((): LearningStatsSnapshot => {
    const evaluated = evaluatedTasksRef.current;
    const firstTry = firstTryCorrectTasksRef.current;
    return {
      evaluatedTasks: evaluated,
      firstTryCorrectTasks: firstTry,
      retriedTasks: Math.max(0, evaluated - firstTry),
    };
  }, []);

  const getSideWrongAttempts = useCallback((side: ActiveSide, taskKey?: string): number => {
    const rec = sideTaskRef.current[side];
    if (taskKey !== undefined && rec.taskKey !== taskKey) return 0;
    return rec.wrongAttempts;
  }, []);

  return {
    stats,
    banner,
    recordWrongAttempt,
    recordCorrectAttempt,
    recordMemoryTip,
    setHelperOpen,
    clearBanner,
    clearSideTask,
    resetMatch,
    getStatsSnapshot,
    getSideWrongAttempts,
  };
}
