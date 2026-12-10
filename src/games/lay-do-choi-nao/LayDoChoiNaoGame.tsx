import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Dices,
  Play,
  PlayCircle,
  RotateCcw,
  Sparkles,
  Star,
  Store,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  DifficultyLevel,
  FeedbackMood,
  GameDefinition,
  GameProgressRecord,
  MatchCompletionReward,
  RecordCompletionOptions,
} from '../../types/game';
import {
  AudioUnlockPrompt,
  ClassroomPortraitBanner,
  GameResultScreen,
  GameVolumeControl,
  LearningInfoButton,
  LearningInfoModal,
  PauseGameButton,
  PauseGameModal,
  StageTurnBanner,
  StarRewardStrip,
  TobiHintInlineBar,
  getTurnAnnouncementLabel,
} from '../../components/game-kit';
import { usePausableGameController } from '../../utils/gamePauseController';
import { useViewportLayout } from '../../utils/useViewportLayout';
import {
  calculateStudentFirstTryStars,
  createMatchId,
} from '../../utils/achievements';
import { type HintContext } from '../../utils/hintSystemData';
import { useLearningFeedbackController } from '../../utils/learningFeedback';
import { TobiMascot, TobiVectorSvg } from '../../components/TobiMascot';
import { getMediaAsset } from '../../config/mediaAssets';
import { BunnyTeamSvg, ChickTeamSvg, StudentAvatarSvg } from '../nhat-trung/EggVisuals';
import {
  createSmartDiceTracker,
  markSmartDiceCollectionProgress,
  resetSmartDiceTracker,
  type SmartDiceTracker,
} from '../../utils/smartDice';
import { useGameBgm } from '../../utils/bgmEngine';
import { useGuideVideoMusic } from '../../utils/guideVideoMusic';
import { layDoChoiAudio } from './layDoChoiAudio';
import {
  computeSubtractionForMinuend,
  createAdvancedToyShelf,
  FIXED_MINUEND,
  pickRandomAdvancedMinuend,
  rollFairSixSidedDie,
  rollSmartToyDie,
  SGK_TOY_SHELF,
  TARGET_TOYS_TO_WIN,
  validateAdvancedToyShelf,
  validateToyShelfIntegrity,
} from './toyData';
import {
  BlueDice3D,
  FlyingToyOverlay,
  ToyArtwork,
  ToyBasketPanel,
  ToyShelfSlot,
} from './ToyVisuals';
import type {
  FlyingToyState,
  ToyDiceMotion,
  ToyGameMode,
  ToyGamePhase,
  ToyItem,
  ToyPlayerSide,
} from './types';

interface LayDoChoiNaoGameProps {
  game: GameDefinition;
  progress?: GameProgressRecord;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBackHome: () => void;
  onBackLibrary: (volume: 1 | 2) => void;
  onViewAchievements?: () => void;
  onRecordCompletion: (
    gameId: string,
    level: DifficultyLevel,
    stars: number,
    options?: RecordCompletionOptions
  ) => MatchCompletionReward | undefined;
}

type ScreenStage = 'guide' | 'choose_level' | 'choose_mode' | 'playing';

type PendingConfirmAction =
  | { type: 'restart' }
  | { type: 'back_guide' }
  | { type: 'back_library' };

/**
 * Quy chuẩn nhịp độ gieo xúc xắc chậm rãi & đồng nhất cho tất cả người chơi:
 * - Chờ lượt TOBI trước khi gieo: 1000ms
 * - Giai đoạn 1 (Xoay chậm + lộc cộc): 0 -> 3000ms
 * - Giai đoạn 2 (Giảm tốc từ từ & dừng): 3000 -> 4000ms + "Ting!"
 * - Giai đoạn 3 (Giữ nguyên kết quả cho bé đếm chấm): 4000 -> 7000ms (3000ms)
 * - Thời gian TOBI suy nghĩ trước khi chọn đồ chơi: 2200ms (>= 2s)
 */
const TOBI_PREPARE_MS = 1000;
const ROLL_FACE_CHANGE_MS = [0, 250, 520, 800, 1100, 1420, 1760, 2120, 2500, 2900] as const;
const ROLL_DECELERATE_AT_MS = 3000;
const ROLL_DECEL_FACE_1_MS = 3360;
const ROLL_DECEL_FACE_2_MS = 3700;
const ROLL_STOP_AT_MS = 4000;
const RESULT_HOLD_MS = 3000;
const TOBI_THINK_MS = 2200;

function pickDifferentDieFace(prev: number): number {
  let next = rollFairSixSidedDie();
  if (next === prev) {
    next = (prev % 6) + 1;
  }
  return next;
}

/**
 * TRÒ CHƠI SỐ 10 – LẤY ĐỒ CHƠI NÀO? (MỨC CƠ BẢN – TOÁN 1 TẬP HAI)
 * - Chủ đề: "CỬA HÀNG ĐỒ CHƠI CỦA TOBI"
 * - Sử dụng chính xác 12 món đồ chơi theo SGK (6 ô tô màu vàng + 6 gấu bông xanh lá nhạt có nơ đỏ),
 *   cố định 3 hàng × 4 cột, mỗi món có ID riêng biệt.
 * - Một xúc xắc 3D màu xanh dương 6 mặt chấm trắng, phép trừ cố định: 49 − ?.
 * - Lấy tất cả đồ chơi mang số bằng kết quả còn trên kệ; lấy đủ 6 món trước sẽ chiến thắng.
 * - Quy trình 4 màn hình đồng bộ: Hướng dẫn -> Chọn mức độ -> Chọn hình thức -> Tự động toàn màn hình 16:9.
 */
export function LayDoChoiNaoGame({
  game,
  progress,
  soundEnabled,
  onToggleSound,
  onBackLibrary,
  onViewAchievements,
  onRecordCompletion,
}: LayDoChoiNaoGameProps) {
  const [stage, setStage] = useState<ScreenStage>('guide');
  const [selectedLevel, setSelectedLevel] = useState<DifficultyLevel>('basic');
  const [selectedMode, setSelectedMode] = useState<ToyGameMode | null>(null);
  const [activeMinuend, setActiveMinuend] = useState<number>(FIXED_MINUEND);
  const [shelfToys, setShelfToys] = useState<readonly ToyItem[]>(SGK_TOY_SHELF);

  const { isPortrait, isPhonePortrait } = useViewportLayout();
  const guideVideoRef = useRef<HTMLVideoElement | null>(null);
  const [guideVideoStarted, setGuideVideoStarted] = useState<boolean>(false);
  const guideVideoAsset = useMemo(() => getMediaAsset(game.guideVideoKey), [game.guideVideoKey]);
  const isShelfValid = useMemo(
    () =>
      selectedLevel === 'advanced'
        ? validateAdvancedToyShelf(shelfToys, activeMinuend)
        : validateToyShelfIntegrity(),
    [selectedLevel, shelfToys, activeMinuend]
  );

  // Trạng thái ván chơi
  const [phase, setPhase] = useState<ToyGamePhase>('ready_to_roll');
  const [diceMotion, setDiceMotion] = useState<ToyDiceMotion>('idle');
  const [turn, setTurn] = useState<ToyPlayerSide>('left');
  const [turnId, setTurnId] = useState<number>(0);
  const [dieFace, setDieFace] = useState<number>(1);
  const [rolledDie, setRolledDie] = useState<number | null>(null);
  const [dieJustLanded, setDieJustLanded] = useState<boolean>(false);
  const [equationRevealed, setEquationRevealed] = useState<boolean>(false);

  const [collectedIds, setCollectedIds] = useState<Set<string>>(() => new Set());
  const [leftBasket, setLeftBasket] = useState<ToyItem[]>([]);
  const [rightBasket, setRightBasket] = useState<ToyItem[]>([]);

  const [celebratingToyId, setCelebratingToyId] = useState<string | null>(null);
  const [flyingToy, setFlyingToy] = useState<FlyingToyState | null>(null);
  const [wrongToyId, setWrongToyId] = useState<string | null>(null);
  const [bouncingBasket, setBouncingBasket] = useState<ToyPlayerSide | null>(null);

  const [isTobiThinking, setIsTobiThinking] = useState<boolean>(false);
  const [tobiMood, setTobiMood] = useState<FeedbackMood>('welcome');
  const [statusMessage, setStatusMessage] = useState<string>(
    'Nhấn GIEO XÚC XẮC để bắt đầu lấy đồ chơi nhé!'
  );
  const [winner, setWinner] = useState<ToyPlayerSide | null>(null);
  const [earnedStars, setEarnedStars] = useState<number>(1);
  const [matchReward, setMatchReward] = useState<MatchCompletionReward | null>(null);

  useGameBgm(game.id, stage, phase === 'finished' || Boolean(winner));
  useGuideVideoMusic(game.guideVideoKey, guideVideoRef, stage === 'guide', soundEnabled);
  const [hasRolledInMatch, setHasRolledInMatch] = useState<boolean>(false);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmAction | null>(null);
  const [learningInfoOpen, setLearningInfoOpen] = useState<boolean>(false);
  const pauseCtrl = usePausableGameController();
  const {
    clearAllTimers: clearPauseTimers,
    clearIntervalTask,
    clearTimeoutTask,
    resetAndClearAll,
    scheduleInterval,
    scheduleTimeout: schedulePauseTask,
  } = pauseCtrl;
  const learningFb = useLearningFeedbackController();
  const {
    recordCorrectAttempt: recordLearningCorrect,
    recordWrongAttempt: recordLearningWrong,
    setHelperOpen: setLearningHelperOpen,
    clearBanner: clearLearningBanner,
    clearSideTask: clearLearningSideTask,
    resetMatch: resetLearningMatch,
    getStatsSnapshot: getLearningStatsSnapshot,
  } = learningFb;

  // Refs đồng bộ chống stale closure, ngăn cộng điểm trùng, ngăn gieo trùng và giữ ổn định callback
  const onRecordCompletionRef = useRef(onRecordCompletion);
  onRecordCompletionRef.current = onRecordCompletion;
  const levelRef = useRef<DifficultyLevel>('basic');
  const modeRef = useRef<ToyGameMode | null>(selectedMode);
  const minuendRef = useRef<number>(FIXED_MINUEND);
  const shelfToysRef = useRef<readonly ToyItem[]>(SGK_TOY_SHELF);
  const phaseRef = useRef<ToyGamePhase>('ready_to_roll');
  const turnRef = useRef<ToyPlayerSide>('left');
  const turnIdRef = useRef<number>(0);
  const rolledDieRef = useRef<number | null>(null);
  const rolledTurnIdRef = useRef<number>(-1);
  const collectedIdsRef = useRef<Set<string>>(new Set());
  const leftBasketRef = useRef<ToyItem[]>([]);
  const rightBasketRef = useRef<ToyItem[]>([]);
  const taskCounterRef = useRef<number>(0);
  const currentTaskKeyRef = useRef<string>('');
  const finalActiveElapsedMsRef = useRef<number>(0);
  const matchIdRef = useRef<string>(createMatchId(game.id, 'basic'));
  const recordedWinRef = useRef<boolean>(false);
  const smartDiceTrackerRef = useRef<SmartDiceTracker>(createSmartDiceTracker());

  const toyButtonRefs = useRef<Map<string, HTMLButtonElement | null>>(new Map());
  const leftBasketElRef = useRef<HTMLDivElement | null>(null);
  const rightBasketElRef = useRef<HTMLDivElement | null>(null);

  const sessionTokenRef = useRef<number>(0);

  const setPhaseSync = useCallback((nextPhase: ToyGamePhase) => {
    phaseRef.current = nextPhase;
    setPhase(nextPhase);
  }, []);

  const setTurnSync = useCallback((nextTurn: ToyPlayerSide) => {
    turnRef.current = nextTurn;
    setTurn(nextTurn);
  }, []);

  const setRolledDieSync = useCallback((nextDie: number | null) => {
    rolledDieRef.current = nextDie;
    setRolledDie(nextDie);
  }, []);

  const registerToyRef = useCallback((id: string, el: HTMLButtonElement | null) => {
    if (el) {
      toyButtonRefs.current.set(id, el);
    } else {
      toyButtonRefs.current.delete(id);
    }
  }, []);

  const stopGuideVideo = useCallback(() => {
    const vid = guideVideoRef.current;
    if (vid) {
      vid.pause();
      vid.currentTime = 0;
    }
    setGuideVideoStarted(false);
  }, []);

  useEffect(() => {
    if (stage !== 'guide') {
      stopGuideVideo();
      setLearningInfoOpen(false);
    }
  }, [stage, stopGuideVideo]);

  const clearAllTimers = useCallback(() => {
    sessionTokenRef.current += 1;
    clearPauseTimers();
  }, [clearPauseTimers]);

  const clearAllAndResetPause = useCallback(() => {
    sessionTokenRef.current += 1;
    resetAndClearAll();
  }, [resetAndClearAll]);

  const scheduleTimeout = useCallback(
    (fn: () => void, ms: number) => {
      const token = sessionTokenRef.current;
      return schedulePauseTask(() => {
        if (sessionTokenRef.current !== token) return;
        fn();
      }, ms);
    },
    [schedulePauseTask]
  );

  // Đồng bộ bật/tắt âm thanh
  useEffect(() => {
    layDoChoiAudio.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // Ẩn thanh cuộn của body khi vào không gian toàn màn hình của trò chơi
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Dọn dẹp toàn bộ bộ đếm, hoạt động tự động của TOBI và âm thanh khi thoát
  useEffect(() => {
    const tracker = smartDiceTrackerRef.current;
    return () => {
      stopGuideVideo();
      clearAllAndResetPause();
      layDoChoiAudio.stopAll();
      resetSmartDiceTracker(tracker);
    };
  }, [clearAllAndResetPause, stopGuideVideo]);

  const leftName = selectedMode === 'vs_tobi' ? 'Bé' : 'Đội Gà Con';
  const rightName = selectedMode === 'vs_tobi' ? 'TOBI' : 'Đội Thỏ Trắng';

  const getPlayerName = useCallback((side: ToyPlayerSide, mode: ToyGameMode): string => {
    if (mode === 'vs_tobi') {
      return side === 'left' ? 'Bé' : 'TOBI';
    }
    return side === 'left' ? 'Đội Gà Con' : 'Đội Thỏ Trắng';
  }, []);

  const getRemainingMatchingToys = useCallback((targetValue: number): ToyItem[] => {
    return shelfToysRef.current.filter(
      (toy) => toy.value === targetValue && !collectedIdsRef.current.has(toy.id)
    );
  }, []);

  const measureFlight = useCallback(
    (toy: ToyItem, targetSide: ToyPlayerSide): FlyingToyState | null => {
      const toyEl = toyButtonRefs.current.get(toy.id);
      const basketEl = targetSide === 'left' ? leftBasketElRef.current : rightBasketElRef.current;
      if (!toyEl || !basketEl) return null;

      const fromRect = toyEl.getBoundingClientRect();
      const toRect = basketEl.getBoundingClientRect();

      const fromCenterX = fromRect.left + fromRect.width / 2;
      const fromCenterY = fromRect.top + fromRect.height / 2;
      const toCenterX = toRect.left + toRect.width / 2;
      const toCenterY = toRect.top + toRect.height / 2;

      return {
        toy,
        targetSide,
        fromX: fromRect.left,
        fromY: fromRect.top,
        fromWidth: fromRect.width,
        fromHeight: fromRect.height,
        deltaX: toCenterX - fromCenterX,
        deltaY: toCenterY - fromCenterY,
      };
    },
    []
  );

  // Chuyển lượt an toàn, cấp mã lượt mới và đặt lại đầy đủ trạng thái xúc xắc
  const switchTurnTo = useCallback(
    (nextSide: ToyPlayerSide, activeMode: ToyGameMode) => {
      if (phaseRef.current === 'finished') return;

      const nextTurnId = turnIdRef.current + 1;
      turnIdRef.current = nextTurnId;
      setTurnId(nextTurnId);
      setTurnSync(nextSide);
      setDiceMotion('idle');
      setRolledDieSync(null);
      setDieJustLanded(false);
      setEquationRevealed(false);
      setCelebratingToyId(null);
      setWrongToyId(null);
      setIsTobiThinking(false);
      setPhaseSync('ready_to_roll');
      currentTaskKeyRef.current = '';
      clearLearningSideTask('left');
      clearLearningSideTask('right');
      clearLearningBanner();

      if (activeMode === 'vs_tobi' && nextSide === 'right') {
        setTobiMood('encourage');
        setStatusMessage('Đến lượt TOBI! TOBI chuẩn bị tự động gieo xúc xắc...');
      } else if (
        activeMode === 'two_teams' &&
        nextSide === 'right' &&
        levelRef.current === 'basic'
      ) {
        setTobiMood('welcome');
        setStatusMessage('Đến lượt Đội Thỏ Trắng! Xúc xắc chuẩn bị tự động gieo...');
      } else {
        setTobiMood('welcome');
        const nextName = getPlayerName(nextSide, activeMode);
        setStatusMessage(
          activeMode === 'vs_tobi'
            ? 'Đến lượt Bé! Nhấn GIEO XÚC XẮC nhé!'
            : `Đến lượt ${nextName}! Nhấn GIEO XÚC XẮC nhé!`
        );
      }

      layDoChoiAudio.playTurnSwitch();
    },
    [
      clearLearningBanner,
      clearLearningSideTask,
      getPlayerName,
      setPhaseSync,
      setRolledDieSync,
      setTurnSync,
    ]
  );

  const finishMatch = useCallback(
    (winSide: ToyPlayerSide, activeMode: ToyGameMode) => {
      if (finalActiveElapsedMsRef.current === 0) {
        finalActiveElapsedMsRef.current = pauseCtrl.getActiveElapsedMs();
      }
      clearAllTimers();
      clearLearningBanner();
      setDiceMotion('idle');
      setPhaseSync('finished');
      setWinner(winSide);
      setIsTobiThinking(false);
      setCelebratingToyId(null);
      setFlyingToy(null);
      setWrongToyId(null);
      setTobiMood(activeMode === 'vs_tobi' && winSide === 'right' ? 'encourage' : 'complete');

      const activeLevel = levelRef.current;
      const winName = getPlayerName(winSide, activeMode);
      if (activeMode === 'vs_tobi') {
        if (activeLevel === 'advanced') {
          setStatusMessage(
            winSide === 'left'
              ? 'Chúc mừng bé! Bé đã chinh phục cửa hàng đồ chơi của TOBI!'
              : 'Bé đã rất cố gắng! Cùng TOBI thử sức lần nữa nhé!'
          );
        } else {
          setStatusMessage(
            winSide === 'left'
              ? 'Chúc mừng bé! Bé đã thu thập đủ 6 món đồ chơi rồi!'
              : 'Bé đã rất cố gắng! Cùng TOBI thử lại nhé!'
          );
        }
      } else {
        setStatusMessage(`Chúc mừng ${winName} đã thu thập đủ 6 món đồ chơi trước!`);
      }

      layDoChoiAudio.playVictoryFanfare();

      // Ghi thành tích cá nhân cho chế độ Chơi cùng TOBI (kể cả khi bé chưa thắng)
      if (activeMode === 'vs_tobi') {
        const snapshot = getLearningStatsSnapshot();
        const stars = calculateStudentFirstTryStars({
          evaluatedTasks: snapshot.evaluatedTasks,
          firstTryCorrectTasks: snapshot.firstTryCorrectTasks,
        });
        setEarnedStars(stars);

        if (!recordedWinRef.current) {
          recordedWinRef.current = true;
          const reward = onRecordCompletionRef.current(game.id, activeLevel, stars, {
            matchId: matchIdRef.current,
            didWin: winSide === 'left',
          });
          setMatchReward(reward ?? null);
        }
      }
    },
    [
      clearAllTimers,
      clearLearningBanner,
      game.id,
      getLearningStatsSnapshot,
      getPlayerName,
      pauseCtrl,
      setPhaseSync,
    ]
  );

  const executeCollectToy = useCallback(
    (toy: ToyItem, activeSide: ToyPlayerSide, activeMode: ToyGameMode, dieValue: number) => {
      // Bảo vệ tuyệt đối chống chọn trùng 1 món đồ chơi hoặc bấm liên tục
      if (phaseRef.current === 'finished' || phaseRef.current === 'animating_collect') return;
      if (collectedIdsRef.current.has(toy.id)) return;
      collectedIdsRef.current = new Set(collectedIdsRef.current).add(toy.id);
      markSmartDiceCollectionProgress(smartDiceTrackerRef.current);

      setPhaseSync('animating_collect');
      setIsTobiThinking(false);
      setWrongToyId(null);
      setCelebratingToyId(toy.id);
      setEquationRevealed(true);
      setTobiMood('correct');

      const activeLevel = levelRef.current;
      const currentMinuend = minuendRef.current;
      const answer = computeSubtractionForMinuend(currentMinuend, dieValue);
      const actorName = getPlayerName(activeSide, activeMode);

      if (activeLevel === 'advanced' && toy.expression) {
        setStatusMessage(
          activeMode === 'vs_tobi' && activeSide === 'right'
            ? `TOBI chọn đúng! ${currentMinuend} − ${dieValue} = ${answer} và ${toy.expression} = ${answer}!`
            : `${currentMinuend} − ${dieValue} = ${answer}  •  ${toy.expression} = ${answer} — Hai phép tính có cùng kết quả. Tuyệt vời!`
        );
      } else {
        setStatusMessage(
          activeMode === 'vs_tobi' && activeSide === 'right'
            ? `TOBI chọn đúng ${toy.kind === 'car' ? 'ô tô' : 'gấu bông'} số ${answer}!`
            : `Tuyệt vời! ${FIXED_MINUEND} − ${dieValue} = ${answer}!`
        );
      }
      layDoChoiAudio.playCorrectMelody();

      // Giai đoạn 1 (340ms): Sáng viền xanh + nảy + sao lấp lánh -> Giai đoạn 2: Bay về giỏ (520ms)
      scheduleTimeout(() => {
        const flight = measureFlight(toy, activeSide);
        setCelebratingToyId(null);
        setCollectedIds(new Set(collectedIdsRef.current));

        if (flight) {
          setFlyingToy(flight);
        }
        layDoChoiAudio.playFlySparkle();

        scheduleTimeout(() => {
          setFlyingToy(null);

          // Đưa món đồ chơi vào giỏ tương ứng & làm nảy giỏ + tăng bộ đếm
          let nextCount = 0;
          if (activeSide === 'left') {
            const updated = [...leftBasketRef.current, toy];
            leftBasketRef.current = updated;
            setLeftBasket(updated);
            nextCount = updated.length;
          } else {
            const updated = [...rightBasketRef.current, toy];
            rightBasketRef.current = updated;
            setRightBasket(updated);
            nextCount = updated.length;
          }

          setBouncingBasket(activeSide);
          scheduleTimeout(() => {
            setBouncingBasket((curr) => (curr === activeSide ? null : curr));
          }, 480);

          // Kiểm tra ngay điều kiện chiến thắng (đủ 6 món)
          if (nextCount >= TARGET_TOYS_TO_WIN) {
            finalActiveElapsedMsRef.current = pauseCtrl.getActiveElapsedMs();
            scheduleTimeout(() => {
              finishMatch(activeSide, activeMode);
            }, 340);
            return;
          }

          // Kiểm tra xem trên kệ còn đồ chơi nào cùng kết quả không (không tiết lộ vị trí hay phép tính)
          const remainingSame = getRemainingMatchingToys(answer);
          if (remainingSame.length > 0) {
            if (activeMode === 'vs_tobi' && activeSide === 'right') {
              setIsTobiThinking(true);
              setTobiMood('retry');
              setStatusMessage('TOBI đang quan sát thêm đồ chơi cùng kết quả...');
            } else {
              taskCounterRef.current += 1;
              currentTaskKeyRef.current = `toy-${activeSide}-${turnIdRef.current}-${taskCounterRef.current}`;
              clearLearningBanner();
              setTobiMood('correct');
              if (activeLevel === 'advanced') {
                setStatusMessage(
                  activeMode === 'vs_tobi'
                    ? 'Giỏi quá! Bé hãy tìm thêm đồ chơi có phép tính cùng kết quả nhé!'
                    : `Giỏi quá! ${actorName} hãy tìm thêm đồ chơi có phép tính cùng kết quả nhé!`
                );
              } else {
                setStatusMessage(
                  activeMode === 'vs_tobi'
                    ? 'Giỏi quá! Bé hãy tìm thêm đồ chơi có cùng kết quả nhé!'
                    : `Giỏi quá! ${actorName} hãy tìm thêm đồ chơi có cùng kết quả nhé!`
                );
              }
            }
            setPhaseSync('selecting');
            return;
          }

          // Đã lấy hết đồ chơi phù hợp cho lượt gieo này -> chuyển sang trạng thái chờ đổi lượt
          setPhaseSync('turn_transition');
        }, 520);
      }, 340);
    },
    [
      clearLearningBanner,
      finishMatch,
      getPlayerName,
      getRemainingMatchingToys,
      measureFlight,
      pauseCtrl,
      scheduleTimeout,
      setPhaseSync,
    ]
  );

  // Thực hiện gieo xúc xắc công bằng (1–6) theo chuẩn 7 giây (3s lăn + 1s giảm tốc + Ting! + 3s giữ kết quả)
  const executeRollDice = useCallback(
    (activeSide: ToyPlayerSide, activeMode: ToyGameMode, expectedTurnId?: number) => {
      const currentTurnId = expectedTurnId ?? turnIdRef.current;
      if (
        phaseRef.current !== 'ready_to_roll' ||
        turnIdRef.current !== currentTurnId ||
        rolledTurnIdRef.current === currentTurnId
      ) {
        return;
      }
      rolledTurnIdRef.current = currentTurnId;

      setPhaseSync('rolling');
      setDiceMotion('rolling');
      setHasRolledInMatch(true);
      setRolledDieSync(null);
      setDieJustLanded(false);
      setEquationRevealed(false);
      setWrongToyId(null);
      setCelebratingToyId(null);
      setIsTobiThinking(false);

      const rollerName = getPlayerName(activeSide, activeMode);
      setStatusMessage(`${rollerName} đang gieo xúc xắc...`);
      layDoChoiAudio.playSlowDiceRollSequence();

      const finalDieValue = rollSmartToyDie(
        minuendRef.current,
        shelfToysRef.current,
        collectedIdsRef.current,
        smartDiceTrackerRef.current
      );

      // Giai đoạn 1: Xoay & lăn chậm (0 -> 3000ms)
      ROLL_FACE_CHANGE_MS.forEach((ms) => {
        scheduleTimeout(() => {
          setDieFace((prev) => pickDifferentDieFace(prev));
        }, ms);
      });

      // Giai đoạn 2: Giảm tốc từ từ (3000 -> 4000ms)
      scheduleTimeout(() => {
        setDiceMotion('decelerating');
      }, ROLL_DECELERATE_AT_MS);

      scheduleTimeout(() => {
        setDieFace((prev) => pickDifferentDieFace(prev));
      }, ROLL_DECEL_FACE_1_MS);

      scheduleTimeout(() => {
        setDieFace((prev) => {
          let next = pickDifferentDieFace(prev);
          if (next === finalDieValue) {
            next = (finalDieValue % 6) + 1;
          }
          return next;
        });
      }, ROLL_DECEL_FACE_2_MS);

      // Mốc 4000ms: Dừng hẳn + Ting! + Giữ nguyên kết quả 3 giây cho học sinh đếm chấm
      scheduleTimeout(() => {
        setDieFace(finalDieValue);
        setRolledDieSync(finalDieValue);
        setDieJustLanded(true);
        setDiceMotion('holding');
        setPhaseSync('holding_result');
        layDoChoiAudio.playDiceStopTing();

        setStatusMessage(
          `Xúc xắc dừng ở ${finalDieValue} chấm! Bé cùng đếm và tính ${minuendRef.current} − ${finalDieValue} nhé!`
        );

        // Giai đoạn 3: Giữ kết quả 3000ms rồi mở lựa chọn đồ chơi (tổng 7 giây)
        scheduleTimeout(() => {
          setDiceMotion('idle');
          const activeLevel = levelRef.current;
          const targetAnswer = computeSubtractionForMinuend(minuendRef.current, finalDieValue);
          const matchingToys = getRemainingMatchingToys(targetAnswer);

          if (matchingToys.length === 0) {
            setTobiMood('encourage');
            setStatusMessage(
              activeLevel === 'advanced'
                ? 'Đồ chơi có kết quả này đã được lấy hết rồi!'
                : 'Đồ chơi mang số này đã được lấy hết rồi!'
            );
            setPhaseSync('no_match_pause');
            return;
          }

          if (activeMode === 'vs_tobi' && activeSide === 'right') {
            currentTaskKeyRef.current = '';
            setIsTobiThinking(true);
            setTobiMood('retry');
            setStatusMessage('TOBI đang tính nhẩm và tìm đồ chơi...');
          } else {
            taskCounterRef.current += 1;
            currentTaskKeyRef.current = `toy-${activeSide}-${currentTurnId}-${taskCounterRef.current}`;
            clearLearningBanner();
            setTobiMood('welcome');
            if (activeLevel === 'advanced') {
              setStatusMessage(
                activeMode === 'vs_tobi'
                  ? 'Bé hãy tìm những món đồ chơi có phép tính cùng kết quả nhé!'
                  : `${rollerName} hãy tìm những món đồ chơi có phép tính cùng kết quả nhé!`
              );
            } else {
              setStatusMessage(
                activeMode === 'vs_tobi'
                  ? 'Bé hãy tính nhẩm và chọn đồ chơi ghi kết quả đúng nhé!'
                  : `${rollerName} hãy tính nhẩm và chọn đồ chơi ghi kết quả đúng nhé!`
              );
            }
          }
          setPhaseSync('selecting');
        }, RESULT_HOLD_MS);
      }, ROLL_STOP_AT_MS);
    },
    [
      clearLearningBanner,
      getPlayerName,
      getRemainingMatchingToys,
      scheduleTimeout,
      setPhaseSync,
      setRolledDieSync,
    ]
  );

  // =========================================================================
  // CÁC TÁC VỤ TỰ ĐỘNG THEO TRẠNG THÁI (ĐẢM BẢO KHÔNG BAO GIỜ TREO HAY MẤT LƯỢT)
  // =========================================================================

  // 1. Tự động chuyển lượt sau khi đã lấy hết đồ chơi phù hợp của lượt hiện tại
  useEffect(() => {
    if (
      stage !== 'playing' ||
      !selectedMode ||
      winner !== null ||
      pendingConfirm !== null ||
      phase !== 'turn_transition'
    ) {
      return;
    }
    const nextSide: ToyPlayerSide = turn === 'left' ? 'right' : 'left';
    const timerId = schedulePauseTask(() => {
      switchTurnTo(nextSide, selectedMode);
    }, 750);
    return () => clearTimeoutTask(timerId);
  }, [
    clearTimeoutTask,
    pendingConfirm,
    phase,
    schedulePauseTask,
    selectedMode,
    stage,
    switchTurnTo,
    turn,
    winner,
  ]);

  // 2. Tự động chuyển lượt sau 1,5 giây khi gieo ra số đã hết đồ chơi trên kệ
  useEffect(() => {
    if (
      stage !== 'playing' ||
      !selectedMode ||
      winner !== null ||
      pendingConfirm !== null ||
      phase !== 'no_match_pause'
    ) {
      return;
    }
    const nextSide: ToyPlayerSide = turn === 'left' ? 'right' : 'left';
    const timerId = schedulePauseTask(() => {
      switchTurnTo(nextSide, selectedMode);
    }, 1500);
    return () => clearTimeoutTask(timerId);
  }, [
    clearTimeoutTask,
    pendingConfirm,
    phase,
    schedulePauseTask,
    selectedMode,
    stage,
    switchTurnTo,
    turn,
    winner,
  ]);

  // 3. TỰ ĐỘNG GIEO XÚC XẮC (tách biệt hoàn toàn với cơ chế tự động chọn đồ chơi):
  // - Chơi cùng TOBI (mọi mức): TOBI (right) tự động gieo xúc xắc sau ~1 giây.
  // - Hai đội chơi ở MỨC CƠ BẢN: Đội Thỏ Trắng (right) tự động gieo xúc xắc sau ~1 giây
  //   (nhưng tuyệt đối không tự động chọn đồ chơi; Đội Thỏ Trắng tự tính và tự chọn).
  useEffect(() => {
    const shouldAutoRoll =
      turn === 'right' &&
      (selectedMode === 'vs_tobi' ||
        (selectedLevel === 'basic' && selectedMode === 'two_teams'));

    if (
      stage !== 'playing' ||
      !selectedMode ||
      !shouldAutoRoll ||
      phase !== 'ready_to_roll' ||
      winner !== null ||
      pendingConfirm !== null
    ) {
      return;
    }
    const activeTurnId = turnId;
    const delayMs = TOBI_PREPARE_MS;
    const timerId = schedulePauseTask(() => {
      executeRollDice('right', selectedMode, activeTurnId);
    }, delayMs);
    return () => clearTimeoutTask(timerId);
  }, [
    clearTimeoutTask,
    executeRollDice,
    pendingConfirm,
    phase,
    schedulePauseTask,
    selectedLevel,
    selectedMode,
    stage,
    turn,
    turnId,
    winner,
  ]);

  // 4. CHỈ ÁP DỤNG CHO "CHƠI CÙNG TOBI": TOBI suy nghĩ >= 2 giây rồi lần lượt chọn đồ chơi đúng
  useEffect(() => {
    if (
      stage !== 'playing' ||
      selectedMode !== 'vs_tobi' ||
      turn !== 'right' ||
      phase !== 'selecting' ||
      rolledDie === null ||
      winner !== null ||
      pendingConfirm !== null
    ) {
      return;
    }
    const answer = computeSubtractionForMinuend(minuendRef.current, rolledDie);
    const delayMs = TOBI_THINK_MS;
    const timerId = schedulePauseTask(() => {
      const remaining = getRemainingMatchingToys(answer);
      const nextToy = remaining[0];
      if (nextToy && !collectedIdsRef.current.has(nextToy.id)) {
        executeCollectToy(nextToy, 'right', 'vs_tobi', rolledDie);
      } else {
        switchTurnTo('left', 'vs_tobi');
      }
    }, delayMs);
    return () => clearTimeoutTask(timerId);
  }, [
    clearTimeoutTask,
    collectedIds,
    equationRevealed,
    executeCollectToy,
    getRemainingMatchingToys,
    pendingConfirm,
    phase,
    rolledDie,
    schedulePauseTask,
    selectedMode,
    stage,
    switchTurnTo,
    turn,
    turnId,
    winner,
  ]);

  useEffect(() => {
    if (stage !== 'playing') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (pauseCtrl.isPausedRef.current) return;
      if (phaseRef.current === 'finished' || winner !== null || pendingConfirm) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      e.preventDefault();
      layDoChoiAudio.playButtonPop();
      pauseCtrl.pauseGame();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pauseCtrl, pendingConfirm, stage, winner]);

  // Khởi tạo ván chơi mới sạch sẽ hoàn toàn (cơ bản: cố định 49; nâng cao: chọn ngẫu nhiên N trong {59, 69, 79, 89, 99})
  const startFreshMatch = useCallback(
    (mode: ToyGameMode, level: DifficultyLevel = levelRef.current) => {
      clearAllAndResetPause();
      layDoChoiAudio.stopAll();
      layDoChoiAudio.unlock();

      let nextMinuend: number = FIXED_MINUEND;
      let nextShelf: readonly ToyItem[] = SGK_TOY_SHELF;
      if (level === 'advanced') {
        const advMinuend = pickRandomAdvancedMinuend();
        nextMinuend = advMinuend;
        nextShelf = createAdvancedToyShelf(advMinuend);
      }

      const freshTurnId = turnIdRef.current + 1;
      levelRef.current = level;
      modeRef.current = mode;
      minuendRef.current = nextMinuend;
      shelfToysRef.current = nextShelf;
      phaseRef.current = 'ready_to_roll';
      turnRef.current = 'left';
      turnIdRef.current = freshTurnId;
      rolledDieRef.current = null;
      rolledTurnIdRef.current = -1;
      collectedIdsRef.current = new Set();
      leftBasketRef.current = [];
      rightBasketRef.current = [];
      taskCounterRef.current = 0;
      currentTaskKeyRef.current = '';
      finalActiveElapsedMsRef.current = 0;
      resetLearningMatch();
      matchIdRef.current = createMatchId(game.id, level);
      recordedWinRef.current = false;
      resetSmartDiceTracker(smartDiceTrackerRef.current);

      setSelectedLevel(level);
      setSelectedMode(mode);
      setActiveMinuend(nextMinuend);
      setShelfToys(nextShelf);
      setStage('playing');
      setPhase('ready_to_roll');
      setDiceMotion('idle');
      setTurn('left');
      setTurnId(freshTurnId);
      setDieFace(1);
      setRolledDie(null);
      setDieJustLanded(false);
      setEquationRevealed(false);
      setCollectedIds(new Set());
      setLeftBasket([]);
      setRightBasket([]);
      setCelebratingToyId(null);
      setFlyingToy(null);
      setWrongToyId(null);
      setBouncingBasket(null);
      setIsTobiThinking(false);
      setTobiMood('welcome');
      setWinner(null);
      setEarnedStars(1);
      setMatchReward(null);
      setHasRolledInMatch(false);
      setPendingConfirm(null);
      setStatusMessage(
        mode === 'vs_tobi'
          ? 'Bé đi trước! Nhấn GIEO XÚC XẮC để bắt đầu nhé!'
          : 'Đội Gà Con đi trước! Nhấn GIEO XÚC XẮC để bắt đầu nhé!'
      );
    },
    [clearAllAndResetPause, game.id, resetLearningMatch]
  );

  // Tách biệt hoàn toàn 2 cơ chế:
  // 1) Tự động GIEO XÚC XẮC: TOBI (mọi mức) và Đội Thỏ Trắng ở mức Cơ bản
  // 2) Tự động CHỌN ĐỒ CHƠI: CHỈ TOBI (tuyệt đối không tự động chọn thay Đội Thỏ Trắng)
  const isTobiAutoPickTurn = selectedMode === 'vs_tobi' && turn === 'right';
  const isAutoRollTurn =
    turn === 'right' &&
    (selectedMode === 'vs_tobi' ||
      (selectedLevel === 'basic' && selectedMode === 'two_teams'));
  const canHumanRoll =
    stage === 'playing' &&
    selectedMode !== null &&
    !pauseCtrl.isPaused &&
    !isAutoRollTurn &&
    phase === 'ready_to_roll' &&
    winner === null;
  const canHumanPickToy =
    stage === 'playing' &&
    selectedMode !== null &&
    !pauseCtrl.isPaused &&
    !isTobiAutoPickTurn &&
    phase === 'selecting' &&
    rolledDie !== null &&
    winner === null;

  // Thao tác nhấn nút GIEO XÚC XẮC (hoặc nhấn trực tiếp xúc xắc) của người chơi chủ động gieo
  const handleHumanRollClick = () => {
    if (pauseCtrl.isPausedRef.current) return;
    const activeMode = modeRef.current ?? selectedMode;
    const activeTurn = turnRef.current;
    const currentTurnId = turnIdRef.current;
    if (
      !activeMode ||
      phaseRef.current !== 'ready_to_roll' ||
      rolledTurnIdRef.current === currentTurnId ||
      winner !== null
    ) {
      return;
    }
    // Chặn nhấn thủ công ở lượt tự động gieo xúc xắc (TOBI hoặc Đội Thỏ Trắng ở mức cơ bản)
    const isAutoRollNow =
      activeTurn === 'right' &&
      (activeMode === 'vs_tobi' ||
        (levelRef.current === 'basic' && activeMode === 'two_teams'));
    if (isAutoRollNow) return;

    layDoChoiAudio.unlock();
    layDoChoiAudio.playButtonPop();
    executeRollDice(activeTurn, activeMode, currentTurnId);
  };

  // Thao tác chọn đồ chơi trên kệ của người chơi thực
  const handleSelectToy = (toy: ToyItem) => {
    if (pauseCtrl.isPausedRef.current) return;
    const activeMode = modeRef.current ?? selectedMode;
    const activeTurn = turnRef.current;
    const activeDie = rolledDieRef.current;
    if (!activeMode || phaseRef.current !== 'selecting' || activeDie === null || winner !== null) {
      return;
    }
    if (activeMode === 'vs_tobi' && activeTurn === 'right') return;
    if (collectedIdsRef.current.has(toy.id)) return;

    layDoChoiAudio.unlock();
    const expectedAnswer = computeSubtractionForMinuend(minuendRef.current, activeDie);
    const tKey = currentTaskKeyRef.current || `toy-${activeTurn}-${turnIdRef.current}`;

    if (toy.value === expectedAnswer) {
      const isStudentVsTobi = activeMode === 'vs_tobi' && activeTurn === 'left';
      recordLearningCorrect({
        side: activeTurn,
        taskKey: tKey,
        isHuman: true,
        countTowardsEval: isStudentVsTobi,
        playSound: false,
      });
      executeCollectToy(toy, activeTurn, activeMode, activeDie);
      return;
    }

    // Chọn sai: rung nhẹ, tiếng "boop" nhẹ, không trừ điểm, không mất lượt, không tiết lộ đáp án
    recordLearningWrong({
      side: activeTurn,
      taskKey: tKey,
      isHuman: true,
      playSound: false,
    });
    layDoChoiAudio.playWrongBoop();
    setWrongToyId(toy.id);
    setTobiMood('retry');
    setStatusMessage(
      levelRef.current === 'advanced'
        ? 'Hãy tính lại hai phép tính một lần nữa nhé!'
        : 'Bạn thử tính lại nhé!'
    );
    scheduleTimeout(() => {
      setWrongToyId((curr) => (curr === toy.id ? null : curr));
    }, 480);
  };

  const handleSoundToggle = () => {
    layDoChoiAudio.unlock();
    onToggleSound();
  };

  const handleBackToLibrary = () => {
    stopGuideVideo();
    clearAllAndResetPause();
    resetLearningMatch();
    layDoChoiAudio.stopAll();
    layDoChoiAudio.playButtonPop();
    onBackLibrary(game.volume);
  };

  const requestActionWithConfirm = (action: PendingConfirmAction) => {
    layDoChoiAudio.playButtonPop();
    if (!hasRolledInMatch || phase === 'finished') {
      executeConfirmedAction(action);
      return;
    }
    setPendingConfirm(action);
  };

  const executeConfirmedAction = (action: PendingConfirmAction) => {
    setPendingConfirm(null);
    if (action.type === 'restart') {
      if (selectedMode) startFreshMatch(selectedMode, levelRef.current);
      return;
    }
    if (action.type === 'back_guide') {
      clearAllAndResetPause();
      resetLearningMatch();
      layDoChoiAudio.stopAll();
      resetSmartDiceTracker(smartDiceTrackerRef.current);
      phaseRef.current = 'ready_to_roll';
      turnRef.current = 'left';
      rolledDieRef.current = null;
      rolledTurnIdRef.current = -1;
      setDiceMotion('idle');
      setStage('guide');
      return;
    }
    handleBackToLibrary();
  };

  const computedResult =
    rolledDie !== null ? computeSubtractionForMinuend(activeMinuend, rolledDie) : null;

  // =========================================================================
  // MÀN HÌNH 1: VIDEO HƯỚNG DẪN (GỌN TRONG 1 MÀN HÌNH, TỈ LỆ 16:9)
  // =========================================================================
  if (stage === 'guide') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#FEFCE8] via-[#F0F9FF] to-[#FFF7ED] flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-2.5 sm:py-4 flex flex-col items-center justify-between gap-2 sm:gap-3">
          {/* Thanh trên cùng */}
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={handleBackToLibrary}
              aria-label="Quay lại kho trò chơi"
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Quay lại</span>
            </button>

            <div className="flex items-center gap-2">
              <LearningInfoButton
                onClick={() => {
                  layDoChoiAudio.unlock();
                  layDoChoiAudio.playButtonPop();
                  const vid = guideVideoRef.current;
                  if (vid && !vid.paused) {
                    vid.pause();
                  }
                  setLearningInfoOpen(true);
                }}
              />

              <button
                type="button"
                onClick={handleSoundToggle}
                aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                className="min-w-[38px] min-h-[38px] px-2.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-800 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer"
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-sky-600" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-400" />
                )}
                <span className="hidden sm:inline">{soundEnabled ? 'Âm thanh' : 'Đã tắt'}</span>
              </button>
            </div>
          </div>

          {/* Khu trung tâm: Tiêu đề -> Video 16:9 -> Nút CHƠI NGAY */}
          <div className="w-full flex-1 min-h-0 flex flex-col items-center justify-center gap-2.5 sm:gap-3.5">
            <div className="flex flex-col items-center text-center gap-0.5 shrink-0">
              <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-sky-950 leading-tight">
                LẤY ĐỒ CHƠI NÀO?
              </h1>
              <p className="font-display text-xs sm:text-sm font-extrabold text-sky-700">
                Cùng TOBI tìm hiểu cách chơi nhé!
              </p>
            </div>

            {/* Khung video ngang chuẩn 16:9 (sẵn sàng chèn video thật sau này, không dùng đường dẫn giả) */}
            <div className="ctct-guide-video relative rounded-2xl sm:rounded-3xl border-[3px] border-sky-200 bg-sky-950 shadow-lg shadow-sky-200/60 overflow-hidden shrink-0">
              {guideVideoAsset.src ? (
                <>
                  <video
                    ref={guideVideoRef}
                    src={guideVideoAsset.src}
                    controls
                    playsInline
                    preload="metadata"
                    onPlay={() => setGuideVideoStarted(true)}
                    onEnded={() => setGuideVideoStarted(false)}
                    aria-label="Video TOBI hướng dẫn chơi trò Lấy đồ chơi nào?"
                    className="w-full h-full object-contain block bg-sky-950"
                  />
                  {!guideVideoStarted && (
                    <button
                      type="button"
                      onClick={() => {
                        layDoChoiAudio.unlock();
                        layDoChoiAudio.playButtonPop();
                        const vid = guideVideoRef.current;
                        if (!vid) return;
                        setGuideVideoStarted(true);
                        void vid.play().catch(() => {
                          setGuideVideoStarted(false);
                        });
                      }}
                      aria-label="Phát video hướng dẫn trò chơi Lấy đồ chơi nào?"
                      className="absolute inset-0 flex items-center justify-center bg-slate-950/25 hover:bg-slate-950/35 transition-colors cursor-pointer group"
                    >
                      <span className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-amber-400 group-hover:bg-amber-300 text-slate-950 ring-4 ring-white/85 shadow-xl flex items-center justify-center transition-transform duration-150 group-hover:scale-105 active:scale-95">
                        <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current ml-0.5" />
                      </span>
                    </button>
                  )}
                </>
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#0EA5E9] via-[#38BDF8] to-[#FBBF24] flex flex-col items-center justify-center p-4 text-center text-white">
                  <div className="w-20 h-20 sm:w-28 sm:h-28 drop-shadow-md">
                    <TobiVectorSvg mood="welcome" />
                  </div>
                  <p className="mt-2 font-display text-base sm:text-lg font-black leading-snug drop-shadow-xs">
                    Video TOBI hướng dẫn cách chơi
                  </p>
                  <p className="mt-0.5 text-xs sm:text-sm font-semibold text-white/90">
                    Khung video ngang 16:9 đã sẵn sàng để cập nhật video hướng dẫn
                  </p>
                </div>
              )}
            </div>

            {/* Nút CHƠI NGAY nổi bật ngay dưới video */}
            <button
              type="button"
              onClick={() => {
                stopGuideVideo();
                layDoChoiAudio.unlock();
                layDoChoiAudio.playButtonPop();
                setStage('choose_level');
              }}
              className="min-h-[50px] sm:min-h-[56px] px-8 sm:px-11 py-2.5 rounded-2xl bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 active:scale-95 text-white font-display font-black text-base sm:text-xl tracking-wide inline-flex items-center justify-center gap-2.5 shadow-lg shadow-emerald-600/25 transition-transform duration-150 cursor-pointer shrink-0"
            >
              <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-current shrink-0" />
              <span>CHƠI NGAY</span>
            </button>
          </div>

          <div className="h-1 shrink-0" aria-hidden="true" />
        </div>

        <LearningInfoModal
          game={game}
          isOpen={learningInfoOpen}
          onClose={() => {
            layDoChoiAudio.playButtonPop();
            setLearningInfoOpen(false);
          }}
        />
      </div>
    );
  }

  // =========================================================================
  // MÀN HÌNH 2: CHỌN MỨC ĐỘ (Cơ bản kích hoạt; Nâng cao giữ trạng thái chờ)
  // =========================================================================
  if (stage === 'choose_level') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#FEFCE8] via-[#F0F9FF] to-[#FFF7ED] flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                layDoChoiAudio.playButtonPop();
                setStage('guide');
              }}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Xem lại hướng dẫn</span>
            </button>

            <button
              type="button"
              onClick={handleSoundToggle}
              aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              className="min-w-[38px] min-h-[38px] px-2.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-800 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-sky-600" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
              <span className="hidden sm:inline">{soundEnabled ? 'Âm thanh' : 'Đã tắt'}</span>
            </button>
          </div>

          <div className="w-full flex-1 flex flex-col items-center justify-center gap-4 sm:gap-5">
            <div className="flex flex-col items-center text-center gap-1">
              <TobiMascot mood="welcome" size="sm" />
              <h1 className="font-display text-2xl sm:text-3xl font-black text-slate-900">
                LẤY ĐỒ CHƠI NÀO?
              </h1>
              <p className="font-display text-base sm:text-lg font-extrabold text-sky-800">
                Chọn mức độ chơi
              </p>
            </div>

            <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              {/* CƠ BẢN – BÉ LÀM QUEN: xanh dương pastel + biểu tượng ngôi sao */}
              <button
                type="button"
                onClick={() => {
                  layDoChoiAudio.unlock();
                  layDoChoiAudio.playButtonPop();
                  levelRef.current = 'basic';
                  setSelectedLevel('basic');
                  setSelectedMode(null);
                  setStage('choose_mode');
                }}
                className="group min-h-[144px] sm:min-h-[164px] p-5 rounded-3xl bg-sky-50 hover:bg-sky-100/90 active:scale-[0.98] border-2 border-sky-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-sky-200/85 text-sky-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Star className="w-6 h-6 fill-current" />
                </span>
                <span className="font-display text-lg sm:text-xl font-black text-sky-950">
                  CƠ BẢN – BÉ LÀM QUEN
                </span>
                <span className="text-xs sm:text-sm font-semibold text-sky-700">
                  Gieo xúc xắc, tính nhẩm 49 − ? và chọn đồ chơi
                </span>
                {(progress?.basic.plays ?? 0) > 0 && (
                  <StarRewardStrip earned={progress?.basic.bestStars ?? 0} total={3} size="sm" />
                )}
              </button>

              {/* NÂNG CAO – BÉ CHINH PHỤC: vàng cam pastel + cúp vàng */}
              <button
                type="button"
                onClick={() => {
                  layDoChoiAudio.unlock();
                  layDoChoiAudio.playButtonPop();
                  levelRef.current = 'advanced';
                  setSelectedLevel('advanced');
                  setSelectedMode(null);
                  setStage('choose_mode');
                }}
                className="group min-h-[144px] sm:min-h-[164px] p-5 rounded-3xl bg-amber-50 hover:bg-amber-100/90 active:scale-[0.98] border-2 border-amber-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-amber-200/85 text-amber-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Trophy className="w-6 h-6 fill-amber-400 text-amber-700" />
                </span>
                <span className="font-display text-lg sm:text-xl font-black text-amber-950">
                  NÂNG CAO – BÉ CHINH PHỤC
                </span>
                <span className="text-xs sm:text-sm font-semibold text-amber-800">
                  Tính nhẩm phép trừ và tìm đồ chơi có phép tính cùng kết quả
                </span>
                {(progress?.advanced.plays ?? 0) > 0 && (
                  <StarRewardStrip earned={progress?.advanced.bestStars ?? 0} total={3} size="sm" />
                )}
              </button>
            </div>
          </div>

          <div className="h-1 shrink-0" aria-hidden="true" />
        </div>
      </div>
    );
  }

  // =========================================================================
  // MÀN HÌNH 3: CHỌN HÌNH THỨC CHƠI (CHƠI CÙNG TOBI / HAI ĐỘI CHƠI)
  // =========================================================================
  if (stage === 'choose_mode') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#FEFCE8] via-[#F0F9FF] to-[#FFF7ED] flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                layDoChoiAudio.playButtonPop();
                setStage('choose_level');
              }}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Chọn mức độ</span>
            </button>

            <button
              type="button"
              onClick={handleSoundToggle}
              aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              className="min-w-[38px] min-h-[38px] px-2.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-800 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-sky-600" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
              <span className="hidden sm:inline">{soundEnabled ? 'Âm thanh' : 'Đã tắt'}</span>
            </button>
          </div>

          <div className="w-full flex-1 flex flex-col items-center justify-center gap-4 sm:gap-6">
            <div className="flex flex-col items-center text-center gap-1">
              <p
                className={`font-display text-xs sm:text-sm font-black tracking-wide ${
                  selectedLevel === 'advanced' ? 'text-amber-700' : 'text-sky-700'
                }`}
              >
                {selectedLevel === 'advanced'
                  ? 'NÂNG CAO – BÉ CHINH PHỤC'
                  : 'CƠ BẢN – BÉ LÀM QUEN'}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-black text-slate-900">
                Chọn hình thức chơi
              </h1>
            </div>

            <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              {/* CHƠI CÙNG TOBI: tím pastel */}
              <button
                type="button"
                onClick={() => {
                  layDoChoiAudio.unlock();
                  layDoChoiAudio.playButtonPop();
                  startFreshMatch('vs_tobi', selectedLevel);
                }}
                className="group min-h-[144px] sm:min-h-[164px] p-5 rounded-3xl bg-purple-50 hover:bg-purple-100/90 active:scale-[0.98] border-2 border-purple-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <div className="flex items-center -space-x-2">
                  <StudentAvatarSvg className="w-12 h-12" />
                  <TobiMascot size="xs" />
                </div>
                <span className="font-display text-lg sm:text-xl font-black text-purple-950">
                  CHƠI CÙNG TOBI
                </span>
                <span className="text-xs sm:text-sm font-semibold text-purple-700">
                  Bé thi lấy đủ 6 món đồ chơi cùng TOBI
                </span>
              </button>

              {/* HAI ĐỘI CHƠI: hồng pastel */}
              <button
                type="button"
                onClick={() => {
                  layDoChoiAudio.unlock();
                  layDoChoiAudio.playButtonPop();
                  startFreshMatch('two_teams', selectedLevel);
                }}
                className="group min-h-[144px] sm:min-h-[164px] p-5 rounded-3xl bg-pink-50 hover:bg-pink-100/90 active:scale-[0.98] border-2 border-pink-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <div className="flex items-center -space-x-2">
                  <ChickTeamSvg className="w-12 h-12" />
                  <BunnyTeamSvg className="w-12 h-12" />
                </div>
                <span className="font-display text-lg sm:text-xl font-black text-pink-950">
                  HAI ĐỘI CHƠI
                </span>
                <span className="text-xs sm:text-sm font-semibold text-pink-700">
                  Đội Gà Con &amp; Đội Thỏ Trắng
                </span>
              </button>
            </div>
          </div>

          <div className="h-1 shrink-0" aria-hidden="true" />
        </div>
      </div>
    );
  }

  // =========================================================================
  // MÀN HÌNH 4: BÀN CHƠI TOÀN MÀN HÌNH TỰ ĐỘNG (16:9, KHÔNG CUỘN NGANG/DỌC)
  // =========================================================================
  const activeMode: ToyGameMode = selectedMode ?? 'vs_tobi';
  const rows: Array<readonly ToyItem[]> = [
    shelfToys.slice(0, 4),
    shelfToys.slice(4, 8),
    shelfToys.slice(8, 12),
  ];

  const renderMathEquation = (compact = false) => {
    const sizeClass = compact
      ? 'text-2xl sm:text-3xl'
      : 'text-3xl sm:text-4xl lg:text-5xl';

    if (rolledDie === null) {
      return (
        <div
          className={`font-display font-black tabular-nums tracking-tight text-sky-950 flex items-center justify-center gap-1.5 ${sizeClass}`}
          aria-live="polite"
        >
          <span>{activeMinuend}</span>
          <span className="text-sky-600">−</span>
          <span className="inline-flex items-center justify-center min-w-[1.45em] px-1.5 py-0.5 rounded-lg bg-amber-100 border-2 border-amber-300 text-amber-800">
            ?
          </span>
        </div>
      );
    }

    return (
      <div
        className={`font-display font-black tabular-nums tracking-tight text-sky-950 flex items-center justify-center gap-1.5 ${sizeClass}`}
        aria-live="polite"
      >
        <span>{activeMinuend}</span>
        <span className="text-sky-600">−</span>
        <span className="inline-flex items-center justify-center min-w-[1.25em] px-1.5 py-0.5 rounded-lg bg-blue-100 border-2 border-blue-400 text-blue-900">
          {rolledDie}
        </span>
        <span className="text-sky-600">=</span>
        {equationRevealed && computedResult !== null ? (
          <span className="inline-flex items-center justify-center min-w-[1.65em] px-2 py-0.5 rounded-lg bg-emerald-100 border-2 border-emerald-400 text-emerald-900 animate-star-pop">
            {computedResult}
          </span>
        ) : (
          <span className="inline-flex items-center justify-center min-w-[1.45em] px-1.5 py-0.5 rounded-lg bg-amber-100 border-2 border-amber-300 text-amber-800">
            ?
          </span>
        )}
      </div>
    );
  };

  const renderToyShopShelf = () => (
    <div
      className="flex-1 min-h-0 rounded-2xl border-2 border-amber-300/90 bg-gradient-to-b from-[#FFFDF2] via-[#FFF8E1] to-[#FEF3C7] shadow-inner flex flex-col overflow-hidden"
      aria-label="Kệ cửa hàng đồ chơi của TOBI gồm 12 món đồ chơi"
    >
      {/* Mái hiên cửa hàng đồ chơi xinh xắn */}
      <div className="shrink-0 bg-gradient-to-r from-sky-500 via-sky-400 to-amber-400 px-3 py-1 flex items-center justify-center gap-1.5 text-white shadow-2xs">
        <Store className="w-3.5 h-3.5 lg:w-4 lg:h-4 shrink-0" />
        <span className="font-display font-black text-[11px] sm:text-xs lg:text-sm tracking-wide">
          CỬA HÀNG ĐỒ CHƠI CỦA TOBI
        </span>
        <Sparkles className="w-3.5 h-3.5 lg:w-4 lg:h-4 shrink-0" />
      </div>

      {/* 3 tầng kệ gỗ pastel, mỗi tầng đúng 4 món đồ chơi giữ nguyên vị trí cố định */}
      <div className="flex-1 min-h-0 p-1.5 sm:p-2 flex flex-col gap-1.5">
        {rows.map((rowToys, rowIdx) => (
          <div key={rowIdx} className="flex-1 min-h-0 flex flex-col">
            <div className="flex-1 min-h-0 grid grid-cols-4 gap-1.5 sm:gap-2 px-1">
              {rowToys.map((toy) => (
                <ToyShelfSlot
                  key={toy.id}
                  toy={toy}
                  isCollected={collectedIds.has(toy.id)}
                  isFlyingOut={flyingToy?.toy.id === toy.id}
                  isCelebrating={celebratingToyId === toy.id}
                  isWrong={wrongToyId === toy.id}
                  canClick={canHumanPickToy}
                  registerRef={registerToyRef}
                  onSelect={handleSelectToy}
                />
              ))}
            </div>
            {/* Thanh kệ gỗ pastel bo mềm dưới mỗi hàng */}
            <div
              className="h-2 lg:h-2.5 rounded-full bg-gradient-to-b from-amber-300 to-amber-400/90 border border-amber-500/40 shadow-2xs shrink-0"
              aria-hidden="true"
            />
          </div>
        ))}
      </div>
    </div>
  );

  const activeHintContext: HintContext | null =
    phase === 'selecting' && rolledDie !== null && !isTobiAutoPickTurn
      ? {
          gameId: game.id,
          level: selectedLevel,
          dieValue: rolledDie,
          minuend: activeMinuend,
        }
      : null;

  return (
    <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-br from-[#FEFCE8] via-[#EFF9FF] to-[#FFF1F2] overflow-hidden select-none nhat-trung-viewport">
      <div
        data-game-paused={pauseCtrl.isPaused ? 'true' : 'false'}
        inert={pauseCtrl.isPaused || undefined}
        className="w-full h-full"
      >
      {/* ===================================================================
          BỐ CỤC NGANG 16:9 TOÀN MÀN HÌNH (MÁY TÍNH / BẢNG TƯƠNG TÁC / TABLET)
         =================================================================== */}
      {!isPortrait ? (
        <div className="w-full h-full flex items-center justify-center p-0.5 sm:p-1">
          <div className="tobi-stage-full bg-white/90 backdrop-blur-xs rounded-2xl border-2 border-sky-200/90 shadow-lg px-2 py-1 sm:px-3 sm:py-1.5 flex flex-col gap-1 sm:gap-1.5">
            {/* THANH THÔNG TIN PHÍA TRÊN SIÊU GỌN */}
            <header className="flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5 lg:gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => requestActionWithConfirm({ type: 'back_library' })}
                  className="h-8 sm:h-9 lg:h-10 px-2 sm:px-2.5 lg:px-3 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-slate-800 font-display font-extrabold text-xs lg:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <ChevronLeft className="w-4 h-4 text-sky-600 shrink-0" />
                  <span>Quay lại</span>
                </button>

                <div className="flex items-center gap-1.5 min-w-0">
                  <h1 className="font-display font-black text-xs sm:text-sm lg:text-base text-sky-950 truncate">
                    LẤY ĐỒ CHƠI NÀO?
                  </h1>
                  <span className="hidden md:inline text-sky-300 font-bold" aria-hidden="true">
                    ·
                  </span>
                  <span
                    className={`hidden md:inline font-display font-extrabold text-[11px] lg:text-xs whitespace-nowrap shrink-0 ${
                      selectedLevel === 'advanced' ? 'text-amber-700' : 'text-sky-700'
                    }`}
                  >
                    {selectedLevel === 'advanced'
                      ? 'NÂNG CAO – BÉ CHINH PHỤC'
                      : 'CƠ BẢN – BÉ LÀM QUEN'}
                  </span>
                </div>
              </div>

              {/* Thông báo lượt chơi */}
              <StageTurnBanner
                side={turn}
                mode={activeMode}
                leftName={leftName}
                rightName={rightName}
                finished={phase === 'finished'}
              />

              {/* Nút chức năng bên phải */}
              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => requestActionWithConfirm({ type: 'restart' })}
                  className="h-8 sm:h-9 lg:h-10 px-2 sm:px-2.5 lg:px-3 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 font-display font-extrabold text-xs lg:text-sm inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5 lg:w-4 lg:h-4 shrink-0" />
                  <span>Chơi lại</span>
                </button>

                <button
                  type="button"
                  onClick={() => requestActionWithConfirm({ type: 'back_guide' })}
                  className="h-8 sm:h-9 lg:h-10 px-2 sm:px-2.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-900 font-display font-extrabold text-xs lg:text-sm inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <PlayCircle className="w-4 h-4 text-sky-600 shrink-0" />
                  <span className="hidden xl:inline">Hướng dẫn</span>
                </button>

                <GameVolumeControl
                  soundEnabled={soundEnabled}
                  onToggleSound={handleSoundToggle}
                  tone="sky"
                  size="sm"
                />

                {phase !== 'finished' && !winner && (
                  <PauseGameButton
                    onClick={() => {
                      layDoChoiAudio.playButtonPop();
                      pauseCtrl.pauseGame();
                    }}
                  />
                )}
              </div>
            </header>

            {/* 3 KHU VỰC CHÍNH TỐI ĐA HÓA KỆ ĐỒ CHƠI (15% – 70% – 15%) */}
            <div className="flex-1 min-h-0 grid grid-cols-[minmax(142px,15%)_minmax(0,1fr)_minmax(142px,15%)] gap-2 lg:gap-2.5">
              {/* TRÁI: Giỏ Bé hoặc Đội Gà Con (Đỏ cam) */}
              <ToyBasketPanel
                side="left"
                mode={activeMode}
                name={leftName}
                collectedToys={leftBasket}
                isActiveTurn={phase !== 'finished' && turn === 'left'}
                isWinner={winner === 'left'}
                bouncing={bouncingBasket === 'left'}
                basketRef={(el) => {
                  leftBasketElRef.current = el;
                }}
              />

              {/* GIỮA: Xúc xắc + Nút gieo + Phép tính + Kệ 12 đồ chơi + Khung thông báo */}
              <div className="h-full min-h-0 flex flex-col gap-1.5 lg:gap-2">
                {/* Thanh nhiệm vụ toán học + Xúc xắc 3D + Nút GIEO XÚC XẮC */}
                <div className="shrink-0 rounded-2xl bg-gradient-to-r from-sky-50 via-white to-amber-50 border-2 border-sky-200/90 px-2.5 py-1.5 lg:px-4 lg:py-2 [@media(max-height:560px)]:py-1 flex items-center justify-between gap-2 lg:gap-4 shadow-2xs">
                  {/* Xúc xắc 3D màu xanh dương + Nút GIEO XÚC XẮC */}
                  <div className="flex items-center gap-2.5 lg:gap-3.5 shrink-0">
                    <button
                      type="button"
                      disabled={!canHumanRoll}
                      onClick={handleHumanRollClick}
                      aria-label="Gieo xúc xắc"
                      className={`rounded-2xl transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                        canHumanRoll ? 'cursor-pointer hover:scale-105 active:scale-95' : 'cursor-default'
                      }`}
                    >
                      <BlueDice3D
                        value={dieFace}
                        motion={diceMotion}
                        rolling={phase === 'rolling'}
                        landed={dieJustLanded && phase !== 'rolling'}
                        className="w-16 h-16 sm:w-18 sm:h-18 lg:w-20 lg:h-20 xl:w-24 xl:h-24 [@media(max-height:560px)]:w-11 [@media(max-height:560px)]:h-11"
                      />
                    </button>

                    <button
                      type="button"
                      disabled={!canHumanRoll}
                      onClick={handleHumanRollClick}
                      className={`h-12 sm:h-14 lg:h-15 [@media(max-height:560px)]:h-11 px-4 sm:px-6 lg:px-7 rounded-xl font-display font-black text-sm sm:text-base lg:text-lg xl:text-xl inline-flex items-center justify-center gap-2 shadow-md transition-all whitespace-nowrap shrink-0 ${
                        canHumanRoll
                          ? 'bg-gradient-to-b from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 active:scale-95 text-white shadow-blue-500/30 cursor-pointer ring-2 ring-blue-200'
                          : 'bg-slate-200 text-slate-500 shadow-none cursor-not-allowed'
                      }`}
                    >
                      <Dices className="w-5 h-5 shrink-0" />
                      <span>
                        {phase === 'rolling'
                          ? 'ĐANG GIEO...'
                          : phase === 'holding_result'
                            ? 'ĐẾM CHẤM!'
                            : isTobiAutoPickTurn
                              ? 'LƯỢT TOBI...'
                              : isAutoRollTurn
                                ? 'TỰ ĐỘNG GIEO...'
                                : 'GIEO XÚC XẮC'}
                      </span>
                    </button>
                  </div>

                  {/* Khung phép tính cố định 49 − ? */}
                  <div className="flex-1 min-w-0 rounded-xl bg-white border-2 border-sky-200 px-3 py-1.5 [@media(max-height:560px)]:py-0.5 flex flex-col items-center justify-center shadow-2xs">
                    <span className="font-display text-[11px] lg:text-xs font-extrabold text-sky-600 leading-none mb-0.5">
                      Phép tính
                    </span>
                    {renderMathEquation()}
                  </div>
                </div>

                {/* Kệ 12 món đồ chơi (chiếm diện tích lớn nhất) */}
                {isShelfValid ? renderToyShopShelf() : null}

                {/* Khung thông báo kết quả nhỏ gọn cố định chiều cao + gợi ý 3 mức */}
                <div
                  className={`relative shrink-0 min-h-[44px] [@media(max-height:560px)]:min-h-[36px] rounded-xl border px-3 py-1 flex items-center transition-colors ${
                    learningFb.banner?.mood === 'retry' || wrongToyId
                      ? 'bg-amber-50/95 border-amber-300 text-amber-950'
                      : celebratingToyId || phase === 'finished'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900 animate-tobi-correct-pop'
                        : 'bg-sky-50/90 border-sky-200 text-sky-950'
                  }`}
                >
                  <TobiHintInlineBar
                    banner={
                      !isTobiAutoPickTurn && phase === 'selecting' && learningFb.banner?.mood === 'retry'
                        ? learningFb.banner
                        : null
                    }
                    hintContext={activeHintContext}
                    defaultPrompt={statusMessage}
                    isPaused={pauseCtrl.isPaused}
                    onToggleHelper={setLearningHelperOpen}
                    compact
                    popoverPosition="top"
                  />
                </div>
              </div>

              {/* PHẢI (20%): Giỏ TOBI hoặc Đội Thỏ Trắng */}
              <ToyBasketPanel
                side="right"
                mode={activeMode}
                name={rightName}
                collectedToys={rightBasket}
                isActiveTurn={phase !== 'finished' && turn === 'right'}
                isWinner={winner === 'right'}
                bouncing={bouncingBasket === 'right'}
                tobiMood={tobiMood}
                isTobiThinking={activeMode === 'vs_tobi' && isTobiThinking}
                basketRef={(el) => {
                  rightBasketElRef.current = el;
                }}
              />
            </div>
          </div>
        </div>
      ) : (
        /* ===================================================================
           BỐ CỤC THÍCH ỨNG CHO ĐIỆN THOẠI & IPAD ĐẶT DỌC (KHÔNG CUỘN)
           =================================================================== */
        <div className="w-full h-full flex flex-col p-2 gap-1.5 overflow-hidden">
          {/* Gợi ý xoay ngang điện thoại */}
          {isPhonePortrait && (
            <ClassroomPortraitBanner message="Xoay ngang điện thoại để xem toàn bộ cửa hàng đồ chơi rộng đẹp hơn nhé!" />
          )}

          {/* Thanh điều khiển gọn */}
          <header className="shrink-0 flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={() => requestActionWithConfirm({ type: 'back_library' })}
              className="min-h-[44px] px-2.5 rounded-lg bg-white border border-sky-200 text-slate-800 font-display font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5 text-sky-600" />
              <span>Quay lại</span>
            </button>

            <span className="font-display font-black text-xs text-sky-950 truncate">
              {getTurnAnnouncementLabel({
                side: turn,
                mode: activeMode,
                leftName,
                rightName,
                finished: phase === 'finished',
              })}
            </span>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => requestActionWithConfirm({ type: 'restart' })}
                aria-label="Chơi lại"
                className="w-11 h-11 rounded-lg bg-amber-100 border border-amber-300 text-amber-950 inline-flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleSoundToggle}
                aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                className="w-11 h-11 rounded-lg bg-white border border-sky-200 text-sky-800 inline-flex items-center justify-center cursor-pointer"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              {phase !== 'finished' && !winner && (
                <PauseGameButton
                  onClick={() => {
                    layDoChoiAudio.playButtonPop();
                    pauseCtrl.pauseGame();
                  }}
                />
              )}
            </div>
          </header>

          {/* 2 giỏ đồ chơi xếp ngang phía trên */}
          <div className="shrink-0 grid grid-cols-2 gap-1.5 h-[98px] sm:h-[124px]">
            <ToyBasketPanel
              side="left"
              mode={activeMode}
              name={leftName}
              collectedToys={leftBasket}
              isActiveTurn={phase !== 'finished' && turn === 'left'}
              isWinner={winner === 'left'}
              bouncing={bouncingBasket === 'left'}
              basketRef={(el) => {
                leftBasketElRef.current = el;
              }}
              compact
            />
            <ToyBasketPanel
              side="right"
              mode={activeMode}
              name={rightName}
              collectedToys={rightBasket}
              isActiveTurn={phase !== 'finished' && turn === 'right'}
              isWinner={winner === 'right'}
              bouncing={bouncingBasket === 'right'}
              tobiMood={tobiMood}
              isTobiThinking={activeMode === 'vs_tobi' && isTobiThinking}
              basketRef={(el) => {
                rightBasketElRef.current = el;
              }}
              compact
            />
          </div>

          {/* Xúc xắc + Nút gieo + Phép tính */}
          <div className="shrink-0 rounded-xl bg-white border-2 border-sky-200 p-1.5 sm:p-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!canHumanRoll}
                onClick={handleHumanRollClick}
                aria-label="Gieo xúc xắc"
                className={`rounded-2xl transition-transform ${
                  canHumanRoll ? 'cursor-pointer active:scale-95' : 'cursor-default'
                }`}
              >
                <BlueDice3D
                  value={dieFace}
                  motion={diceMotion}
                  rolling={phase === 'rolling'}
                  landed={dieJustLanded && phase !== 'rolling'}
                  className="w-11 h-11 sm:w-12 sm:h-12"
                />
              </button>
              <button
                type="button"
                disabled={!canHumanRoll}
                onClick={handleHumanRollClick}
                className={`min-h-[44px] px-3 rounded-xl font-display font-black text-xs sm:text-sm inline-flex items-center gap-1 whitespace-nowrap ${
                  canHumanRoll
                    ? 'bg-blue-600 text-white shadow-sm cursor-pointer'
                    : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Dices className="w-4 h-4" />
                <span>
                  {phase === 'rolling'
                    ? 'Đang gieo...'
                    : phase === 'holding_result'
                      ? 'Đếm chấm!'
                      : isTobiAutoPickTurn
                        ? 'Lượt TOBI'
                        : isAutoRollTurn
                          ? 'Tự gieo...'
                          : 'GIEO'}
                </span>
              </button>
            </div>
            <div className="px-2">{renderMathEquation(true)}</div>
          </div>

          {/* Kệ 12 món đồ chơi */}
          <div className="flex-1 min-h-0 flex flex-col">{renderToyShopShelf()}</div>

          {/* Thông báo & gợi ý học tập */}
          <div className="relative shrink-0 rounded-xl bg-sky-50 border border-sky-200 px-3 py-1">
            <TobiHintInlineBar
              banner={
                !isTobiAutoPickTurn && phase === 'selecting' && learningFb.banner?.mood === 'retry'
                  ? learningFb.banner
                  : null
              }
              hintContext={activeHintContext}
              defaultPrompt={statusMessage}
              isPaused={pauseCtrl.isPaused}
              onToggleHelper={setLearningHelperOpen}
              compact
              popoverPosition="top"
            />
          </div>
        </div>
      )}

      {/* Hiệu ứng món đồ chơi bay từ kệ về đúng giỏ người chơi */}
      {flyingToy && <FlyingToyOverlay flying={flyingToy} />}
      </div>

      {/* Hộp xác nhận nhẹ nhàng khi nhấn Chơi lại / Quay lại giữa ván */}
      {pendingConfirm && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Xác nhận thao tác"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white border-2 border-sky-200 p-5 shadow-2xl text-center space-y-4">
            <div className="flex justify-center">
              <TobiMascot mood="welcome" size="sm" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-lg font-black text-slate-900">
                {pendingConfirm.type === 'restart'
                  ? 'Bắt đầu ván chơi mới?'
                  : pendingConfirm.type === 'back_guide'
                    ? 'Quay lại video hướng dẫn?'
                    : 'Thoát khỏi trò chơi?'}
              </h2>
              <p className="text-sm text-slate-600">
                {pendingConfirm.type === 'restart'
                  ? selectedLevel === 'advanced'
                    ? 'Ván mới sẽ chọn ngẫu nhiên số bị trừ và tạo lại 12 đồ chơi phép tính mới.'
                    : 'Toàn bộ 12 món đồ chơi sẽ trở về đúng vị trí ban đầu trên kệ.'
                  : 'Tiến trình ván đang chơi hiện tại sẽ dừng lại.'}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  layDoChoiAudio.playButtonPop();
                  setPendingConfirm(null);
                }}
                className="min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-display font-extrabold text-sm cursor-pointer transition-colors"
              >
                Chơi tiếp
              </button>
              <button
                type="button"
                onClick={() => {
                  layDoChoiAudio.playButtonPop();
                  executeConfirmedAction(pendingConfirm);
                }}
                className="min-h-[44px] rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-display font-extrabold text-sm cursor-pointer transition-colors"
              >
                Đồng ý
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MÀN HÌNH KẾT THÚC ĐỒNG BỘ CHO 12 TRÒ CHƠI */}
      <GameResultScreen
        open={phase === 'finished' && winner !== null}
        gameId={game.id}
        gameTitle="LẤY ĐỒ CHƠI NÀO?"
        level={selectedLevel}
        mode={activeMode}
        outcome={winner === 'right' ? 'right' : 'left'}
        leftSide={{
          name: leftName,
          avatar:
            activeMode === 'two_teams' ? (
              <ChickTeamSvg className="w-6 h-6" />
            ) : (
              <StudentAvatarSvg className="w-6 h-6" />
            ),
          countLabel: `${leftBasket.length}/${TARGET_TOYS_TO_WIN} món đồ chơi`,
        }}
        rightSide={{
          name: rightName,
          avatar:
            activeMode === 'two_teams' ? (
              <BunnyTeamSvg className="w-6 h-6" />
            ) : (
              <TobiMascot mood="welcome" size="xs" className="!w-6 !h-6" />
            ),
          countLabel: `${rightBasket.length}/${TARGET_TOYS_TO_WIN} món đồ chơi`,
        }}
        learningStats={{
          evaluatedTasks: learningFb.stats.evaluatedTasks,
          firstTryCorrectTasks: learningFb.stats.firstTryCorrectTasks,
          activeElapsedMs: finalActiveElapsedMsRef.current,
        }}
        starsEarned={earnedStars}
        bestStarsBefore={
          matchReward?.previousBestStars ?? progress?.[selectedLevel]?.bestStars ?? 0
        }
        isFirstCompletion={(progress?.[selectedLevel]?.plays ?? 0) === 0}
        reward={matchReward}
        soundEnabled={soundEnabled}
        accentHex={game.theme.accentHex}
        onReplay={() => {
          layDoChoiAudio.playButtonPop();
          startFreshMatch(activeMode, selectedLevel);
        }}
        onViewAchievements={
          onViewAchievements
            ? () => {
                stopGuideVideo();
                clearAllAndResetPause();
                layDoChoiAudio.stopAll();
                layDoChoiAudio.playButtonPop();
                onViewAchievements();
              }
            : undefined
        }
        onChangeLevel={() => {
          stopGuideVideo();
          clearAllAndResetPause();
          resetLearningMatch();
          resetSmartDiceTracker(smartDiceTrackerRef.current);
          layDoChoiAudio.stopAll();
          layDoChoiAudio.playButtonPop();
          setWinner(null);
          setPhaseSync('ready_to_roll');
          setStage('choose_level');
        }}
        onExploreOtherGames={handleBackToLibrary}
      />

      <AudioUnlockPrompt soundEnabled={soundEnabled} />

      <PauseGameModal
        isOpen={pauseCtrl.isPaused && stage === 'playing' && phase !== 'finished' && !winner}
        onResume={() => {
          layDoChoiAudio.playButtonPop();
          pauseCtrl.resumeGame();
        }}
        onConfirmRestart={() => {
          layDoChoiAudio.playButtonPop();
          if (selectedMode) startFreshMatch(selectedMode, levelRef.current);
        }}
        onConfirmExit={handleBackToLibrary}
      />
    </div>
  );
}
