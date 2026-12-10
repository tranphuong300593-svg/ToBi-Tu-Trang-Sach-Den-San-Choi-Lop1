/**
 * Bộ điều khiển TẠM DỪNG / TIẾP TỤC dùng chung cho toàn bộ 12 trò chơi Toán 1.
 * -----------------------------------------------------------------------------
 * Bảo đảm khi tạm dừng:
 * - Không chỉ hiện cửa sổ che màn hình mà thực sự đóng băng toàn bộ timeout, interval,
 *   vòng lặp hoạt ảnh requestAnimationFrame (leo thang / trượt cầu trượt), bộ đếm
 *   thời gian chơi, âm thanh tương tác và nhạc nền bàn chơi.
 * - Khi nhấn TIẾP TỤC CHƠI: tính đúng phần thời gian còn lại (remainingMs) của từng
 *   tác vụ đang dở dang (xúc xắc đang xoay/giữ kết quả, di chuyển từng bước, TOBI suy
 *   nghĩ, bay vật phẩm, lật thẻ...) và chạy tiếp chính xác, không trùng lặp timer,
 *   không bỏ qua bước, không phát sinh lượt/điểm mới.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { bgmEngine } from './bgmEngine';
import { gameAudioMaster } from './gameAudioMaster';

interface TimeoutTask {
  id: number;
  fn: () => void;
  remainingMs: number;
  startedAt: number | null;
  rawId: ReturnType<typeof setTimeout> | null;
}

interface IntervalTask {
  id: number;
  fn: () => void;
  intervalMs: number;
  remainingMs: number;
  startedAt: number | null;
  rawId: ReturnType<typeof setTimeout> | null;
  active: boolean;
}

interface RafTask {
  id: number;
  durationMs: number;
  elapsedMs: number;
  lastFrameAt: number | null;
  onFrame: (progress: number) => void;
  onDone?: () => void;
  rafId: number | null;
  active: boolean;
}

export interface SchedulerTimeProvider {
  now: () => number;
  setTimeout: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  clearTimeout: (id: ReturnType<typeof setTimeout>) => void;
  requestAnimationFrame?: (cb: (now: number) => void) => number;
  cancelAnimationFrame?: (id: number) => void;
}

const defaultTimeProvider: SchedulerTimeProvider = {
  now: () => (typeof performance !== 'undefined' ? performance.now() : Date.now()),
  setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
  clearTimeout: (id) => globalThis.clearTimeout(id),
  requestAnimationFrame:
    typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function'
      ? (cb) => window.requestAnimationFrame(cb)
      : undefined,
  cancelAnimationFrame:
    typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function'
      ? (id) => window.cancelAnimationFrame(id)
      : undefined,
};

/**
 * Bộ lập lịch tác vụ có khả năng đóng băng và chạy tiếp chính xác từng mili-giây.
 * Tách riêng thành lớp thuần TypeScript để dễ kiểm chứng tự động và tái sử dụng an toàn.
 */
export class PausableTaskScheduler {
  private readonly time: SchedulerTimeProvider;
  private isPausedFlag = false;
  private nextId = 1;
  private readonly timeouts = new Map<number, TimeoutTask>();
  private readonly intervals = new Map<number, IntervalTask>();
  private readonly rafs = new Map<number, RafTask>();

  private accumulatedPlayMs = 0;
  private playSegmentStart: number | null;

  constructor(timeProvider: SchedulerTimeProvider = defaultTimeProvider) {
    this.time = timeProvider;
    this.playSegmentStart = this.time.now();
  }

  get paused(): boolean {
    return this.isPausedFlag;
  }

  get activeCount(): { timeouts: number; intervals: number; rafs: number } {
    return {
      timeouts: this.timeouts.size,
      intervals: this.intervals.size,
      rafs: this.rafs.size,
    };
  }

  private startTimeoutTask(task: TimeoutTask): void {
    if (this.isPausedFlag) return;
    task.startedAt = this.time.now();
    task.rawId = this.time.setTimeout(() => {
      this.timeouts.delete(task.id);
      if (this.isPausedFlag) return;
      task.fn();
    }, Math.max(0, task.remainingMs));
  }

  scheduleTimeout = (fn: () => void, ms: number): number => {
    const id = this.nextId++;
    const task: TimeoutTask = {
      id,
      fn,
      remainingMs: Math.max(0, ms),
      startedAt: null,
      rawId: null,
    };
    this.timeouts.set(id, task);
    if (!this.isPausedFlag) {
      this.startTimeoutTask(task);
    }
    return id;
  };

  clearTimeoutTask = (id: number): void => {
    const task = this.timeouts.get(id);
    if (!task) return;
    if (task.rawId !== null) {
      this.time.clearTimeout(task.rawId);
      task.rawId = null;
    }
    this.timeouts.delete(id);
  };

  private armIntervalTask(task: IntervalTask, delayMs: number): void {
    if (!task.active || this.isPausedFlag) return;
    task.remainingMs = Math.max(10, delayMs);
    task.startedAt = this.time.now();
    task.rawId = this.time.setTimeout(() => {
      task.rawId = null;
      task.startedAt = null;
      if (!task.active || this.isPausedFlag) return;
      task.fn();
      if (task.active && !this.isPausedFlag) {
        this.armIntervalTask(task, task.intervalMs);
      }
    }, task.remainingMs);
  }

  scheduleInterval = (fn: () => void, ms: number): number => {
    const id = this.nextId++;
    const safeMs = Math.max(16, ms);
    const task: IntervalTask = {
      id,
      fn,
      intervalMs: safeMs,
      remainingMs: safeMs,
      startedAt: null,
      rawId: null,
      active: true,
    };
    this.intervals.set(id, task);
    if (!this.isPausedFlag) {
      this.armIntervalTask(task, safeMs);
    }
    return id;
  };

  clearIntervalTask = (id: number): void => {
    const task = this.intervals.get(id);
    if (!task) return;
    task.active = false;
    if (task.rawId !== null) {
      this.time.clearTimeout(task.rawId);
      task.rawId = null;
    }
    this.intervals.delete(id);
  };

  private startRafTask(task: RafTask): void {
    if (!task.active || this.isPausedFlag) return;
    const raf = this.time.requestAnimationFrame;
    if (!raf) {
      task.active = false;
      this.rafs.delete(task.id);
      task.onFrame(1);
      task.onDone?.();
      return;
    }
    task.lastFrameAt = this.time.now();
    const tick = (now: number) => {
      if (!task.active || this.isPausedFlag) return;
      if (task.lastFrameAt !== null) {
        task.elapsedMs += Math.max(0, now - task.lastFrameAt);
      }
      task.lastFrameAt = now;

      const progress = Math.min(1, task.elapsedMs / Math.max(1, task.durationMs));
      task.onFrame(progress);

      if (!task.active || this.isPausedFlag) return;
      if (progress < 1) {
        task.rafId = raf(tick);
      } else {
        task.active = false;
        task.rafId = null;
        this.rafs.delete(task.id);
        task.onDone?.();
      }
    };
    task.rafId = raf(tick);
  }

  animateLoop = (
    durationMs: number,
    onFrame: (progress: number) => void,
    onDone?: () => void
  ): number => {
    const id = this.nextId++;
    const task: RafTask = {
      id,
      durationMs: Math.max(1, durationMs),
      elapsedMs: 0,
      lastFrameAt: null,
      onFrame,
      onDone,
      rafId: null,
      active: true,
    };
    this.rafs.set(id, task);
    if (!this.isPausedFlag) {
      this.startRafTask(task);
    }
    return id;
  };

  clearAllTimers = (): void => {
    for (const task of this.timeouts.values()) {
      if (task.rawId !== null) {
        this.time.clearTimeout(task.rawId);
      }
    }
    for (const task of this.intervals.values()) {
      task.active = false;
      if (task.rawId !== null) {
        this.time.clearTimeout(task.rawId);
      }
    }
    for (const task of this.rafs.values()) {
      task.active = false;
      if (task.rafId !== null && this.time.cancelAnimationFrame) {
        this.time.cancelAnimationFrame(task.rafId);
      }
    }
    this.timeouts.clear();
    this.intervals.clear();
    this.rafs.clear();
  };

  pause(): boolean {
    if (this.isPausedFlag) return false;
    this.isPausedFlag = true;

    const now = this.time.now();

    if (this.playSegmentStart !== null) {
      this.accumulatedPlayMs += Math.max(0, now - this.playSegmentStart);
      this.playSegmentStart = null;
    }

    for (const task of this.timeouts.values()) {
      if (task.startedAt !== null) {
        const elapsed = Math.max(0, now - task.startedAt);
        task.remainingMs = Math.max(0, task.remainingMs - elapsed);
        task.startedAt = null;
      }
      if (task.rawId !== null) {
        this.time.clearTimeout(task.rawId);
        task.rawId = null;
      }
    }

    for (const task of this.intervals.values()) {
      if (task.startedAt !== null) {
        const elapsed = Math.max(0, now - task.startedAt);
        task.remainingMs = Math.max(0, task.remainingMs - elapsed);
        task.startedAt = null;
      }
      if (task.rawId !== null) {
        this.time.clearTimeout(task.rawId);
        task.rawId = null;
      }
    }

    for (const task of this.rafs.values()) {
      if (task.lastFrameAt !== null) {
        task.elapsedMs += Math.max(0, now - task.lastFrameAt);
        task.lastFrameAt = null;
      }
      if (task.rafId !== null && this.time.cancelAnimationFrame) {
        this.time.cancelAnimationFrame(task.rafId);
        task.rafId = null;
      }
    }

    return true;
  }

  resume(): boolean {
    if (!this.isPausedFlag) return false;
    this.isPausedFlag = false;
    this.playSegmentStart = this.time.now();

    const timeoutsToResume = Array.from(this.timeouts.values());
    const intervalsToResume = Array.from(this.intervals.values());
    const rafsToResume = Array.from(this.rafs.values());

    for (const task of timeoutsToResume) {
      this.startTimeoutTask(task);
    }
    for (const task of intervalsToResume) {
      if (task.active) {
        this.armIntervalTask(task, task.remainingMs);
      }
    }
    for (const task of rafsToResume) {
      if (task.active) {
        this.startRafTask(task);
      }
    }

    return true;
  }

  resetPlayClock = (): void => {
    this.accumulatedPlayMs = 0;
    this.playSegmentStart = this.isPausedFlag ? null : this.time.now();
  };

  getActiveElapsedMs = (): number => {
    if (this.playSegmentStart === null) {
      return this.accumulatedPlayMs;
    }
    return this.accumulatedPlayMs + Math.max(0, this.time.now() - this.playSegmentStart);
  };

  resetAndClearAll(): void {
    this.isPausedFlag = false;
    this.clearAllTimers();
    this.resetPlayClock();
  }
}

export interface PausableGameController {
  isPaused: boolean;
  isPausedRef: MutableRefObject<boolean>;
  pauseGame: () => void;
  resumeGame: () => void;
  clearAllTimers: () => void;
  resetAndClearAll: () => void;
  scheduleTimeout: (fn: () => void, ms: number) => number;
  clearTimeoutTask: (id: number) => void;
  scheduleInterval: (fn: () => void, ms: number) => number;
  clearIntervalTask: (id: number) => void;
  animateLoop: (
    durationMs: number,
    onFrame: (progress: number) => void,
    onDone?: () => void
  ) => void;
  getActiveElapsedMs: () => number;
  resetPlayClock: () => void;
}

export function usePausableGameController(): PausableGameController {
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const isPausedRef = useRef<boolean>(false);
  const schedulerRef = useRef<PausableTaskScheduler | null>(null);
  if (!schedulerRef.current) {
    schedulerRef.current = new PausableTaskScheduler();
  }

  const pauseGame = useCallback(() => {
    const scheduler = schedulerRef.current;
    if (!scheduler || !scheduler.pause()) return;
    isPausedRef.current = true;
    setIsPaused(true);
    bgmEngine.setGamePaused(true);
    gameAudioMaster.setGamePaused(true);
  }, []);

  const resumeGame = useCallback(() => {
    const scheduler = schedulerRef.current;
    if (!scheduler || !scheduler.resume()) return;
    isPausedRef.current = false;
    setIsPaused(false);
    gameAudioMaster.setGamePaused(false);
    bgmEngine.setGamePaused(false);
  }, []);

  const resetAndClearAll = useCallback(() => {
    schedulerRef.current?.resetAndClearAll();
    isPausedRef.current = false;
    setIsPaused(false);
    gameAudioMaster.setGamePaused(false);
    bgmEngine.setGamePaused(false);
  }, []);

  useEffect(() => {
    const scheduler = schedulerRef.current;
    return () => {
      isPausedRef.current = false;
      scheduler?.resetAndClearAll();
      gameAudioMaster.setGamePaused(false);
      bgmEngine.setGamePaused(false);
    };
  }, []);

  return useMemo(() => {
    const scheduler = schedulerRef.current!;
    return {
      isPaused,
      isPausedRef,
      pauseGame,
      resumeGame,
      clearAllTimers: scheduler.clearAllTimers,
      resetAndClearAll,
      scheduleTimeout: scheduler.scheduleTimeout,
      clearTimeoutTask: scheduler.clearTimeoutTask,
      scheduleInterval: scheduler.scheduleInterval,
      clearIntervalTask: scheduler.clearIntervalTask,
      animateLoop: scheduler.animateLoop,
      getActiveElapsedMs: scheduler.getActiveElapsedMs,
      resetPlayClock: scheduler.resetPlayClock,
    };
  }, [isPaused, pauseGame, resetAndClearAll, resumeGame]);
}
