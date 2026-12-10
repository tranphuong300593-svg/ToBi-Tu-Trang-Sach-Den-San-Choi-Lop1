import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Compass,
  Dices,
  Play,
  RotateCcw,
  Sparkles,
  Star,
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
  PlayerTurnBadge,
  StageTurnBanner,
  StarRewardStrip,
  TobiHintInlineBar,
  getPlayerCardFrameClasses,
} from '../../components/game-kit';
import { TobiMascot, TobiVectorSvg } from '../../components/TobiMascot';
import { getMediaAsset } from '../../config/mediaAssets';
import { BunnyTeamSvg, ChickTeamSvg, StudentAvatarSvg } from '../nhat-trung/EggVisuals';
import {
  calculateStudentFirstTryStars,
  createMatchId,
  type RecordCompletionOptions,
} from '../../utils/achievements';
import type { HintContext } from '../../utils/hintSystemData';
import { useLearningFeedbackController } from '../../utils/learningFeedback';
import {
  createSmartDiceTracker,
  markSmartDiceCollectionProgress,
  resetSmartDiceTracker,
  type SmartDiceTracker,
} from '../../utils/smartDice';
import { useGameBgm } from '../../utils/bgmEngine';
import { useGuideVideoMusic } from '../../utils/guideVideoMusic';
import { usePausableGameController } from '../../utils/gamePauseController';
import { useViewportLayout } from '../../utils/useViewportLayout';
import { batGaAudio } from './batGaAudio';
import {
  getBatGaCell,
  getChickenByNumber,
  pickDifferentDieFace,
  rollSmartBatGaDie,
  START_CELL_ID,
  TARGET_CHICKENS_TO_WIN,
  TOTAL_BAT_GA_CELLS,
  TOTAL_CHICKENS,
  validateBatGaBoardIntegrity,
} from './batGaData';
import {
  BatGaFarmBoardSvg,
  ChickenBasketSvg,
  FarmerPawnSvg,
  WhiteBlackDice3D,
} from './BatGaVisuals';
import type {
  BatGaChicken,
  BatGaDiceMotion,
  BatGaGameMode,
  BatGaGamePhase,
  BatGaMatchOutcome,
  BatGaPlayerSide,
  CatchChickenSelection,
  ChickenFlightEffect,
} from './types';

interface BatGaGameProps {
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
  | { type: 'back_library' };

const CORRECT_PRAISES = [
  'Tuyệt vời! Bé đã bắt đúng gà!',
  'Hoan hô! Thêm một chú gà nữa!',
  'Chính xác! Bé tính nhẩm thật giỏi!',
  'Bé là người nông dân tài ba!',
] as const;

/**
 * Quy chuẩn thời gian gieo xúc xắc chậm rãi & bước chân thống nhất toàn website:
 * - Chờ lượt TOBI trước khi gieo: 1000ms
 * - Giai đoạn 1: Xúc xắc trắng xoay 3000ms + tiếng lộc cộc
 * - Giai đoạn 2: Giảm tốc từ từ 1000ms (3000 -> 4000ms) + dừng đúng mặt + tiếng Ting!
 * - Giai đoạn 3: Giữ kết quả ít nhất 3000ms (4000 -> 7000ms) để học sinh đếm số chấm
 * - Giai đoạn 4: Quân cờ di chuyển liên tục đúng số ô (550ms/bước), chỉ dừng tại ô cuối cùng
 */
const TOBI_PREPARE_MS = 1000;
const ROLL_FACE_CHANGE_MS = [0, 250, 520, 800, 1100, 1420, 1760, 2120, 2500, 2900] as const;
const ROLL_DECELERATE_AT_MS = 3000;
const ROLL_DECEL_FACE_1_MS = 3360;
const ROLL_DECEL_FACE_2_MS = 3700;
const ROLL_STOP_AT_MS = 4000;
const RESULT_HOLD_MS = 3000;
const FARMER_STEP_MS = 550;
const TOBI_THINK_MS = 2200;
const CATCH_OBSERVE_BASIC_MS = 1600;
const CATCH_OBSERVE_ADVANCED_MS = 2000;
const CATCH_FLIGHT_MS = 950;
const ALREADY_CAUGHT_HOLD_MS = 2000;
const VICTORY_MODAL_DELAY_MS = 450;

export function BatGaGame({
  game,
  progress,
  soundEnabled,
  onToggleSound,
  onBackLibrary,
  onViewAchievements,
  onRecordCompletion,
}: BatGaGameProps) {
  const [stage, setStage] = useState<ScreenStage>('guide');
  const [selectedLevel, setSelectedLevel] = useState<DifficultyLevel>('basic');
  const [selectedMode, setSelectedMode] = useState<BatGaGameMode | null>(null);

  const { isPortrait, isPhonePortrait } = useViewportLayout();
  const guideVideoRef = useRef<HTMLVideoElement | null>(null);
  const [guideVideoStarted, setGuideVideoStarted] = useState<boolean>(false);
  const [guideVideoEnded, setGuideVideoEnded] = useState<boolean>(false);
  const [learningInfoOpen, setLearningInfoOpen] = useState<boolean>(false);
  const guideVideoAsset = useMemo(() => getMediaAsset(game.guideVideoKey), [game.guideVideoKey]);
  const isBoardDataValid = useMemo(() => validateBatGaBoardIntegrity(), []);

  // Trạng thái cốt lõi
  const [phase, setPhase] = useState<BatGaGamePhase>('ready_to_roll');
  const [diceMotion, setDiceMotion] = useState<BatGaDiceMotion>('idle');
  const [turn, setTurn] = useState<BatGaPlayerSide>('left');
  const [turnId, setTurnId] = useState<number>(0);

  const [dieFace, setDieFace] = useState<number>(1);
  const [rolledDots, setRolledDots] = useState<number | null>(null);
  const [dieJustLanded, setDieJustLanded] = useState<boolean>(false);

  // Vị trí hai quân cờ độc lập (0..21)
  const [leftPos, setLeftPos] = useState<number>(START_CELL_ID);
  const [rightPos, setRightPos] = useState<number>(START_CELL_ID);
  const [movingSide, setMovingSide] = useState<BatGaPlayerSide | null>(null);
  const [highlightedCellId, setHighlightedCellId] = useState<number | null>(null);
  const [stepProgress, setStepProgress] = useState<{ completed: number; total: number } | null>(
    null
  );

  // Quản lý 10 con gà và 2 giỏ gà
  const [leftBasket, setLeftBasket] = useState<BatGaChicken[]>([]);
  const [rightBasket, setRightBasket] = useState<BatGaChicken[]>([]);
  const [caughtChickenIds, setCaughtChickenIds] = useState<string[]>([]);
  const [bouncingBasketSide, setBouncingBasketSide] = useState<BatGaPlayerSide | null>(null);

  // Trạng thái nhiệm vụ & phản hồi tại ô dừng chân cuối cùng
  const [selectionState, setSelectionState] = useState<CatchChickenSelection | null>(null);
  const [pendingCorrectChickenId, setPendingCorrectChickenId] = useState<string | null>(null);
  const [flightEffect, setFlightEffect] = useState<ChickenFlightEffect | null>(null);
  const [catchFeedback, setCatchFeedback] = useState<{
    praise: string;
    completedEquation: string;
    chickenEquation: string | null;
  } | null>(null);
  const [pauseInfo, setPauseInfo] = useState<{
    expressionLabel: string | null;
    message: string;
  } | null>(null);

  const [isTobiThinking, setIsTobiThinking] = useState<boolean>(false);
  const [tobiMood, setTobiMood] = useState<FeedbackMood>('welcome');
  const [statusBanner, setStatusBanner] = useState<string>(
    'Nhấn GIEO XÚC XẮC để đưa người nông dân đi bắt gà nhé!'
  );

  const [outcome, setOutcome] = useState<BatGaMatchOutcome | null>(null);
  const [earnedStars, setEarnedStars] = useState<number>(1);
  const [matchReward, setMatchReward] = useState<MatchCompletionReward | null>(null);

  useGameBgm(game.id, stage, phase === 'finished' || Boolean(outcome));
  useGuideVideoMusic(game.guideVideoKey, guideVideoRef, stage === 'guide', soundEnabled);
  const pauseCtrl = usePausableGameController();
  const { clearTimeoutTask, scheduleTimeout: schedulePauseTask } = pauseCtrl;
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
  const [hasRolledInMatch, setHasRolledInMatch] = useState<boolean>(false);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmAction | null>(null);

  // Refs bảo vệ timer, Smart Dice, bước di chuyển & chống trùng thao tác
  const matchSessionRef = useRef<number>(0);
  const rolledTurnIdRef = useRef<number>(-1);
  const selectedLevelRef = useRef<DifficultyLevel>('basic');
  const modeRef = useRef<BatGaGameMode | null>(null);
  const phaseRef = useRef<BatGaGamePhase>('ready_to_roll');
  const turnRef = useRef<BatGaPlayerSide>('left');
  const leftPosRef = useRef<number>(START_CELL_ID);
  const rightPosRef = useRef<number>(START_CELL_ID);
  const caughtIdsRef = useRef<string[]>([]);
  const leftBasketRef = useRef<BatGaChicken[]>([]);
  const rightBasketRef = useRef<BatGaChicken[]>([]);
  const totalStepsRef = useRef<number>(0);
  const stepsCompletedRef = useRef<number>(0);
  const remainingStepsRef = useRef<number>(0);
  const studentEvaluatedTasksRef = useRef<number>(0);
  const studentFirstTryCorrectRef = useRef<number>(0);
  const taskWrongAttemptRef = useRef<boolean>(false);
  const taskCounterRef = useRef<number>(0);
  const currentTaskKeyRef = useRef<string>('');
  const finalActiveElapsedMsRef = useRef<number>(0);
  const matchIdRef = useRef<string>(createMatchId(game.id, 'basic'));
  const completionRecordedRef = useRef<boolean>(false);
  const selectionRef = useRef<CatchChickenSelection | null>(null);
  const smartDiceTrackerRef = useRef<SmartDiceTracker>(createSmartDiceTracker());
  const onRecordCompletionRef = useRef(onRecordCompletion);
  onRecordCompletionRef.current = onRecordCompletion;

  const advanceOneStepRef = useRef<(side: BatGaPlayerSide, mode: BatGaGameMode) => void>(
    () => {}
  );
  const handleSelectChickenRef = useRef<(chicken: BatGaChicken, initiatedByTobi?: boolean) => void>(
    () => {}
  );

  const clearAllTimers = pauseCtrl.clearAllTimers;
  const resetAndClearAll = pauseCtrl.resetAndClearAll;

  const scheduleTimeout = useCallback(
    (fn: () => void, ms: number) => {
      const capturedSession = matchSessionRef.current;
      return schedulePauseTask(() => {
        if (matchSessionRef.current !== capturedSession) return;
        fn();
      }, ms);
    },
    [schedulePauseTask]
  );

  const stopGuideVideo = useCallback(() => {
    const vid = guideVideoRef.current;
    if (vid) {
      try {
        vid.pause();
        vid.currentTime = 0;
      } catch {
        // Bỏ qua lỗi media khi unmount
      }
    }
    setGuideVideoStarted(false);
    setGuideVideoEnded(false);
  }, []);

  useEffect(() => {
    if (stage !== 'guide') {
      stopGuideVideo();
      setLearningInfoOpen(false);
    }
  }, [stage, stopGuideVideo]);

  useEffect(() => {
    batGaAudio.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    return () => {
      matchSessionRef.current += 1;
      resetAndClearAll();
      stopGuideVideo();
      batGaAudio.stopAll();
      resetSmartDiceTracker(smartDiceTrackerRef.current);
    };
  }, [resetAndClearAll, stopGuideVideo]);

  const getPlayerName = useCallback(
    (mode: BatGaGameMode | null, side: BatGaPlayerSide): string => {
      if (mode === 'two_teams') {
        return side === 'left' ? 'Đội Gà Con' : 'Đội Thỏ Trắng';
      }
      return side === 'left' ? 'Bé' : 'TOBI';
    },
    []
  );

  const leftName = getPlayerName(selectedMode, 'left');
  const rightName = getPlayerName(selectedMode, 'right');
  const remainingChickensCount = TOTAL_CHICKENS - caughtChickenIds.length;
  const isTobiTurn = selectedMode === 'vs_tobi' && turn === 'right';

  const triggerVictory = useCallback(
    (
      mode: BatGaGameMode,
      winnerSide: BatGaPlayerSide,
      finalLeftCount: number,
      finalRightCount: number
    ) => {
      finalActiveElapsedMsRef.current = pauseCtrl.getActiveElapsedMs();
      clearAllTimers();
      clearLearningBanner();
      phaseRef.current = 'finished';
      remainingStepsRef.current = 0;
      selectionRef.current = null;

      setPhase('finished');
      setDiceMotion('idle');
      setMovingSide(null);
      setIsTobiThinking(false);
      setSelectionState(null);
      setPendingCorrectChickenId(null);
      setFlightEffect(null);
      setPauseInfo(null);
      setTobiMood(mode === 'vs_tobi' && winnerSide === 'right' ? 'encourage' : 'complete');

      const winName = getPlayerName(mode, winnerSide);
      setStatusBanner(
        mode === 'vs_tobi'
          ? winnerSide === 'left'
            ? 'CHÚC MỪNG! BẠN ĐÃ BẮT ĐƯỢC 5 CHÚ GÀ!'
            : 'TOBI đã bắt đủ 5 chú gà! Bé đã rất cố gắng!'
          : `${winName} đã bắt được ${TARGET_CHICKENS_TO_WIN} chú gà và giành chiến thắng!`
      );
      batGaAudio.playVictoryFanfare();

      if (mode === 'vs_tobi') {
        const snap = getLearningStatsSnapshot();
        const stars = calculateStudentFirstTryStars({
          evaluatedTasks: snap.evaluatedTasks || studentEvaluatedTasksRef.current,
          firstTryCorrectTasks:
            snap.evaluatedTasks > 0 ? snap.firstTryCorrectTasks : studentFirstTryCorrectRef.current,
        });
        setEarnedStars(stars);
        if (!completionRecordedRef.current) {
          completionRecordedRef.current = true;
          const reward = onRecordCompletionRef.current(game.id, selectedLevelRef.current, stars, {
            matchId: matchIdRef.current,
            didWin: winnerSide === 'left',
          });
          setMatchReward(reward ?? null);
        }
      }

      scheduleTimeout(() => {
        setOutcome({
          winner: winnerSide,
          leftCount: finalLeftCount,
          rightCount: finalRightCount,
        });
      }, VICTORY_MODAL_DELAY_MS);
    },
    [clearAllTimers, clearLearningBanner, game.id, getLearningStatsSnapshot, getPlayerName, pauseCtrl, scheduleTimeout]
  );

  const switchToNextTurn = useCallback(
    (nextTurn: BatGaPlayerSide, mode: BatGaGameMode) => {
      if (phaseRef.current === 'finished') return;

      turnRef.current = nextTurn;
      phaseRef.current = 'ready_to_roll';
      totalStepsRef.current = 0;
      stepsCompletedRef.current = 0;
      remainingStepsRef.current = 0;
      selectionRef.current = null;
      clearLearningBanner();
      clearLearningSideTask(nextTurn);

      setTurn(nextTurn);
      setPhase('ready_to_roll');
      setDiceMotion('idle');
      setRolledDots(null);
      setDieJustLanded(false);
      setMovingSide(null);
      setHighlightedCellId(null);
      setStepProgress(null);
      setSelectionState(null);
      setPendingCorrectChickenId(null);
      setFlightEffect(null);
      setCatchFeedback(null);
      setPauseInfo(null);
      setBouncingBasketSide(null);
      setIsTobiThinking(false);
      setTurnId((prev) => prev + 1);
      setTobiMood('encourage');
      batGaAudio.playTurnSwitch();

      const nextName = getPlayerName(mode, nextTurn);
      if (mode === 'vs_tobi' && nextTurn === 'right') {
        setStatusBanner('ĐẾN LƯỢT TOBI!');
      } else {
        setStatusBanner(`Đến lượt ${nextName}! Hãy nhấn GIEO XÚC XẮC nhé!`);
      }
    },
    [clearLearningBanner, clearLearningSideTask, getPlayerName]
  );

  const startFreshMatch = useCallback(
    (mode: BatGaGameMode, levelOverride?: DifficultyLevel) => {
      matchSessionRef.current += 1;
      stopGuideVideo();
      resetAndClearAll();
      batGaAudio.stopAll();

      const activeLevel = levelOverride ?? selectedLevelRef.current;
      selectedLevelRef.current = activeLevel;
      setSelectedLevel(activeLevel);
      modeRef.current = mode;
      phaseRef.current = 'ready_to_roll';
      turnRef.current = 'left';
      leftPosRef.current = START_CELL_ID;
      rightPosRef.current = START_CELL_ID;
      caughtIdsRef.current = [];
      leftBasketRef.current = [];
      rightBasketRef.current = [];
      rolledTurnIdRef.current = -1;
      totalStepsRef.current = 0;
      stepsCompletedRef.current = 0;
      remainingStepsRef.current = 0;
      studentEvaluatedTasksRef.current = 0;
      studentFirstTryCorrectRef.current = 0;
      taskWrongAttemptRef.current = false;
      taskCounterRef.current = 0;
      currentTaskKeyRef.current = '';
      finalActiveElapsedMsRef.current = 0;
      resetLearningMatch();
      matchIdRef.current = createMatchId(game.id, activeLevel);
      completionRecordedRef.current = false;
      selectionRef.current = null;
      resetSmartDiceTracker(smartDiceTrackerRef.current);

      setSelectedMode(mode);
      setStage('playing');
      setPhase('ready_to_roll');
      setDiceMotion('idle');
      setTurn('left');
      setTurnId(1);
      setDieFace(1);
      setRolledDots(null);
      setDieJustLanded(false);
      setLeftPos(START_CELL_ID);
      setRightPos(START_CELL_ID);
      setMovingSide(null);
      setHighlightedCellId(null);
      setStepProgress(null);
      setLeftBasket([]);
      setRightBasket([]);
      setCaughtChickenIds([]);
      setBouncingBasketSide(null);
      setSelectionState(null);
      setPendingCorrectChickenId(null);
      setFlightEffect(null);
      setCatchFeedback(null);
      setPauseInfo(null);
      setIsTobiThinking(false);
      setOutcome(null);
      setEarnedStars(1);
      setMatchReward(null);
      setHasRolledInMatch(false);
      setPendingConfirm(null);
      setTobiMood('welcome');
      setStatusBanner(
        mode === 'vs_tobi'
          ? 'Đến lượt Bé! Nhấn GIEO XÚC XẮC để đi bắt gà cùng TOBI!'
          : 'Đến lượt Đội Gà Con! Nhấn GIEO XÚC XẮC để bắt đầu bắt gà!'
      );
    },
    [game.id, resetAndClearAll, resetLearningMatch, stopGuideVideo]
  );

  /**
   * CHỈ thực hiện nhiệm vụ toán học khi quân cờ đã đi đủ số chấm và dừng tại ô cuối cùng.
   */
  const handleFinalLanding = useCallback(
    (landedCellId: number, side: BatGaPlayerSide, mode: BatGaGameMode) => {
      if (phaseRef.current === 'finished') return;

      const cell = getBatGaCell(landedCellId);
      setMovingSide(null);
      setHighlightedCellId(cell.id);

      // Trường hợp 1: Dừng đúng ô XUẤT PHÁT (ID 0) -> thông báo ngắn & chuyển lượt
      if (cell.kind === 'start' || cell.result === null) {
        phaseRef.current = 'already_caught_pause';
        setPhase('already_caught_pause');
        selectionRef.current = null;
        setSelectionState(null);
        setPauseInfo({
          expressionLabel: null,
          message: 'Về ô XUẤT PHÁT rồi! Không có phép tính ở đây, chúng mình chuyển lượt nhé!',
        });
        setStatusBanner('Về ô XUẤT PHÁT! Chuyển lượt sang bạn tiếp theo nhé!');
        setTobiMood('encourage');

        scheduleTimeout(() => {
          if (phaseRef.current === 'finished') return;
          const nextSide: BatGaPlayerSide = side === 'left' ? 'right' : 'left';
          switchToNextTurn(nextSide, mode);
        }, ALREADY_CAUGHT_HOLD_MS);
        return;
      }

      const level = selectedLevelRef.current;
      const matchingChicken = getChickenByNumber(cell.result, level);
      if (!matchingChicken) {
        const nextSide: BatGaPlayerSide = side === 'left' ? 'right' : 'left';
        switchToNextTurn(nextSide, mode);
        return;
      }

      // Trường hợp 2: Con gà mang kết quả của ô dừng chân ĐÃ BỊ BẮT -> thông báo & chuyển lượt
      if (caughtIdsRef.current.includes(matchingChicken.id)) {
        phaseRef.current = 'already_caught_pause';
        setPhase('already_caught_pause');
        selectionRef.current = null;
        setSelectionState(null);
        setPauseInfo({
          expressionLabel: cell.label,
          message:
            level === 'advanced'
              ? `Chưa có gà phù hợp tại ô dừng chân (${cell.label}) vì gà ${matchingChicken.displayLabel} đã được bắt rồi. Chuyển lượt nhé!`
              : `Ôi! Chú gà số ${cell.result} (${cell.label} = ${cell.result}) đã được bắt rồi. Chuyển lượt nhé!`,
        });
        setStatusBanner(
          level === 'advanced'
            ? `Chưa có gà phù hợp tại ô ${cell.label}! Chúng mình chuyển lượt nhé!`
            : `Chú gà số ${cell.result} đã được bắt rồi! Chúng mình chuyển lượt nhé!`
        );
        setTobiMood('encourage');

        scheduleTimeout(() => {
          if (phaseRef.current === 'finished') return;
          const nextSide: BatGaPlayerSide = side === 'left' ? 'right' : 'left';
          switchToNextTurn(nextSide, mode);
        }, ALREADY_CAUGHT_HOLD_MS);
        return;
      }

      // Trường hợp 3: Còn gà phù hợp trong sân nuôi gà -> Mở pha bắt gà tại ô dừng chân cuối
      phaseRef.current = 'selecting_chicken';
      setPhase('selecting_chicken');
      setPauseInfo(null);
      setCatchFeedback(null);

      const nextSelection: CatchChickenSelection = {
        cellId: cell.id,
        expressionLabel: cell.label,
        targetNumber: cell.result,
        wrongAttempts: 0,
        lastWrongChickenId: null,
      };
      selectionRef.current = nextSelection;
      setSelectionState(nextSelection);

      const actorName = getPlayerName(mode, side);
      if (mode === 'vs_tobi' && side === 'right') {
        setIsTobiThinking(true);
        setTobiMood('encourage');
        setStatusBanner(
          level === 'advanced'
            ? `TOBI đang tính nhẩm ${cell.label} để tìm chú gà có cùng kết quả...`
            : `TOBI đang tính nhẩm ${cell.label} = ? để bắt gà...`
        );

        scheduleTimeout(() => {
          if (phaseRef.current !== 'selecting_chicken' || turnRef.current !== 'right') return;
          handleSelectChickenRef.current(matchingChicken, true);
        }, TOBI_THINK_MS);
      } else {
        taskWrongAttemptRef.current = false;
        taskCounterRef.current += 1;
        currentTaskKeyRef.current = `batga-${side}-${cell.id}-${taskCounterRef.current}`;
        clearLearningBanner();
        setIsTobiThinking(false);
        setTobiMood('encourage');
        setStatusBanner(
          level === 'advanced'
            ? `${actorName} hãy tìm con gà có phép tính cùng kết quả với ${cell.label}!`
            : `${actorName} hãy tính ${cell.label} và chọn con gà thích hợp!`
        );
      }
    },
    [clearLearningBanner, getPlayerName, scheduleTimeout, switchToNextTurn]
  );

  /**
   * Di chuyển quân cờ liên tục đúng số ô xúc xắc (550ms/bước) qua vòng lặp 0..21.
   * TUYỆT ĐỐI KHÔNG dừng lại hay hỏi phép tính ở các ô đi qua.
   */
  const advanceOneStep = useCallback(
    (side: BatGaPlayerSide, mode: BatGaGameMode) => {
      if (phaseRef.current === 'finished') return;

      if (remainingStepsRef.current <= 0) {
        const landedId = side === 'left' ? leftPosRef.current : rightPosRef.current;
        handleFinalLanding(landedId, side, mode);
        return;
      }

      const currentId = side === 'left' ? leftPosRef.current : rightPosRef.current;
      const nextId = (currentId + 1) % TOTAL_BAT_GA_CELLS;

      stepsCompletedRef.current += 1;
      remainingStepsRef.current -= 1;

      phaseRef.current = 'moving';
      setPhase('moving');
      setMovingSide(side);
      setSelectionState(null);
      setPauseInfo(null);
      setIsTobiThinking(false);
      setStepProgress({
        completed: stepsCompletedRef.current,
        total: totalStepsRef.current,
      });

      if (side === 'left') {
        leftPosRef.current = nextId;
        setLeftPos(nextId);
      } else {
        rightPosRef.current = nextId;
        setRightPos(nextId);
      }

      setHighlightedCellId(nextId);
      batGaAudio.playFarmerStep(stepsCompletedRef.current - 1);
      setStatusBanner(
        `Đang di chuyển... (${stepsCompletedRef.current}/${totalStepsRef.current} bước)`
      );

      scheduleTimeout(() => {
        if (phaseRef.current === 'finished') return;
        if (remainingStepsRef.current > 0) {
          advanceOneStepRef.current(side, mode);
        } else {
          handleFinalLanding(nextId, side, mode);
        }
      }, FARMER_STEP_MS);
    },
    [handleFinalLanding, scheduleTimeout]
  );

  /**
   * Xử lý khi người chơi (hoặc TOBI) nhấn chọn 1 con gà trên bàn chơi:
   * - Kiểm tra bằng giá trị số học (chicken.numberValue === currentSelection.targetNumber), không dùng eval.
   * - Đúng: phát sáng gà + tích xanh + gà kêu + 4 nốt nhạc + hiển thị "6 + 3 = 9" (~1.6s),
   *   rồi gà vỗ cánh bay theo đường cong về giỏ, tăng bộ đếm, kiểm tra 5/5 con gà -> thắng ngay hoặc chuyển lượt.
   * - Sai: gà lắc nhẹ + tiếng Boop + nhắc "Bé hãy tính lại và thử nhé!", không trừ điểm, không chuyển lượt.
   */
  const handleSelectChicken = useCallback(
    (chicken: BatGaChicken, initiatedByTobi = false) => {
      if (pauseCtrl.isPausedRef.current) return;
      const mode = modeRef.current;
      if (!mode || phaseRef.current !== 'selecting_chicken') return;

      const activeTurn = turnRef.current;
      if (mode === 'vs_tobi' && activeTurn === 'right' && !initiatedByTobi) return;
      if (caughtIdsRef.current.includes(chicken.id)) return;

      const currentSelection = selectionRef.current;
      if (!currentSelection) return;

      batGaAudio.playChickenTapClick();

      const level = selectedLevelRef.current;
      const isHumanActor = mode === 'two_teams' || (activeTurn === 'left' && !initiatedByTobi);
      const taskKey = currentTaskKeyRef.current || `batga-${activeTurn}-${currentSelection.cellId}`;

      if (chicken.numberValue === currentSelection.targetNumber) {
        if (mode === 'vs_tobi' && activeTurn === 'left' && !initiatedByTobi) {
          studentEvaluatedTasksRef.current += 1;
          if (!taskWrongAttemptRef.current) {
            studentFirstTryCorrectRef.current += 1;
          }
        }
        const dynamicPraise = recordLearningCorrect({
          side: activeTurn,
          taskKey,
          isHuman: isHumanActor,
          countTowardsEval: isHumanActor,
        });
        // KHÓA NGAY LẬP TỨC chống nhấn chọn trùng lặp hoặc bắt nhiều gà trong 1 lượt
        phaseRef.current = 'catching';
        markSmartDiceCollectionProgress(smartDiceTrackerRef.current);
        setPhase('catching');
        setIsTobiThinking(false);
        setTobiMood('correct');
        setPendingCorrectChickenId(chicken.id);
        batGaAudio.playChickenCatchSuccess(chicken.kind);

        const praise =
          level === 'advanced'
            ? initiatedByTobi
              ? `TOBI đã bắt chú gà ${chicken.displayLabel}!`
              : `${dynamicPraise ?? 'Tuyệt vời!'} Hai phép tính có cùng kết quả!`
            : initiatedByTobi
              ? `TOBI đã bắt đúng chú gà số ${chicken.numberValue}!`
              : dynamicPraise ?? CORRECT_PRAISES[Math.floor(Math.random() * CORRECT_PRAISES.length)];
        const completedEq = `${currentSelection.expressionLabel} = ${currentSelection.targetNumber}`;
        const chickenEq =
          level === 'advanced' ? `${chicken.displayLabel} = ${chicken.numberValue}` : null;

        setCatchFeedback({
          praise,
          completedEquation: completedEq,
          chickenEquation: chickenEq,
        });
        setStatusBanner(
          chickenEq
            ? `${completedEq} · ${chickenEq}. ${praise}`
            : `${completedEq}. ${praise}`
        );

        const observeDelayMs =
          level === 'advanced' ? CATCH_OBSERVE_ADVANCED_MS : CATCH_OBSERVE_BASIC_MS;

        // Giai đoạn A (~1.6–2.0s): Giữ kết quả phép tính & dấu tích xanh để cả lớp quan sát
        scheduleTimeout(() => {
          if (phaseRef.current === 'finished') return;

          setPendingCorrectChickenId(null);
          setFlightEffect({
            chicken,
            targetSide: activeTurn,
            expressionLabel: currentSelection.expressionLabel,
          });

          const nextCaughtIds = [...caughtIdsRef.current, chicken.id];
          caughtIdsRef.current = nextCaughtIds;
          setCaughtChickenIds(nextCaughtIds);

          let updatedCount = 0;
          if (activeTurn === 'left') {
            const nextBasket = [...leftBasketRef.current, chicken];
            leftBasketRef.current = nextBasket;
            updatedCount = nextBasket.length;
            setLeftBasket(nextBasket);
          } else {
            const nextBasket = [...rightBasketRef.current, chicken];
            rightBasketRef.current = nextBasket;
            updatedCount = nextBasket.length;
            setRightBasket(nextBasket);
          }

          setBouncingBasketSide(activeTurn);
          batGaAudio.playChickenFlyAndScore(updatedCount >= TARGET_CHICKENS_TO_WIN);

          // Giai đoạn B (~0.95s): Gà bay theo đường cong vào giỏ -> kiểm tra thắng 5/5 hoặc chuyển lượt
          scheduleTimeout(() => {
            if (phaseRef.current === 'finished') return;
            setFlightEffect(null);
            setBouncingBasketSide(null);

            if (updatedCount >= TARGET_CHICKENS_TO_WIN) {
              triggerVictory(
                mode,
                activeTurn,
                leftBasketRef.current.length,
                rightBasketRef.current.length
              );
              return;
            }

            const nextSide: BatGaPlayerSide = activeTurn === 'left' ? 'right' : 'left';
            switchToNextTurn(nextSide, mode);
          }, CATCH_FLIGHT_MS);
        }, observeDelayMs);

        return;
      }

      // CHỌN SAI GÀ: lắc nhẹ gà, giữ nguyên vị trí & lượt, cho học sinh tính lại + gợi ý 3 mức
      if (mode === 'vs_tobi' && activeTurn === 'left' && !initiatedByTobi) {
        taskWrongAttemptRef.current = true;
      }
      batGaAudio.playWrongBoop();
      recordLearningWrong({
        side: activeTurn,
        taskKey,
        isHuman: isHumanActor,
        playSound: false,
      });
      setTobiMood('retry');
      setStatusBanner(
        level === 'advanced'
          ? 'Hãy quan sát kĩ cả hai phép tính nhé!'
          : 'Bạn thử lại nhé!'
      );
      setSelectionState((prev) => {
        const updated = prev
          ? {
              ...prev,
              wrongAttempts: prev.wrongAttempts + 1,
              lastWrongChickenId: chicken.id,
            }
          : prev;
        selectionRef.current = updated;
        return updated;
      });
    },
    [
      pauseCtrl.isPausedRef,
      recordLearningCorrect,
      recordLearningWrong,
      scheduleTimeout,
      switchToNextTurn,
      triggerVictory,
    ]
  );

  useEffect(() => {
    advanceOneStepRef.current = advanceOneStep;
  }, [advanceOneStep]);

  useEffect(() => {
    handleSelectChickenRef.current = handleSelectChicken;
  }, [handleSelectChicken]);

  /**
   * Chu trình GIEO XÚC XẮC TRẮNG CHẤM ĐEN (~7 giây):
   * - 0 -> 3000ms: Xúc xắc xoay và lăn chậm + tiếng lộc cộc
   * - 3000 -> 4000ms: Giảm tốc từ từ + dừng đúng mặt Smart Dice + tiếng Ting!
   * - 4000 -> 7000ms: Giữ nguyên kết quả ít nhất 3 giây để học sinh đếm số chấm
   * - Từ 7000ms: Quân cờ bắt đầu di chuyển từng ô đúng bằng số chấm
   */
  const executeRollDice = useCallback(
    (initiatedByTobi = false) => {
      if (pauseCtrl.isPausedRef.current) return;
      const mode = modeRef.current;
      if (!mode) return;
      if (phaseRef.current !== 'ready_to_roll') return;
      if (rolledTurnIdRef.current === turnId) return;

      const activeTurn = turnRef.current;
      if (mode === 'vs_tobi' && activeTurn === 'right' && !initiatedByTobi) return;
      if (mode === 'two_teams' && initiatedByTobi) return;

      batGaAudio.unlock();
      rolledTurnIdRef.current = turnId;
      phaseRef.current = 'rolling';

      setPhase('rolling');
      setDiceMotion('rolling');
      setRolledDots(null);
      setDieJustLanded(false);
      setHasRolledInMatch(true);
      setSelectionState(null);
      setPendingCorrectChickenId(null);
      setFlightEffect(null);
      setCatchFeedback(null);
      setPauseInfo(null);
      setStepProgress(null);
      setHighlightedCellId(null);

      const activePos = activeTurn === 'left' ? leftPosRef.current : rightPosRef.current;
      const chosenDots = rollSmartBatGaDie(
        activePos,
        caughtIdsRef.current,
        smartDiceTrackerRef.current,
        Math.random,
        selectedLevelRef.current
      );
      const actorName = getPlayerName(mode, activeTurn);
      setTobiMood('encourage');
      setStatusBanner(
        initiatedByTobi ? 'TOBI đang gieo xúc xắc...' : `${actorName} đang gieo xúc xắc...`
      );
      batGaAudio.playSlowDiceRollSequence();

      let previewFace = dieFace;
      ROLL_FACE_CHANGE_MS.forEach((delayMs) => {
        scheduleTimeout(() => {
          previewFace = pickDifferentDieFace(previewFace);
          setDieFace(previewFace);
        }, delayMs);
      });

      scheduleTimeout(() => {
        setDiceMotion('decelerating');
      }, ROLL_DECELERATE_AT_MS);

      scheduleTimeout(() => {
        previewFace = pickDifferentDieFace(previewFace);
        setDieFace(previewFace);
      }, ROLL_DECEL_FACE_1_MS);

      scheduleTimeout(() => {
        previewFace = pickDifferentDieFace(chosenDots);
        setDieFace(previewFace);
      }, ROLL_DECEL_FACE_2_MS);

      scheduleTimeout(() => {
        phaseRef.current = 'holding_result';
        setPhase('holding_result');
        setDiceMotion('holding');
        setDieFace(chosenDots);
        setRolledDots(chosenDots);
        setDieJustLanded(true);
        batGaAudio.playDiceStopTing();
        setTobiMood('encourage');

        const rollMsg =
          mode === 'vs_tobi' && activeTurn === 'left'
            ? `Bạn gieo được ${chosenDots} chấm! Cùng đếm nhé!`
            : `${actorName} gieo được ${chosenDots} chấm!`;
        setStatusBanner(rollMsg);

        scheduleTimeout(() => {
          totalStepsRef.current = chosenDots;
          stepsCompletedRef.current = 0;
          remainingStepsRef.current = chosenDots;
          advanceOneStepRef.current(activeTurn, mode);
        }, RESULT_HOLD_MS);
      }, ROLL_STOP_AT_MS);
    },
    [dieFace, getPlayerName, pauseCtrl.isPausedRef, scheduleTimeout, turnId]
  );

  // CHỈ DUY NHẤT TOBI trong chế độ CHƠI CÙNG TOBI được tự động gieo xúc xắc (sau 1 giây)
  useEffect(() => {
    if (stage !== 'playing') return;
    if (selectedMode !== 'vs_tobi') return;
    if (turn !== 'right') return;
    if (phase !== 'ready_to_roll') return;
    if (outcome) return;

    const capturedSession = matchSessionRef.current;
    const timer = schedulePauseTask(() => {
      if (matchSessionRef.current !== capturedSession) return;
      if (
        modeRef.current !== 'vs_tobi' ||
        turnRef.current !== 'right' ||
        phaseRef.current !== 'ready_to_roll'
      ) {
        return;
      }
      executeRollDice(true);
    }, TOBI_PREPARE_MS);

    return () => clearTimeoutTask(timer);
  }, [clearTimeoutTask, executeRollDice, outcome, phase, schedulePauseTask, selectedMode, stage, turn, turnId]);

  useEffect(() => {
    if (stage !== 'playing') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (pauseCtrl.isPausedRef.current) return;
      if (phaseRef.current === 'finished' || outcome || pendingConfirm) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      batGaAudio.playButtonPop();
      pauseCtrl.pauseGame();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [outcome, pauseCtrl, pendingConfirm, stage]);

  const handleSoundToggle = () => {
    batGaAudio.unlock();
    onToggleSound();
  };

  const handleBackToLibrary = () => {
    matchSessionRef.current += 1;
    stopGuideVideo();
    resetAndClearAll();
    batGaAudio.stopAll();
    batGaAudio.playButtonPop();
    onBackLibrary(game.volume);
  };

  const requestActionWithConfirm = (action: PendingConfirmAction) => {
    batGaAudio.playButtonPop();
    if (!hasRolledInMatch || phase === 'finished') {
      executeConfirmedAction(action);
      return;
    }
    setPendingConfirm(action);
  };

  const executeConfirmedAction = (action: PendingConfirmAction) => {
    setPendingConfirm(null);
    if (action.type === 'restart') {
      if (selectedMode) startFreshMatch(selectedMode);
      return;
    }
    handleBackToLibrary();
  };

  const canHumanRoll =
    !pauseCtrl.isPaused &&
    phase === 'ready_to_roll' &&
    !outcome &&
    isBoardDataValid &&
    !(selectedMode === 'vs_tobi' && turn === 'right');

  const canHumanSelectChicken =
    !pauseCtrl.isPaused &&
    phase === 'selecting_chicken' &&
    !outcome &&
    !(selectedMode === 'vs_tobi' && turn === 'right');

  const rollButtonLabel =
    phase === 'rolling'
      ? 'ĐANG GIEO...'
      : phase === 'holding_result'
        ? `${rolledDots ?? ''} CHẤM!`
        : phase === 'moving'
          ? 'ĐANG ĐI...'
          : phase === 'selecting_chicken' || phase === 'catching'
            ? 'BẮT GÀ NÀO!'
            : isTobiTurn
              ? 'LƯỢT TOBI...'
              : 'GIEO XÚC XẮC';

  // =========================================================================
  // MÀN HÌNH 1: VIDEO TOBI HƯỚNG DẪN CÁCH CHƠI + NÚT CHƠI NGAY
  // =========================================================================
  if (stage === 'guide') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#ECFCCB] via-[#FFFBEB] to-[#FEF3C7] flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-2.5 sm:py-4 flex flex-col items-center justify-between gap-2 sm:gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={handleBackToLibrary}
              aria-label="Quay lại kho trò chơi"
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-amber-50 border border-amber-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Quay lại</span>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <LearningInfoButton
                onClick={() => {
                  batGaAudio.playButtonPop();
                  const vid = guideVideoRef.current;
                  if (vid && !vid.paused) {
                    try {
                      vid.pause();
                      setGuideVideoStarted(false);
                    } catch {
                      // Bỏ qua lỗi media khi tạm dừng
                    }
                  }
                  setLearningInfoOpen(true);
                }}
              />
              <button
                type="button"
                onClick={handleSoundToggle}
                aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                className="min-w-[40px] min-h-[40px] px-3 rounded-xl bg-white hover:bg-amber-50 border border-amber-200 text-slate-800 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-amber-600" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-400" />
                )}
                <span className="hidden sm:inline">{soundEnabled ? 'Âm thanh' : 'Đã tắt'}</span>
              </button>
            </div>
          </div>

          <div className="w-full flex-1 min-h-0 flex flex-col items-center justify-center gap-2.5 sm:gap-3.5">
            <div className="flex flex-col items-center text-center gap-0.5 shrink-0">
              <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-slate-900 leading-tight">
                BẮT GÀ
              </h1>
              <p className="font-display text-xs sm:text-sm font-extrabold text-amber-800">
                Cùng TOBI khám phá trang trại vui nhộn nhé!
              </p>
            </div>

            <div className="ctct-guide-video relative rounded-2xl sm:rounded-3xl border-[3px] border-amber-300 bg-lime-950 shadow-lg shadow-amber-200/60 overflow-hidden shrink-0">
              {guideVideoAsset.src ? (
                <>
                  <video
                    ref={guideVideoRef}
                    src={guideVideoAsset.src}
                    controls
                    playsInline
                    preload="metadata"
                    onPlay={() => {
                      setGuideVideoStarted(true);
                      setGuideVideoEnded(false);
                    }}
                    onEnded={() => {
                      setGuideVideoStarted(false);
                      setGuideVideoEnded(true);
                    }}
                    aria-label="Video TOBI hướng dẫn chơi trò Bắt gà"
                    className="w-full h-full object-contain block bg-lime-950"
                  />
                  {!guideVideoStarted && (
                    <button
                      type="button"
                      onClick={() => {
                        batGaAudio.unlock();
                        batGaAudio.playButtonPop();
                        const vid = guideVideoRef.current;
                        if (!vid) return;
                        if (vid.ended || guideVideoEnded) {
                          vid.currentTime = 0;
                        }
                        setGuideVideoStarted(true);
                        setGuideVideoEnded(false);
                        void vid.play().catch(() => {
                          setGuideVideoStarted(false);
                        });
                      }}
                      aria-label={
                        guideVideoEnded
                          ? 'Xem lại video hướng dẫn trò chơi Bắt gà'
                          : 'Phát video hướng dẫn trò chơi Bắt gà'
                      }
                      className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/25 hover:bg-slate-950/35 transition-colors cursor-pointer group"
                    >
                      <span className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-amber-400 group-hover:bg-amber-300 text-slate-950 ring-4 ring-white/85 shadow-xl flex items-center justify-center transition-transform duration-150 group-hover:scale-105 active:scale-95">
                        {guideVideoEnded ? (
                          <RotateCcw className="w-7 h-7 sm:w-8 sm:h-8" />
                        ) : (
                          <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current ml-0.5" />
                        )}
                      </span>
                      {guideVideoEnded && (
                        <span className="px-3.5 py-1 rounded-full bg-white/95 text-slate-900 font-display font-extrabold text-xs sm:text-sm shadow-md">
                          Xem lại video
                        </span>
                      )}
                    </button>
                  )}
                </>
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#65A30D] via-[#84CC16] to-[#F59E0B] flex flex-col items-center justify-center p-4 text-center text-white">
                  <div className="flex items-center justify-center gap-3 sm:gap-5">
                    <FarmerPawnSvg side="left" active className="w-14 h-16 sm:w-16 sm:h-20 drop-shadow-md" />
                    <div className="w-20 h-20 sm:w-24 sm:h-24 drop-shadow-md">
                      <TobiVectorSvg mood="welcome" />
                    </div>
                    <WhiteBlackDice3D value={4} className="w-14 h-14 sm:w-16 sm:h-16" />
                    <FarmerPawnSvg side="right" active className="w-14 h-16 sm:w-16 sm:h-20 drop-shadow-md" />
                  </div>
                  <p className="mt-2 font-display text-base sm:text-lg font-black leading-snug drop-shadow-xs">
                    Khu vực video TOBI hướng dẫn cách chơi
                  </p>
                  <p className="mt-0.5 text-xs sm:text-sm font-semibold text-white/95">
                    Khung video 16:9 đã sẵn sàng để bổ sung video hướng dẫn trò Bắt gà
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                stopGuideVideo();
                batGaAudio.unlock();
                batGaAudio.playButtonPop();
                setStage('choose_level');
              }}
              className="min-h-[50px] sm:min-h-[56px] px-8 sm:px-11 py-2.5 rounded-2xl bg-gradient-to-b from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 active:scale-95 text-white font-display font-black text-base sm:text-xl tracking-wide inline-flex items-center justify-center gap-2.5 shadow-lg shadow-orange-600/25 transition-transform duration-150 cursor-pointer shrink-0 whitespace-nowrap"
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
            batGaAudio.playButtonPop();
            setLearningInfoOpen(false);
          }}
        />
      </div>
    );
  }

  // =========================================================================
  // MÀN HÌNH 2: CHỌN MỨC ĐỘ (CƠ BẢN – BÉ LÀM QUEN & NÂNG CAO – BÉ CHINH PHỤC)
  // =========================================================================
  if (stage === 'choose_level') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#ECFCCB] via-[#FFFBEB] to-[#FEF3C7] flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                batGaAudio.playButtonPop();
                setStage('guide');
              }}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-amber-50 border border-amber-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Xem lại hướng dẫn</span>
            </button>

            <button
              type="button"
              onClick={handleSoundToggle}
              aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              className="min-w-[40px] min-h-[40px] px-3 rounded-xl bg-white hover:bg-amber-50 border border-amber-200 text-slate-800 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-amber-600" />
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
                BẮT GÀ
              </h1>
              <p className="font-display text-base sm:text-lg font-extrabold text-amber-800">
                Chọn mức độ chơi
              </p>
            </div>

            <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              {/* CƠ BẢN – BÉ LÀM QUEN: xanh dương pastel + ngôi sao */}
              <button
                type="button"
                onClick={() => {
                  batGaAudio.unlock();
                  batGaAudio.playButtonPop();
                  selectedLevelRef.current = 'basic';
                  setSelectedLevel('basic');
                  setSelectedMode(null);
                  setStage('choose_mode');
                }}
                className="group min-h-[164px] sm:min-h-[182px] p-5 rounded-3xl bg-sky-50 hover:bg-sky-100/90 active:scale-[0.98] border-2 border-sky-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-sky-200/85 text-sky-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Star className="w-6 h-6 fill-current" />
                </span>
                <span className="font-display text-lg sm:text-xl font-black text-sky-950">
                  CƠ BẢN – BÉ LÀM QUEN
                </span>
                <span className="text-xs sm:text-sm font-semibold text-sky-800">
                  Tính nhẩm phép tính tại ô dừng chân và bắt chú gà mang số đúng từ 0 đến 9
                </span>
                {(progress?.basic.plays ?? 0) > 0 && (
                  <StarRewardStrip earned={progress?.basic.bestStars ?? 0} total={3} size="sm" />
                )}
              </button>

              {/* NÂNG CAO – BÉ CHINH PHỤC: vàng cam pastel + cúp vàng */}
              <button
                type="button"
                onClick={() => {
                  batGaAudio.unlock();
                  batGaAudio.playButtonPop();
                  selectedLevelRef.current = 'advanced';
                  setSelectedLevel('advanced');
                  setSelectedMode(null);
                  setStage('choose_mode');
                }}
                className="group min-h-[164px] sm:min-h-[182px] p-5 rounded-3xl bg-amber-50 hover:bg-amber-100/90 active:scale-[0.98] border-2 border-amber-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-amber-200/90 text-amber-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Trophy className="w-6 h-6 fill-amber-400 text-amber-700" />
                </span>
                <span className="font-display text-lg sm:text-xl font-black text-amber-950">
                  NÂNG CAO – BÉ CHINH PHỤC
                </span>
                <span className="text-xs sm:text-sm font-semibold text-amber-800">
                  Thay 10 số trên thân gà bằng 10 phép tính cộng trừ; tìm chú gà có cùng kết quả!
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
  // MÀN HÌNH 3: CHỌN HÌNH THỨC CHƠI (VÀO THẲNG BÀN CHƠI TOÀN MÀN HÌNH)
  // =========================================================================
  if (stage === 'choose_mode') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#ECFCCB] via-[#FFFBEB] to-[#FEF3C7] flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                batGaAudio.playButtonPop();
                setStage('choose_level');
              }}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-amber-50 border border-amber-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Chọn mức độ</span>
            </button>

            <button
              type="button"
              onClick={handleSoundToggle}
              aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              className="min-w-[40px] min-h-[40px] px-3 rounded-xl bg-white hover:bg-amber-50 border border-amber-200 text-slate-800 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-amber-600" />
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
              <p className="text-xs sm:text-sm font-bold text-slate-600">
                Ai bắt được 5 con gà trước sẽ giành chiến thắng!
              </p>
            </div>

            <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              {/* CHƠI CÙNG TOBI */}
              <button
                type="button"
                onClick={() => {
                  batGaAudio.unlock();
                  batGaAudio.playButtonPop();
                  startFreshMatch('vs_tobi');
                }}
                className="group min-h-[164px] sm:min-h-[182px] p-5 rounded-3xl bg-purple-50 hover:bg-purple-100/90 active:scale-[0.98] border-2 border-purple-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <div className="flex items-center -space-x-2">
                  <StudentAvatarSvg className="w-12 h-12" />
                  <TobiMascot size="xs" />
                </div>
                <span className="font-display text-lg sm:text-xl font-black text-purple-950">
                  CHƠI CÙNG TOBI
                </span>
                <span className="text-xs sm:text-sm font-semibold text-purple-800">
                  Bé (áo đỏ cam) thi cùng TOBI (áo xanh dương) bắt đủ 5 chú gà trước
                </span>
              </button>

              {/* HAI ĐỘI CHƠI */}
              <button
                type="button"
                onClick={() => {
                  batGaAudio.unlock();
                  batGaAudio.playButtonPop();
                  startFreshMatch('two_teams');
                }}
                className="group min-h-[164px] sm:min-h-[182px] p-5 rounded-3xl bg-rose-50 hover:bg-rose-100/90 active:scale-[0.98] border-2 border-rose-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <ChickTeamSvg className="w-12 h-12" />
                  <BunnyTeamSvg className="w-12 h-12" />
                </div>
                <span className="font-display text-lg sm:text-xl font-black text-rose-950">
                  HAI ĐỘI CHƠI
                </span>
                <span className="text-xs sm:text-sm font-semibold text-rose-800">
                  Đội Gà Con (đỏ cam) và Đội Thỏ Trắng (xanh dương) tự gieo xúc xắc & bắt gà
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
  // MÀN HÌNH 4: BÀN CHƠI TOÀN MÀN HÌNH 100dvh (BA KHU VỰC RỘNG LỚN, KHÔNG CUỘN)
  // =========================================================================
  const activeHintContext: HintContext | null =
    selectionState && phase === 'selecting_chicken'
      ? {
          gameId: game.id,
          level: selectedLevel,
          expressionText: selectionState.expressionLabel,
        }
      : null;

  return (
    <div className="nhat-trung-viewport fixed inset-0 z-50 w-full h-[100dvh] overflow-hidden bg-gradient-to-br from-[#ECFCCB] via-[#FFFBEB] to-[#DCFCE7] flex flex-col select-none">
      <div
        data-game-paused={pauseCtrl.isPaused ? 'true' : 'false'}
        inert={pauseCtrl.isPaused || undefined}
        className="flex-1 min-h-0 flex flex-col overflow-hidden"
      >
      {/* Thanh điều khiển siêu gọn trên cùng */}
      <header className="w-full shrink-0 px-2 sm:px-3 py-1 bg-white/95 backdrop-blur-xs border-b border-lime-200/90 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => requestActionWithConfirm({ type: 'back_library' })}
            aria-label="Quay lại kho trò chơi"
            className="min-h-[32px] px-2.5 py-1 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-slate-800 font-display font-extrabold text-xs inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="w-4 h-4 text-amber-700 shrink-0" />
            <span className="hidden sm:inline">Kho trò chơi</span>
          </button>

          <div className="min-w-0 flex items-baseline gap-2 truncate">
            <h1 className="font-display text-sm sm:text-base font-black text-slate-900 whitespace-nowrap shrink-0">
              BẮT GÀ
            </h1>
            <span
              className={`hidden xl:inline text-xs font-extrabold whitespace-nowrap shrink-0 ${
                selectedLevel === 'advanced' ? 'text-emerald-700' : 'text-lime-800'
              }`}
            >
              {selectedLevel === 'advanced' ? 'Nâng cao – Bé chinh phục' : 'Cơ bản – Bé làm quen'}
            </span>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2.5 min-w-0">
          <StageTurnBanner
            side={turn}
            mode={selectedMode ?? 'vs_tobi'}
            leftName={leftName}
            rightName={rightName}
            finished={Boolean(outcome)}
          />
          <span className="font-display text-xs lg:text-sm font-black text-slate-800 tabular-nums whitespace-nowrap shrink-0">
            Còn {remainingChickensCount}/10 gà · Đích 5 gà
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => requestActionWithConfirm({ type: 'restart' })}
            aria-label="Chơi lại ván mới"
            className="min-h-[32px] px-2.5 py-1 rounded-xl bg-white hover:bg-amber-50 border border-amber-200 text-slate-800 font-display font-extrabold text-xs inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span className="hidden md:inline">Chơi lại</span>
          </button>

          <GameVolumeControl
            soundEnabled={soundEnabled}
            onToggleSound={handleSoundToggle}
            tone="amber"
            size="sm"
          />

          {phase !== 'finished' && !outcome && (
            <PauseGameButton
              onClick={() => {
                batGaAudio.playButtonPop();
                pauseCtrl.pauseGame();
              }}
            />
          )}
        </div>
      </header>

      {isPhonePortrait && (
        <div className="shrink-0 px-2 pt-1">
          <ClassroomPortraitBanner message="Xoay ngang màn hình để xem bàn chơi Bắt gà và 10 chú gà thật to rõ nhé!" />
        </div>
      )}

      {/* BỐ CỤC BA KHU VỰC CÂN ĐỐI (TRÁI ~19%, BÀN CHƠI GIỮA ~60%, PHẢI ~21%) */}
      <main
        className={`flex-1 min-h-0 w-full p-1 sm:p-1.5 lg:p-2 flex gap-1.5 sm:gap-2 overflow-hidden ${
          isPortrait ? 'flex-col' : 'flex-row items-stretch'
        }`}
      >
        {/* ===============================================================
            KHU VỰC BÊN TRÁI (~19%): NGƯỜI CHƠI 1 + GIỎ GÀ 1 + TOBI GỢI Ý
           =============================================================== */}
        {!isPortrait ? (
          <aside className="w-[17.5%] min-w-[174px] max-w-[248px] shrink-0 flex flex-col gap-1.5 [@media(max-height:560px)]:gap-1 min-h-0">
            <div
              className={`shrink-0 rounded-2xl border-2 p-2.5 [@media(max-height:560px)]:p-1.5 shadow-sm flex flex-col items-center text-center gap-1.5 [@media(max-height:560px)]:gap-1 transition-all ${getPlayerCardFrameClasses(
                'left',
                turn === 'left',
                Boolean(outcome)
              )}`}
            >
              <div className="flex items-center justify-center gap-2 w-full">
                {selectedMode === 'two_teams' ? (
                  <ChickTeamSvg className="w-9 h-9 [@media(max-height:560px)]:w-7 [@media(max-height:560px)]:h-7 shrink-0" />
                ) : (
                  <StudentAvatarSvg className="w-9 h-9 [@media(max-height:560px)]:w-7 [@media(max-height:560px)]:h-7 shrink-0" />
                )}
                <FarmerPawnSvg
                  side="left"
                  active={turn === 'left' && !outcome}
                  hopping={movingSide === 'left'}
                  className="w-9 h-10 [@media(max-height:560px)]:w-7 [@media(max-height:560px)]:h-8 shrink-0"
                />
              </div>

              <div className="w-full min-w-0">
                <p className="font-display text-sm xl:text-base font-black text-orange-950 truncate leading-tight">
                  {leftName}
                </p>
                <p className="text-[11px] font-extrabold text-orange-700 leading-tight">
                  Nông dân đỏ cam
                </p>
              </div>

              <ChickenBasketSvg
                side="left"
                caughtChickens={leftBasket}
                bouncing={bouncingBasketSide === 'left'}
                className="w-24 h-16 xl:w-28 xl:h-[74px] [@media(max-height:560px)]:w-16 [@media(max-height:560px)]:h-11"
              />

              <p className="font-display text-lg xl:text-2xl [@media(max-height:560px)]:text-sm font-black text-orange-700 tabular-nums leading-none">
                {leftBasket.length}/5 CON GÀ
              </p>

              <PlayerTurnBadge
                side="left"
                isActive={turn === 'left'}
                finished={Boolean(outcome)}
                mode={selectedMode ?? 'vs_tobi'}
              />
            </div>

            {/* Khung TOBI đồng hành & trạng thái bước đi */}
            <div className="flex-1 min-h-0 rounded-2xl border border-lime-300/90 bg-white/95 p-2 [@media(max-height:560px)]:p-1.5 flex flex-col items-center justify-center text-center gap-1.5 shadow-2xs overflow-hidden">
              <div className="[@media(max-height:560px)]:hidden shrink-0">
                <TobiMascot mood={tobiMood} size="xs" />
              </div>

              {stepProgress && phase === 'moving' && (
                <p className="font-display text-xs font-black text-orange-700 tabular-nums leading-tight">
                  Bước {stepProgress.completed}/{stepProgress.total}
                </p>
              )}

              <p className="font-display text-[11px] xl:text-xs font-extrabold text-slate-800 leading-snug line-clamp-3">
                {statusBanner}
              </p>

              <div className="w-full pt-1 border-t border-lime-100 text-[10px] font-black text-lime-800 tabular-nums leading-tight shrink-0">
                <p>TRÊN SÂN: {remainingChickensCount}/10 CON GÀ</p>
              </div>
            </div>
          </aside>
        ) : (
          /* Dải 2 người chơi siêu gọn trên điện thoại đặt dọc */
          <div className="shrink-0 grid grid-cols-2 gap-1.5">
            <div
              className={`rounded-xl border-2 px-2 py-1 bg-white/95 flex items-center justify-between gap-1 ${
                turn === 'left' && !outcome
                  ? 'border-orange-500 bg-orange-50/85'
                  : 'border-orange-200'
              }`}
            >
              <div className="flex items-center gap-1 min-w-0">
                <FarmerPawnSvg side="left" className="w-7 h-8 shrink-0" />
                <div className="min-w-0">
                  <p className="font-display text-xs font-black text-slate-900 truncate">
                    {leftName}
                  </p>
                  <p className="text-[11px] font-black text-orange-700 tabular-nums">
                    {leftBasket.length}/5 CON GÀ
                  </p>
                </div>
              </div>
              <ChickenBasketSvg side="left" caughtChickens={leftBasket} className="w-11 h-8 shrink-0" />
            </div>

            <div
              className={`rounded-xl border-2 px-2 py-1 bg-white/95 flex items-center justify-between gap-1 ${
                turn === 'right' && !outcome
                  ? 'border-sky-500 bg-sky-50/85'
                  : 'border-sky-200'
              }`}
            >
              <div className="flex items-center gap-1 min-w-0">
                <FarmerPawnSvg side="right" className="w-7 h-8 shrink-0" />
                <div className="min-w-0">
                  <p className="font-display text-xs font-black text-slate-900 truncate">
                    {rightName}
                  </p>
                  <p className="text-[11px] font-black text-sky-700 tabular-nums">
                    {rightBasket.length}/5 CON GÀ
                  </p>
                </div>
              </div>
              <ChickenBasketSvg side="right" caughtChickens={rightBasket} className="w-11 h-8 shrink-0" />
            </div>
          </div>
        )}

        {/* ===============================================================
            KHU VỰC TRUNG TÂM (~60%): TOÀN BỘ BÀN CHƠI 22 Ô & 10 CON GÀ
           =============================================================== */}
        <section
          aria-label="Bàn chơi Bắt gà 22 ô và 10 con gà"
          className="relative flex-1 min-w-0 min-h-0 rounded-2xl border-2 border-lime-400/90 bg-[#ECFCCB] shadow-md overflow-hidden flex items-center justify-center p-0.5 sm:p-1"
        >
          {isBoardDataValid ? (
            <BatGaFarmBoardSvg
              level={selectedLevel}
              leftPos={leftPos}
              rightPos={rightPos}
              activeTurn={turn}
              highlightedCellId={highlightedCellId}
              movingSide={movingSide}
              caughtChickenIds={caughtChickenIds}
              canSelectChicken={canHumanSelectChicken}
              pendingCorrectChickenId={pendingCorrectChickenId}
              lastWrongChickenId={selectionState?.lastWrongChickenId ?? null}
              flightEffect={flightEffect}
              onSelectChicken={(ch) => handleSelectChicken(ch, false)}
            />
          ) : (
            <p className="text-sm font-bold text-rose-700">Dữ liệu bàn chơi không hợp lệ.</p>
          )}
        </section>

        {/* ===============================================================
            KHU VỰC BÊN PHẢI (~20.5%): NGƯỜI CHƠI 2 + XÚC XẮC + NHIỆM VỤ TOÁN HỌC
           =============================================================== */}
        <aside
          className={
            isPortrait
              ? 'shrink-0 rounded-2xl border-2 border-amber-200 bg-white/95 p-1.5 sm:p-2 shadow-sm grid grid-cols-12 gap-1.5 sm:gap-2 items-stretch'
              : 'w-[20.5%] min-w-[214px] max-w-[292px] shrink-0 flex flex-col gap-1.5 [@media(max-height:560px)]:gap-1 min-h-0'
          }
        >
          {/* 1. Thẻ Người chơi 2 + Giỏ gà 2 */}
          {!isPortrait && (
            <div
              className={`shrink-0 rounded-2xl border-2 px-2.5 py-2 [@media(max-height:560px)]:py-1 shadow-sm flex flex-col gap-1.5 transition-all ${getPlayerCardFrameClasses(
                'right',
                turn === 'right',
                Boolean(outcome)
              )}`}
            >
              <div className="flex items-center gap-2">
                <div className="flex items-center -space-x-1 shrink-0">
                  {selectedMode === 'two_teams' ? (
                    <BunnyTeamSvg className="w-8 h-8 [@media(max-height:560px)]:w-7 [@media(max-height:560px)]:h-7 shrink-0" />
                  ) : (
                    <TobiMascot mood={isTobiThinking ? 'encourage' : tobiMood} size="xs" />
                  )}
                  <FarmerPawnSvg
                    side="right"
                    active={turn === 'right' && !outcome}
                    hopping={movingSide === 'right'}
                    className="w-8 h-9 [@media(max-height:560px)]:w-7 [@media(max-height:560px)]:h-8 shrink-0"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="font-display text-xs xl:text-sm font-black text-sky-950 truncate leading-tight">
                    {rightName}
                  </p>
                  <p className="text-[11px] font-extrabold text-sky-600 leading-tight">
                    Nông dân xanh dương
                  </p>
                  <p className="font-display text-base xl:text-lg font-black text-sky-700 tabular-nums leading-tight mt-0.5">
                    {rightBasket.length}/5 CON GÀ
                  </p>
                </div>

                <ChickenBasketSvg
                  side="right"
                  caughtChickens={rightBasket}
                  bouncing={bouncingBasketSide === 'right'}
                  className="w-16 h-12 [@media(max-height:560px)]:w-11 [@media(max-height:560px)]:h-9 shrink-0"
                />
              </div>

              <PlayerTurnBadge
                side="right"
                isActive={turn === 'right'}
                finished={Boolean(outcome)}
                isThinking={isTobiThinking}
                mode={selectedMode ?? 'vs_tobi'}
              />
            </div>
          )}

          {/* 2. Khối XÚC XẮC 3D TRẮNG CHẤM ĐEN LỚN + NÚT GIEO XÚC XẮC */}
          <div
            className={
              isPortrait
                ? 'col-span-5 flex flex-col items-center justify-center gap-1.5'
                : 'shrink-0 rounded-2xl border-2 border-amber-300/95 bg-gradient-to-b from-amber-50/90 to-white p-2 [@media(max-height:560px)]:p-1.5 shadow-sm flex flex-col items-center gap-1.5 [@media(max-height:560px)]:gap-1'
            }
          >
            <div className="w-full flex items-center justify-center gap-2">
              <WhiteBlackDice3D
                value={dieFace}
                motion={diceMotion}
                justLanded={dieJustLanded}
                className={
                  isPortrait
                    ? 'w-11 h-11 sm:w-14 sm:h-14 shrink-0'
                    : 'w-18 h-18 xl:w-20 xl:h-20 [@media(max-height:560px)]:w-11 [@media(max-height:560px)]:h-11'
                }
              />

              {!isPortrait && (
                <div className="min-w-0 flex-1 text-left">
                  <p className="font-display text-sm xl:text-base font-black text-slate-900 leading-tight">
                    {rolledDots !== null ? `Kết quả: ${rolledDots} chấm` : 'Xúc xắc 6 mặt'}
                  </p>
                  <p className="text-xs font-bold text-slate-600 leading-snug mt-0.5 [@media(max-height:560px)]:text-[10px]">
                    {phase === 'rolling'
                      ? 'Xúc xắc đang lăn chậm...'
                      : phase === 'holding_result'
                        ? 'Bé cùng đếm số chấm nhé!'
                        : phase === 'moving'
                          ? stepProgress
                            ? `Đi ${stepProgress.completed}/${stepProgress.total} ô`
                            : 'Đang bước từng ô...'
                          : phase === 'selecting_chicken' || phase === 'catching'
                            ? 'Nhấn chọn con gà ở giữa!'
                            : isTobiTurn
                              ? 'TOBI chuẩn bị gieo...'
                              : 'Nhấn nút để gieo!'}
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => executeRollDice(false)}
              disabled={!canHumanRoll}
              className={`w-full ${
                isPortrait
                  ? 'min-h-[44px] px-2 py-1 text-xs sm:text-sm rounded-xl'
                  : 'min-h-[46px] xl:min-h-[52px] [@media(max-height:560px)]:min-h-[36px] px-3 py-1.5 [@media(max-height:560px)]:py-1 rounded-xl text-sm sm:text-base xl:text-lg'
              } font-display font-black tracking-wide inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                canHumanRoll
                  ? 'bg-gradient-to-b from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 active:scale-[0.98] text-white shadow-md shadow-orange-500/25 cursor-pointer'
                  : 'bg-slate-200 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Dices className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <span className="truncate">{rollButtonLabel}</span>
            </button>
          </div>

          {/* 3. KHU VỰC NHIỆM VỤ TOÁN HỌC CỐ ĐỊNH (HIỂN THỊ PHÉP TÍNH LỚN, KHÔNG CHE BÀN CHƠI) */}
          <div
            className={
              isPortrait
                ? 'relative col-span-7 rounded-xl border-2 border-amber-300 bg-amber-50/45 px-2.5 py-2 flex flex-col items-center justify-center text-center gap-1'
                : 'relative flex-1 min-h-0 rounded-2xl border-2 border-amber-400 bg-white/98 px-2.5 py-2 sm:px-3 sm:py-2.5 [@media(max-height:560px)]:py-1.5 [@media(max-height:560px)]:px-2 shadow-sm flex flex-col items-center justify-center text-center gap-2 [@media(max-height:560px)]:gap-1'
            }
          >
            {selectionState || catchFeedback ? (
              <>
                <div className="w-full shrink-0 space-y-0.5">
                  <p className="text-[11px] xl:text-xs font-black uppercase tracking-wide text-amber-700">
                    NHIỆM VỤ BẮT GÀ
                  </p>
                  <h2 className="font-display text-xs sm:text-sm xl:text-[15px] [@media(max-height:560px)]:text-xs font-black text-slate-900 leading-snug">
                    {selectedLevel === 'advanced'
                      ? 'BÉ HÃY TÌM CON GÀ CÓ PHÉP TÍNH CÙNG KẾT QUẢ!'
                      : 'BÉ HÃY BẮT CON GÀ THÍCH HỢP!'}
                  </h2>
                </div>

                {catchFeedback ? (
                  <div className="w-full px-2.5 py-2 rounded-2xl bg-emerald-50 border-2 border-emerald-400 animate-tobi-correct-pop space-y-1">
                    <p className="font-display text-[11px] sm:text-xs font-black text-emerald-700 leading-tight">
                      {catchFeedback.praise}
                    </p>
                    <p className="font-display text-2xl sm:text-3xl xl:text-[34px] [@media(max-height:560px)]:text-lg font-black text-emerald-950 tabular-nums leading-tight whitespace-nowrap">
                      {catchFeedback.completedEquation}
                    </p>
                    {catchFeedback.chickenEquation && (
                      <p className="font-display text-2xl sm:text-3xl xl:text-[34px] [@media(max-height:560px)]:text-lg font-black text-emerald-800 tabular-nums leading-tight whitespace-nowrap">
                        {catchFeedback.chickenEquation}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="w-full px-3 py-2.5 [@media(max-height:560px)]:py-1 rounded-2xl bg-gradient-to-b from-[#FEF9C3] to-[#FEF08A] border-[3px] border-amber-400 shadow-xs">
                    <p className="font-display text-3xl sm:text-4xl xl:text-[42px] [@media(max-height:560px)]:text-xl font-black text-slate-950 tabular-nums leading-none whitespace-nowrap">
                      {selectionState?.expressionLabel} ={' '}
                      <span className="text-rose-600">?</span>
                    </p>
                  </div>
                )}

                {!catchFeedback && (
                  <div className="w-full shrink-0 text-left">
                    <TobiHintInlineBar
                      banner={
                        !isTobiThinking && selectionState?.lastWrongChickenId
                          ? learningFb.banner
                          : null
                      }
                      hintContext={activeHintContext}
                      defaultPrompt={
                        isTobiThinking
                          ? selectedLevel === 'advanced'
                            ? 'TOBI đang tính nhẩm tìm hai phép tính có cùng kết quả...'
                            : 'TOBI đang tính nhẩm và chọn chú gà phù hợp...'
                          : selectedLevel === 'advanced'
                            ? 'Tính nhẩm rồi chọn con gà mang phép tính có cùng kết quả!'
                            : 'Tính nhẩm rồi nhấn trực tiếp vào con gà ở giữa sân!'
                      }
                      isPaused={pauseCtrl.isPaused}
                      onToggleHelper={setLearningHelperOpen}
                      compact
                      popoverPosition="top"
                    />
                  </div>
                )}
              </>
            ) : pauseInfo ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-2 [@media(max-height:560px)]:gap-1 px-1">
                {pauseInfo.expressionLabel ? (
                  <div className="px-3 py-1.5 rounded-2xl bg-slate-100 border-2 border-slate-300">
                    <span className="font-display text-2xl sm:text-3xl font-black text-slate-700 tabular-nums whitespace-nowrap">
                      {pauseInfo.expressionLabel}
                    </span>
                  </div>
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-lime-100 border border-lime-300 text-lime-700 flex items-center justify-center shrink-0">
                    <Compass className="w-6 h-6" />
                  </div>
                )}
                <p className="font-display text-xs sm:text-sm font-black text-amber-800 leading-snug">
                  {pauseInfo.message}
                </p>
              </div>
            ) : phase === 'moving' ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-1.5 px-1">
                <div className="w-11 h-11 [@media(max-height:560px)]:w-8 [@media(max-height:560px)]:h-8 rounded-2xl bg-lime-100 border border-lime-300 text-lime-700 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <p className="font-display text-sm font-black text-slate-900 leading-snug">
                  Quân cờ đang di chuyển!
                </p>
                {stepProgress && (
                  <p className="font-display text-base font-black text-orange-600 tabular-nums">
                    Bước {stepProgress.completed} / {stepProgress.total}
                  </p>
                )}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center gap-1.5 px-1">
                <p className="font-display text-sm font-black text-slate-900 leading-snug">
                  {phase === 'holding_result' && rolledDots !== null
                    ? `Gieo được ${rolledDots} chấm! Chuẩn bị di chuyển...`
                    : isTobiTurn
                      ? 'ĐẾN LƯỢT TOBI!'
                      : 'Hãy gieo xúc xắc để đi bắt gà!'}
                </p>
                <p className="text-[11px] font-bold text-slate-600 leading-snug">
                  Đi đủ số ô rồi mới tính nhẩm bắt 1 chú gà · Đủ 5 gà là thắng!
                </p>
              </div>
            )}
          </div>
        </aside>
      </main>
      </div>

      <AudioUnlockPrompt soundEnabled={soundEnabled} />

      <PauseGameModal
        isOpen={pauseCtrl.isPaused}
        onResume={() => {
          batGaAudio.playButtonPop();
          pauseCtrl.resumeGame();
        }}
        onConfirmRestart={() => {
          batGaAudio.playButtonPop();
          if (selectedMode) startFreshMatch(selectedMode, selectedLevel);
        }}
        onConfirmExit={handleBackToLibrary}
      />

      {/* ===================================================================
          CỬA SỔ XÁC NHẬN CHƠI LẠI / VỀ KHO TRÒ CHƠI
         =================================================================== */}
      {pendingConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Xác nhận thao tác"
          className="fixed inset-0 z-[70] bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white border-2 border-amber-200 p-5 shadow-2xl text-center space-y-4">
            <div className="flex justify-center">
              <TobiMascot mood="encourage" size="xs" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-lg font-black text-slate-900">
                {pendingConfirm.type === 'restart'
                  ? 'Chơi lại ván Bắt gà mới?'
                  : 'Rời khỏi bàn chơi hiện tại?'}
              </h2>
              <p className="text-sm font-medium text-slate-600">
                Cả 10 chú gà sẽ trở lại sân và hai quân cờ quay về ô Xuất phát.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  batGaAudio.playButtonPop();
                  setPendingConfirm(null);
                }}
                className="min-h-[44px] px-4 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-display font-extrabold text-sm cursor-pointer transition-colors"
              >
                Chơi tiếp
              </button>
              <button
                type="button"
                onClick={() => executeConfirmedAction(pendingConfirm)}
                className="min-h-[44px] px-4 py-2 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-display font-black text-sm cursor-pointer transition-colors"
              >
                Đồng ý
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          MÀN HÌNH KẾT THÚC ĐỒNG BỘ CHO 12 TRÒ CHƠI
         =================================================================== */}
      <GameResultScreen
        open={Boolean(outcome)}
        gameId={game.id}
        gameTitle="BẮT GÀ"
        level={selectedLevel}
        mode={selectedMode ?? 'vs_tobi'}
        outcome={outcome?.winner === 'right' ? 'right' : 'left'}
        leftSide={{
          name: leftName,
          avatar:
            selectedMode === 'two_teams' ? (
              <ChickTeamSvg className="w-6 h-6" />
            ) : (
              <StudentAvatarSvg className="w-6 h-6" />
            ),
          countLabel: `${outcome?.leftCount ?? leftBasket.length}/${TARGET_CHICKENS_TO_WIN} con gà`,
        }}
        rightSide={{
          name: rightName,
          avatar:
            selectedMode === 'two_teams' ? (
              <BunnyTeamSvg className="w-6 h-6" />
            ) : (
              <TobiMascot mood="welcome" size="xs" className="!w-6 !h-6" />
            ),
          countLabel: `${outcome?.rightCount ?? rightBasket.length}/${TARGET_CHICKENS_TO_WIN} con gà`,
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
          batGaAudio.playButtonPop();
          if (selectedMode) startFreshMatch(selectedMode);
        }}
        onViewAchievements={
          onViewAchievements
            ? () => {
                matchSessionRef.current += 1;
                stopGuideVideo();
                resetAndClearAll();
                batGaAudio.stopAll();
                batGaAudio.playButtonPop();
                onViewAchievements();
              }
            : undefined
        }
        onChangeLevel={() => {
          matchSessionRef.current += 1;
          stopGuideVideo();
          resetAndClearAll();
          batGaAudio.stopAll();
          batGaAudio.playButtonPop();
          setOutcome(null);
          setStage('choose_level');
        }}
        onExploreOtherGames={handleBackToLibrary}
      />
    </div>
  );
}
