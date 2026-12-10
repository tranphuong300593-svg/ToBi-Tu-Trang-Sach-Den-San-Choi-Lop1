import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Compass,
  Dices,
  Navigation,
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
import { treasureAudio } from './treasureAudio';
import {
  createSmartDiceTracker,
  resetSmartDiceTracker,
  type SmartDiceTracker,
} from '../../utils/smartDice';
import { useGameBgm } from '../../utils/bgmEngine';
import { useGuideVideoMusic } from '../../utils/guideVideoMusic';
import { usePausableGameController } from '../../utils/gamePauseController';
import { useViewportLayout } from '../../utils/useViewportLayout';
import {
  FINISH_CELL_INDEX,
  generateMentalMathOptions,
  generateNumberReadingOptions,
  getNumberReading,
  getTreasureCell,
  getTreasureCellExpression,
  getTreasureCellValue,
  getTriangleArrowByFromIndex,
  pickDifferentDieFace,
  rollSmartTreasureDie,
  START_CELL_INDEX,
  validateAdvancedExpressionsIntegrity,
} from './treasureBoardData';
import {
  BluePipDice3D,
  ExplorerShipSvg,
  TreasureChestSvg,
  TreasureOceanBoardSvg,
} from './TreasureOceanVisuals';
import type {
  NumberReadingQuestionState,
  TreasureDiceMotion,
  TreasureGameMode,
  TreasureGamePhase,
  TreasureMatchOutcome,
  TreasurePlayerSide,
} from './types';

interface DuongDenDaoGiauVangGameProps {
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
 * - Giai đoạn 1 – Chuyển động lăn chậm: 0 -> 3000ms (3 giây)
 * - Giai đoạn 2 – Giảm tốc từ từ & dừng hẳn: 3000 -> 4000ms (1 giây) + phát "Ting!"
 * - Giai đoạn 3 – Giữ nguyên kết quả xúc xắc để học sinh quan sát & đếm chấm: 3000ms (3 giây)
 * - Tổng thời gian từ lúc bắt đầu gieo đến lúc tàu di chuyển bước 1 = 7000ms (7 giây)
 * - Giai đoạn 4 – Tàu lướt liên tục từng ô (550ms/ô, không dừng hỏi ở ô đi ngang qua) rồi mới đọc số tại ô dừng chân cuối cùng
 * - Thời gian suy nghĩ của TOBI ở ô dừng chân cuối: 2200ms (>= 2 giây)
 */
const TOBI_PREPARE_MS = 1000;
const ROLL_FACE_CHANGE_MS = [0, 250, 520, 800, 1100, 1420, 1760, 2120, 2500, 2900] as const;
const ROLL_DECELERATE_AT_MS = 3000;
const ROLL_DECEL_FACE_1_MS = 3360;
const ROLL_DECEL_FACE_2_MS = 3700;
const ROLL_STOP_AT_MS = 4000;
const RESULT_HOLD_MS = 3000;
const SHIP_STEP_MS = 550;
const ARROW_ANNOUNCE_MS = 950;
const ARROW_GLIDE_MS = 650;
const TOBI_THINK_MS = 2200;
const CORRECT_HUMAN_HOLD_MS = 950;
const CORRECT_TOBI_HOLD_MS = 1100;
const CORRECT_ADVANCED_HOLD_MS = 1200;
const WIN_CHEST_REVEAL_MS = 850;

const OPTION_LETTERS = ['A', 'B', 'C'] as const;

/**
 * TRÒ CHƠI SỐ 07 – ĐƯỜNG ĐẾN ĐẢO GIẤU VÀNG (MỨC CƠ BẢN – BÉ LÀM QUEN, TOÁN 1 – TẬP HAI)
 * - Bản đồ đại dương 40 ô đúng 100% hình ảnh SGK (XUẤT PHÁT -> 34 ô số phạm vi 20 -> 4 ô tam giác xanh & mũi tên -> ĐẢO GIẤU VÀNG).
 * - Hai quân tàu khác màu rõ rệt toàn thân: TÀU ĐỎ CAM (Bé / Đội Gà Con) vs TÀU XANH DƯƠNG (TOBI / Đội Thỏ Trắng).
 * - Xúc xắc 3D xanh dương chấm trắng gieo chậm 7 giây (3s lăn + 1s giảm tốc + Ting! + 3s quan sát).
 * - Đọc số trong phạm vi 20 CHỈ tại ô dừng chân cuối cùng sau khi tàu đi đủ số bước xúc xắc (hoặc sau khi đi hết mũi tên ô tam giác xanh).
 * - CHỈ duy nhất TOBI trong chế độ CHƠI CÙNG TOBI tự động gieo & trả lời; cả 2 đội Gà Con & Thỏ Trắng tự thao tác hoàn toàn.
 */
export function DuongDenDaoGiauVangGame({
  game,
  progress,
  soundEnabled,
  onToggleSound,
  onBackLibrary,
  onViewAchievements,
  onRecordCompletion,
}: DuongDenDaoGiauVangGameProps) {
  const [stage, setStage] = useState<ScreenStage>('guide');
  const [selectedLevel, setSelectedLevel] = useState<DifficultyLevel>('basic');
  const [selectedMode, setSelectedMode] = useState<TreasureGameMode | null>(null);

  const { isPortrait, isPhonePortrait } = useViewportLayout();
  const guideVideoRef = useRef<HTMLVideoElement | null>(null);
  const [guideVideoStarted, setGuideVideoStarted] = useState<boolean>(false);
  const [guideVideoEnded, setGuideVideoEnded] = useState<boolean>(false);
  const [learningInfoOpen, setLearningInfoOpen] = useState<boolean>(false);
  const guideVideoAsset = useMemo(() => getMediaAsset(game.guideVideoKey), [game.guideVideoKey]);
  const isBoardDataValid = useMemo(() => validateAdvancedExpressionsIntegrity(), []);

  // Trạng thái cốt lõi của ván chơi
  const [phase, setPhase] = useState<TreasureGamePhase>('ready_to_roll');
  const [diceMotion, setDiceMotion] = useState<TreasureDiceMotion>('idle');
  const [turn, setTurn] = useState<TreasurePlayerSide>('left');
  const [turnId, setTurnId] = useState<number>(0);

  const [dieFace, setDieFace] = useState<number>(1);
  const [rolledDots, setRolledDots] = useState<number | null>(null);
  const [dieJustLanded, setDieJustLanded] = useState<boolean>(false);

  // Quản lý vị trí hai chiếc tàu độc lập (0..39)
  const [leftPos, setLeftPos] = useState<number>(START_CELL_INDEX);
  const [rightPos, setRightPos] = useState<number>(START_CELL_INDEX);

  const [movingSide, setMovingSide] = useState<TreasurePlayerSide | null>(null);
  const [highlightedCellIndex, setHighlightedCellIndex] = useState<number | null>(null);
  const [activeArrowId, setActiveArrowId] = useState<string | null>(null);
  const [arrowBannerText, setArrowBannerText] = useState<string | null>(null);
  const [chestOpened, setChestOpened] = useState<boolean>(false);

  // Tiến trình di chuyển từng bước trong lượt ("Đang di chuyển: 1/3 bước")
  const [stepProgress, setStepProgress] = useState<{ completed: number; total: number } | null>(
    null
  );

  const [question, setQuestion] = useState<NumberReadingQuestionState | null>(null);
  const [isTobiThinking, setIsTobiThinking] = useState<boolean>(false);
  const [tobiMood, setTobiMood] = useState<FeedbackMood>('welcome');
  const [statusBanner, setStatusBanner] = useState<string>(
    'Nhấn GIEO XÚC XẮC để căng buồm ra khơi tìm kho báu!'
  );

  const [outcome, setOutcome] = useState<TreasureMatchOutcome | null>(null);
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

  // Refs bảo vệ timer, số bước còn lại & chống race condition tuyệt đối
  const matchSessionRef = useRef<number>(0);
  const rolledTurnIdRef = useRef<number>(-1);
  const levelRef = useRef<DifficultyLevel>('basic');
  const modeRef = useRef<TreasureGameMode | null>(null);
  const phaseRef = useRef<TreasureGamePhase>('ready_to_roll');
  const turnRef = useRef<TreasurePlayerSide>('left');
  const leftPosRef = useRef<number>(START_CELL_INDEX);
  const rightPosRef = useRef<number>(START_CELL_INDEX);
  const totalStepsRef = useRef<number>(0);
  const stepsCompletedRef = useRef<number>(0);
  const remainingStepsRef = useRef<number>(0);
  const visitedTrianglesRef = useRef<Set<number>>(new Set());
  const studentEvaluatedTasksRef = useRef<number>(0);
  const studentFirstTryCorrectRef = useRef<number>(0);
  const taskWrongAttemptRef = useRef<boolean>(false);
  const taskCounterRef = useRef<number>(0);
  const currentTaskKeyRef = useRef<string>('');
  const finalActiveElapsedMsRef = useRef<number>(0);
  const questionRef = useRef<NumberReadingQuestionState | null>(null);
  const evaluatedQuestionKeyRef = useRef<string | null>(null);
  const matchIdRef = useRef<string>(createMatchId(game.id, 'basic'));
  const completionRecordedRef = useRef<boolean>(false);
  const onRecordCompletionRef = useRef(onRecordCompletion);
  const smartDiceTrackerRef = useRef<SmartDiceTracker>(createSmartDiceTracker());

  useEffect(() => {
    onRecordCompletionRef.current = onRecordCompletion;
  }, [onRecordCompletion]);

  // Forward refs giúp hai hàm advanceOneStep <-> handleCellArrival <-> handleSelectReadingAnswer gọi nhau sạch sẽ
  const advanceOneStepRef = useRef<(side: TreasurePlayerSide, mode: TreasureGameMode) => void>(
    () => {}
  );
  const handleSelectReadingRef = useRef<(chosenNum: number, initiatedByTobi?: boolean) => void>(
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
    treasureAudio.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    const tracker = smartDiceTrackerRef.current;
    return () => {
      matchSessionRef.current += 1;
      resetAndClearAll();
      resetSmartDiceTracker(tracker);
      stopGuideVideo();
      treasureAudio.stopAll();
    };
  }, [resetAndClearAll, stopGuideVideo]);

  const getPlayerName = useCallback(
    (mode: TreasureGameMode | null, side: TreasurePlayerSide): string => {
      if (mode === 'two_teams') {
        return side === 'left' ? 'Đội Gà Con' : 'Đội Thỏ Trắng';
      }
      return side === 'left' ? 'Bé' : 'TOBI';
    },
    []
  );

  const leftName = getPlayerName(selectedMode, 'left');
  const rightName = getPlayerName(selectedMode, 'right');
  const leftBadgeLabel = selectedMode === 'two_teams' ? 'Gà' : 'Bé';
  const rightBadgeLabel = selectedMode === 'two_teams' ? 'Thỏ' : 'TOBI';

  // CHỈ DUY NHẤT TOBI trong chế độ CHƠI CÙNG TOBI mới là lượt máy tự động
  const isTobiTurn = selectedMode === 'vs_tobi' && turn === 'right';

  const triggerVictory = useCallback(
    (winner: TreasurePlayerSide, mode: TreasureGameMode) => {
      finalActiveElapsedMsRef.current = pauseCtrl.getActiveElapsedMs();
      clearAllTimers();
      clearLearningBanner();
      phaseRef.current = 'finished';
      remainingStepsRef.current = 0;
      questionRef.current = null;
      setPhase('finished');
      setDiceMotion('idle');
      setMovingSide(null);
      setIsTobiThinking(false);
      setQuestion(null);
      setActiveArrowId(null);
      setArrowBannerText(null);
      setHighlightedCellIndex(FINISH_CELL_INDEX);
      setChestOpened(true);
      setTobiMood(mode === 'vs_tobi' && winner === 'right' ? 'encourage' : 'complete');

      const winnerName = getPlayerName(mode, winner);
      setStatusBanner(
        mode === 'vs_tobi' && winner === 'right'
          ? 'TOBI đã cập bến Đảo giấu vàng! Bé đã rất cố gắng!'
          : `${winnerName} đã cập bến Đảo giấu vàng và mở rương kho báu!`
      );
      treasureAudio.playVictoryFanfare();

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

      // Cho học sinh nhìn thấy tàu cập bến & rương kho báu mở bung đồng tiền vàng trước khi hiện bảng chúc mừng
      scheduleTimeout(() => {
        setOutcome({ winner });
      }, WIN_CHEST_REVEAL_MS);
    },
    [clearAllTimers, clearLearningBanner, game.id, getLearningStatsSnapshot, getPlayerName, pauseCtrl, scheduleTimeout]
  );

  const switchToNextTurn = useCallback(
    (nextTurn: TreasurePlayerSide, mode: TreasureGameMode) => {
      turnRef.current = nextTurn;
      phaseRef.current = 'ready_to_roll';
      totalStepsRef.current = 0;
      stepsCompletedRef.current = 0;
      remainingStepsRef.current = 0;
      visitedTrianglesRef.current = new Set();
      questionRef.current = null;
      clearLearningBanner();
      clearLearningSideTask(nextTurn);

      setTurn(nextTurn);
      setPhase('ready_to_roll');
      setDiceMotion('idle');
      setRolledDots(null);
      setDieJustLanded(false);
      setMovingSide(null);
      setHighlightedCellIndex(null);
      setActiveArrowId(null);
      setArrowBannerText(null);
      setStepProgress(null);
      setQuestion(null);
      setIsTobiThinking(false);
      setTurnId((prev) => prev + 1);
      setTobiMood('encourage');
      treasureAudio.playTurnSwitch();

      const nextName = getPlayerName(mode, nextTurn);
      if (mode === 'vs_tobi' && nextTurn === 'right') {
        setStatusBanner('Đến lượt TOBI! TOBI chuẩn bị gieo xúc xắc...');
      } else {
        setStatusBanner(`Đến lượt ${nextName}! Hãy nhấn GIEO XÚC XẮC nhé!`);
      }
    },
    [clearLearningBanner, clearLearningSideTask, getPlayerName]
  );

  const startFreshMatch = useCallback(
    (mode: TreasureGameMode, levelOverride?: DifficultyLevel) => {
      matchSessionRef.current += 1;
      stopGuideVideo();
      resetAndClearAll();
      resetSmartDiceTracker(smartDiceTrackerRef.current);
      treasureAudio.stopAll();

      const activeLevel = levelOverride ?? levelRef.current;
      levelRef.current = activeLevel;
      modeRef.current = mode;
      phaseRef.current = 'ready_to_roll';
      turnRef.current = 'left';
      leftPosRef.current = START_CELL_INDEX;
      rightPosRef.current = START_CELL_INDEX;
      rolledTurnIdRef.current = -1;
      totalStepsRef.current = 0;
      stepsCompletedRef.current = 0;
      remainingStepsRef.current = 0;
      visitedTrianglesRef.current = new Set();
      studentEvaluatedTasksRef.current = 0;
      studentFirstTryCorrectRef.current = 0;
      taskWrongAttemptRef.current = false;
      taskCounterRef.current = 0;
      currentTaskKeyRef.current = '';
      finalActiveElapsedMsRef.current = 0;
      questionRef.current = null;
      resetLearningMatch();
      evaluatedQuestionKeyRef.current = null;
      matchIdRef.current = createMatchId(game.id, activeLevel);
      completionRecordedRef.current = false;

      setSelectedLevel(activeLevel);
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
      setActiveArrowId(null);
      setArrowBannerText(null);
      setChestOpened(false);
      setStepProgress(null);
      setQuestion(null);
      setIsTobiThinking(false);
      setOutcome(null);
      setEarnedStars(1);
      setMatchReward(null);
      setHasRolledInMatch(false);
      setPendingConfirm(null);
      setTobiMood('welcome');
      setStatusBanner(
        activeLevel === 'advanced'
          ? mode === 'vs_tobi'
            ? 'Đến lượt Bé! Hãy nhấn GIEO XÚC XẮC để tính nhẩm và chinh phục kho báu!'
            : 'Đến lượt Đội Gà Con! Hãy nhấn GIEO XÚC XẮC để bắt đầu chinh phục!'
          : mode === 'vs_tobi'
            ? 'Đến lượt Bé! Hãy nhấn GIEO XÚC XẮC để đưa tàu đỏ cam ra khơi!'
            : 'Đến lượt Đội Gà Con! Hãy nhấn GIEO XÚC XẮC để bắt đầu!'
      );
    },
    [game.id, resetAndClearAll, resetLearningMatch, stopGuideVideo]
  );

  /**
   * Xử lý DUY NHẤT khi quân tàu đã hoàn thành đủ số bước di chuyển và dừng hẳn tại ô cuối cùng
   * (hoặc dừng tại điểm cuối mũi tên của ô tam giác xanh).
   */
  const handleFinalLanding = useCallback(
    (landedIndex: number, side: TreasurePlayerSide, mode: TreasureGameMode, afterArrow: boolean) => {
      if (phaseRef.current === 'finished') return;
      const cell = getTreasureCell(landedIndex);
      setHighlightedCellIndex(landedIndex);

      // 1. ĐẢO GIẤU VÀNG (Ô 39 – Đích)
      if (cell.kind === 'finish' || landedIndex >= FINISH_CELL_INDEX) {
        triggerVictory(side, mode);
        return;
      }

      // 2. Ô TAM GIÁC XANH: CHỈ kích hoạt khi tàu dừng đúng tại ô tam giác xanh ở bước cuối
      if (cell.kind === 'triangle') {
        const arrow = getTriangleArrowByFromIndex(landedIndex);

        // Chống vòng lặp vô hạn tuyệt đối
        if (!arrow || visitedTrianglesRef.current.has(landedIndex)) {
          const nextSide: TreasurePlayerSide = side === 'left' ? 'right' : 'left';
          switchToNextTurn(nextSide, mode);
          return;
        }

        visitedTrianglesRef.current.add(landedIndex);
        phaseRef.current = 'arrow_redirect';
        setPhase('arrow_redirect');
        setMovingSide(side);
        setActiveArrowId(arrow.id);
        setArrowBannerText('Hãy đi tiếp theo hướng mũi tên!');
        setStatusBanner('Hãy đi tiếp theo hướng mũi tên!');
        setTobiMood('encourage');
        treasureAudio.playTriangleArrowWhoosh(arrow.direction);

        // Giữ nổi bật ô tam giác + mũi tên rồi di chuyển tàu đến điểm cuối mũi tên
        scheduleTimeout(() => {
          if (side === 'left') {
            leftPosRef.current = arrow.toIndex;
            setLeftPos(arrow.toIndex);
          } else {
            rightPosRef.current = arrow.toIndex;
            setRightPos(arrow.toIndex);
          }
          setHighlightedCellIndex(arrow.toIndex);

          scheduleTimeout(() => {
            setActiveArrowId(null);
            setArrowBannerText(null);
            handleFinalLanding(arrow.toIndex, side, mode, true);
          }, ARROW_GLIDE_MS);
        }, ARROW_ANNOUNCE_MS);
        return;
      }

      // 3. Ô SỐ / Ô PHÉP TÍNH CUỐI CÙNG -> kích hoạt duy nhất 1 câu hỏi cho lượt này
      const currentLevel = levelRef.current;
      const actorName = getPlayerName(mode, side);

      if (currentLevel === 'advanced') {
        const exprItem = getTreasureCellExpression(cell.id);
        if (!exprItem) {
          const nextSide: TreasurePlayerSide = side === 'left' ? 'right' : 'left';
          switchToNextTurn(nextSide, mode);
          return;
        }

        const targetNumber = exprItem.answer;
        const correctReading = getNumberReading(targetNumber);
        const optionNumbers = generateMentalMathOptions(targetNumber);

        phaseRef.current = 'answering';
        taskWrongAttemptRef.current = false;
        const advQuestion: NumberReadingQuestionState = {
          cellId: cell.id,
          cellIndex: landedIndex,
          level: 'advanced',
          targetNumber,
          correctReading,
          expressionText: exprItem.expression,
          optionNumbers,
          wrongAttempts: 0,
          lastWrongNumber: null,
          solved: false,
          selectedNumber: null,
          afterArrow,
        };
        questionRef.current = advQuestion;
        setPhase('answering');
        setMovingSide(null);
        setQuestion(advQuestion);

        if (mode === 'vs_tobi' && side === 'right') {
          setIsTobiThinking(true);
          setTobiMood('encourage');
          setStatusBanner(`TOBI đang tính nhẩm ${exprItem.expression} = ?...`);

          scheduleTimeout(() => {
            if (phaseRef.current !== 'answering' || turnRef.current !== 'right') return;
            handleSelectReadingRef.current(targetNumber, true);
          }, TOBI_THINK_MS);
        } else {
          taskCounterRef.current += 1;
          currentTaskKeyRef.current = `daovang-${side}-${landedIndex}-${taskCounterRef.current}`;
          clearLearningBanner();
          setIsTobiThinking(false);
          setTobiMood('encourage');
          setStatusBanner(`${actorName} hãy tính nhẩm ${exprItem.expression} = ? nhé!`);
        }
        return;
      }

      const targetNumber = getTreasureCellValue(cell.id);
      if (targetNumber === null) {
        const nextSide: TreasurePlayerSide = side === 'left' ? 'right' : 'left';
        switchToNextTurn(nextSide, mode);
        return;
      }

      const correctReading = getNumberReading(targetNumber);
      const optionNumbers = generateNumberReadingOptions(targetNumber);

      phaseRef.current = 'answering';
      taskWrongAttemptRef.current = false;
      const basicQuestion: NumberReadingQuestionState = {
        cellId: cell.id,
        cellIndex: landedIndex,
        level: 'basic',
        targetNumber,
        correctReading,
        optionNumbers,
        wrongAttempts: 0,
        lastWrongNumber: null,
        solved: false,
        selectedNumber: null,
        afterArrow,
      };
      questionRef.current = basicQuestion;
      setPhase('answering');
      setMovingSide(null);
      setQuestion(basicQuestion);

      // Nếu là lượt TOBI: hiển thị đầy đủ câu hỏi & 3 đáp án, suy nghĩ >= 2 giây rồi mới tự chọn
      if (mode === 'vs_tobi' && side === 'right') {
        setIsTobiThinking(true);
        setTobiMood('encourage');
        setStatusBanner(`TOBI đang suy nghĩ cách đọc số ${targetNumber}...`);

        scheduleTimeout(() => {
          if (phaseRef.current !== 'answering' || turnRef.current !== 'right') return;
          handleSelectReadingRef.current(targetNumber, true);
        }, TOBI_THINK_MS);
      } else {
        taskCounterRef.current += 1;
        currentTaskKeyRef.current = `daovang-${side}-${landedIndex}-${taskCounterRef.current}`;
        clearLearningBanner();
        setIsTobiThinking(false);
        setTobiMood('encourage');
        setStatusBanner(`${actorName} hãy đọc số ${targetNumber} và chọn đáp án đúng nhé!`);
      }
    },
    [clearLearningBanner, getPlayerName, scheduleTimeout, switchToNextTurn, triggerVictory]
  );

  /**
   * Di chuyển tàu LIÊN TỤC từng ô một (550ms/bước) cho đến khi đi đủ số chấm xúc xắc
   * (hoặc chạm Đảo giấu vàng). KHÔNG dừng hỏi và KHÔNG kích hoạt ô tam giác ở các ô đi ngang qua.
   */
  const advanceOneStep = useCallback(
    (side: TreasurePlayerSide, mode: TreasureGameMode) => {
      if (phaseRef.current === 'finished') return;

      if (remainingStepsRef.current <= 0) {
        const landedIdx = side === 'left' ? leftPosRef.current : rightPosRef.current;
        handleFinalLanding(landedIdx, side, mode, false);
        return;
      }

      const currentIdx = side === 'left' ? leftPosRef.current : rightPosRef.current;
      const nextIdx = Math.min(FINISH_CELL_INDEX, currentIdx + 1);

      stepsCompletedRef.current += 1;
      remainingStepsRef.current -= 1;

      phaseRef.current = 'moving';
      setPhase('moving');
      setMovingSide(side);
      setQuestion(null);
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
      treasureAudio.playWaveStep(stepsCompletedRef.current - 1);
      setStatusBanner(
        `Cùng quan sát tàu di chuyển nhé! (${stepsCompletedRef.current}/${totalStepsRef.current} bước)`
      );

      scheduleTimeout(() => {
        if (phaseRef.current === 'finished') return;

        // Nếu đã cập bến Đảo giấu vàng ngay trong bước này thì dừng và chúc mừng ngay
        if (nextIdx >= FINISH_CELL_INDEX) {
          remainingStepsRef.current = 0;
          handleFinalLanding(FINISH_CELL_INDEX, side, mode, false);
          return;
        }

        // Còn bước xúc xắc -> tiếp tục di chuyển liên tục sang ô kế tiếp (không hỏi ở ô trung gian)
        if (remainingStepsRef.current > 0) {
          advanceOneStepRef.current(side, mode);
        } else {
          // Đã hoàn thành đủ số bước xúc xắc -> xử lý ô dừng chân cuối cùng
          handleFinalLanding(nextIdx, side, mode, false);
        }
      }, SHIP_STEP_MS);
    },
    [handleFinalLanding, scheduleTimeout]
  );

  const handleSelectReadingAnswer = useCallback(
    (chosenNumber: number, initiatedByTobi = false) => {
      if (pauseCtrl.isPausedRef.current) return;
      const mode = modeRef.current;
      if (!mode || phaseRef.current !== 'answering') return;

      const activeTurn = turnRef.current;
      // Khóa tuyệt đối thao tác học sinh trong lượt của TOBI
      if (mode === 'vs_tobi' && activeTurn === 'right' && !initiatedByTobi) return;

      const prev = questionRef.current;
      if (!prev || prev.solved) return;

      const isHumanActor = mode === 'two_teams' || (activeTurn === 'left' && !initiatedByTobi);
      const taskKey = currentTaskKeyRef.current || `daovang-${activeTurn}-${prev.cellIndex}`;

      if (chosenNumber === prev.targetNumber) {
        // TRẢ LỜI ĐÚNG tại ô dừng chân cuối cùng -> chúc mừng rồi tự động chuyển lượt
        const qKey = `${rolledTurnIdRef.current}-${prev.cellIndex}`;
        if (
          mode === 'vs_tobi' &&
          activeTurn === 'left' &&
          evaluatedQuestionKeyRef.current !== qKey
        ) {
          evaluatedQuestionKeyRef.current = qKey;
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

        treasureAudio.playCorrectChime();
        setIsTobiThinking(false);
        setTobiMood('correct');
        if (prev.level === 'advanced') {
          setStatusBanner(
            initiatedByTobi
              ? `TOBI tính ${prev.expressionText} = ${prev.targetNumber} — Chính xác!`
              : dynamicPraise ?? 'Chính xác! Bé giỏi quá!'
          );
        } else {
          setStatusBanner(
            initiatedByTobi
              ? `TOBI đọc “${prev.correctReading}” — Chính xác!`
              : dynamicPraise ?? 'Chính xác! Bé giỏi quá!'
          );
        }
        phaseRef.current = 'turn_transition';
        setPhase('turn_transition');

        const solvedQuestion: NumberReadingQuestionState = {
          ...prev,
          solved: true,
          selectedNumber: chosenNumber,
          lastWrongNumber: null,
        };
        questionRef.current = solvedQuestion;
        setQuestion(solvedQuestion);

        const holdMs =
          prev.level === 'advanced'
            ? CORRECT_ADVANCED_HOLD_MS
            : initiatedByTobi
              ? CORRECT_TOBI_HOLD_MS
              : CORRECT_HUMAN_HOLD_MS;
        scheduleTimeout(() => {
          if (phaseRef.current === 'finished') return;
          const nextSide: TreasurePlayerSide = activeTurn === 'left' ? 'right' : 'left';
          switchToNextTurn(nextSide, mode);
        }, holdMs);
        return;
      }

      // TRẢ LỜI SAI: nhắc nhẹ nhàng, giữ nguyên vị trí tàu, không chuyển lượt, cho chọn lại + gợi ý 3 mức
      if (mode === 'vs_tobi' && activeTurn === 'left') {
        taskWrongAttemptRef.current = true;
      }
      treasureAudio.playWrongGentle();
      recordLearningWrong({
        side: activeTurn,
        taskKey,
        isHuman: isHumanActor,
        playSound: false,
      });
      setTobiMood('retry');
      setStatusBanner(prev.level === 'advanced' ? 'Bạn hãy tính lại nhé!' : 'Bạn thử lại nhé!');

      const retriedQuestion: NumberReadingQuestionState = {
        ...prev,
        wrongAttempts: prev.wrongAttempts + 1,
        lastWrongNumber: chosenNumber,
      };
      questionRef.current = retriedQuestion;
      setQuestion(retriedQuestion);
    },
    [pauseCtrl.isPausedRef, recordLearningCorrect, recordLearningWrong, scheduleTimeout, switchToNextTurn]
  );

  useEffect(() => {
    advanceOneStepRef.current = advanceOneStep;
  }, [advanceOneStep]);

  useEffect(() => {
    handleSelectReadingRef.current = handleSelectReadingAnswer;
  }, [handleSelectReadingAnswer]);

  /**
   * Chu trình GIEO XÚC XẮC chuẩn chậm rãi 7 giây cho mọi người chơi:
   * - 0 -> 3000ms: Xúc xắc xanh dương lăn chậm rãi + âm thanh lộc cộc đồng bộ
   * - 3000 -> 4000ms: Giảm tốc từ từ & dừng hẳn + phát "Ting!"
   * - 4000 -> 7000ms: Giữ nguyên kết quả ít nhất 3 giây để học sinh quan sát & đếm số chấm
   * - Tại 7000ms: Bắt đầu di chuyển tàu từng ô một và dừng lại đọc số ở mỗi ô số
   */
  const executeRollDice = useCallback(
    (initiatedByTobi = false) => {
      if (pauseCtrl.isPausedRef.current) return;
      const mode = modeRef.current;
      if (!mode) return;
      if (phaseRef.current !== 'ready_to_roll') return;
      if (rolledTurnIdRef.current === turnId) return;

      const activeTurn = turnRef.current;
      // Bảo vệ tuyệt đối: không cho học sinh bấm gieo trong lượt TOBI
      if (mode === 'vs_tobi' && activeTurn === 'right' && !initiatedByTobi) return;
      // Bảo vệ tuyệt đối: KHÔNG BAO GIỜ tự động gieo trong hình thức HAI ĐỘI CHƠI
      if (mode === 'two_teams' && initiatedByTobi) return;

      treasureAudio.unlock();
      rolledTurnIdRef.current = turnId;
      phaseRef.current = 'rolling';
      visitedTrianglesRef.current = new Set();

      setPhase('rolling');
      setDiceMotion('rolling');
      setRolledDots(null);
      setDieJustLanded(false);
      setHasRolledInMatch(true);
      setQuestion(null);
      setStepProgress(null);
      setHighlightedCellIndex(null);
      setActiveArrowId(null);
      setArrowBannerText(null);

      const currentPos = activeTurn === 'left' ? leftPosRef.current : rightPosRef.current;
      const finalDots = rollSmartTreasureDie(currentPos, activeTurn, smartDiceTrackerRef.current);
      const actorName = getPlayerName(mode, activeTurn);
      setTobiMood('encourage');
      setStatusBanner(
        initiatedByTobi ? 'TOBI đang gieo xúc xắc...' : `${actorName} đang gieo xúc xắc...`
      );
      treasureAudio.playSlowDiceRollSequence();

      // Giai đoạn 1 (0 -> 3000ms): Đổi mặt xúc xắc chậm rãi đồng bộ tiếng lộc cộc
      let previewFace = dieFace;
      ROLL_FACE_CHANGE_MS.forEach((delayMs) => {
        scheduleTimeout(() => {
          previewFace = pickDifferentDieFace(previewFace);
          setDieFace(previewFace);
        }, delayMs);
      });

      // Giai đoạn 2 (3000 -> 4000ms): Giảm tốc từ từ trong 1 giây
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

      // Dừng hẳn tại 4000ms: phát "Ting!" & bước sang Giai đoạn 3 (giữ kết quả 3 giây)
      scheduleTimeout(() => {
        phaseRef.current = 'holding_result';
        setPhase('holding_result');
        setDiceMotion('holding');
        setDieFace(finalDots);
        setRolledDots(finalDots);
        setDieJustLanded(true);
        treasureAudio.playDiceStopTing();
        setTobiMood('encourage');

        const rollSentence =
          mode === 'vs_tobi' && activeTurn === 'left'
            ? `Bạn gieo được ${finalDots} chấm!`
            : `${actorName} gieo được ${finalDots} chấm!`;
        setStatusBanner(rollSentence);

        // Giai đoạn 4 (sau đủ 3 giây quan sát -> tổng 7 giây): Tàu bắt đầu di chuyển từng ô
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

  // TỰ ĐỘNG GIEO XÚC XẮC CHỈ DÀNH RIÊNG CHO TOBI (selectedMode === 'vs_tobi' && turn === 'right')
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
      treasureAudio.playButtonPop();
      pauseCtrl.pauseGame();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [outcome, pauseCtrl, pendingConfirm, stage]);

  const handleSoundToggle = () => {
    treasureAudio.unlock();
    onToggleSound();
  };

  const handleBackToLibrary = () => {
    matchSessionRef.current += 1;
    stopGuideVideo();
    resetAndClearAll();
    treasureAudio.stopAll();
    treasureAudio.playButtonPop();
    onBackLibrary(game.volume);
  };

  const requestActionWithConfirm = (action: PendingConfirmAction) => {
    treasureAudio.playButtonPop();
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

  const rollButtonLabel =
    phase === 'rolling'
      ? 'ĐANG GIEO...'
      : phase === 'holding_result'
        ? `${rolledDots ?? ''} CHẤM!`
        : phase === 'moving' || phase === 'arrow_redirect'
          ? 'TÀU ĐANG ĐI...'
          : phase === 'answering'
            ? selectedLevel === 'advanced'
              ? 'TÍNH NHẨM!'
              : 'ĐỌC SỐ NÀO!'
            : isTobiTurn
              ? 'LƯỢT TOBI...'
              : 'GIEO XÚC XẮC';

  const activeHintContext = useMemo<HintContext | null>(() => {
    if (!question || question.solved) return null;
    if (question.level === 'advanced') {
      return {
        gameId: game.id,
        level: 'advanced',
        expressionText: question.expressionText,
      };
    }
    return {
      gameId: game.id,
      level: 'basic',
      targetNumber: question.targetNumber,
    };
  }, [game.id, question]);

  // =========================================================================
  // MÀN HÌNH 1: VIDEO TOBI HƯỚNG DẪN CÁCH CHƠI + NÚT CHƠI NGAY
  // =========================================================================
  if (stage === 'guide') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#E0F7FA] via-[#F0F9FF] to-[#FEF9C3]/60 flex flex-col overflow-hidden">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-2.5 sm:py-4 flex flex-col items-center justify-between gap-2 sm:gap-3">
          {/* Thanh trên cùng */}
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
                  treasureAudio.playButtonPop();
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

          {/* Khu trung tâm: Tiêu đề -> Video 16:9 -> Nút CHƠI NGAY */}
          <div className="w-full flex-1 min-h-0 flex flex-col items-center justify-center gap-2.5 sm:gap-3.5">
            <div className="flex flex-col items-center text-center gap-0.5 shrink-0">
              <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-amber-950 leading-tight">
                ĐƯỜNG ĐẾN ĐẢO GIẤU VÀNG
              </h1>
              <p className="font-display text-xs sm:text-sm font-extrabold text-sky-700">
                Cùng TOBI lên tàu và khám phá kho báu bí ẩn nhé!
              </p>
            </div>

            {/* Khung video 16:9 TOBI hướng dẫn cách chơi Đường đến Đảo giấu vàng */}
            <div className="ctct-guide-video relative rounded-2xl sm:rounded-3xl border-[3px] border-amber-300 bg-sky-950 shadow-lg shadow-sky-200/70 overflow-hidden shrink-0">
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
                    aria-label="Video TOBI hướng dẫn chơi trò Đường đến Đảo giấu vàng"
                    className="w-full h-full object-contain block bg-sky-950"
                  />
                  {!guideVideoStarted && (
                    <button
                      type="button"
                      onClick={() => {
                        treasureAudio.unlock();
                        treasureAudio.playButtonPop();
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
                          ? 'Xem lại video hướng dẫn trò chơi Đường đến Đảo giấu vàng'
                          : 'Phát video hướng dẫn trò chơi Đường đến Đảo giấu vàng'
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
                <div className="w-full h-full bg-gradient-to-br from-[#0284C7] via-[#0EA5E9] to-[#F59E0B] flex flex-col items-center justify-center p-4 text-center text-white">
                  <div className="flex items-center justify-center gap-3">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 drop-shadow-md">
                      <TobiVectorSvg mood="welcome" />
                    </div>
                    <ExplorerShipSvg side="left" className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-md" />
                    <TreasureChestSvg opened className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-md" />
                  </div>
                  <p className="mt-2 font-display text-base sm:text-lg font-black leading-snug drop-shadow-xs">
                    Video TOBI hướng dẫn cách chơi
                  </p>
                  <p className="mt-0.5 text-xs sm:text-sm font-semibold text-white/95">
                    Nhấn CHƠI NGAY để bắt đầu hành trình tìm kho báu
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                stopGuideVideo();
                treasureAudio.unlock();
                treasureAudio.playButtonPop();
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
            treasureAudio.playButtonPop();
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
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#E0F7FA] via-[#F0F9FF] to-[#FEF9C3]/60 flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                treasureAudio.playButtonPop();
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
                ĐƯỜNG ĐẾN ĐẢO GIẤU VÀNG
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
                  treasureAudio.unlock();
                  treasureAudio.playButtonPop();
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
                  Gieo xúc xắc, di chuyển tàu đọc các số phạm vi 20 và đi theo mũi tên về Đảo giấu vàng
                </span>
                {(progress?.basic.plays ?? 0) > 0 && (
                  <StarRewardStrip earned={progress?.basic.bestStars ?? 0} total={3} size="sm" />
                )}
              </button>

              {/* NÂNG CAO – BÉ CHINH PHỤC */}
              <button
                type="button"
                onClick={() => {
                  treasureAudio.unlock();
                  treasureAudio.playButtonPop();
                  levelRef.current = 'advanced';
                  setSelectedLevel('advanced');
                  setSelectedMode(null);
                  setStage('choose_mode');
                }}
                className="group min-h-[158px] sm:min-h-[176px] p-5 rounded-3xl bg-amber-50 hover:bg-amber-100/90 active:scale-[0.98] border-2 border-amber-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-amber-200/85 text-amber-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Trophy className="w-6 h-6 fill-amber-400 text-amber-700" />
                </span>
                <span className="font-display text-lg sm:text-xl font-black text-amber-950">
                  NÂNG CAO – BÉ CHINH PHỤC
                </span>
                <span className="text-xs sm:text-sm font-semibold text-amber-800">
                  Tính nhẩm phép cộng, phép trừ không nhớ trong phạm vi 20 để chinh phục Đảo giấu vàng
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
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#E0F7FA] via-[#F0F9FF] to-[#FEF9C3]/60 flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                treasureAudio.playButtonPop();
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
              <div className="mt-1 flex items-center justify-center gap-4 text-xs font-extrabold">
                <span className="inline-flex items-center gap-1 text-orange-700">
                  <ExplorerShipSvg side="left" bobbing={false} className="w-8 h-7" />
                  <span>Tàu đỏ cam</span>
                </span>
                <span className="text-slate-400">đối đầu</span>
                <span className="inline-flex items-center gap-1 text-blue-700">
                  <ExplorerShipSvg side="right" bobbing={false} className="w-8 h-7" />
                  <span>Tàu xanh dương</span>
                </span>
              </div>
            </div>

            <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              {/* CHƠI CÙNG TOBI */}
              <button
                type="button"
                onClick={() => {
                  treasureAudio.unlock();
                  treasureAudio.playButtonPop();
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
                  {selectedLevel === 'advanced'
                    ? 'Bé (Tàu đỏ cam) thi cùng TOBI (Tàu xanh dương) tính nhẩm tìm kho báu'
                    : 'Bé (Tàu đỏ cam) thi cùng TOBI (Tàu xanh dương) đọc số tìm kho báu'}
                </span>
              </button>

              {/* HAI ĐỘI CHƠI */}
              <button
                type="button"
                onClick={() => {
                  treasureAudio.unlock();
                  treasureAudio.playButtonPop();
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
                  {selectedLevel === 'advanced'
                    ? 'Đội Gà Con (Tàu đỏ cam) và Đội Thỏ Trắng (Tàu xanh dương) tự gieo xúc xắc & tính nhẩm'
                    : 'Đội Gà Con (Tàu đỏ cam) và Đội Thỏ Trắng (Tàu xanh dương) tự gieo xúc xắc & đọc số'}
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
  // MÀN HÌNH 4: BÀN CHƠI TOÀN MÀN HÌNH (100dvh, KHÔNG CUỘN, BỐ CỤC ~12% - 65% - 23%)
  // =========================================================================

  return (
    <div className="fixed inset-0 z-50 w-full h-[100dvh] overflow-hidden bg-gradient-to-br from-[#E0F7FA] via-[#BAE6FD] to-[#FEF9C3]/70 flex flex-col select-none nhat-trung-viewport">
      <div
        data-game-paused={pauseCtrl.isPaused ? 'true' : 'false'}
        inert={pauseCtrl.isPaused || undefined}
        className="flex-1 min-h-0 flex flex-col overflow-hidden"
      >
      {/* Thanh điều khiển siêu gọn trên cùng để nhường tối đa chiều cao cho bàn chơi */}
      <header className="w-full shrink-0 px-2 sm:px-3.5 py-1 bg-white/92 backdrop-blur-xs border-b border-sky-200/90 flex items-center justify-between gap-2">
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
            <h1 className="font-display text-sm sm:text-base font-black text-amber-950 whitespace-nowrap shrink-0">
              ĐƯỜNG ĐẾN ĐẢO GIẤU VÀNG
            </h1>
            <span
              className={`hidden xl:inline text-xs font-extrabold whitespace-nowrap shrink-0 ${
                selectedLevel === 'advanced' ? 'text-amber-700' : 'text-sky-700'
              }`}
            >
              {selectedLevel === 'advanced' ? 'Nâng cao – Bé chinh phục' : 'Cơ bản – Bé làm quen'}
            </span>
          </div>
        </div>

        {/* Thông báo lượt chơi nổi bật chính giữa thanh trên */}
        <StageTurnBanner
          side={turn}
          mode={selectedMode ?? 'vs_tobi'}
          leftName={leftName}
          rightName={rightName}
          finished={Boolean(outcome)}
        />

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
                treasureAudio.playButtonPop();
                pauseCtrl.pauseGame();
              }}
            />
          )}
        </div>
      </header>

      {/* Lời nhắc xoay ngang nhẹ nhàng trên điện thoại đặt dọc */}
      {isPhonePortrait && (
        <div className="shrink-0 px-2 pt-1">
          <ClassroomPortraitBanner message="Xoay ngang điện thoại để xem bàn chơi và các số rõ nhất nhé!" />
        </div>
      )}

      {/* KHU VỰC CHƠI CHÍNH: Bố cục ngang 3 cột phóng to tối đa bản đồ 40 ô */}
      <main
        className={`flex-1 min-h-0 w-full p-1 sm:p-1.5 lg:p-2 flex gap-1.5 sm:gap-2 overflow-hidden ${
          isPortrait ? 'flex-col' : 'flex-row items-stretch'
        }`}
      >
        {/* ===============================================================
            KHU VỰC TRÁI: HỌC SINH / ĐỘI GÀ CON + TÀU ĐỎ CAM + TRẠNG THÁI LƯỢT
           =============================================================== */}
        {!isPortrait ? (
          <aside className="w-[12%] min-w-[124px] max-w-[162px] shrink-0 flex flex-col justify-between gap-1.5 min-h-0">
            {/* Thẻ Người chơi 1 (Bé / Đội Gà Con — TÀU ĐỎ CAM) */}
            <div
              className={`rounded-2xl border-2 p-2 shadow-sm flex flex-col items-center text-center gap-1 transition-all ${getPlayerCardFrameClasses(
                'left',
                turn === 'left',
                Boolean(outcome)
              )}`}
            >
              <div className="flex items-center justify-center gap-0.5">
                {selectedMode === 'two_teams' ? (
                  <ChickTeamSvg className="w-9 h-9 xl:w-10 xl:h-10 shrink-0" />
                ) : (
                  <StudentAvatarSvg className="w-9 h-9 xl:w-10 xl:h-10 shrink-0" />
                )}
                <ExplorerShipSvg
                  side="left"
                  active={turn === 'left' && !outcome}
                  bobbing={movingSide === 'left'}
                  className="w-10 h-9 xl:w-11 xl:h-10 shrink-0"
                />
              </div>

              <div className="min-w-0 w-full">
                <p className="font-display text-xs xl:text-sm font-black text-orange-950 leading-tight truncate">
                  {leftName}
                </p>
                <p className="text-[11px] font-extrabold text-orange-600 leading-tight">
                  Tàu đỏ cam
                </p>
                <p className="text-[11px] xl:text-xs font-bold text-orange-800 tabular-nums mt-0.5">
                  {leftPos === 0
                    ? 'Xuất phát'
                    : leftPos === FINISH_CELL_INDEX
                      ? 'Đã về đích!'
                      : `Ô ${leftPos} / ${FINISH_CELL_INDEX}`}
                </p>
              </div>

              <div className="w-full h-1.5 rounded-full bg-orange-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-600 transition-all duration-300"
                  style={{ width: `${Math.round((leftPos / FINISH_CELL_INDEX) * 100)}%` }}
                />
              </div>

              <PlayerTurnBadge
                side="left"
                isActive={turn === 'left'}
                finished={Boolean(outcome)}
                mode={selectedMode ?? 'vs_tobi'}
              />
            </div>

            {/* Khung nhắc luật ngắn gọn & TOBI đồng hành (thu gọn để nhường tối đa chiều ngang cho bàn chơi) */}
            <div className="flex-1 min-h-0 rounded-2xl border border-sky-200/90 bg-white/92 p-2 flex flex-col items-center justify-center text-center gap-1.5 shadow-2xs">
              <TobiMascot mood={tobiMood} size="xs" />

              {stepProgress && (phase === 'moving' || phase === 'arrow_redirect') && (
                <p className="font-display text-[11px] font-black text-orange-700 tabular-nums leading-tight">
                  Bước {stepProgress.completed}/{stepProgress.total}
                </p>
              )}

              <p className="font-display text-[11px] xl:text-xs font-extrabold text-slate-800 leading-snug">
                {statusBanner}
              </p>

              <div className="w-full pt-1 border-t border-sky-100 text-[10px] font-bold text-sky-800 space-y-0.5 leading-tight">
                <p>{selectedLevel === 'advanced' ? 'Dừng ở ô: tính nhẩm' : 'Dừng ở ô số: đọc số'}</p>
                <p>Dừng ▲: theo mũi tên</p>
              </div>
            </div>
          </aside>
        ) : (
          /* Thanh thông tin hai người chơi gọn cho điện thoại đặt dọc */
          <div className="shrink-0 grid grid-cols-2 gap-1.5">
            <div
              className={`rounded-xl border-2 px-2 py-1 bg-white/95 flex items-center gap-1.5 ${
                turn === 'left' && !outcome
                  ? 'border-orange-500 bg-orange-50/80'
                  : 'border-orange-200'
              }`}
            >
              <ExplorerShipSvg side="left" bobbing={false} className="w-8 h-7 shrink-0" />
              <div className="min-w-0">
                <p className="font-display text-xs font-black text-slate-900 truncate">{leftName}</p>
                <p className="text-[10px] font-bold text-orange-700 tabular-nums">
                  Ô {leftPos}/{FINISH_CELL_INDEX}
                </p>
              </div>
            </div>
            <div
              className={`rounded-xl border-2 px-2 py-1 bg-white/95 flex items-center gap-1.5 ${
                turn === 'right' && !outcome
                  ? 'border-blue-500 bg-blue-50/80'
                  : 'border-blue-200'
              }`}
            >
              <ExplorerShipSvg side="right" bobbing={false} className="w-8 h-7 shrink-0" />
              <div className="min-w-0">
                <p className="font-display text-xs font-black text-slate-900 truncate">{rightName}</p>
                <p className="text-[10px] font-bold text-blue-700 tabular-nums">
                  Ô {rightPos}/{FINISH_CELL_INDEX}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ===============================================================
            KHU VỰC CHÍNH GIỮA (~65%): BẢN ĐỒ ĐẠI DƯƠNG ĐẢO GIẤU VÀNG PHÓNG TO TỐI ĐA
           =============================================================== */}
        <section
          aria-label="Bản đồ đại dương Đường đến Đảo giấu vàng"
          className="relative flex-1 min-w-0 min-h-0 rounded-2xl border-2 border-sky-300/95 bg-[#BAE6FD] shadow-md overflow-hidden flex items-center justify-center p-0.5 sm:p-1"
        >
          <TreasureOceanBoardSvg
            leftPos={leftPos}
            rightPos={rightPos}
            activeTurn={turn}
            highlightedCellIndex={highlightedCellIndex}
            activeArrowId={activeArrowId}
            movingSide={movingSide}
            chestOpened={chestOpened}
            leftBadgeLabel={leftBadgeLabel}
            rightBadgeLabel={rightBadgeLabel}
            level={selectedLevel}
          />

          {/* Thông báo gọn ở mép trên khi đi theo mũi tên ô tam giác xanh (không che ô số) */}
          {arrowBannerText && (
            <div className="pointer-events-none absolute top-1.5 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 border-2 border-white shadow-lg flex items-center gap-2 max-w-[92%]">
              <Navigation className="w-4 h-4 text-amber-200 shrink-0" />
              <p className="font-display text-xs sm:text-sm font-black text-white text-center">
                {arrowBannerText}
              </p>
            </div>
          )}
        </section>

        {/* ===============================================================
            KHU VỰC PHẢI (~23%): ĐỐI THỦ + XÚC XẮC + NÚT GIEO + KHU VỰC CÂU HỎI CỐ ĐỊNH
           =============================================================== */}
        <aside
          className={
            isPortrait
              ? 'shrink-0 rounded-2xl border-2 border-sky-200 bg-white/95 p-1.5 sm:p-2 shadow-sm flex flex-col gap-1.5'
              : 'w-[22.5%] min-w-[232px] max-w-[320px] shrink-0 flex flex-col gap-1.5 [@media(max-height:560px)]:gap-1 min-h-0'
          }
        >
          {/* 1. Thẻ Người chơi 2 (TOBI / Đội Thỏ Trắng — TÀU XANH DƯƠNG) */}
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
                    <BunnyTeamSvg className="w-9 h-9 [@media(max-height:560px)]:w-7 [@media(max-height:560px)]:h-7 shrink-0" />
                  ) : (
                    <TobiMascot mood={isTobiThinking ? 'encourage' : tobiMood} size="xs" />
                  )}
                  <ExplorerShipSvg
                    side="right"
                    active={turn === 'right' && !outcome}
                    bobbing={movingSide === 'right'}
                    className="w-9 h-8 [@media(max-height:560px)]:w-7 [@media(max-height:560px)]:h-6 shrink-0"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-1">
                    <p className="font-display text-xs xl:text-sm font-black text-sky-950 truncate">
                      {rightName}
                    </p>
                    <span className="text-[11px] font-extrabold text-sky-600 shrink-0">
                      Tàu xanh dương
                    </span>
                  </div>
                  <p className="text-[11px] xl:text-xs font-bold text-sky-700 tabular-nums">
                    {rightPos === 0
                      ? 'Xuất phát'
                      : rightPos === FINISH_CELL_INDEX
                        ? 'Đã về đích!'
                        : `Ô ${rightPos} / ${FINISH_CELL_INDEX}`}
                  </p>
                  <div className="mt-0.5 w-full h-1.5 rounded-full bg-sky-100 overflow-hidden [@media(max-height:560px)]:hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-400 to-blue-600 transition-all duration-300"
                      style={{ width: `${Math.round((rightPos / FINISH_CELL_INDEX) * 100)}%` }}
                    />
                  </div>
                </div>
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

          {/* 2. Khối XÚC XẮC 3D XANH DƯƠNG CHẤM TRẮNG & NÚT GIEO XÚC XẮC */}
          <div className="shrink-0 rounded-2xl border-2 border-sky-300/95 bg-gradient-to-b from-sky-50/95 to-white p-1.5 sm:p-2 [@media(max-height:560px)]:p-1.5 shadow-sm flex flex-col items-center gap-1.5 [@media(max-height:560px)]:gap-1">
            <div className="w-full flex items-center justify-center gap-2.5">
              <BluePipDice3D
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
                    ? 'Xúc xắc đang lăn chậm...'
                    : phase === 'holding_result'
                      ? 'Bé cùng đếm số chấm nhé!'
                      : phase === 'moving' || phase === 'arrow_redirect'
                        ? stepProgress
                          ? `Đi ${stepProgress.completed}/${stepProgress.total} ô`
                          : 'Tàu đang di chuyển...'
                        : phase === 'answering'
                          ? selectedLevel === 'advanced'
                            ? 'Tính nhẩm tại ô dừng chân!'
                            : 'Đọc số tại ô dừng chân!'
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

          {/* 3. KHU VỰC CÂU HỎI & 3 PHƯƠNG ÁN TRẢ LỜI CỐ ĐỊNH (HIỂN THỊ ĐẦY ĐỦ 100%, KHÔNG BỊ CHE/CẮT) */}
          <div className="relative flex-1 min-h-0 rounded-2xl border-2 border-amber-400 bg-white/98 px-2.5 py-2 sm:px-3 sm:py-2.5 [@media(max-height:560px)]:py-1.5 [@media(max-height:560px)]:px-2 shadow-sm flex flex-col items-center justify-between text-center gap-1.5 [@media(max-height:560px)]:gap-1">
            {question ? (
              question.level === 'advanced' ? (
                <>
                  {/* Tiêu đề câu hỏi tính nhẩm rõ ràng, chữ đậm lớn */}
                  <div className="w-full shrink-0 space-y-0.5">
                    {question.afterArrow && (
                      <p className="text-[11px] font-extrabold text-emerald-700 leading-none">
                        Đi theo mũi tên đến ô phép tính
                      </p>
                    )}
                    <h2 className="font-display text-sm sm:text-base [@media(max-height:560px)]:text-xs font-black text-slate-900 leading-snug">
                      Bé hãy tính nhẩm và chọn kết quả đúng!
                    </h2>
                  </div>

                  {/* Phép tính nổi bật, nét đậm tương phản cao (hiện kết quả đầy đủ khi trả lời đúng) */}
                  <div
                    className={`w-full max-w-[280px] px-3 py-2.5 sm:py-3 [@media(max-height:560px)]:py-1 rounded-2xl bg-gradient-to-b from-[#FEF9C3] to-[#FDE047] border-[4px] [@media(max-height:560px)]:border-[3px] border-amber-500 shadow-sm flex items-center justify-center shrink-0 ${
                      question.solved ? 'animate-tobi-correct-pop' : ''
                    }`}
                  >
                    <span className="font-display text-2xl sm:text-3xl xl:text-[38px] [@media(max-height:560px)]:text-lg font-black text-slate-950 tabular-nums leading-none whitespace-nowrap">
                      {question.expressionText} = {question.solved ? question.targetNumber : '?'}
                    </span>
                  </div>

                  {/* Thông báo phản hồi đúng / sai / gợi ý 3 mức / TOBI đang tính nhẩm */}
                  <div className="w-full shrink-0 text-left">
                    {question.solved ? (
                      <p className="text-center text-xs sm:text-sm [@media(max-height:560px)]:text-[11px] font-black text-emerald-700 leading-tight animate-tobi-correct-pop">
                        {isTobiTurn
                          ? `TOBI chọn ${question.targetNumber} — Chính xác!`
                          : 'Chính xác! Bé giỏi quá!'}
                      </p>
                    ) : (
                      <TobiHintInlineBar
                        banner={
                          !isTobiThinking && question.lastWrongNumber !== null
                            ? learningFb.banner
                            : null
                        }
                        hintContext={activeHintContext}
                        defaultPrompt={
                          isTobiThinking
                            ? 'TOBI đang tính nhẩm...'
                            : 'Chọn kết quả đúng bên dưới:'
                        }
                        isPaused={pauseCtrl.isPaused}
                        onToggleHelper={setLearningHelperOpen}
                        compact
                        popoverPosition="top"
                      />
                    )}
                  </div>

                  {/* Ba đáp án số nguyên phạm vi 0..20 xáo trộn ngẫu nhiên */}
                  <div
                    className={`w-full grid gap-2 [@media(max-height:560px)]:gap-1 shrink-0 ${
                      isPortrait ? 'grid-cols-3' : 'grid-cols-1'
                    }`}
                  >
                    {question.optionNumbers.map((optNum, idx) => {
                      const isSolvedCorrect = question.solved && optNum === question.targetNumber;
                      const isLastWrong = !question.solved && question.lastWrongNumber === optNum;
                      const disabled = question.solved || isTobiTurn;

                      return (
                        <button
                          key={`math-opt-${question.cellId}-${optNum}`}
                          type="button"
                          disabled={disabled}
                          onClick={() => handleSelectReadingAnswer(optNum, false)}
                          className={`w-full min-h-[44px] sm:min-h-[50px] xl:min-h-[56px] [@media(max-height:560px)]:min-h-[44px] px-3 py-1.5 [@media(max-height:560px)]:py-0.5 [@media(max-height:560px)]:px-2 rounded-xl border-2 font-display font-black text-xl sm:text-2xl xl:text-[28px] [@media(max-height:560px)]:text-sm leading-tight transition-all inline-flex items-center justify-center sm:justify-start gap-3 [@media(max-height:560px)]:gap-1.5 ${
                            isSolvedCorrect
                              ? 'bg-emerald-500 border-emerald-600 text-white shadow-sm scale-[1.02] animate-tobi-correct-pop'
                              : isLastWrong
                                ? 'bg-rose-50 border-rose-400 text-rose-700 animate-soft-shake cursor-pointer'
                                : disabled
                                  ? 'bg-slate-50 border-slate-200 text-slate-500 cursor-not-allowed'
                                  : 'bg-sky-50 hover:bg-sky-100 active:scale-[0.98] border-sky-400 text-slate-950 shadow-2xs cursor-pointer'
                          }`}
                        >
                          <span
                            className={`w-7 h-7 [@media(max-height:560px)]:w-5 [@media(max-height:560px)]:h-5 rounded-lg text-xs sm:text-sm [@media(max-height:560px)]:text-[11px] font-black hidden sm:inline-flex items-center justify-center shrink-0 ${
                              isSolvedCorrect
                                ? 'bg-white/25 text-white'
                                : isLastWrong
                                  ? 'bg-rose-200 text-rose-800'
                                  : 'bg-sky-200 text-sky-950'
                            }`}
                          >
                            {OPTION_LETTERS[idx]}
                          </span>
                          <span className="tabular-nums whitespace-nowrap">{optNum}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <>
                  {/* Tiêu đề câu hỏi rõ ràng, chữ đậm lớn */}
                  <div className="w-full shrink-0 space-y-0.5">
                    {question.afterArrow && (
                      <p className="text-[11px] font-extrabold text-emerald-700 leading-none">
                        Đi theo mũi tên đến ô số
                      </p>
                    )}
                    <h2 className="font-display text-sm sm:text-base xl:text-lg [@media(max-height:560px)]:text-xs font-black text-slate-900 leading-snug">
                      Số {question.targetNumber} đọc là gì?
                    </h2>
                  </div>

                  {/* Số cần đọc phóng to nổi bật, nét đậm tương phản cao */}
                  <div
                    className={`w-20 h-20 sm:w-22 sm:h-22 xl:w-[94px] xl:h-[94px] [@media(max-height:560px)]:w-11 [@media(max-height:560px)]:h-11 rounded-full bg-gradient-to-b from-[#FEF9C3] to-[#FDE047] border-[4px] [@media(max-height:560px)]:border-[3px] border-amber-500 shadow-sm flex items-center justify-center shrink-0 ${
                      question.solved ? 'animate-tobi-correct-pop' : ''
                    }`}
                  >
                    <span className="font-display text-4xl sm:text-5xl xl:text-[54px] [@media(max-height:560px)]:text-xl font-black text-slate-950 tabular-nums leading-none">
                      {question.targetNumber}
                    </span>
                  </div>

                  {/* Thông báo phản hồi đúng / sai / gợi ý 3 mức / TOBI đang suy nghĩ */}
                  <div className="w-full shrink-0 text-left">
                    {question.solved ? (
                      <p className="text-center text-xs sm:text-sm [@media(max-height:560px)]:text-[11px] font-black text-emerald-700 leading-tight animate-tobi-correct-pop">
                        {isTobiTurn
                          ? `TOBI chọn “${question.correctReading}” — Chính xác!`
                          : 'Chính xác! Bé giỏi quá!'}
                      </p>
                    ) : (
                      <TobiHintInlineBar
                        banner={
                          !isTobiThinking && question.lastWrongNumber !== null
                            ? learningFb.banner
                            : null
                        }
                        hintContext={activeHintContext}
                        defaultPrompt={
                          isTobiThinking
                            ? 'TOBI đang suy nghĩ cách đọc...'
                            : 'Chọn cách đọc đúng bên dưới:'
                        }
                        isPaused={pauseCtrl.isPaused}
                        onToggleHelper={setLearningHelperOpen}
                        compact
                        popoverPosition="top"
                      />
                    )}
                  </div>

                  {/* Ba phương án trả lời thành 3 nút riêng biệt, cỡ lớn, dễ nhấn, KHÔNG cắt chữ */}
                  <div
                    className={`w-full grid gap-2 [@media(max-height:560px)]:gap-1 shrink-0 ${
                      isPortrait ? 'grid-cols-3' : 'grid-cols-1'
                    }`}
                  >
                    {question.optionNumbers.map((optNum, idx) => {
                      const reading = getNumberReading(optNum);
                      const isSolvedCorrect = question.solved && optNum === question.targetNumber;
                      const isLastWrong = !question.solved && question.lastWrongNumber === optNum;
                      const disabled = question.solved || isTobiTurn;

                      return (
                        <button
                          key={`read-opt-${question.cellId}-${optNum}`}
                          type="button"
                          disabled={disabled}
                          onClick={() => handleSelectReadingAnswer(optNum, false)}
                          className={`w-full min-h-[44px] sm:min-h-[50px] xl:min-h-[56px] [@media(max-height:560px)]:min-h-[44px] px-2 sm:px-3 py-1.5 sm:py-2 [@media(max-height:560px)]:py-1 [@media(max-height:560px)]:px-2 rounded-xl border-2 font-display font-black text-sm sm:text-lg xl:text-[21px] [@media(max-height:560px)]:text-xs leading-tight transition-all inline-flex items-center justify-center sm:justify-start gap-2 [@media(max-height:560px)]:gap-1.5 ${
                            isSolvedCorrect
                              ? 'bg-emerald-500 border-emerald-600 text-white shadow-sm scale-[1.02] animate-tobi-correct-pop'
                              : isLastWrong
                                ? 'bg-rose-50 border-rose-400 text-rose-700 animate-soft-shake cursor-pointer'
                                : disabled
                                  ? 'bg-slate-50 border-slate-200 text-slate-500 cursor-not-allowed'
                                  : 'bg-sky-50 hover:bg-sky-100 active:scale-[0.98] border-sky-400 text-slate-950 shadow-2xs cursor-pointer'
                          }`}
                        >
                          <span
                            className={`w-7 h-7 [@media(max-height:560px)]:w-5 [@media(max-height:560px)]:h-5 rounded-lg text-xs sm:text-sm [@media(max-height:560px)]:text-[11px] font-black hidden sm:inline-flex items-center justify-center shrink-0 ${
                              isSolvedCorrect
                                ? 'bg-white/25 text-white'
                                : isLastWrong
                                  ? 'bg-rose-200 text-rose-800'
                                  : 'bg-sky-200 text-sky-950'
                            }`}
                          >
                            {OPTION_LETTERS[idx]}
                          </span>
                          <span className="whitespace-nowrap">{reading}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )
            ) : phase === 'moving' || phase === 'arrow_redirect' ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-2 px-1">
                <div className="w-12 h-12 [@media(max-height:560px)]:w-8 [@media(max-height:560px)]:h-8 rounded-2xl bg-sky-100 border border-sky-300 text-sky-700 flex items-center justify-center">
                  <Navigation className="w-6 h-6 [@media(max-height:560px)]:w-4 [@media(max-height:560px)]:h-4" />
                </div>
                <p className="font-display text-sm sm:text-base [@media(max-height:560px)]:text-xs font-black text-sky-950 leading-snug">
                  {phase === 'arrow_redirect'
                    ? 'Hãy đi tiếp theo hướng mũi tên!'
                    : 'Cùng quan sát tàu di chuyển nhé!'}
                </p>
                {stepProgress && phase === 'moving' && (
                  <p className="font-display text-sm [@media(max-height:560px)]:text-xs font-black text-orange-600 tabular-nums">
                    Bước {stepProgress.completed} / {stepProgress.total}
                  </p>
                )}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center gap-2 px-1">
                <div className="w-12 h-12 [@media(max-height:560px)]:w-8 [@media(max-height:560px)]:h-8 rounded-2xl bg-amber-100 border border-amber-300 text-amber-700 flex items-center justify-center">
                  <Compass className="w-6 h-6 [@media(max-height:560px)]:w-4 [@media(max-height:560px)]:h-4" />
                </div>
                <p className="font-display text-sm sm:text-base [@media(max-height:560px)]:text-xs font-black text-slate-900 leading-snug">
                  {phase === 'holding_result' && rolledDots !== null
                    ? `Gieo được ${rolledDots} chấm! Chuẩn bị di chuyển...`
                    : 'Bé hãy gieo xúc xắc để bắt đầu hành trình!'}
                </p>
                {!isPortrait && (
                  <p className="text-xs font-semibold text-slate-600 leading-snug [@media(max-height:560px)]:hidden">
                    {selectedLevel === 'advanced'
                      ? 'Khi tàu dừng ở ô cuối cùng, phép tính nhẩm và 3 đáp án sẽ hiện đầy đủ tại đây.'
                      : 'Khi tàu dừng ở ô cuối cùng, câu hỏi đọc số và 3 đáp án sẽ hiện đầy đủ tại đây.'}
                  </p>
                )}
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
          treasureAudio.playButtonPop();
          pauseCtrl.resumeGame();
        }}
        onConfirmRestart={() => {
          treasureAudio.playButtonPop();
          if (selectedMode) startFreshMatch(selectedMode, selectedLevel);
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
          <div className="w-full max-w-sm rounded-3xl bg-white border-2 border-amber-200 p-5 shadow-2xl text-center space-y-4">
            <div className="flex justify-center">
              <TobiMascot mood="encourage" size="xs" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-lg font-black text-slate-900">
                {pendingConfirm.type === 'restart'
                  ? 'Bắt đầu lại hành trình mới?'
                  : 'Rời khỏi bàn chơi hiện tại?'}
              </h2>
              <p className="text-sm font-medium text-slate-600">
                Hai chiếc tàu thám hiểm sẽ quay về ô Xuất phát để bắt đầu lại từ đầu.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  treasureAudio.playButtonPop();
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
        gameTitle="ĐƯỜNG ĐẾN ĐẢO GIẤU VÀNG"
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
          countLabel:
            leftPos >= FINISH_CELL_INDEX
              ? 'Đã cập bến Đảo!'
              : `Ô ${leftPos}/${FINISH_CELL_INDEX}`,
        }}
        rightSide={{
          name: rightName,
          avatar:
            selectedMode === 'two_teams' ? (
              <BunnyTeamSvg className="w-6 h-6" />
            ) : (
              <TobiMascot mood="welcome" size="xs" className="!w-6 !h-6" />
            ),
          countLabel:
            rightPos >= FINISH_CELL_INDEX
              ? 'Đã cập bến Đảo!'
              : `Ô ${rightPos}/${FINISH_CELL_INDEX}`,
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
          treasureAudio.playButtonPop();
          if (selectedMode) startFreshMatch(selectedMode);
        }}
        onViewAchievements={
          onViewAchievements
            ? () => {
                matchSessionRef.current += 1;
                stopGuideVideo();
                resetAndClearAll();
                treasureAudio.stopAll();
                treasureAudio.playButtonPop();
                onViewAchievements();
              }
            : undefined
        }
        onChangeLevel={() => {
          matchSessionRef.current += 1;
          stopGuideVideo();
          resetAndClearAll();
          resetSmartDiceTracker(smartDiceTrackerRef.current);
          treasureAudio.stopAll();
          treasureAudio.playButtonPop();
          setOutcome(null);
          setStage('choose_level');
        }}
        onExploreOtherGames={handleBackToLibrary}
      />
    </div>
  );
}
