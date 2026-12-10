import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Compass,
  Dices,
  Fish,
  Play,
  RotateCcw,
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
  PlayerTurnBadge,
  StageTurnBanner,
  StarRewardStrip,
  TobiHintInlineBar,
  getPlayerCardFrameClasses,
} from '../../components/game-kit';
import {
  calculateStudentFirstTryStars,
  createMatchId,
} from '../../utils/achievements';
import type { HintContext } from '../../utils/hintSystemData';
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
import { usePausableGameController } from '../../utils/gamePauseController';
import { useViewportLayout } from '../../utils/useViewportLayout';
import { penguinAudio } from './penguinAudio';
import {
  formatNumberDecompositionExplanation,
  getFishByValue,
  getPenguinCell,
  getPenguinCellValue,
  getPenguinFishItems,
  pickDifferentDieFace,
  rollSmartPenguinDie,
  START_CELL_INDEX,
  TOTAL_PATH_CELLS,
  validatePenguinBoardIntegrity,
} from './penguinBoardData';
import {
  ExplorerPenguinSvg,
  FishBasketSvg,
  PenguinFishingPondBoardSvg,
  WhitePipDice3D,
} from './PenguinIceVisuals';
import type {
  CatchFlightEffect,
  FishingState,
  PenguinDiceMotion,
  PenguinFishItem,
  PenguinGameMode,
  PenguinGamePhase,
  PenguinMatchOutcome,
  PenguinPlayerSide,
} from './types';

interface CanhCutCauCaGameProps {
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

/**
 * Quy chuẩn tốc độ gieo xúc xắc chậm rãi & đồng nhất cho TẤT CẢ người chơi:
 * - Chờ lượt TOBI trước khi gieo: 1000ms (1 giây)
 * - Giai đoạn 1 – Xoay và lăn chậm: 0 -> 3000ms (3 giây) + tiếng lộc cộc
 * - Giai đoạn 2 – Giảm tốc từ từ & dừng hẳn: 3000 -> 4000ms (1 giây) + tiếng "Ting!"
 * - Giai đoạn 3 – Giữ nguyên kết quả ít nhất 3 giây để học sinh quan sát & đếm chấm: 3000ms
 * - Giai đoạn 4 – Chim cánh cụt bước từng ô trên vòng khép kín: 550ms/bước, không dừng hỏi giữa đường
 * - Thời gian TOBI suy nghĩ tại ô dừng chân cuối: 2200ms (>= 2 giây)
 */
const TOBI_PREPARE_MS = 1000;
const ROLL_FACE_CHANGE_MS = [0, 250, 520, 800, 1100, 1420, 1760, 2120, 2500, 2900] as const;
const ROLL_DECELERATE_AT_MS = 3000;
const ROLL_DECEL_FACE_1_MS = 3360;
const ROLL_DECEL_FACE_2_MS = 3700;
const ROLL_STOP_AT_MS = 4000;
const RESULT_HOLD_MS = 3000;
const PENGUIN_STEP_MS = 550;
const TOBI_THINK_MS = 2200;
const CATCH_FLIGHT_HOLD_MS = 1250;
const ALREADY_CAUGHT_HOLD_MS = 2000;
const VICTORY_MODAL_DELAY_MS = 500;

/**
 * TRÒ CHƠI SỐ 08 – CÁNH CỤT CÂU CÁ (MỨC CƠ BẢN – BÉ LÀM QUEN, TOÁN 1 – TẬP HAI)
 * - Đường đi khép kín 16 ô (1 ô XUẤT PHÁT + 15 ô số) và 5 con cá ghi cách đọc bằng chữ đúng 100% SGK.
 * - Chim cánh cụt đỏ cam (khăn vàng) vs Chim cánh cụt xanh dương (khăn xanh đậm).
 * - Xúc xắc 3D trắng chấm xanh đậm gieo chậm 7 giây, đi đủ số chấm rồi mới câu cá tại ô dừng chân cuối.
 * - Chỉ kết thúc khi cả 5 con cá đã được câu hết; so sánh số cá trong 2 giỏ để vinh danh Nhà vô địch câu cá.
 */
export function CanhCutCauCaGame({
  game,
  progress,
  soundEnabled,
  onToggleSound,
  onBackLibrary,
  onViewAchievements,
  onRecordCompletion,
}: CanhCutCauCaGameProps) {
  const [stage, setStage] = useState<ScreenStage>('guide');
  const [selectedLevel, setSelectedLevel] = useState<DifficultyLevel>('basic');
  const [selectedMode, setSelectedMode] = useState<PenguinGameMode | null>(null);

  const { isPortrait, isPhonePortrait } = useViewportLayout();
  const guideVideoRef = useRef<HTMLVideoElement | null>(null);
  const [guideVideoStarted, setGuideVideoStarted] = useState<boolean>(false);
  const [guideVideoEnded, setGuideVideoEnded] = useState<boolean>(false);
  const [learningInfoOpen, setLearningInfoOpen] = useState<boolean>(false);
  const guideVideoAsset = useMemo(() => getMediaAsset(game.guideVideoKey), [game.guideVideoKey]);
  const isBoardDataValid = useMemo(() => validatePenguinBoardIntegrity(), []);

  // Trạng thái cốt lõi của ván chơi
  const [phase, setPhase] = useState<PenguinGamePhase>('ready_to_roll');
  const [diceMotion, setDiceMotion] = useState<PenguinDiceMotion>('idle');
  const [turn, setTurn] = useState<PenguinPlayerSide>('left');
  const [turnId, setTurnId] = useState<number>(0);

  const [dieFace, setDieFace] = useState<number>(1);
  const [rolledDots, setRolledDots] = useState<number | null>(null);
  const [dieJustLanded, setDieJustLanded] = useState<boolean>(false);

  // Vị trí độc lập 0..15 trên đường đi khép kín
  const [leftPos, setLeftPos] = useState<number>(START_CELL_INDEX);
  const [rightPos, setRightPos] = useState<number>(START_CELL_INDEX);
  const [movingSide, setMovingSide] = useState<PenguinPlayerSide | null>(null);
  const [highlightedCellIndex, setHighlightedCellIndex] = useState<number | null>(null);

  // Tiến trình bước đi ("Bước 2/5")
  const [stepProgress, setStepProgress] = useState<{ completed: number; total: number } | null>(
    null
  );

  // Quản lý cá đã câu & giỏ cá hai người chơi
  const [leftBasketFish, setLeftBasketFish] = useState<PenguinFishItem[]>([]);
  const [rightBasketFish, setRightBasketFish] = useState<PenguinFishItem[]>([]);
  const [caughtFishIds, setCaughtFishIds] = useState<string[]>([]);
  const [bouncingBasketSide, setBouncingBasketSide] = useState<PenguinPlayerSide | null>(null);

  // Nhiệm vụ câu cá tại ô dừng chân cuối cùng
  const [fishing, setFishing] = useState<FishingState | null>(null);
  const [catchEffect, setCatchEffect] = useState<CatchFlightEffect | null>(null);
  const [catchRelationFeedback, setCatchRelationFeedback] = useState<{
    message: string;
    relation: string;
    explanation?: string;
  } | null>(null);
  const [pauseInfo, setPauseInfo] = useState<{
    numberValue: number | null;
    message: string;
  } | null>(null);

  const [isTobiThinking, setIsTobiThinking] = useState<boolean>(false);
  const [tobiMood, setTobiMood] = useState<FeedbackMood>('welcome');
  const [statusBanner, setStatusBanner] = useState<string>(
    'Nhấn GIEO XÚC XẮC để đưa chim cánh cụt đi câu cá nhé!'
  );

  const [outcome, setOutcome] = useState<PenguinMatchOutcome | null>(null);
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

  // Refs bảo vệ timer, số bước & chống trùng thao tác tuyệt đối
  const matchSessionRef = useRef<number>(0);
  const rolledTurnIdRef = useRef<number>(-1);
  const levelRef = useRef<DifficultyLevel>('basic');
  const modeRef = useRef<PenguinGameMode | null>(null);
  const phaseRef = useRef<PenguinGamePhase>('ready_to_roll');
  const turnRef = useRef<PenguinPlayerSide>('left');
  const leftPosRef = useRef<number>(START_CELL_INDEX);
  const rightPosRef = useRef<number>(START_CELL_INDEX);
  const caughtFishIdsRef = useRef<string[]>([]);
  const leftBasketRef = useRef<PenguinFishItem[]>([]);
  const rightBasketRef = useRef<PenguinFishItem[]>([]);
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
  const onRecordCompletionRef = useRef(onRecordCompletion);
  const fishingRef = useRef<FishingState | null>(null);
  const smartDiceTrackerRef = useRef<SmartDiceTracker>(createSmartDiceTracker());

  useEffect(() => {
    onRecordCompletionRef.current = onRecordCompletion;
  }, [onRecordCompletion]);

  const advanceOneStepRef = useRef<(side: PenguinPlayerSide, mode: PenguinGameMode) => void>(
    () => {}
  );
  const handleSelectFishRef = useRef<(fish: PenguinFishItem, initiatedByTobi?: boolean) => void>(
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
    penguinAudio.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    return () => {
      matchSessionRef.current += 1;
      resetAndClearAll();
      stopGuideVideo();
      penguinAudio.stopAll();
      resetSmartDiceTracker(smartDiceTrackerRef.current);
    };
  }, [resetAndClearAll, stopGuideVideo]);

  const getPlayerName = useCallback(
    (mode: PenguinGameMode | null, side: PenguinPlayerSide): string => {
      if (mode === 'two_teams') {
        return side === 'left' ? 'Đội Gà Con' : 'Đội Thỏ Trắng';
      }
      return side === 'left' ? 'Bé' : 'TOBI';
    },
    []
  );

  const isAdvanced = selectedLevel === 'advanced';
  const activeFishItems = useMemo(() => getPenguinFishItems(selectedLevel), [selectedLevel]);
  const leftName = getPlayerName(selectedMode, 'left');
  const rightName = getPlayerName(selectedMode, 'right');
  const remainingFishCount = activeFishItems.length - caughtFishIds.length;
  const isTobiTurn = selectedMode === 'vs_tobi' && turn === 'right';

  const triggerVictory = useCallback(
    (mode: PenguinGameMode, finalLeftCount: number, finalRightCount: number) => {
      finalActiveElapsedMsRef.current = pauseCtrl.getActiveElapsedMs();
      clearAllTimers();
      clearLearningBanner();
      phaseRef.current = 'finished';
      remainingStepsRef.current = 0;
      setPhase('finished');
      setDiceMotion('idle');
      setMovingSide(null);
      setIsTobiThinking(false);
      fishingRef.current = null;
      setFishing(null);
      setCatchEffect(null);
      setPauseInfo(null);
      const winner: PenguinPlayerSide = finalLeftCount >= finalRightCount ? 'left' : 'right';
      setTobiMood(mode === 'vs_tobi' && winner === 'right' ? 'encourage' : 'complete');

      const winnerName = getPlayerName(mode, winner);
      setStatusBanner(
        mode === 'vs_tobi' && winner === 'right'
          ? 'Cả 5 con cá đã được câu hết! Bé đã rất cố gắng!'
          : `Cả 5 con cá đã được câu hết! ${winnerName} là Nhà vô địch câu cá!`
      );
      penguinAudio.playVictoryFanfare();

      // Quy tắc lưu thành tích: Chỉ lưu cho chế độ Chơi cùng TOBI (kể cả khi bé chưa thắng)
      if (mode === 'vs_tobi') {
        const snap = getLearningStatsSnapshot();
        const stars = calculateStudentFirstTryStars({
          evaluatedTasks: snap.evaluatedTasks || studentEvaluatedTasksRef.current,
          firstTryCorrectTasks:
            snap.evaluatedTasks > 0
              ? snap.firstTryCorrectTasks
              : studentFirstTryCorrectRef.current,
        });
        setEarnedStars(stars);

        if (!completionRecordedRef.current) {
          completionRecordedRef.current = true;
          const reward = onRecordCompletionRef.current(game.id, levelRef.current, stars, {
            matchId: matchIdRef.current,
            didWin: winner === 'left',
          });
          setMatchReward(reward ?? null);
        }
      }

      scheduleTimeout(() => {
        setOutcome({
          winner,
          leftCount: finalLeftCount,
          rightCount: finalRightCount,
        });
      }, VICTORY_MODAL_DELAY_MS);
    },
    [clearAllTimers, clearLearningBanner, game.id, getLearningStatsSnapshot, getPlayerName, pauseCtrl, scheduleTimeout]
  );

  const switchToNextTurn = useCallback(
    (nextTurn: PenguinPlayerSide, mode: PenguinGameMode) => {
      turnRef.current = nextTurn;
      phaseRef.current = 'ready_to_roll';
      totalStepsRef.current = 0;
      stepsCompletedRef.current = 0;
      remainingStepsRef.current = 0;
      clearLearningBanner();
      clearLearningSideTask(nextTurn);

      setTurn(nextTurn);
      setPhase('ready_to_roll');
      setDiceMotion('idle');
      setRolledDots(null);
      setDieJustLanded(false);
      setMovingSide(null);
      setHighlightedCellIndex(null);
      setStepProgress(null);
      fishingRef.current = null;
      setFishing(null);
      setCatchEffect(null);
      setCatchRelationFeedback(null);
      setPauseInfo(null);
      setBouncingBasketSide(null);
      setIsTobiThinking(false);
      setTurnId((prev) => prev + 1);
      setTobiMood('encourage');
      penguinAudio.playTurnSwitch();

      const nextName = getPlayerName(mode, nextTurn);
      if (mode === 'vs_tobi' && nextTurn === 'right') {
        setStatusBanner('Đến lượt TOBI!');
      } else {
        setStatusBanner(`Đến lượt ${nextName}! Hãy nhấn GIEO XÚC XẮC nhé!`);
      }
    },
    [clearLearningBanner, clearLearningSideTask, getPlayerName]
  );

  const startFreshMatch = useCallback(
    (mode: PenguinGameMode, level: DifficultyLevel = levelRef.current) => {
      matchSessionRef.current += 1;
      stopGuideVideo();
      resetAndClearAll();
      penguinAudio.stopAll();

      levelRef.current = level;
      modeRef.current = mode;
      phaseRef.current = 'ready_to_roll';
      turnRef.current = 'left';
      leftPosRef.current = START_CELL_INDEX;
      rightPosRef.current = START_CELL_INDEX;
      caughtFishIdsRef.current = [];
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
      matchIdRef.current = createMatchId(game.id, level);
      completionRecordedRef.current = false;
      resetSmartDiceTracker(smartDiceTrackerRef.current);

      setSelectedLevel(level);
      setSelectedMode(mode);
      setStage('playing');
      setPhase('ready_to_roll');
      setDiceMotion('idle');
      setTurn('left');
      setTurnId(1);
      setDieFace(1);
      setRolledDots(null);
      setDieJustLanded(false);
      setLeftPos(START_CELL_INDEX);
      setRightPos(START_CELL_INDEX);
      setMovingSide(null);
      setHighlightedCellIndex(null);
      setStepProgress(null);
      setLeftBasketFish([]);
      setRightBasketFish([]);
      setCaughtFishIds([]);
      setBouncingBasketSide(null);
      fishingRef.current = null;
      setFishing(null);
      setCatchEffect(null);
      setCatchRelationFeedback(null);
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
          ? 'Đến lượt Bé! Nhấn GIEO XÚC XẮC để đưa chim cánh cụt đỏ cam đi câu cá!'
          : 'Đến lượt Đội Gà Con! Nhấn GIEO XÚC XẮC để bắt đầu câu cá!'
      );
    },
    [game.id, resetAndClearAll, resetLearningMatch, stopGuideVideo]
  );

  /**
   * Xử lý DUY NHẤT khi chim cánh cụt đã đi hết số bước xúc xắc và dừng tại ô cuối cùng.
   */
  const handleFinalLanding = useCallback(
    (landedIndex: number, side: PenguinPlayerSide, mode: PenguinGameMode) => {
      if (phaseRef.current === 'finished') return;

      const cell = getPenguinCell(landedIndex);
      setMovingSide(null);
      setHighlightedCellIndex(landedIndex);

      // Trường hợp 1: Dừng đúng ô XUẤT PHÁT (index 0) sau khi đi hết 1 vòng -> thông báo ngắn & chuyển lượt
      if (cell.kind === 'start') {
        phaseRef.current = 'already_caught_pause';
        setPhase('already_caught_pause');
        setFishing(null);
        setPauseInfo({
          numberValue: null,
          message: 'Về ô XUẤT PHÁT rồi! Không có cá ở đây, chúng mình chuyển lượt nhé!',
        });
        setStatusBanner('Về ô XUẤT PHÁT! Chuyển lượt sang bạn tiếp theo nhé!');
        setTobiMood('encourage');

        scheduleTimeout(() => {
          if (phaseRef.current === 'finished') return;
          const nextSide: PenguinPlayerSide = side === 'left' ? 'right' : 'left';
          switchToNextTurn(nextSide, mode);
        }, ALREADY_CAUGHT_HOLD_MS);
        return;
      }

      const activeLevel = levelRef.current;
      const targetNumber = getPenguinCellValue(cell.id);
      const matchingFish =
        targetNumber !== null ? getFishByValue(targetNumber, activeLevel) : undefined;
      if (targetNumber === null || !matchingFish) {
        const nextSide: PenguinPlayerSide = side === 'left' ? 'right' : 'left';
        switchToNextTurn(nextSide, mode);
        return;
      }

      // Trường hợp 2: Con cá ứng với ô số này ĐÃ ĐƯỢC CÂU trước đó -> hiển thị thông báo 2 giây rồi chuyển lượt
      if (caughtFishIdsRef.current.includes(matchingFish.id)) {
        phaseRef.current = 'already_caught_pause';
        setPhase('already_caught_pause');
        fishingRef.current = null;
        setFishing(null);
        setPauseInfo({
          numberValue: targetNumber,
          message: 'Ôi! Con cá này đã được câu rồi. Chúng mình chuyển lượt nhé!',
        });
        setStatusBanner('Ôi! Con cá này đã được câu rồi. Chúng mình chuyển lượt nhé!');
        setTobiMood('encourage');

        scheduleTimeout(() => {
          if (phaseRef.current === 'finished') return;
          const nextSide: PenguinPlayerSide = side === 'left' ? 'right' : 'left';
          switchToNextTurn(nextSide, mode);
        }, ALREADY_CAUGHT_HOLD_MS);
        return;
      }

      // Trường hợp 3: Còn cá phù hợp ở hồ băng -> vào pha câu cá tại ô dừng chân cuối
      phaseRef.current = 'fishing';
      taskWrongAttemptRef.current = false;
      setPhase('fishing');
      setPauseInfo(null);
      setCatchRelationFeedback(null);
      const nextFishingState: FishingState = {
        cellId: cell.id,
        cellIndex: landedIndex,
        targetNumber,
        targetLabel: matchingFish.label,
        wrongAttempts: 0,
        lastWrongFishId: null,
      };
      fishingRef.current = nextFishingState;
      setFishing(nextFishingState);

      const actorName = getPlayerName(mode, side);
      if (mode === 'vs_tobi' && side === 'right') {
        setIsTobiThinking(true);
        setTobiMood('encourage');
        setStatusBanner(
          activeLevel === 'advanced'
            ? `TOBI đang tìm phép tính cho số ${targetNumber}...`
            : `TOBI đang tìm con cá ghi số ${targetNumber}...`
        );

        scheduleTimeout(() => {
          if (phaseRef.current !== 'fishing' || turnRef.current !== 'right') return;
          handleSelectFishRef.current(matchingFish, true);
        }, TOBI_THINK_MS);
      } else {
        taskWrongAttemptRef.current = false;
        taskCounterRef.current += 1;
        currentTaskKeyRef.current = `canhcut-${side}-${cell.id}-${taskCounterRef.current}`;
        clearLearningBanner();
        setIsTobiThinking(false);
        setTobiMood('encourage');
        setStatusBanner(
          activeLevel === 'advanced'
            ? `${actorName} hãy câu con cá có phép tính bằng ${targetNumber} nhé!`
            : `${actorName} hãy câu con cá thích hợp với số ${targetNumber} nhé!`
        );
      }
    },
    [clearLearningBanner, getPlayerName, scheduleTimeout, switchToNextTurn]
  );

  /**
   * Chim cánh cụt bước từng ô liên tục (550ms/bước) trên vòng khép kín 16 ô.
   * KHÔNG dừng lại và KHÔNG câu cá ở các ô đi ngang qua.
   */
  const advanceOneStep = useCallback(
    (side: PenguinPlayerSide, mode: PenguinGameMode) => {
      if (phaseRef.current === 'finished') return;

      if (remainingStepsRef.current <= 0) {
        const landedIdx = side === 'left' ? leftPosRef.current : rightPosRef.current;
        handleFinalLanding(landedIdx, side, mode);
        return;
      }

      const currentIdx = side === 'left' ? leftPosRef.current : rightPosRef.current;
      const nextIdx = (currentIdx + 1) % TOTAL_PATH_CELLS;

      stepsCompletedRef.current += 1;
      remainingStepsRef.current -= 1;

      phaseRef.current = 'moving';
      setPhase('moving');
      setMovingSide(side);
      setFishing(null);
      setPauseInfo(null);
      setIsTobiThinking(false);
      setStepProgress({
        completed: stepsCompletedRef.current,
        total: totalStepsRef.current,
      });

      if (side === 'left') {
        leftPosRef.current = nextIdx;
        setLeftPos(nextIdx);
      } else {
        rightPosRef.current = nextIdx;
        setRightPos(nextIdx);
      }

      setHighlightedCellIndex(nextIdx);
      penguinAudio.playPenguinStep(stepsCompletedRef.current - 1);
      setStatusBanner(
        `Chim cánh cụt đang đi... (${stepsCompletedRef.current}/${totalStepsRef.current} bước)`
      );

      scheduleTimeout(() => {
        if (phaseRef.current === 'finished') return;
        if (remainingStepsRef.current > 0) {
          advanceOneStepRef.current(side, mode);
        } else {
          handleFinalLanding(nextIdx, side, mode);
        }
      }, PENGUIN_STEP_MS);
    },
    [handleFinalLanding, scheduleTimeout]
  );

  /**
   * Xử lý khi người chơi (hoặc TOBI) nhấn chọn 1 con cá trên bàn chơi:
   * - Đúng: kéo cần câu, cá bay về giỏ, tăng số cá +1, hiển thị "14 – Mười bốn", kiểm tra đủ 5/5 hoặc chuyển lượt.
   * - Sai: lắc nhẹ cá, nhắc "Bé hãy quan sát và thử lại nhé!", không trừ điểm, không chuyển lượt.
   */
  const handleSelectFish = useCallback(
    (fish: PenguinFishItem, initiatedByTobi = false) => {
      if (pauseCtrl.isPausedRef.current) return;
      const mode = modeRef.current;
      if (!mode || phaseRef.current !== 'fishing') return;

      const activeTurn = turnRef.current;
      // Khóa tuyệt đối thao tác học sinh trong lượt của TOBI
      if (mode === 'vs_tobi' && activeTurn === 'right' && !initiatedByTobi) return;
      // Không cho phép câu lại con cá đã nằm trong giỏ
      if (caughtFishIdsRef.current.includes(fish.id)) return;

      const currentFishing = fishingRef.current ?? fishing;
      if (!currentFishing) return;

      const activeLevel = levelRef.current;
      const totalFishCount = getPenguinFishItems(activeLevel).length;
      const isHumanActor = mode === 'two_teams' || (activeTurn === 'left' && !initiatedByTobi);
      const taskKey = currentTaskKeyRef.current || `canhcut-${activeTurn}-${currentFishing.cellId}`;

      if (fish.value === currentFishing.targetNumber) {
        // KHÓA NGAY LẬP TỨC chống nhấn đúp tăng nhiều điểm cho cùng 1 con cá
        phaseRef.current = 'catching';
        if (mode === 'vs_tobi' && activeTurn === 'left') {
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
        markSmartDiceCollectionProgress(smartDiceTrackerRef.current);
        setPhase('catching');
        setIsTobiThinking(false);
        setTobiMood('correct');
        penguinAudio.playFishCatchSuccess();

        const nextCaughtIds = [...caughtFishIdsRef.current, fish.id];
        caughtFishIdsRef.current = nextCaughtIds;
        setCaughtFishIds(nextCaughtIds);

        if (activeTurn === 'left') {
          const nextBasket = [...leftBasketRef.current, fish];
          leftBasketRef.current = nextBasket;
          setLeftBasketFish(nextBasket);
        } else {
          const nextBasket = [...rightBasketRef.current, fish];
          rightBasketRef.current = nextBasket;
          setRightBasketFish(nextBasket);
        }
        setBouncingBasketSide(activeTurn);

        const activeCell = getPenguinCell(
          activeTurn === 'left' ? leftPosRef.current : rightPosRef.current
        );
        const explanation =
          activeLevel === 'advanced' ? formatNumberDecompositionExplanation(fish.value) : undefined;
        const relationText =
          activeLevel === 'advanced'
            ? `${fish.label} = ${fish.value}`
            : `${fish.value} – ${fish.label}`;
        const successMsg =
          activeLevel === 'advanced'
            ? initiatedByTobi
              ? 'TOBI câu được cá rồi!'
              : dynamicPraise ?? 'Chính xác! Bé giỏi quá!'
            : initiatedByTobi
              ? `TOBI câu được cá ${relationText}!`
              : dynamicPraise ?? 'Chính xác! Bé câu được một con cá rồi!';

        setCatchEffect({
          fishId: fish.id,
          targetSide: activeTurn,
          value: fish.value,
          label: fish.label,
          explanation,
          fromX: fish.x,
          fromY: fish.y,
          penguinX: activeCell.x + activeCell.pawnAnchor.dx,
          penguinY: activeCell.y + activeCell.pawnAnchor.dy,
        });

        setCatchRelationFeedback({
          message: successMsg,
          relation: relationText,
          explanation,
        });
        setStatusBanner(
          explanation ? `${relationText} (${explanation})` : `${successMsg} (${relationText})`
        );

        const holdDurationMs = activeLevel === 'advanced' ? 1750 : CATCH_FLIGHT_HOLD_MS;
        scheduleTimeout(() => {
          if (phaseRef.current === 'finished') return;
          setCatchEffect(null);
          setBouncingBasketSide(null);

          // Chỉ kết thúc trò chơi khi CẢ 5 CON CÁ đã được câu hết
          if (nextCaughtIds.length >= totalFishCount) {
            triggerVictory(
              mode,
              leftBasketRef.current.length,
              rightBasketRef.current.length
            );
            return;
          }

          const nextSide: PenguinPlayerSide = activeTurn === 'left' ? 'right' : 'left';
          switchToNextTurn(nextSide, mode);
        }, holdDurationMs);
        return;
      }

      // CHỌN SAI CÁ: nhắc nhẹ, lắc nhẹ con cá, giữ nguyên vị trí & lượt + gợi ý 3 mức
      if (mode === 'vs_tobi' && activeTurn === 'left') {
        taskWrongAttemptRef.current = true;
      }
      penguinAudio.playWrongGentle();
      recordLearningWrong({
        side: activeTurn,
        taskKey,
        isHuman: isHumanActor,
        playSound: false,
      });
      setTobiMood('retry');
      setStatusBanner(
        activeLevel === 'advanced'
          ? 'Bạn hãy suy nghĩ và thử lại nhé!'
          : 'Bạn hãy quan sát và thử lại nhé!'
      );
      setFishing((prev) =>
        prev
          ? {
              ...prev,
              wrongAttempts: prev.wrongAttempts + 1,
              lastWrongFishId: fish.id,
            }
          : prev
      );
    },
    [
      fishing,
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
    handleSelectFishRef.current = handleSelectFish;
  }, [handleSelectFish]);

  /**
   * Chu trình GIEO XÚC XẮC chuẩn chậm rãi 7 giây cho mọi người chơi (kể cả TOBI):
   * - 0 -> 3000ms: Xúc xắc trắng xoay chậm rãi + tiếng lộc cộc
   * - 3000 -> 4000ms: Giảm tốc từ từ + dừng hẳn + phát "Ting!"
   * - 4000 -> 7000ms: Giữ nguyên kết quả ít nhất 3 giây để học sinh quan sát & đếm chấm
   * - Từ 7000ms: Chim cánh cụt tự động bước từng ô đủ số chấm rồi mới câu cá tại ô dừng cuối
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

      penguinAudio.unlock();
      rolledTurnIdRef.current = turnId;
      phaseRef.current = 'rolling';

      setPhase('rolling');
      setDiceMotion('rolling');
      setRolledDots(null);
      setDieJustLanded(false);
      setHasRolledInMatch(true);
      setFishing(null);
      setPauseInfo(null);
      setCatchRelationFeedback(null);
      setStepProgress(null);
      setHighlightedCellIndex(null);

      const activePos = activeTurn === 'left' ? leftPosRef.current : rightPosRef.current;
      const finalDots = rollSmartPenguinDie(
        activePos,
        caughtFishIdsRef.current,
        levelRef.current,
        smartDiceTrackerRef.current
      );
      const actorName = getPlayerName(mode, activeTurn);
      setTobiMood('encourage');
      setStatusBanner(
        initiatedByTobi ? 'TOBI đang gieo xúc xắc...' : `${actorName} đang gieo xúc xắc...`
      );
      penguinAudio.playSlowDiceRollSequence();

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
        previewFace = pickDifferentDieFace(finalDots);
        setDieFace(previewFace);
      }, ROLL_DECEL_FACE_2_MS);

      scheduleTimeout(() => {
        phaseRef.current = 'holding_result';
        setPhase('holding_result');
        setDiceMotion('holding');
        setDieFace(finalDots);
        setRolledDots(finalDots);
        setDieJustLanded(true);
        penguinAudio.playDiceStopTing();
        setTobiMood('encourage');

        const rollText =
          mode === 'vs_tobi' && activeTurn === 'left'
            ? `Bạn gieo được ${finalDots} chấm! Cùng đếm nhé!`
            : `${actorName} gieo được ${finalDots} chấm!`;
        setStatusBanner(rollText);

        scheduleTimeout(() => {
          totalStepsRef.current = finalDots;
          stepsCompletedRef.current = 0;
          remainingStepsRef.current = finalDots;
          advanceOneStepRef.current(activeTurn, mode);
        }, RESULT_HOLD_MS);
      }, ROLL_STOP_AT_MS);
    },
    [dieFace, getPlayerName, pauseCtrl.isPausedRef, scheduleTimeout, turnId]
  );

  // CHỈ DUY NHẤT TOBI trong chế độ CHƠI CÙNG TOBI được tự động gieo xúc xắc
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
      penguinAudio.playButtonPop();
      pauseCtrl.pauseGame();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [outcome, pauseCtrl, pendingConfirm, stage]);

  const handleSoundToggle = () => {
    penguinAudio.unlock();
    onToggleSound();
  };

  const handleBackToLibrary = () => {
    matchSessionRef.current += 1;
    stopGuideVideo();
    resetAndClearAll();
    penguinAudio.stopAll();
    penguinAudio.playButtonPop();
    onBackLibrary(game.volume);
  };

  const requestActionWithConfirm = (action: PendingConfirmAction) => {
    penguinAudio.playButtonPop();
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
    handleBackToLibrary();
  };

  const canHumanRoll =
    !pauseCtrl.isPaused &&
    phase === 'ready_to_roll' &&
    !outcome &&
    isBoardDataValid &&
    !(selectedMode === 'vs_tobi' && turn === 'right');

  const canHumanSelectFish =
    !pauseCtrl.isPaused &&
    phase === 'fishing' &&
    !outcome &&
    !(selectedMode === 'vs_tobi' && turn === 'right');

  const rollButtonLabel =
    phase === 'rolling'
      ? 'ĐANG GIEO...'
      : phase === 'holding_result'
        ? `${rolledDots ?? ''} CHẤM!`
        : phase === 'moving'
          ? 'ĐANG DI CHUYỂN...'
          : phase === 'fishing' || phase === 'catching'
            ? 'CÂU CÁ NÀO!'
            : isTobiTurn
              ? 'LƯỢT TOBI...'
              : 'GIEO XÚC XẮC';

  const activeHintContext = useMemo<HintContext | null>(() => {
    if (!fishing || catchRelationFeedback) return null;
    return {
      gameId: game.id,
      level: selectedLevel,
      targetNumber: fishing.targetNumber,
    };
  }, [catchRelationFeedback, fishing, game.id, selectedLevel]);

  // =========================================================================
  // MÀN HÌNH 1: VIDEO TOBI HƯỚNG DẪN CÁCH CHƠI + NÚT CHƠI NGAY
  // =========================================================================
  if (stage === 'guide') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#E0F2FE] via-[#F0F9FF] to-[#DBEAFE]/70 flex flex-col overflow-hidden">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-2.5 sm:py-4 flex flex-col items-center justify-between gap-2 sm:gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={handleBackToLibrary}
              aria-label="Quay lại kho trò chơi"
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Quay lại</span>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <LearningInfoButton
                onClick={() => {
                  penguinAudio.playButtonPop();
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
                className="min-w-[40px] min-h-[40px] px-3 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-900 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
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

          <div className="w-full flex-1 min-h-0 flex flex-col items-center justify-center gap-2.5 sm:gap-3.5">
            <div className="flex flex-col items-center text-center gap-0.5 shrink-0">
              <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-sky-950 leading-tight">
                CÁNH CỤT CÂU CÁ
              </h1>
              <p className="font-display text-xs sm:text-sm font-extrabold text-sky-700">
                Cùng TOBI khám phá vùng băng tuyết và thử tài câu cá nhé!
              </p>
            </div>

            {/* Khung video 16:9 TOBI hướng dẫn cách chơi Cánh cụt câu cá */}
            <div className="ctct-guide-video relative rounded-2xl sm:rounded-3xl border-[3px] border-sky-300 bg-sky-950 shadow-lg shadow-sky-200/70 overflow-hidden shrink-0">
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
                    aria-label="Video TOBI hướng dẫn chơi trò Cánh cụt câu cá"
                    className="w-full h-full object-contain block bg-sky-950"
                  />
                  {!guideVideoStarted && (
                    <button
                      type="button"
                      onClick={() => {
                        penguinAudio.unlock();
                        penguinAudio.playButtonPop();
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
                          ? 'Xem lại video hướng dẫn trò chơi Cánh cụt câu cá'
                          : 'Phát video hướng dẫn trò chơi Cánh cụt câu cá'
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
                <div className="w-full h-full bg-gradient-to-br from-[#0284C7] via-[#0EA5E9] to-[#38BDF8] flex flex-col items-center justify-center p-4 text-center text-white">
                  <div className="flex items-center justify-center gap-3 sm:gap-5">
                    <ExplorerPenguinSvg side="left" active className="w-16 h-18 sm:w-20 sm:h-22 drop-shadow-md" />
                    <div className="w-20 h-20 sm:w-24 sm:h-24 drop-shadow-md">
                      <TobiVectorSvg mood="welcome" />
                    </div>
                    <ExplorerPenguinSvg side="right" active className="w-16 h-18 sm:w-20 sm:h-22 drop-shadow-md" />
                  </div>
                  <p className="mt-2 font-display text-base sm:text-lg font-black leading-snug drop-shadow-xs">
                    Khu vực video TOBI hướng dẫn cách chơi
                  </p>
                  <p className="mt-0.5 text-xs sm:text-sm font-semibold text-white/95">
                    Khung video 16:9 đã sẵn sàng để cập nhật video hướng dẫn trò Cánh cụt câu cá
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                stopGuideVideo();
                penguinAudio.unlock();
                penguinAudio.playButtonPop();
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
            penguinAudio.playButtonPop();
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
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#E0F2FE] via-[#F0F9FF] to-[#DBEAFE]/70 flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                penguinAudio.playButtonPop();
                setStage('guide');
              }}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Xem lại hướng dẫn</span>
            </button>

            <button
              type="button"
              onClick={handleSoundToggle}
              aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              className="min-w-[40px] min-h-[40px] px-3 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-900 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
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
                CÁNH CỤT CÂU CÁ
              </h1>
              <p className="font-display text-base sm:text-lg font-extrabold text-sky-800">
                Chọn mức độ chơi
              </p>
            </div>

            <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              {/* CƠ BẢN – BÉ LÀM QUEN */}
              <button
                type="button"
                onClick={() => {
                  penguinAudio.unlock();
                  penguinAudio.playButtonPop();
                  levelRef.current = 'basic';
                  setSelectedLevel('basic');
                  setSelectedMode(null);
                  setStage('choose_mode');
                }}
                className="group min-h-[158px] sm:min-h-[176px] p-5 rounded-3xl bg-sky-50 hover:bg-sky-100/90 active:scale-[0.98] border-2 border-sky-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-sky-200/85 text-sky-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Star className="w-6 h-6 fill-current" />
                </span>
                <span className="font-display text-lg sm:text-xl font-black text-sky-950">
                  CƠ BẢN – BÉ LÀM QUEN
                </span>
                <span className="text-xs sm:text-sm font-semibold text-sky-700">
                  Gieo xúc xắc, di chuyển chim cánh cụt quanh hồ băng và câu cá đọc số có hai chữ số
                </span>
                {(progress?.basic.plays ?? 0) > 0 && (
                  <StarRewardStrip earned={progress?.basic.bestStars ?? 0} total={3} size="sm" />
                )}
              </button>

              {/* NÂNG CAO – BÉ CHINH PHỤC */}
              <button
                type="button"
                onClick={() => {
                  penguinAudio.unlock();
                  penguinAudio.playButtonPop();
                  levelRef.current = 'advanced';
                  setSelectedLevel('advanced');
                  setSelectedMode(null);
                  setStage('choose_mode');
                }}
                className="group min-h-[158px] sm:min-h-[176px] p-5 rounded-3xl bg-amber-50 hover:bg-amber-100/90 active:scale-[0.98] border-2 border-amber-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-amber-200/90 text-amber-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Trophy className="w-6 h-6 fill-amber-400 text-amber-700" />
                </span>
                <span className="font-display text-lg sm:text-xl font-black text-amber-950">
                  NÂNG CAO – BÉ CHINH PHỤC
                </span>
                <span className="text-xs sm:text-sm font-semibold text-amber-800">
                  Tìm cá mang phép cộng cấu tạo số chục và đơn vị (ví dụ: 40 + 2 = 42)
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
  // MÀN HÌNH 3: CHỌN HÌNH THỨC CHƠI (VÀO THẲNG BÀN CHƠI, KHÔNG CÓ NÚT BẮT ĐẦU)
  // =========================================================================
  if (stage === 'choose_mode') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#E0F2FE] via-[#F0F9FF] to-[#DBEAFE]/70 flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                penguinAudio.playButtonPop();
                setStage('choose_level');
              }}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Chọn mức độ</span>
            </button>

            <button
              type="button"
              onClick={handleSoundToggle}
              aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              className="min-w-[40px] min-h-[40px] px-3 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-900 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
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
                  isAdvanced ? 'text-amber-700' : 'text-sky-700'
                }`}
              >
                {isAdvanced ? 'NÂNG CAO – BÉ CHINH PHỤC' : 'CƠ BẢN – BÉ LÀM QUEN'}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-black text-slate-900">
                Chọn hình thức chơi
              </h1>
              <div className="mt-1 flex items-center justify-center gap-4 text-xs font-extrabold">
                <span className="inline-flex items-center gap-1.5 text-orange-700">
                  <ExplorerPenguinSvg side="left" className="w-7 h-7" />
                  <span>Cánh cụt đỏ cam</span>
                </span>
                <span className="text-slate-400">cùng thi với</span>
                <span className="inline-flex items-center gap-1.5 text-blue-700">
                  <ExplorerPenguinSvg side="right" className="w-7 h-7" />
                  <span>Cánh cụt xanh dương</span>
                </span>
              </div>
            </div>

            <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              {/* CHƠI CÙNG TOBI */}
              <button
                type="button"
                onClick={() => {
                  penguinAudio.unlock();
                  penguinAudio.playButtonPop();
                  startFreshMatch('vs_tobi', selectedLevel);
                }}
                className="group min-h-[158px] sm:min-h-[176px] p-5 rounded-3xl bg-purple-50 hover:bg-purple-100/90 active:scale-[0.98] border-2 border-purple-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <div className="flex items-center -space-x-2">
                  <StudentAvatarSvg className="w-12 h-12" />
                  <TobiMascot size="xs" />
                </div>
                <span className="font-display text-lg sm:text-xl font-black text-purple-950">
                  CHƠI CÙNG TOBI
                </span>
                <span className="text-xs sm:text-sm font-semibold text-purple-700">
                  {isAdvanced
                    ? 'Bé (đỏ cam) thi cùng TOBI (xanh dương) câu đủ 5 chú cá phép cộng cấu tạo số'
                    : 'Bé (Cánh cụt đỏ cam) thi cùng TOBI (Cánh cụt xanh dương) câu hết 5 chú cá'}
                </span>
              </button>

              {/* HAI ĐỘI CHƠI */}
              <button
                type="button"
                onClick={() => {
                  penguinAudio.unlock();
                  penguinAudio.playButtonPop();
                  startFreshMatch('two_teams', selectedLevel);
                }}
                className="group min-h-[158px] sm:min-h-[176px] p-5 rounded-3xl bg-rose-50 hover:bg-rose-100/90 active:scale-[0.98] border-2 border-rose-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <ChickTeamSvg className="w-12 h-12" />
                  <BunnyTeamSvg className="w-12 h-12" />
                </div>
                <span className="font-display text-lg sm:text-xl font-black text-rose-950">
                  HAI ĐỘI CHƠI
                </span>
                <span className="text-xs sm:text-sm font-semibold text-rose-700">
                  {isAdvanced
                    ? 'Đội Gà Con (đỏ cam) và Đội Thỏ Trắng (xanh dương) tự gieo xúc xắc & tính nhẩm câu cá'
                    : 'Đội Gà Con (đỏ cam) và Đội Thỏ Trắng (xanh dương) tự gieo xúc xắc & chọn cá'}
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
  // MÀN HÌNH 4: BÀN CHƠI TOÀN MÀN HÌNH (100dvh, KHÔNG CUỘN, BỐ CỤC ~12% - 66% - 22%)
  // =========================================================================

  return (
    <div className="fixed inset-0 z-50 w-full h-[100dvh] overflow-hidden bg-gradient-to-br from-[#E0F2FE] via-[#BAE6FD] to-[#E0E7FF] flex flex-col select-none nhat-trung-viewport">
      <div
        data-game-paused={pauseCtrl.isPaused ? 'true' : 'false'}
        inert={pauseCtrl.isPaused || undefined}
        className="flex-1 min-h-0 flex flex-col overflow-hidden"
      >
      {/* Thanh điều khiển siêu gọn trên cùng */}
      <header className="w-full shrink-0 px-2 sm:px-3.5 py-1 bg-white/92 backdrop-blur-xs border-b border-sky-200/90 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => requestActionWithConfirm({ type: 'back_library' })}
            aria-label="Quay lại kho trò chơi"
            className="min-h-[32px] px-2.5 py-1 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-slate-800 font-display font-extrabold text-xs inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="w-4 h-4 text-sky-700 shrink-0" />
            <span className="hidden sm:inline">Kho trò chơi</span>
          </button>

          <div className="min-w-0 flex items-baseline gap-2 truncate">
            <h1 className="font-display text-sm sm:text-base font-black text-sky-950 whitespace-nowrap shrink-0">
              CÁNH CỤT CÂU CÁ
            </h1>
            <span
              className={`hidden xl:inline text-xs font-extrabold whitespace-nowrap shrink-0 ${
                isAdvanced ? 'text-amber-700' : 'text-sky-700'
              }`}
            >
              {isAdvanced ? 'Nâng cao – Bé chinh phục' : 'Cơ bản – Bé làm quen'}
            </span>
          </div>
        </div>

        {/* Thông báo lượt chơi nổi bật & số cá còn lại giữa thanh trên */}
        <div className="hidden sm:flex items-center gap-2 min-w-0">
          <StageTurnBanner
            side={turn}
            mode={selectedMode ?? 'vs_tobi'}
            leftName={leftName}
            rightName={rightName}
            finished={Boolean(outcome)}
          />
          <span className="px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200 font-display text-xs lg:text-sm font-black text-orange-700 tabular-nums whitespace-nowrap shrink-0">
            CÒN: {remainingFishCount}/5 CÁ
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => requestActionWithConfirm({ type: 'restart' })}
            aria-label="Chơi lại ván mới"
            className="min-h-[32px] px-2.5 py-1 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-900 font-display font-extrabold text-xs inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 text-sky-700 shrink-0" />
            <span className="hidden md:inline">Chơi lại</span>
          </button>

          <GameVolumeControl
            soundEnabled={soundEnabled}
            onToggleSound={handleSoundToggle}
            tone="sky"
            size="sm"
          />

          {phase !== 'finished' && !outcome && (
            <PauseGameButton
              onClick={() => {
                penguinAudio.playButtonPop();
                pauseCtrl.pauseGame();
              }}
            />
          )}
        </div>
      </header>

      {/* Lời nhắc xoay ngang nhẹ nhàng trên điện thoại đặt dọc */}
      {isPhonePortrait && (
        <div className="shrink-0 px-2 pt-1">
          <ClassroomPortraitBanner message="Xoay ngang điện thoại để xem các con cá và ô số rõ nhất nhé!" />
        </div>
      )}

      {/* KHU VỰC CHƠI CHÍNH: Bố cục ngang 3 cột */}
      <main
        className={`flex-1 min-h-0 w-full p-1 sm:p-1.5 lg:p-2 flex gap-1.5 sm:gap-2 overflow-hidden ${
          isPortrait ? 'flex-col' : 'flex-row items-stretch'
        }`}
      >
        {/* ===============================================================
            BÊN TRÁI: HỌC SINH / ĐỘI GÀ CON + CÁNH CỤT ĐỎ CAM + GIỎ CÁ 1
           =============================================================== */}
        {!isPortrait ? (
          <aside className="w-[12%] min-w-[124px] max-w-[162px] shrink-0 flex flex-col justify-between gap-1.5 min-h-0">
            {/* Thẻ Người chơi 1 + Giỏ cá thứ nhất viền đỏ cam */}
            <div
              className={`rounded-2xl border-2 p-2 shadow-sm flex flex-col items-center text-center gap-1 transition-all ${getPlayerCardFrameClasses(
                'left',
                turn === 'left',
                Boolean(outcome)
              )}`}
            >
              <div className="flex items-center justify-center gap-0.5">
                {selectedMode === 'two_teams' ? (
                  <ChickTeamSvg className="w-8 h-8 xl:w-9 xl:h-9 shrink-0" />
                ) : (
                  <StudentAvatarSvg className="w-8 h-8 xl:w-9 xl:h-9 shrink-0" />
                )}
                <ExplorerPenguinSvg
                  side="left"
                  active={turn === 'left' && !outcome}
                  hopping={movingSide === 'left'}
                  className="w-9 h-10 xl:w-10 xl:h-11 shrink-0"
                />
              </div>

              <div className="min-w-0 w-full">
                <p className="font-display text-xs xl:text-sm font-black text-orange-950 leading-tight truncate">
                  {leftName}
                </p>
                <p className="text-[11px] font-extrabold text-orange-600 leading-tight">
                  Cánh cụt đỏ cam
                </p>
              </div>

              <FishBasketSvg
                side="left"
                caughtFish={leftBasketFish}
                bouncing={bouncingBasketSide === 'left'}
                className="w-18 h-14 xl:w-20 xl:h-15"
              />

              <p className="font-display text-base xl:text-lg font-black text-orange-700 tabular-nums leading-tight">
                {leftBasketFish.length} con cá
              </p>

              <PlayerTurnBadge
                side="left"
                isActive={turn === 'left'}
                finished={Boolean(outcome)}
                mode={selectedMode ?? 'vs_tobi'}
              />
            </div>

            {/* Khung TOBI đồng hành & số cá còn lại */}
            <div className="flex-1 min-h-0 rounded-2xl border border-sky-200/90 bg-white/92 p-2 [@media(max-height:560px)]:p-1.5 flex flex-col items-center justify-center text-center gap-1.5 [@media(max-height:560px)]:gap-1 shadow-2xs overflow-hidden">
              <div className="[@media(max-height:560px)]:hidden">
                <TobiMascot mood={tobiMood} size="xs" />
              </div>

              {stepProgress && phase === 'moving' && (
                <p className="font-display text-[11px] font-black text-orange-700 tabular-nums leading-tight">
                  Bước {stepProgress.completed}/{stepProgress.total}
                </p>
              )}

              <p className="font-display text-[11px] xl:text-xs font-extrabold text-slate-800 leading-snug line-clamp-3">
                {statusBanner}
              </p>

              <div className="w-full pt-1 border-t border-sky-100 text-[10px] font-black text-sky-800 tabular-nums leading-tight shrink-0">
                <p>CÒN LẠI: {remainingFishCount}/5 CON CÁ</p>
              </div>
            </div>
          </aside>
        ) : (
          /* Thanh thông tin hai người chơi + giỏ cá gọn cho điện thoại đặt dọc */
          <div className="shrink-0 grid grid-cols-2 gap-1.5">
            <div
              className={`rounded-xl border-2 px-2 py-1 bg-white/95 flex items-center justify-between gap-1 ${
                turn === 'left' && !outcome
                  ? 'border-orange-500 bg-orange-50/80'
                  : 'border-orange-200'
              }`}
            >
              <div className="flex items-center gap-1 min-w-0">
                <ExplorerPenguinSvg side="left" className="w-7 h-8 shrink-0" />
                <div className="min-w-0">
                  <p className="font-display text-xs font-black text-slate-900 truncate">{leftName}</p>
                  <p className="text-[11px] font-black text-orange-700 tabular-nums">
                    {leftBasketFish.length} con cá
                  </p>
                </div>
              </div>
              <FishBasketSvg side="left" caughtFish={leftBasketFish} className="w-10 h-8 shrink-0" />
            </div>

            <div
              className={`rounded-xl border-2 px-2 py-1 bg-white/95 flex items-center justify-between gap-1 ${
                turn === 'right' && !outcome
                  ? 'border-blue-500 bg-blue-50/80'
                  : 'border-blue-200'
              }`}
            >
              <div className="flex items-center gap-1 min-w-0">
                <ExplorerPenguinSvg side="right" className="w-7 h-8 shrink-0" />
                <div className="min-w-0">
                  <p className="font-display text-xs font-black text-slate-900 truncate">{rightName}</p>
                  <p className="text-[11px] font-black text-blue-700 tabular-nums">
                    {rightBasketFish.length} con cá
                  </p>
                </div>
              </div>
              <FishBasketSvg side="right" caughtFish={rightBasketFish} className="w-10 h-8 shrink-0" />
            </div>
          </div>
        )}

        {/* ===============================================================
            CHÍNH GIỮA (~66%): TOÀN BỘ BÀN CHƠI 16 Ô & 5 CON CÁ LỚN
           =============================================================== */}
        <section
          aria-label="Bàn chơi Cánh cụt câu cá"
          className="relative flex-1 min-w-0 min-h-0 rounded-2xl border-2 border-sky-300/95 bg-[#E0F2FE] shadow-md overflow-hidden flex items-center justify-center p-0.5 sm:p-1"
        >
          <PenguinFishingPondBoardSvg
            leftPos={leftPos}
            rightPos={rightPos}
            activeTurn={turn}
            highlightedCellIndex={highlightedCellIndex}
            movingSide={movingSide}
            fishItems={activeFishItems}
            caughtFishIds={caughtFishIds}
            canSelectFish={canHumanSelectFish}
            lastWrongFishId={fishing?.lastWrongFishId ?? null}
            catchEffect={catchEffect}
            onSelectFish={(fish) => handleSelectFish(fish, false)}
          />
        </section>

        {/* ===============================================================
            BÊN PHẢI (~22%): ĐỐI THỦ + GIỎ CÁ 2 + XÚC XẮC + KHU VỰC NHIỆM VỤ CỐ ĐỊNH
           =============================================================== */}
        <aside
          className={
            isPortrait
              ? 'shrink-0 rounded-2xl border-2 border-sky-200 bg-white/95 p-1.5 sm:p-2 shadow-sm flex flex-col gap-1.5'
              : 'w-[21.5%] min-w-[224px] max-w-[306px] shrink-0 flex flex-col gap-1.5 [@media(max-height:560px)]:gap-1 min-h-0'
          }
        >
          {/* 1. Thẻ Người chơi 2 + Giỏ cá thứ hai viền xanh dương */}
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
                  <ExplorerPenguinSvg
                    side="right"
                    active={turn === 'right' && !outcome}
                    hopping={movingSide === 'right'}
                    className="w-8 h-9 [@media(max-height:560px)]:w-7 [@media(max-height:560px)]:h-7 shrink-0"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="font-display text-xs xl:text-sm font-black text-sky-950 truncate leading-tight">
                    {rightName}
                  </p>
                  <p className="text-[11px] font-extrabold text-sky-600 leading-tight">
                    Cánh cụt xanh dương
                  </p>
                  <p className="font-display text-base xl:text-lg font-black text-sky-700 tabular-nums leading-tight mt-0.5">
                    {rightBasketFish.length} con cá
                  </p>
                </div>

                <FishBasketSvg
                  side="right"
                  caughtFish={rightBasketFish}
                  bouncing={bouncingBasketSide === 'right'}
                  className="w-15 h-12 [@media(max-height:560px)]:w-11 [@media(max-height:560px)]:h-9 shrink-0"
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

          {/* 2. Khối XÚC XẮC 3D TRẮNG CHẤM XANH ĐẬM & NÚT GIEO XÚC XẮC */}
          <div className="shrink-0 rounded-2xl border-2 border-sky-300/95 bg-gradient-to-b from-sky-50/95 to-white p-1.5 sm:p-2 [@media(max-height:560px)]:p-1.5 shadow-sm flex flex-col items-center gap-1.5 [@media(max-height:560px)]:gap-1">
            <div className="w-full flex items-center justify-center gap-2.5">
              <WhitePipDice3D
                value={dieFace}
                motion={diceMotion}
                justLanded={dieJustLanded}
                className={
                  isPortrait
                    ? 'w-12 h-12 sm:w-14 sm:h-14'
                    : 'w-18 h-18 xl:w-20 xl:h-20 [@media(max-height:560px)]:w-11 [@media(max-height:560px)]:h-11'
                }
              />

              <div className="min-w-0 flex-1 text-left">
                <p className="font-display text-sm xl:text-base font-black text-sky-950 leading-tight">
                  {rolledDots !== null ? `Kết quả: ${rolledDots} chấm` : 'Xúc xắc 6 mặt'}
                </p>
                <p className="text-xs font-bold text-slate-600 leading-snug mt-0.5 [@media(max-height:560px)]:text-[10px]">
                  {phase === 'rolling'
                    ? 'Xúc xắc đang xoay chậm...'
                    : phase === 'holding_result'
                      ? 'Bé cùng đếm số chấm nhé!'
                      : phase === 'moving'
                        ? stepProgress
                          ? `Đi ${stepProgress.completed}/${stepProgress.total} ô`
                          : 'Đang bước từng ô...'
                        : phase === 'fishing' || phase === 'catching'
                          ? 'Nhấn chọn con cá trên hồ!'
                          : isTobiTurn
                            ? 'TOBI chuẩn bị gieo...'
                            : 'Nhấn nút để gieo!'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => executeRollDice(false)}
              disabled={!canHumanRoll}
              className={`w-full min-h-[44px] sm:min-h-[48px] xl:min-h-[52px] [@media(max-height:560px)]:min-h-[44px] px-3 py-1.5 [@media(max-height:560px)]:py-1 rounded-xl font-display font-black text-sm sm:text-base xl:text-lg tracking-wide inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                canHumanRoll
                  ? 'bg-gradient-to-b from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 active:scale-[0.98] text-white shadow-md shadow-orange-500/25 cursor-pointer'
                  : 'bg-slate-200 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Dices className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <span>{rollButtonLabel}</span>
            </button>
          </div>

          {/* 3. KHU VỰC NHIỆM VỤ CỐ ĐỊNH (HIỂN THỊ SỐ CẦN TÌM, KHÔNG CHE BÀN CHƠI, KHÔNG TRẮC NGHIỆM PHỤ) */}
          <div className="relative flex-1 min-h-0 rounded-2xl border-2 border-amber-400 bg-white/98 px-2.5 py-2 sm:px-3 sm:py-2.5 [@media(max-height:560px)]:py-1.5 [@media(max-height:560px)]:px-2 shadow-sm flex flex-col items-center justify-center text-center gap-2 [@media(max-height:560px)]:gap-1">
            {fishing || catchRelationFeedback ? (
              <>
                <div className="w-full shrink-0 space-y-0.5">
                  <p className="text-[11px] xl:text-xs font-black uppercase tracking-wide text-sky-700">
                    SỐ CẦN TÌM
                  </p>
                  <h2 className="font-display text-sm sm:text-base xl:text-lg [@media(max-height:560px)]:text-xs font-black text-slate-900 leading-snug">
                    {isAdvanced
                      ? 'Bé hãy câu con cá có phép tính thích hợp!'
                      : 'Bé hãy câu con cá thích hợp với số này nhé!'}
                  </h2>
                </div>

                {/* Số tại ô dừng chân cuối cùng phóng thật lớn, tương phản cao */}
                <div
                  className={`${
                    isPortrait
                      ? 'w-14 h-14 sm:w-20 sm:h-20'
                      : 'w-22 h-22 sm:w-26 sm:h-26 xl:w-[116px] xl:h-[116px] [@media(max-height:560px)]:w-12 [@media(max-height:560px)]:h-12'
                  } rounded-full bg-gradient-to-b from-[#FEF9C3] to-[#FDE047] border-[4px] [@media(max-height:560px)]:border-[3px] border-amber-500 shadow-sm flex items-center justify-center shrink-0 ${
                    catchRelationFeedback ? 'animate-tobi-correct-pop' : ''
                  }`}
                >
                  <span
                    className={`font-display ${
                      isPortrait ? 'text-3xl sm:text-4xl' : 'text-5xl xl:text-[60px] [@media(max-height:560px)]:text-2xl'
                    } font-black text-slate-950 tabular-nums leading-none`}
                  >
                    {fishing?.targetNumber ?? catchEffect?.value ?? ''}
                  </span>
                </div>

                {/* Thông báo kết quả câu cá / mối liên hệ số – phép tính / gợi ý 3 mức */}
                <div className="w-full space-y-1 shrink-0 text-left">
                  {catchRelationFeedback ? (
                    <div className="px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-300 animate-tobi-correct-pop text-center">
                      <p className="text-xs sm:text-sm font-black text-emerald-700 leading-tight">
                        {catchRelationFeedback.message}
                      </p>
                      <p className="mt-0.5 font-display text-base sm:text-lg font-black text-emerald-950 tabular-nums">
                        {catchRelationFeedback.relation}
                      </p>
                      {catchRelationFeedback.explanation && (
                        <p className="mt-0.5 text-[11px] sm:text-xs font-extrabold text-emerald-800 leading-snug">
                          {catchRelationFeedback.explanation}
                        </p>
                      )}
                    </div>
                  ) : (
                    <TobiHintInlineBar
                      banner={
                        !isTobiThinking && fishing?.lastWrongFishId
                          ? learningFb.banner
                          : null
                      }
                      hintContext={activeHintContext}
                      defaultPrompt={
                        isTobiThinking
                          ? isAdvanced
                            ? 'TOBI đang tính nhẩm và chọn con cá phù hợp...'
                            : 'TOBI đang quan sát và chọn con cá phù hợp...'
                          : 'Nhấn trực tiếp vào con cá ở chính giữa hồ băng!'
                      }
                      isPaused={pauseCtrl.isPaused}
                      onToggleHelper={setLearningHelperOpen}
                      compact
                      popoverPosition="top"
                    />
                  )}
                </div>
              </>
            ) : pauseInfo ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-2 [@media(max-height:560px)]:gap-1 px-1">
                {pauseInfo.numberValue !== null ? (
                  <div className="w-16 h-16 sm:w-20 sm:h-20 [@media(max-height:560px)]:w-11 [@media(max-height:560px)]:h-11 rounded-full bg-slate-100 border-[3px] border-slate-300 flex items-center justify-center shrink-0">
                    <span className="font-display text-3xl sm:text-4xl [@media(max-height:560px)]:text-xl font-black text-slate-600 tabular-nums leading-none">
                      {pauseInfo.numberValue}
                    </span>
                  </div>
                ) : (
                  <div className="w-14 h-14 [@media(max-height:560px)]:w-9 [@media(max-height:560px)]:h-9 rounded-2xl bg-sky-100 border border-sky-300 text-sky-700 flex items-center justify-center shrink-0">
                    <Compass className="w-7 h-7 [@media(max-height:560px)]:w-5 [@media(max-height:560px)]:h-5" />
                  </div>
                )}
                <p className="font-display text-sm sm:text-base [@media(max-height:560px)]:text-xs font-black text-amber-800 leading-snug">
                  {pauseInfo.message}
                </p>
              </div>
            ) : phase === 'moving' ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-2 px-1">
                <div className="w-12 h-12 [@media(max-height:560px)]:w-8 [@media(max-height:560px)]:h-8 rounded-2xl bg-sky-100 border border-sky-300 text-sky-700 flex items-center justify-center">
                  <Fish className="w-6 h-6 [@media(max-height:560px)]:w-4 [@media(max-height:560px)]:h-4" />
                </div>
                <p className="font-display text-sm sm:text-base font-black text-sky-950 leading-snug">
                  Chim cánh cụt đang di chuyển!
                </p>
                {stepProgress && (
                  <p className="font-display text-sm font-black text-orange-600 tabular-nums">
                    Bước {stepProgress.completed} / {stepProgress.total}
                  </p>
                )}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center gap-2 px-1">
                <div className="w-12 h-12 [@media(max-height:560px)]:w-8 [@media(max-height:560px)]:h-8 rounded-2xl bg-amber-100 border border-amber-300 text-amber-700 flex items-center justify-center">
                  <Fish className="w-6 h-6 [@media(max-height:560px)]:w-4 [@media(max-height:560px)]:h-4" />
                </div>
                <p className="font-display text-sm sm:text-base font-black text-slate-900 leading-snug">
                  {phase === 'holding_result' && rolledDots !== null
                    ? `Gieo được ${rolledDots} chấm! Chuẩn bị di chuyển...`
                    : 'Hãy gieo xúc xắc để bắt đầu câu cá!'}
                </p>
                <p className="font-display text-xs font-black text-sky-700 tabular-nums">
                  CÒN LẠI: {remainingFishCount}/5 CON CÁ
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
          penguinAudio.playButtonPop();
          pauseCtrl.resumeGame();
        }}
        onConfirmRestart={() => {
          penguinAudio.playButtonPop();
          if (selectedMode) startFreshMatch(selectedMode, levelRef.current);
        }}
        onConfirmExit={handleBackToLibrary}
      />

      {/* ===================================================================
          CỬA SỔ XÁC NHẬN KHI CHƠI LẠI HOẶC RỜI BÀN CHƠI GIỮA CHỪNG
         =================================================================== */}
      {pendingConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[70] bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white border-2 border-sky-200 p-5 shadow-2xl text-center space-y-4">
            <div className="flex justify-center">
              <TobiMascot mood="encourage" size="xs" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-lg font-black text-slate-900">
                {pendingConfirm.type === 'restart'
                  ? 'Chơi lại ván câu cá mới?'
                  : 'Rời khỏi bàn chơi hiện tại?'}
              </h2>
              <p className="text-sm font-medium text-slate-600">
                Cả 5 chú cá sẽ trở lại hồ băng và hai chú chim cánh cụt về ô Xuất phát.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  penguinAudio.playButtonPop();
                  setPendingConfirm(null);
                }}
                className="min-h-[44px] px-4 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-display font-extrabold text-sm cursor-pointer transition-colors"
              >
                Chơi tiếp
              </button>
              <button
                type="button"
                onClick={() => executeConfirmedAction(pendingConfirm)}
                className="min-h-[44px] px-4 py-2 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-display font-black text-sm cursor-pointer transition-colors"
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
        gameTitle="CÁNH CỤT CÂU CÁ"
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
          countLabel: `${outcome?.leftCount ?? leftBasketFish.length} con cá`,
        }}
        rightSide={{
          name: rightName,
          avatar:
            selectedMode === 'two_teams' ? (
              <BunnyTeamSvg className="w-6 h-6" />
            ) : (
              <TobiMascot mood="welcome" size="xs" className="!w-6 !h-6" />
            ),
          countLabel: `${outcome?.rightCount ?? rightBasketFish.length} con cá`,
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
          penguinAudio.playButtonPop();
          if (selectedMode) startFreshMatch(selectedMode, selectedLevel);
        }}
        onViewAchievements={
          onViewAchievements
            ? () => {
                matchSessionRef.current += 1;
                stopGuideVideo();
                resetAndClearAll();
                penguinAudio.stopAll();
                penguinAudio.playButtonPop();
                onViewAchievements();
              }
            : undefined
        }
        onChangeLevel={() => {
          matchSessionRef.current += 1;
          stopGuideVideo();
          resetAndClearAll();
          resetSmartDiceTracker(smartDiceTrackerRef.current);
          penguinAudio.stopAll();
          penguinAudio.playButtonPop();
          setOutcome(null);
          setStage('choose_level');
        }}
        onExploreOtherGames={handleBackToLibrary}
      />
    </div>
  );
}
