import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Dices,
  Edit3,
  Play,
  PlayCircle,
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
  resetSmartDiceTracker,
  type SmartDiceTracker,
} from '../../utils/smartDice';
import { useGameBgm } from '../../utils/bgmEngine';
import { useGuideVideoMusic } from '../../utils/guideVideoMusic';
import { usePausableGameController } from '../../utils/gamePauseController';
import { useViewportLayout } from '../../utils/useViewportLayout';
import {
  FINISH_INDEX,
  getPieceAnchor,
  getSmallerExpressionIndex,
  getSmallerNumber,
  pickDifferentDieFace,
  rollSmartTap2Die,
  sampleTap2LadderPoint,
  sampleTap2SlidePoint,
  START_INDEX,
  TAP2_ADVANCED_BOARD_CELL_BY_INDEX,
  TAP2_BOARD_CELL_BY_INDEX,
  TAP2_SPECIAL_LINK_FROM_INDEX,
  validateTap2AdvancedBoardIntegrity,
  validateTap2BoardIntegrity,
} from './boardData';
import {
  CauThangTap2Board,
  Tap2PawnBadge,
  WhitePipDice3D,
  type Tap2PieceMotionOverride,
} from './BoardVisuals';
import { tap2Audio } from './tap2Audio';
import type {
  Tap2DiceMotion,
  Tap2GamePhase,
  Tap2MathExpressionItem,
  Tap2PlayerSide,
  Tap2PlayMode,
  Tap2SpecialLink,
  Tap2SpecialLinkId,
} from './types';

interface CauThangTap2GameProps {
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

type ActiveChallenge =
  | { level: 'basic'; pair: readonly [number, number] }
  | {
      level: 'advanced';
      expressions: readonly [Tap2MathExpressionItem, Tap2MathExpressionItem];
    };

/**
 * Chuẩn nhịp độ chậm rãi đồng nhất cho tất cả người chơi (Bé, TOBI, Đội Gà Con, Đội Thỏ Trắng):
 * - TOBI chờ chuẩn bị trước khi gieo: 1000ms
 * - Giai đoạn 1 (Xoay chậm + lộc cộc): 0 -> 3000ms
 * - Giai đoạn 2 (Giảm tốc từ từ & dừng): 3000 -> 4000ms + "Ting!"
 * - Giai đoạn 3 (Giữ nguyên kết quả cho bé đếm chấm): 4000 -> 7000ms (3000ms)
 * - Giai đoạn 4 (Di chuyển từng ô): ~550ms/ô, không dừng hỏi giữa đường
 * - TOBI suy nghĩ trước khi chọn đáp án: 2200ms (>= 2s)
 * - Hiển thị phép so sánh sau khi chọn đúng: 1500ms (Cơ bản) / 2000ms (Nâng cao)
 */
const TOBI_PREPARE_MS = 1000;
const ROLL_FACE_CHANGE_MS = [0, 250, 520, 800, 1100, 1420, 1760, 2120, 2500, 2900] as const;
const ROLL_DECELERATE_AT_MS = 3000;
const ROLL_DECEL_FACE_1_MS = 3360;
const ROLL_DECEL_FACE_2_MS = 3700;
const ROLL_STOP_AT_MS = 4000;
const RESULT_HOLD_MS = 3000;
const STEP_HOP_MS = 470;
const STEP_SETTLE_MS = 80;
const TOBI_THINK_MS = 2200;
const BASIC_COMPARISON_HOLD_MS = 1500;
const ADVANCED_COMPARISON_HOLD_MS = 2000;

/**
 * TRÒ CHƠI SỐ 09 – CẦU THANG – CẦU TRƯỢT (TOÁN 1 – TẬP HAI)
 * - Mức Cơ bản – Bé làm quen: So sánh hai số trong phạm vi 100 và chọn số bé hơn.
 * - Mức Nâng cao – Bé chinh phục: Tính nhẩm 2 phép tính cộng/trừ không nhớ phạm vi 100
 *   và chọn phép tính có kết quả bé hơn.
 * - Kế thừa nguyên vẹn bàn chơi 30 ô zích zắc, 3 cầu thang vàng, 2 cầu trượt xanh lá,
 *   xúc xắc trắng chấm đậm 7 giây và hai hình thức Chơi cùng TOBI / Hai đội chơi.
 */
export function CauThangTap2Game({
  game,
  progress,
  soundEnabled,
  onToggleSound,
  onBackLibrary,
  onViewAchievements,
  onRecordCompletion,
}: CauThangTap2GameProps) {
  const [stage, setStage] = useState<ScreenStage>('guide');
  const [selectedLevel, setSelectedLevel] = useState<DifficultyLevel>('basic');
  const [selectedMode, setSelectedMode] = useState<Tap2PlayMode | null>(null);

  const { isPortrait, isPhonePortrait } = useViewportLayout();
  const guideVideoRef = useRef<HTMLVideoElement | null>(null);
  const [guideVideoStarted, setGuideVideoStarted] = useState<boolean>(false);
  const [guideVideoEnded, setGuideVideoEnded] = useState<boolean>(false);
  const [learningInfoOpen, setLearningInfoOpen] = useState<boolean>(false);
  const guideVideoAsset = useMemo(() => getMediaAsset(game.guideVideoKey), [game.guideVideoKey]);

  const isBoardValid = useMemo(
    () =>
      selectedLevel === 'advanced'
        ? validateTap2AdvancedBoardIntegrity()
        : validateTap2BoardIntegrity(),
    [selectedLevel]
  );

  // Tên 2 đội (giáo viên có thể đặt tên trước lượt gieo đầu tiên ở chế độ Hai đội chơi)
  const [team1Name, setTeam1Name] = useState<string>('Đội Gà Con');
  const [team2Name, setTeam2Name] = useState<string>('Đội Thỏ Trắng');
  const [editingTeams, setEditingTeams] = useState<boolean>(false);

  // Trạng thái trận đấu
  const [phase, setPhase] = useState<Tap2GamePhase>('waiting_roll');
  const [turn, setTurn] = useState<Tap2PlayerSide>('left');
  const [turnId, setTurnId] = useState<number>(0);

  const [leftIndex, setLeftIndex] = useState<number>(START_INDEX);
  const [rightIndex, setRightIndex] = useState<number>(START_INDEX);
  const [dieFace, setDieFace] = useState<number>(1);
  const [diceMotion, setDiceMotion] = useState<Tap2DiceMotion>('idle');
  const [rolledDots, setRolledDots] = useState<number | null>(null);
  const [dieJustLanded, setDieJustLanded] = useState<boolean>(false);
  const [stepProgress, setStepProgress] = useState<{ current: number; total: number } | null>(null);

  const [winner, setWinner] = useState<Tap2PlayerSide | null>(null);
  const [earnedStars, setEarnedStars] = useState<number>(1);
  const [matchReward, setMatchReward] = useState<MatchCompletionReward | null>(null);

  useGameBgm(game.id, stage, phase === 'finished' || Boolean(winner));
  useGuideVideoMusic(game.guideVideoKey, guideVideoRef, stage === 'guide', soundEnabled);
  const pauseCtrl = usePausableGameController();
  const {
    animateLoop: scheduleAnimateLoop,
    clearTimeoutTask,
    resetAndClearAll,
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
  const [hasRolledInMatch, setHasRolledInMatch] = useState<boolean>(false);

  // Nhiệm vụ so sánh tại ô dừng chân cuối & hiệu ứng bàn chơi
  const [activeChallenge, setActiveChallenge] = useState<ActiveChallenge | null>(null);
  const [answeredCorrectly, setAnsweredCorrectly] = useState<boolean>(false);
  const [comparisonEquation, setComparisonEquation] = useState<string | null>(null);
  const [shakingOptionIdx, setShakingOptionIdx] = useState<number | null>(null);
  const [highlightedCellIndex, setHighlightedCellIndex] = useState<number | null>(null);
  const [sparkleCellIndex, setSparkleCellIndex] = useState<number | null>(null);
  const [activeSpecialLinkId, setActiveSpecialLinkId] = useState<Tap2SpecialLinkId | null>(null);
  const [motionOverride, setMotionOverride] = useState<Tap2PieceMotionOverride | null>(null);

  const [tobiMood, setTobiMood] = useState<FeedbackMood>('welcome');
  const [tobiMessage, setTobiMessage] = useState<string>('Nhấn GIEO XÚC XẮC để bắt đầu nhé!');
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmAction | null>(null);

  // Refs bảo vệ timer, session & chống stale closure / double-roll
  const sessionTokenRef = useRef<number>(0);
  const rolledTurnIdRef = useRef<number>(-1);
  const levelRef = useRef<DifficultyLevel>('basic');
  const phaseRef = useRef<Tap2GamePhase>('waiting_roll');
  const turnRef = useRef<Tap2PlayerSide>('left');
  const modeRef = useRef<Tap2PlayMode | null>(null);
  const leftIndexRef = useRef<number>(START_INDEX);
  const rightIndexRef = useRef<number>(START_INDEX);
  const studentEvaluatedTasksRef = useRef<number>(0);
  const studentFirstTryCorrectRef = useRef<number>(0);
  const taskWrongAttemptRef = useRef<boolean>(false);
  const taskCounterRef = useRef<number>(0);
  const currentTaskKeyRef = useRef<string>('');
  const finalActiveElapsedMsRef = useRef<number>(0);
  const matchIdRef = useRef<string>(createMatchId(game.id, 'basic'));
  const recordedWinRef = useRef<boolean>(false);
  const onRecordCompletionRef = useRef(onRecordCompletion);
  const smartDiceTrackerRef = useRef<SmartDiceTracker>(createSmartDiceTracker());

  useEffect(() => {
    onRecordCompletionRef.current = onRecordCompletion;
  }, [onRecordCompletion]);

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

  const clearAllAsync = useCallback(() => {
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

  const animateLoop = useCallback(
    (durationMs: number, onFrame: (t: number) => void, onComplete: () => void) => {
      const token = sessionTokenRef.current;
      scheduleAnimateLoop(
        durationMs,
        (t) => {
          if (sessionTokenRef.current !== token) return;
          onFrame(t);
        },
        () => {
          if (sessionTokenRef.current !== token) return;
          onComplete();
        }
      );
    },
    [scheduleAnimateLoop]
  );

  useEffect(() => {
    tap2Audio.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    const tracker = smartDiceTrackerRef.current;
    return () => {
      stopGuideVideo();
      clearAllAsync();
      resetSmartDiceTracker(tracker);
      tap2Audio.stopAll();
    };
  }, [clearAllAsync, stopGuideVideo]);

  const isAdvanced = selectedLevel === 'advanced';
  const leftName = selectedMode === 'vs_tobi' ? 'Bé' : team1Name.trim() || 'Đội Gà Con';
  const rightName = selectedMode === 'vs_tobi' ? 'TOBI' : team2Name.trim() || 'Đội Thỏ Trắng';

  const getPlayerLabel = useCallback(
    (mode: Tap2PlayMode | null, side: Tap2PlayerSide) => {
      if (side === 'left') {
        return mode === 'vs_tobi' ? 'Bé' : team1Name.trim() || 'Đội Gà Con';
      }
      return mode === 'vs_tobi' ? 'TOBI' : team2Name.trim() || 'Đội Thỏ Trắng';
    },
    [team1Name, team2Name]
  );

  // Khởi tạo ván chơi mới hoàn toàn theo mức độ & hình thức đã chọn
  const startFreshMatch = useCallback(
    (level: DifficultyLevel, mode: Tap2PlayMode) => {
      clearAllAsync();
      resetSmartDiceTracker(smartDiceTrackerRef.current);
      tap2Audio.stopAll();
      tap2Audio.unlock();

      recordedWinRef.current = false;
      rolledTurnIdRef.current = -1;
      levelRef.current = level;
      phaseRef.current = 'waiting_roll';
      turnRef.current = 'left';
      modeRef.current = mode;
      leftIndexRef.current = START_INDEX;
      rightIndexRef.current = START_INDEX;
      studentEvaluatedTasksRef.current = 0;
      studentFirstTryCorrectRef.current = 0;
      taskWrongAttemptRef.current = false;
      taskCounterRef.current = 0;
      currentTaskKeyRef.current = '';
      finalActiveElapsedMsRef.current = 0;
      resetLearningMatch();
      matchIdRef.current = createMatchId(game.id, level);

      setSelectedLevel(level);
      setSelectedMode(mode);
      setPhase('waiting_roll');
      setTurn('left');
      setTurnId((id) => id + 1);
      setLeftIndex(START_INDEX);
      setRightIndex(START_INDEX);
      setDieFace(1);
      setDiceMotion('idle');
      setRolledDots(null);
      setDieJustLanded(false);
      setStepProgress(null);
      setWinner(null);
      setEarnedStars(1);
      setMatchReward(null);
      setHasRolledInMatch(false);
      setActiveChallenge(null);
      setAnsweredCorrectly(false);
      setComparisonEquation(null);
      setShakingOptionIdx(null);
      setHighlightedCellIndex(null);
      setSparkleCellIndex(null);
      setActiveSpecialLinkId(null);
      setMotionOverride(null);
      setEditingTeams(false);
      setPendingConfirm(null);
      setTobiMood('welcome');
      setTobiMessage(
        mode === 'vs_tobi'
          ? 'Đến lượt bé gieo xúc xắc nhé!'
          : `Đến lượt ${team1Name.trim() || 'Đội Gà Con'} gieo xúc xắc!`
      );
      setStage('playing');
    },
    [clearAllAsync, game.id, resetLearningMatch, team1Name]
  );

  // Chuyển sang lượt tiếp theo
  const finishTurnAndSwitch = useCallback(
    (currentSide: Tap2PlayerSide, modeSnapshot: Tap2PlayMode) => {
      const nextSide: Tap2PlayerSide = currentSide === 'left' ? 'right' : 'left';
      phaseRef.current = 'switching_turn';
      clearLearningBanner();
      clearLearningSideTask(nextSide);
      setPhase('switching_turn');
      setActiveChallenge(null);
      setAnsweredCorrectly(false);
      setComparisonEquation(null);
      setShakingOptionIdx(null);
      setHighlightedCellIndex(null);
      setSparkleCellIndex(null);
      setActiveSpecialLinkId(null);
      setMotionOverride(null);
      setStepProgress(null);
      setDiceMotion('idle');
      setDieJustLanded(false);

      scheduleTimeout(() => {
        turnRef.current = nextSide;
        phaseRef.current = 'waiting_roll';
        setTurn(nextSide);
        setTurnId((prev) => prev + 1);
        setPhase('waiting_roll');
        setRolledDots(null);
        setTobiMood('welcome');
        const nextLabel = getPlayerLabel(modeSnapshot, nextSide);
        setTobiMessage(
          modeSnapshot === 'vs_tobi' && nextSide === 'left'
            ? 'Đến lượt bé rồi! Hãy gieo xúc xắc nhé!'
            : modeSnapshot === 'vs_tobi'
              ? 'Đến lượt TOBI nhé!'
              : `Đến lượt ${nextLabel} gieo xúc xắc!`
        );
      }, 360);
    },
    [clearLearningBanner, clearLearningSideTask, getPlayerLabel, scheduleTimeout]
  );

  // Vinh danh chiến thắng khi về đến ô ĐÍCH (ô 29)
  const triggerVictory = useCallback(
    (
      winSide: Tap2PlayerSide,
      levelSnapshot: DifficultyLevel,
      modeSnapshot: Tap2PlayMode
    ) => {
      finalActiveElapsedMsRef.current = pauseCtrl.getActiveElapsedMs();
      clearLearningBanner();
      phaseRef.current = 'finished';
      setPhase('finished');
      setWinner(winSide);
      setActiveChallenge(null);
      setAnsweredCorrectly(false);
      setMotionOverride(null);
      setStepProgress(null);
      setDiceMotion('idle');
      setHighlightedCellIndex(FINISH_INDEX);
      tap2Audio.playVictoryFanfare();

      if (modeSnapshot === 'vs_tobi') {
        const snap = getLearningStatsSnapshot();
        const stars = calculateStudentFirstTryStars({
          evaluatedTasks: snap.evaluatedTasks || studentEvaluatedTasksRef.current,
          firstTryCorrectTasks:
            snap.evaluatedTasks > 0
              ? snap.firstTryCorrectTasks
              : studentFirstTryCorrectRef.current,
        });
        setEarnedStars(stars);

        if (winSide === 'left') {
          setTobiMood('complete');
          setTobiMessage('Tuyệt vời! Bé đã về đích trước rồi!');
        } else {
          setTobiMood('encourage');
          setTobiMessage('Bé đã rất cố gắng! Cùng TOBI chơi lại ván mới nhé!');
        }

        // Lưu thành tích riêng cho trò số 9 theo đúng mức Cơ bản / Nâng cao (kể cả khi bé chưa thắng)
        if (!recordedWinRef.current) {
          recordedWinRef.current = true;
          const reward = onRecordCompletionRef.current(game.id, levelSnapshot, stars, {
            matchId: matchIdRef.current,
            didWin: winSide === 'left',
          });
          setMatchReward(reward ?? null);
        }
      } else {
        setTobiMood('complete');
        const winnerName = getPlayerLabel(modeSnapshot, winSide);
        setTobiMessage(`Chúc mừng ${winnerName} đã về đích đầu tiên!`);
      }
    },
    [clearLearningBanner, game.id, getLearningStatsSnapshot, getPlayerLabel, pauseCtrl]
  );

  // Thực hiện hiệu ứng leo cầu thang (từng bậc) hoặc trượt cầu trượt (đường cong mượt)
  const executeSpecialTransition = useCallback(
    (
      side: Tap2PlayerSide,
      link: Tap2SpecialLink,
      otherSideIndex: number,
      levelSnapshot: DifficultyLevel,
      modeSnapshot: Tap2PlayMode
    ) => {
      setActiveSpecialLinkId(link.id);
      setSparkleCellIndex(null);

      if (link.type === 'ladder') {
        phaseRef.current = 'climbing';
        setPhase('climbing');
        setTobiMood('correct');
        setTobiMessage('Tuyệt vời! Bé được leo cầu thang!');
        tap2Audio.playClimbLadder();

        const ladderId = link.id as 'ladder-1' | 'ladder-2' | 'ladder-3';
        const finalAnchor = getPieceAnchor(
          link.toIndex,
          side,
          link.toIndex === otherSideIndex,
          levelSnapshot
        );

        animateLoop(
          1080,
          (t) => {
            const pt = sampleTap2LadderPoint(ladderId, t);
            const rungBounce = Math.abs(Math.sin(t * Math.PI * 7)) * 4.5;
            const sway = Math.sin(t * Math.PI * 7) * 5;
            setMotionOverride({
              side,
              x: pt.x,
              y: pt.y - rungBounce,
              scale: 1.05,
              tiltDeg: sway,
            });
          },
          () => {
            const endPt = sampleTap2LadderPoint(ladderId, 1);
            animateLoop(
              220,
              (u) => {
                setMotionOverride({
                  side,
                  x: endPt.x + (finalAnchor.x - endPt.x) * u,
                  y: endPt.y + (finalAnchor.y - endPt.y) * u,
                  scale: 1 + (1 - u) * 0.05,
                  tiltDeg: 0,
                });
              },
              () => {
                if (side === 'left') {
                  leftIndexRef.current = link.toIndex;
                  setLeftIndex(link.toIndex);
                } else {
                  rightIndexRef.current = link.toIndex;
                  setRightIndex(link.toIndex);
                }
                setHighlightedCellIndex(link.toIndex);
                setMotionOverride(null);
                // Kết thúc lượt ngay sau khi leo lên đầu cầu thang, không hỏi lại
                scheduleTimeout(() => {
                  finishTurnAndSwitch(side, modeSnapshot);
                }, 480);
              }
            );
          }
        );
      } else {
        phaseRef.current = 'sliding';
        setPhase('sliding');
        setTobiMood('encourage');
        setTobiMessage('Ôi! Bé gặp cầu trượt rồi!');
        tap2Audio.playSlideDown();

        const slideId = link.id as 'slide-1' | 'slide-2';
        const finalAnchor = getPieceAnchor(
          link.toIndex,
          side,
          link.toIndex === otherSideIndex,
          levelSnapshot
        );
        const slideTilt = slideId === 'slide-1' ? -18 : 18;

        animateLoop(
          940,
          (t) => {
            const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            const pt = sampleTap2SlidePoint(slideId, eased);
            setMotionOverride({
              side,
              x: pt.x,
              y: pt.y - 4,
              scale: 1.05,
              tiltDeg: slideTilt * Math.sin(t * Math.PI),
            });
          },
          () => {
            const endPt = sampleTap2SlidePoint(slideId, 1);
            animateLoop(
              220,
              (u) => {
                setMotionOverride({
                  side,
                  x: endPt.x + (finalAnchor.x - endPt.x) * u,
                  y: endPt.y + (finalAnchor.y - endPt.y) * u,
                  scale: 1 + (1 - u) * 0.05,
                  tiltDeg: 0,
                });
              },
              () => {
                if (side === 'left') {
                  leftIndexRef.current = link.toIndex;
                  setLeftIndex(link.toIndex);
                } else {
                  rightIndexRef.current = link.toIndex;
                  setRightIndex(link.toIndex);
                }
                setHighlightedCellIndex(link.toIndex);
                setMotionOverride(null);
                // Kết thúc lượt ngay sau khi trượt xuống, không hỏi lại
                scheduleTimeout(() => {
                  finishTurnAndSwitch(side, modeSnapshot);
                }, 480);
              }
            );
          }
        );
      }
    },
    [animateLoop, finishTurnAndSwitch, scheduleTimeout]
  );

  // Khi chọn đúng số / phép tính có kết quả BÉ HƠN -> hiển thị phép so sánh -> kiểm tra cầu thang / cầu trượt -> chuyển lượt
  const handleCorrectComparisonCompleted = useCallback(
    (
      side: Tap2PlayerSide,
      landedIndex: number,
      challenge: ActiveChallenge,
      otherSideIndex: number,
      modeSnapshot: Tap2PlayMode
    ) => {
      phaseRef.current = 'showing_comparison';
      setPhase('showing_comparison');
      tap2Audio.playCorrectAnswer();
      setAnsweredCorrectly(true);
      setSparkleCellIndex(landedIndex);
      setTobiMood('correct');

      if (challenge.level === 'basic') {
        const smaller = getSmallerNumber(challenge.pair);
        const larger = challenge.pair[0] === smaller ? challenge.pair[1] : challenge.pair[0];
        const eq = `${smaller} < ${larger}`;
        setComparisonEquation(eq);
        setTobiMessage(
          modeSnapshot === 'vs_tobi' && side === 'right'
            ? `TOBI chọn số ${smaller}. ${eq}!`
            : `Chính xác! Bé giỏi quá! ${eq}`
        );
      } else {
        const [e0, e1] = challenge.expressions;
        const smallerIdx = getSmallerExpressionIndex(challenge.expressions);
        const smallerExpr = challenge.expressions[smallerIdx];
        const largerExpr = challenge.expressions[smallerIdx === 0 ? 1 : 0];
        const eq = `${smallerExpr.result} < ${largerExpr.result}`;
        setComparisonEquation(eq);
        setTobiMessage(
          modeSnapshot === 'vs_tobi' && side === 'right'
            ? `TOBI tính: ${e0.display} = ${e0.result}, ${e1.display} = ${e1.result}. Chọn ${smallerExpr.display}!`
            : 'Chính xác! Bé tính nhẩm giỏi quá!'
        );
      }

      const specialLink = TAP2_SPECIAL_LINK_FROM_INDEX[landedIndex];
      const holdMs =
        challenge.level === 'advanced' ? ADVANCED_COMPARISON_HOLD_MS : BASIC_COMPARISON_HOLD_MS;

      scheduleTimeout(() => {
        if (specialLink) {
          executeSpecialTransition(
            side,
            specialLink,
            otherSideIndex,
            challenge.level,
            modeSnapshot
          );
        } else {
          finishTurnAndSwitch(side, modeSnapshot);
        }
      }, holdMs);
    },
    [executeSpecialTransition, finishTurnAndSwitch, scheduleTimeout]
  );

  // Quân cờ bước tuần tự từng ô một (không nhảy cóc, không hỏi giữa đường, không kích hoạt thang/trượt khi đi ngang qua)
  const walkPieceStepByStep = useCallback(
    (
      side: Tap2PlayerSide,
      startIdx: number,
      steps: number,
      otherSideIndex: number,
      levelSnapshot: DifficultyLevel,
      modeSnapshot: Tap2PlayMode
    ) => {
      const targetIdx = Math.min(FINISH_INDEX, startIdx + steps);
      phaseRef.current = 'moving';
      setPhase('moving');
      setDiceMotion('idle');
      setStepProgress({ current: 0, total: steps });

      const stepForward = (currentIdx: number, stepNum: number) => {
        if (currentIdx >= targetIdx) {
          setMotionOverride(null);
          setStepProgress(null);
          setHighlightedCellIndex(targetIdx);

          if (targetIdx >= FINISH_INDEX) {
            scheduleTimeout(() => {
              triggerVictory(side, levelSnapshot, modeSnapshot);
            }, 320);
            return;
          }

          let challenge: ActiveChallenge | null = null;
          if (levelSnapshot === 'advanced') {
            const advCell = TAP2_ADVANCED_BOARD_CELL_BY_INDEX[targetIdx];
            if (advCell && advCell.kind === 'numbers' && advCell.expressions) {
              challenge = { level: 'advanced', expressions: advCell.expressions };
            }
          } else {
            const basicCell = TAP2_BOARD_CELL_BY_INDEX[targetIdx];
            if (basicCell && basicCell.kind === 'numbers' && basicCell.pair) {
              challenge = { level: 'basic', pair: basicCell.pair };
            }
          }

          if (!challenge) {
            finishTurnAndSwitch(side, modeSnapshot);
            return;
          }

          setActiveChallenge(challenge);
          setAnsweredCorrectly(false);
          setComparisonEquation(null);
          setShakingOptionIdx(null);

          if (modeSnapshot === 'vs_tobi' && side === 'right') {
            // Lượt TOBI: suy nghĩ >= 2 giây để học sinh quan sát và tính nhẩm cùng TOBI
            phaseRef.current = 'tobi_answering';
            setPhase('tobi_answering');
            setTobiMood('welcome');
            setTobiMessage(
              levelSnapshot === 'advanced'
                ? 'TOBI đang tính nhẩm hai phép tính...'
                : 'TOBI đang so sánh hai số...'
            );

            const capturedChallenge = challenge;
            scheduleTimeout(() => {
              handleCorrectComparisonCompleted(
                'right',
                targetIdx,
                capturedChallenge,
                otherSideIndex,
                modeSnapshot
              );
            }, TOBI_THINK_MS);
          } else {
            phaseRef.current = 'waiting_answer';
            taskWrongAttemptRef.current = false;
            taskCounterRef.current += 1;
            currentTaskKeyRef.current = `tap2ct-${side}-${targetIdx}-${taskCounterRef.current}`;
            clearLearningBanner();
            setPhase('waiting_answer');
            setTobiMood('welcome');
            setTobiMessage(
              levelSnapshot === 'advanced'
                ? 'Bé tính nhẩm rồi chọn phép tính bé hơn nhé!'
                : 'Bé hãy chọn số bé hơn nhé!'
            );
          }
          return;
        }

        const nextIdx = currentIdx + 1;
        const fromPt = getPieceAnchor(currentIdx, side, currentIdx === otherSideIndex, levelSnapshot);
        const toPt = getPieceAnchor(nextIdx, side, nextIdx === otherSideIndex, levelSnapshot);

        tap2Audio.playStepHop(stepNum);
        setStepProgress({ current: stepNum + 1, total: steps });

        animateLoop(
          STEP_HOP_MS,
          (t) => {
            const x = fromPt.x + (toPt.x - fromPt.x) * t;
            const y = fromPt.y + (toPt.y - fromPt.y) * t - Math.sin(Math.PI * t) * 14;
            setMotionOverride({
              side,
              x,
              y,
              scale: 1 + Math.sin(Math.PI * t) * 0.14,
              tiltDeg: 0,
            });
          },
          () => {
            if (side === 'left') {
              leftIndexRef.current = nextIdx;
              setLeftIndex(nextIdx);
            } else {
              rightIndexRef.current = nextIdx;
              setRightIndex(nextIdx);
            }
            setHighlightedCellIndex(nextIdx);
            scheduleTimeout(() => {
              stepForward(nextIdx, stepNum + 1);
            }, STEP_SETTLE_MS);
          }
        );
      };

      stepForward(startIdx, 0);
    },
    [
      animateLoop,
      clearLearningBanner,
      finishTurnAndSwitch,
      handleCorrectComparisonCompleted,
      scheduleTimeout,
      triggerVictory,
    ]
  );

  // Chu trình gieo xúc xắc chậm rãi 7 giây (3s xoay chậm + 1s giảm tốc + 3s giữ kết quả) đồng nhất mọi người chơi
  const executeDiceRoll = useCallback(
    (initiatedByTobi = false) => {
      if (pauseCtrl.isPausedRef.current) return;
      const mode = modeRef.current;
      if (!mode) return;
      if (phaseRef.current !== 'waiting_roll') return;
      if (rolledTurnIdRef.current === turnId) return;

      const activeTurn = turnRef.current;
      const activeLevel = levelRef.current;
      if (mode === 'vs_tobi' && activeTurn === 'right' && !initiatedByTobi) return;
      if (mode === 'two_teams' && initiatedByTobi) return;

      tap2Audio.unlock();
      rolledTurnIdRef.current = turnId;
      phaseRef.current = 'rolling';

      const startIdx = activeTurn === 'left' ? leftIndexRef.current : rightIndexRef.current;
      const otherIdx = activeTurn === 'left' ? rightIndexRef.current : leftIndexRef.current;
      const finalDots = rollSmartTap2Die(startIdx, activeTurn, smartDiceTrackerRef.current);
      const actorName = getPlayerLabel(mode, activeTurn);

      setPhase('rolling');
      setDiceMotion('rolling');
      setRolledDots(null);
      setDieJustLanded(false);
      setHasRolledInMatch(true);
      setEditingTeams(false);
      setActiveChallenge(null);
      setAnsweredCorrectly(false);
      setComparisonEquation(null);
      setShakingOptionIdx(null);
      setSparkleCellIndex(null);
      setActiveSpecialLinkId(null);
      setStepProgress(null);

      setTobiMood('encourage');
      setTobiMessage(
        initiatedByTobi ? 'TOBI đang gieo xúc xắc...' : `${actorName} đang gieo xúc xắc...`
      );
      tap2Audio.playSlowDiceRollSequence();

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
        tap2Audio.playDiceStopTing();

        setTobiMood('encourage');
        setTobiMessage(
          mode === 'vs_tobi' && activeTurn === 'left'
            ? `Bé gieo được ${finalDots} chấm! Cùng đếm nhé!`
            : `${actorName} gieo được ${finalDots} chấm!`
        );

        scheduleTimeout(() => {
          walkPieceStepByStep(activeTurn, startIdx, finalDots, otherIdx, activeLevel, mode);
        }, RESULT_HOLD_MS);
      }, ROLL_STOP_AT_MS);
    },
    [dieFace, getPlayerLabel, pauseCtrl.isPausedRef, scheduleTimeout, turnId, walkPieceStepByStep]
  );

  // Chỉ tự động gieo cho TOBI trong chế độ CHƠI CÙNG TOBI (HAI ĐỘI CHƠI tuyệt đối không tự động)
  useEffect(() => {
    if (stage !== 'playing') return;
    if (selectedMode !== 'vs_tobi') return;
    if (turn !== 'right') return;
    if (phase !== 'waiting_roll') return;
    if (winner) return;

    const capturedSession = sessionTokenRef.current;
    const id = schedulePauseTask(() => {
      if (sessionTokenRef.current !== capturedSession) return;
      if (
        modeRef.current !== 'vs_tobi' ||
        turnRef.current !== 'right' ||
        phaseRef.current !== 'waiting_roll'
      ) {
        return;
      }
      executeDiceRoll(true);
    }, TOBI_PREPARE_MS);

    return () => clearTimeoutTask(id);
  }, [clearTimeoutTask, executeDiceRoll, phase, schedulePauseTask, selectedMode, stage, turn, turnId, winner]);

  useEffect(() => {
    if (stage !== 'playing') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (pauseCtrl.isPausedRef.current) return;
      if (phaseRef.current === 'finished' || winner || pendingConfirm || editingTeams) return;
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
      tap2Audio.playButtonPop();
      pauseCtrl.pauseGame();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editingTeams, pauseCtrl, pendingConfirm, stage, winner]);

  const handleHumanRoll = () => {
    if (pauseCtrl.isPausedRef.current) return;
    if (stage !== 'playing' || phase !== 'waiting_roll' || !selectedMode) return;
    if (selectedMode === 'vs_tobi' && turn === 'right') return;
    tap2Audio.unlock();
    tap2Audio.playButtonPop();
    executeDiceRoll(false);
  };

  // Học sinh / đội chơi nhấn chọn đáp án (số bé hơn ở Cơ bản / phép tính có kết quả bé hơn ở Nâng cao)
  const handleSelectOption = (chosenIndex: 0 | 1) => {
    if (pauseCtrl.isPausedRef.current) return;
    if (stage !== 'playing' || phase !== 'waiting_answer' || !activeChallenge || !selectedMode) {
      return;
    }
    if (answeredCorrectly) return;
    if (selectedMode === 'vs_tobi' && turn === 'right') return;

    tap2Audio.unlock();
    const landedIdx = turn === 'left' ? leftIndexRef.current : rightIndexRef.current;
    const otherIdx = turn === 'left' ? rightIndexRef.current : leftIndexRef.current;

    const correctIndex: 0 | 1 =
      activeChallenge.level === 'basic'
        ? activeChallenge.pair[0] < activeChallenge.pair[1]
          ? 0
          : 1
        : getSmallerExpressionIndex(activeChallenge.expressions);

    const isHumanActor = selectedMode === 'two_teams' || turn === 'left';
    const taskKey = currentTaskKeyRef.current || `tap2ct-${turn}-${landedIdx}`;

    if (chosenIndex === correctIndex) {
      if (selectedMode === 'vs_tobi' && turn === 'left') {
        studentEvaluatedTasksRef.current += 1;
        if (!taskWrongAttemptRef.current) {
          studentFirstTryCorrectRef.current += 1;
        }
      }
      recordLearningCorrect({
        side: turn,
        taskKey,
        isHuman: isHumanActor,
        countTowardsEval: isHumanActor,
      });
      handleCorrectComparisonCompleted(turn, landedIdx, activeChallenge, otherIdx, selectedMode);
    } else {
      tap2Audio.playWrongBoop();
      if (selectedMode === 'vs_tobi' && turn === 'left') {
        taskWrongAttemptRef.current = true;
      }
      recordLearningWrong({
        side: turn,
        taskKey,
        isHuman: isHumanActor,
        playSound: false,
      });
      setShakingOptionIdx(chosenIndex);
      setTobiMood('retry');
      setTobiMessage(
        activeChallenge.level === 'advanced'
          ? 'Bạn hãy tính lại và thử nhé!'
          : 'Bạn hãy quan sát và thử lại nhé!'
      );
      scheduleTimeout(() => {
        setShakingOptionIdx((cur) => (cur === chosenIndex ? null : cur));
      }, 420);
    }
  };

  const handleSoundToggle = () => {
    tap2Audio.unlock();
    if (soundEnabled) tap2Audio.stopAll();
    onToggleSound();
  };

  const handleBackToLibrary = () => {
    stopGuideVideo();
    tap2Audio.playButtonPop();
    clearAllAsync();
    tap2Audio.stopAll();
    onBackLibrary(game.volume);
  };

  const isMatchInProgress =
    stage === 'playing' && phase !== 'finished' && hasRolledInMatch;

  const requestActionWithConfirm = (action: PendingConfirmAction) => {
    tap2Audio.playButtonPop();
    if (isMatchInProgress) {
      setPendingConfirm(action);
      return;
    }
    if (action.type === 'restart' && selectedMode) {
      startFreshMatch(selectedLevel, selectedMode);
    } else if (action.type === 'back_guide') {
      clearAllAsync();
      resetSmartDiceTracker(smartDiceTrackerRef.current);
      tap2Audio.stopAll();
      setStage('guide');
    } else if (action.type === 'back_library') {
      handleBackToLibrary();
    }
  };

  const confirmPending = () => {
    if (!pendingConfirm) return;
    const act = pendingConfirm;
    setPendingConfirm(null);
    tap2Audio.playButtonPop();
    if (act.type === 'restart' && selectedMode) {
      startFreshMatch(selectedLevel, selectedMode);
    } else if (act.type === 'back_guide') {
      clearAllAsync();
      resetSmartDiceTracker(smartDiceTrackerRef.current);
      tap2Audio.stopAll();
      setStage('guide');
    } else if (act.type === 'back_library') {
      handleBackToLibrary();
    }
  };

  const canHumanRoll =
    !pauseCtrl.isPaused &&
    stage === 'playing' &&
    phase === 'waiting_roll' &&
    isBoardValid &&
    !(selectedMode === 'vs_tobi' && turn === 'right');

  const canEditTeams =
    stage === 'playing' &&
    selectedMode === 'two_teams' &&
    phase === 'waiting_roll' &&
    !hasRolledInMatch;

  const activeTurnLabel =
    phase === 'finished'
      ? 'Kết thúc ván chơi'
      : turn === 'left'
        ? `Lượt: ${leftName}`
        : `Lượt: ${rightName}`;

  const rollBtnText =
    phase === 'rolling'
      ? 'Đang gieo...'
      : phase === 'holding_result'
        ? `${rolledDots ?? ''} chấm!`
        : phase === 'moving'
          ? stepProgress
            ? `Bước ${stepProgress.current}/${stepProgress.total}`
            : 'Đang đi...'
          : phase === 'waiting_answer' || phase === 'showing_comparison'
            ? isAdvanced
              ? 'Chọn phép tính'
              : 'Chọn số bé hơn'
            : phase === 'climbing'
              ? 'Leo cầu thang!'
              : phase === 'sliding'
                ? 'Trượt xuống!'
                : selectedMode === 'vs_tobi' && turn === 'right'
                  ? 'Lượt TOBI'
                  : 'GIEO XÚC XẮC';

  const formatPositionText = (idx: number) => {
    if (idx <= START_INDEX) return 'Ô Xuất phát';
    if (idx >= FINISH_INDEX) return 'Về Đích!';
    return `Bước ${idx}/${FINISH_INDEX}`;
  };

  const activeLevelProgress = progress?.[selectedLevel];

  const activeHintContext = useMemo<HintContext | null>(() => {
    if (!activeChallenge || answeredCorrectly) return null;
    if (activeChallenge.level === 'basic') {
      return {
        gameId: game.id,
        level: 'basic',
        compareNumbers: [activeChallenge.pair[0], activeChallenge.pair[1]],
      };
    }
    return {
      gameId: game.id,
      level: 'advanced',
      compareExpressions: [
        activeChallenge.expressions[0].display,
        activeChallenge.expressions[1].display,
      ],
    };
  }, [activeChallenge, answeredCorrectly, game.id]);

  // =========================================================================
  // MÀN HÌNH 1: VIDEO HƯỚNG DẪN CÁCH CHƠI (TỈ LỆ 16:9, GỌN TRONG 1 MÀN HÌNH)
  // =========================================================================
  if (stage === 'guide') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#F0F9FF] via-[#F4FCEB] to-[#FFFDF4] flex flex-col overflow-hidden">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-2.5 sm:py-4 flex flex-col items-center justify-between gap-2 sm:gap-3">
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

            <div className="flex items-center gap-2 shrink-0">
              <LearningInfoButton
                onClick={() => {
                  tap2Audio.playButtonPop();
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

          <div className="w-full flex-1 min-h-0 flex flex-col items-center justify-center gap-2 sm:gap-3">
            <div className="flex flex-col items-center text-center gap-0.5 shrink-0">
              <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-sky-950 leading-tight">
                CẦU THANG – CẦU TRƯỢT
              </h1>
              <p className="font-display text-xs sm:text-sm font-extrabold text-sky-700">
                Cùng TOBI chinh phục đích đến!
              </p>
            </div>

            <div className="ctct-guide-video relative rounded-2xl sm:rounded-3xl border-[3px] border-sky-200 bg-sky-950 shadow-lg shadow-sky-200/60 overflow-hidden shrink-0">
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
                    aria-label="Video TOBI hướng dẫn chơi trò Cầu thang – Cầu trượt Tập hai"
                    className="w-full h-full object-contain block bg-sky-950"
                  />
                  {!guideVideoStarted && (
                    <button
                      type="button"
                      onClick={() => {
                        tap2Audio.unlock();
                        tap2Audio.playButtonPop();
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
                          ? 'Xem lại video hướng dẫn trò Cầu thang – Cầu trượt Tập hai'
                          : 'Phát video hướng dẫn trò Cầu thang – Cầu trượt Tập hai'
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
                <div className="w-full h-full bg-gradient-to-br from-[#0284C7] via-[#0EA5E9] to-[#14B8A6] flex flex-col items-center justify-center p-4 text-center text-white">
                  <div className="flex items-center justify-center gap-3 sm:gap-5">
                    <Tap2PawnBadge side="left" className="w-14 h-16 sm:w-16 sm:h-18 drop-shadow-md" />
                    <div className="w-20 h-20 sm:w-24 sm:h-24 drop-shadow-md">
                      <TobiVectorSvg mood="welcome" />
                    </div>
                    <Tap2PawnBadge side="right" className="w-14 h-16 sm:w-16 sm:h-18 drop-shadow-md" />
                  </div>
                  <p className="mt-2 font-display text-base sm:text-lg font-black leading-snug drop-shadow-xs">
                    Khu vực video TOBI hướng dẫn cách chơi
                  </p>
                  <p className="mt-0.5 text-xs sm:text-sm font-semibold text-white/95">
                    Khung video 16:9 đã sẵn sàng để cập nhật video hướng dẫn Cầu thang – Cầu trượt Tập hai
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                stopGuideVideo();
                tap2Audio.unlock();
                tap2Audio.playButtonPop();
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
            tap2Audio.playButtonPop();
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
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#F0F9FF] via-[#F4FCEB] to-[#FFFDF4] flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                tap2Audio.playButtonPop();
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

          <div className="w-full flex-1 flex flex-col items-center justify-center gap-4 sm:gap-6">
            <div className="flex flex-col items-center text-center gap-1">
              <TobiMascot mood="welcome" size="sm" />
              <h1 className="font-display text-2xl sm:text-3xl font-black text-slate-900">
                CẦU THANG – CẦU TRƯỢT
              </h1>
              <p className="font-display text-base sm:text-lg font-extrabold text-sky-800">
                Chọn mức độ chơi (Toán 1 – Tập hai)
              </p>
            </div>

            <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              {/* CƠ BẢN – BÉ LÀM QUEN */}
              <button
                type="button"
                onClick={() => {
                  tap2Audio.unlock();
                  tap2Audio.playButtonPop();
                  levelRef.current = 'basic';
                  setSelectedLevel('basic');
                  setSelectedMode(null);
                  setStage('choose_mode');
                }}
                className="group min-h-[154px] sm:min-h-[174px] p-5 rounded-3xl bg-sky-50 hover:bg-sky-100/90 active:scale-[0.98] border-2 border-sky-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-sky-200/80 text-sky-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Star className="w-6 h-6 fill-current" />
                </span>
                <span className="font-display text-lg sm:text-xl font-black text-sky-950">
                  CƠ BẢN – BÉ LÀM QUEN
                </span>
                <span className="text-xs sm:text-sm font-semibold text-sky-700">
                  So sánh hai số trong phạm vi 100 và chọn số bé hơn
                </span>
                {(progress?.basic.plays ?? 0) > 0 && (
                  <StarRewardStrip earned={progress?.basic.bestStars ?? 0} total={3} size="sm" />
                )}
              </button>

              {/* NÂNG CAO – BÉ CHINH PHỤC */}
              <button
                type="button"
                onClick={() => {
                  tap2Audio.unlock();
                  tap2Audio.playButtonPop();
                  levelRef.current = 'advanced';
                  setSelectedLevel('advanced');
                  setSelectedMode(null);
                  setStage('choose_mode');
                }}
                className="group min-h-[154px] sm:min-h-[174px] p-5 rounded-3xl bg-amber-50 hover:bg-amber-100/90 active:scale-[0.98] border-2 border-amber-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-amber-200/85 text-amber-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Trophy className="w-6 h-6 fill-amber-400 text-amber-700" />
                </span>
                <span className="font-display text-lg sm:text-xl font-black text-amber-950">
                  NÂNG CAO – BÉ CHINH PHỤC
                </span>
                <span className="text-xs sm:text-sm font-semibold text-amber-800">
                  Tính nhẩm cộng, trừ không nhớ phạm vi 100 và chọn phép tính bé hơn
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
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#F0F9FF] via-[#F4FCEB] to-[#FFFDF4] flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                tap2Audio.playButtonPop();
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
                  isAdvanced ? 'text-amber-700' : 'text-sky-700'
                }`}
              >
                {isAdvanced ? 'NÂNG CAO – BÉ CHINH PHỤC' : 'CƠ BẢN – BÉ LÀM QUEN'}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-black text-slate-900">
                Chọn hình thức chơi
              </h1>
              <div className="mt-1 flex items-center justify-center gap-3 text-xs font-extrabold">
                <span className="inline-flex items-center gap-1 text-orange-700">
                  <Tap2PawnBadge side="left" className="w-6 h-6" />
                  <span>Quân đỏ cam</span>
                </span>
                <span className="text-slate-400">cùng thi với</span>
                <span className="inline-flex items-center gap-1 text-sky-700">
                  <Tap2PawnBadge side="right" className="w-6 h-6" />
                  <span>Quân xanh dương</span>
                </span>
              </div>
            </div>

            <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              {/* CHƠI CÙNG TOBI */}
              <button
                type="button"
                onClick={() => {
                  tap2Audio.unlock();
                  tap2Audio.playButtonPop();
                  startFreshMatch(selectedLevel, 'vs_tobi');
                }}
                className="group min-h-[154px] sm:min-h-[174px] p-5 rounded-3xl bg-purple-50 hover:bg-purple-100/90 active:scale-[0.98] border-2 border-purple-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <div className="flex items-center -space-x-2">
                  <StudentAvatarSvg className="w-12 h-12" />
                  <TobiMascot size="xs" />
                </div>
                <span className="font-display text-lg sm:text-xl font-black text-purple-950">
                  CHƠI CÙNG TOBI
                </span>
                <span className="text-xs sm:text-sm font-semibold text-purple-700">
                  Bé (đỏ cam) thi cùng TOBI (xanh dương)
                </span>
              </button>

              {/* HAI ĐỘI CHƠI */}
              <button
                type="button"
                onClick={() => {
                  tap2Audio.unlock();
                  tap2Audio.playButtonPop();
                  startFreshMatch(selectedLevel, 'two_teams');
                }}
                className="group min-h-[154px] sm:min-h-[174px] p-5 rounded-3xl bg-pink-50 hover:bg-pink-100/90 active:scale-[0.98] border-2 border-pink-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <div className="flex items-center -space-x-2">
                  <ChickTeamSvg className="w-12 h-12" />
                  <BunnyTeamSvg className="w-12 h-12" />
                </div>
                <span className="font-display text-lg sm:text-xl font-black text-pink-950">
                  HAI ĐỘI CHƠI
                </span>
                <span className="text-xs sm:text-sm font-semibold text-pink-700">
                  Đội Gà Con (đỏ cam) &amp; Đội Thỏ Trắng (xanh dương)
                </span>
              </button>
            </div>

            {(activeLevelProgress?.plays ?? 0) > 0 && (
              <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-600">
                <span className="font-semibold">
                  Thành tích {isAdvanced ? 'Nâng cao' : 'Cơ bản'}:
                </span>
                <StarRewardStrip
                  earned={activeLevelProgress?.bestStars ?? 0}
                  total={3}
                  size="sm"
                />
                <span className="font-bold tabular-nums">
                  {activeLevelProgress?.plays ?? 0} lượt
                </span>
              </div>
            )}
          </div>

          <div className="h-1 shrink-0" aria-hidden="true" />
        </div>
      </div>
    );
  }

  // =========================================================================
  // CÁC HỘP THOẠI LỚP PHỦ (XÁC NHẬN / ĐỔI TÊN ĐỘI / CHIẾN THẮNG)
  // =========================================================================
  const overlayModals = (
    <>
      {pendingConfirm && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-label="Xác nhận rời ván chơi"
          className="fixed inset-0 z-[70] bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-3"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white border-2 border-amber-300 p-4 shadow-xl text-center space-y-3">
            <p className="font-display font-black text-base text-slate-900">
              {pendingConfirm.type === 'restart'
                ? 'Ván chơi đang diễn ra. Bé có muốn chơi lại từ đầu không?'
                : 'Ván chơi đang diễn ra. Bé có chắc muốn thoát ván này không?'}
            </p>
            <div className="flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={confirmPending}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-display font-extrabold text-sm whitespace-nowrap cursor-pointer"
              >
                Đồng ý
              </button>
              <button
                type="button"
                onClick={() => setPendingConfirm(null)}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-display font-bold text-sm whitespace-nowrap cursor-pointer"
              >
                Chơi tiếp
              </button>
            </div>
          </div>
        </div>
      )}

      {editingTeams && canEditTeams && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Đặt tên cho hai đội"
          className="fixed inset-0 z-[70] bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-3"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border-2 border-sky-300 p-4 shadow-xl space-y-3">
            <p className="font-display font-black text-base text-slate-900">
              Đặt tên cho hai đội chơi
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-bold text-orange-800">Đội 1 (Quân đỏ cam)</span>
                <input
                  type="text"
                  maxLength={24}
                  value={team1Name}
                  onChange={(e) => setTeam1Name(e.target.value)}
                  className="mt-1 w-full min-h-[40px] px-3 rounded-xl border border-orange-300 bg-orange-50/40 text-sm font-bold text-slate-900 focus:outline-2 focus:outline-orange-500"
                />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-sky-800">Đội 2 (Quân xanh dương)</span>
                <input
                  type="text"
                  maxLength={24}
                  value={team2Name}
                  onChange={(e) => setTeam2Name(e.target.value)}
                  className="mt-1 w-full min-h-[40px] px-3 rounded-xl border border-sky-300 bg-sky-50/40 text-sm font-bold text-slate-900 focus:outline-2 focus:outline-sky-500"
                />
              </label>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  tap2Audio.playButtonPop();
                  setEditingTeams(false);
                }}
                className="min-h-[40px] px-5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-extrabold text-sm cursor-pointer"
              >
                Xong
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Màn hình kết thúc đồng bộ cho 12 trò chơi */}
      <GameResultScreen
        open={phase === 'finished' && Boolean(winner)}
        gameId={game.id}
        gameTitle="CẦU THANG – CẦU TRƯỢT"
        level={selectedLevel}
        mode={selectedMode ?? 'vs_tobi'}
        outcome={winner === 'right' ? 'right' : 'left'}
        leftSide={{
          name: leftName,
          avatar:
            selectedMode === 'two_teams' ? (
              <ChickTeamSvg className="w-6 h-6" />
            ) : (
              <StudentAvatarSvg className="w-6 h-6" />
            ),
          countLabel: formatPositionText(leftIndex),
        }}
        rightSide={{
          name: rightName,
          avatar:
            selectedMode === 'two_teams' ? (
              <BunnyTeamSvg className="w-6 h-6" />
            ) : (
              <TobiMascot mood="welcome" size="xs" className="!w-6 !h-6" />
            ),
          countLabel: formatPositionText(rightIndex),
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
          tap2Audio.playButtonPop();
          if (selectedMode) startFreshMatch(selectedLevel, selectedMode);
        }}
        onViewAchievements={
          onViewAchievements
            ? () => {
                stopGuideVideo();
                clearAllAsync();
                tap2Audio.stopAll();
                tap2Audio.playButtonPop();
                onViewAchievements();
              }
            : undefined
        }
        onChangeLevel={() => {
          stopGuideVideo();
          clearAllAsync();
          resetSmartDiceTracker(smartDiceTrackerRef.current);
          tap2Audio.stopAll();
          tap2Audio.playButtonPop();
          setWinner(null);
          setPhase('waiting_roll');
          setStage('choose_level');
        }}
        onExploreOtherGames={handleBackToLibrary}
      />
    </>
  );

  // =========================================================================
  // KHỐI NHIỆM VỤ CỐ ĐỊNH BÊN CẠNH:
  // - Cơ bản: BÉ HÃY CHỌN SỐ BÉ HƠN!
  // - Nâng cao: BÉ HÃY CHỌN PHÉP TÍNH CÓ KẾT QUẢ BÉ HƠN!
  // =========================================================================
  const comparisonBox = (
    <div
      className={`relative w-full rounded-2xl border-2 p-2.5 [@media(max-height:560px)]:p-1.5 flex flex-col items-center justify-between gap-2 [@media(max-height:560px)]:gap-1 transition-colors ${
        phase === 'waiting_answer'
          ? 'bg-amber-50/95 border-amber-400 shadow-sm'
          : answeredCorrectly
            ? 'bg-emerald-50/95 border-emerald-400'
            : 'bg-white/95 border-sky-200'
      }`}
    >
      <div className="w-full text-center min-h-[26px] flex items-center justify-center gap-1">
        {answeredCorrectly ? (
          <span className="inline-flex items-center gap-1 font-display font-black text-base xl:text-lg text-emerald-700 animate-star-pop tabular-nums">
            <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
            <span>{comparisonEquation ?? 'Chính xác!'}</span>
          </span>
        ) : activeChallenge ? (
          <p className="font-display font-black text-xs xl:text-sm text-amber-950 uppercase tracking-wide leading-tight">
            {activeChallenge.level === 'advanced'
              ? 'BÉ HÃY CHỌN PHÉP TÍNH CÓ KẾT QUẢ BÉ HƠN!'
              : 'BÉ HÃY CHỌN SỐ BÉ HƠN!'}
          </p>
        ) : (
          <p className="font-display font-extrabold text-[11px] xl:text-xs text-sky-800">
            Lời nhắn từ TOBI
          </p>
        )}
      </div>

      {activeChallenge ? (
        activeChallenge.level === 'basic' ? (
          <div className="w-full grid grid-cols-2 gap-2">
            {([0, 1] as const).map((idx) => {
              const val = activeChallenge.pair[idx];
              const isSmaller = val === getSmallerNumber(activeChallenge.pair);
              const showCorrectHighlight = answeredCorrectly && isSmaller;
              const isShaking = shakingOptionIdx === idx;
              const isInteractive = phase === 'waiting_answer' && !answeredCorrectly;

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!isInteractive}
                  onClick={() => handleSelectOption(idx)}
                  aria-label={`Chọn số ${val}`}
                  className={`min-h-[68px] xl:min-h-[82px] [@media(max-height:560px)]:min-h-[44px] rounded-2xl border-2 font-display font-black text-4xl xl:text-5xl [@media(max-height:560px)]:text-2xl tabular-nums flex items-center justify-center transition-all ${
                    isShaking ? 'animate-soft-shake border-rose-400 bg-rose-50 text-rose-700' : ''
                  } ${
                    showCorrectHighlight
                      ? 'bg-emerald-500 border-emerald-600 text-white scale-[1.03] shadow-md'
                      : !isShaking
                        ? isInteractive
                          ? 'bg-white hover:bg-sky-50 active:scale-95 border-sky-300 text-sky-950 shadow-xs cursor-pointer'
                          : 'bg-slate-50 border-slate-200 text-slate-700 cursor-default'
                        : ''
                  }`}
                >
                  {val}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="w-full grid grid-cols-2 md:grid-cols-1 gap-2 [@media(max-height:560px)]:gap-1">
            {([0, 1] as const).map((idx) => {
              const exprItem = activeChallenge.expressions[idx];
              const smallerIdx = getSmallerExpressionIndex(activeChallenge.expressions);
              const showCorrectHighlight = answeredCorrectly && idx === smallerIdx;
              const isShaking = shakingOptionIdx === idx;
              const isInteractive = phase === 'waiting_answer' && !answeredCorrectly;

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!isInteractive}
                  onClick={() => handleSelectOption(idx)}
                  aria-label={`Chọn phép tính ${exprItem.display}`}
                  className={`min-h-[56px] xl:min-h-[70px] [@media(max-height:560px)]:min-h-[44px] px-2.5 rounded-2xl border-2 font-display font-black text-xl sm:text-2xl xl:text-[30px] [@media(max-height:560px)]:text-lg tabular-nums whitespace-nowrap flex items-center justify-center transition-all ${
                    isShaking ? 'animate-soft-shake border-rose-400 bg-rose-50 text-rose-700' : ''
                  } ${
                    showCorrectHighlight
                      ? 'bg-emerald-500 border-emerald-600 text-white scale-[1.02] shadow-md'
                      : !isShaking
                        ? isInteractive
                          ? 'bg-white hover:bg-amber-50 active:scale-95 border-amber-300 text-slate-900 shadow-xs cursor-pointer'
                          : 'bg-slate-50 border-slate-200 text-slate-700 cursor-default'
                        : ''
                  }`}
                >
                  {answeredCorrectly ? `${exprItem.display} = ${exprItem.result}` : exprItem.display}
                </button>
              );
            })}
          </div>
        )
      ) : (
        <div className="w-full min-h-[62px] xl:min-h-[76px] [@media(max-height:560px)]:min-h-[44px] rounded-xl bg-sky-50/75 border border-sky-100 px-2.5 py-2 flex items-center justify-center text-center">
          <p className="font-display font-extrabold text-xs xl:text-sm text-sky-950 leading-snug">
            {tobiMessage}
          </p>
        </div>
      )}

      <div className="w-full shrink-0 text-left">
        {activeChallenge ? (
          answeredCorrectly || phase === 'tobi_answering' ? (
            <p
              className={`text-center font-display font-extrabold text-[11px] xl:text-xs leading-tight ${
                tobiMood === 'correct' ? 'text-emerald-700' : 'text-slate-600'
              }`}
            >
              {tobiMessage}
            </p>
          ) : (
            <TobiHintInlineBar
              banner={learningFb.banner?.mood === 'retry' ? learningFb.banner : null}
              hintContext={activeHintContext}
              defaultPrompt={
                activeChallenge.level === 'advanced'
                  ? 'Bé tính nhẩm rồi chọn phép tính bé hơn nhé!'
                  : 'Bé hãy chọn số bé hơn nhé!'
              }
              isPaused={pauseCtrl.isPaused}
              onToggleHelper={setLearningHelperOpen}
              compact
              popoverPosition="top"
            />
          )
        ) : (
          <p className="text-center text-[11px] font-semibold text-slate-500">
            {phase === 'climbing'
              ? 'Leo lên đầu cầu thang!'
              : phase === 'sliding'
                ? 'Trượt xuống rồi cố lên nhé!'
                : isAdvanced
                  ? 'Tính nhẩm rồi chọn phép tính bé hơn!'
                  : 'Dừng ở ô nào, chọn số bé hơn!'}
          </p>
        )}
      </div>
    </div>
  );

  // =========================================================================
  // MÀN HÌNH 4A: ĐIỆN THOẠI & IPAD ĐẶT DỌC (Gợi ý xoay ngang + bố cục dọc không cuộn)
  // =========================================================================
  if (isPortrait) {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#EAF6FF] via-[#F5FCEB] to-[#FFFDF4] flex flex-col overflow-hidden nhat-trung-viewport">
        <div
          data-game-paused={pauseCtrl.isPaused ? 'true' : 'false'}
          inert={pauseCtrl.isPaused || undefined}
          className="relative flex-1 min-h-0 flex flex-col gap-1.5 p-2 overflow-hidden"
        >
          <div className="flex items-center justify-between gap-1.5 bg-white/95 border border-sky-200 rounded-2xl px-2 py-1 shadow-2xs shrink-0">
            <button
              type="button"
              onClick={() => requestActionWithConfirm({ type: 'back_library' })}
              className="min-h-[44px] px-2.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 font-display font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="w-4 h-4 text-sky-600" />
              <span>Quay lại</span>
            </button>
            <div className="text-center min-w-0 flex-1">
              <p className="font-display font-black text-xs text-slate-900 truncate">
                CẦU THANG – CẦU TRƯỢT
              </p>
              <p className="text-[11px] font-extrabold text-emerald-700 truncate">
                {activeTurnLabel}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => requestActionWithConfirm({ type: 'restart' })}
                aria-label="Chơi lại"
                className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 inline-flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleSoundToggle}
                aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                className="w-11 h-11 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 inline-flex items-center justify-center cursor-pointer"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              {phase !== 'finished' && (
                <PauseGameButton
                  onClick={() => {
                    tap2Audio.playButtonPop();
                    pauseCtrl.pauseGame();
                  }}
                />
              )}
            </div>
          </div>

          {isPhonePortrait && (
            <ClassroomPortraitBanner message="Xoay ngang màn hình để xem bàn chơi thật to và rõ nhé!" />
          )}

          <div className="grid grid-cols-2 gap-1.5 shrink-0">
            <div
              className={`rounded-2xl border-2 px-2 py-1 flex items-center gap-2 transition-all ${getPlayerCardFrameClasses(
                'left',
                turn === 'left',
                phase === 'finished'
              )}`}
            >
              <Tap2PawnBadge side="left" className="w-7 h-7 shrink-0" />
              <div className="min-w-0">
                <p className="font-display font-black text-xs text-orange-950 truncate">
                  {leftName}
                </p>
                <p className="text-[11px] font-bold text-orange-700 tabular-nums">
                  {formatPositionText(leftIndex)}
                </p>
              </div>
            </div>
            <div
              className={`rounded-2xl border-2 px-2 py-1 flex items-center gap-2 transition-all ${getPlayerCardFrameClasses(
                'right',
                turn === 'right',
                phase === 'finished'
              )}`}
            >
              <Tap2PawnBadge side="right" className="w-7 h-7 shrink-0" />
              <div className="min-w-0">
                <p className="font-display font-black text-xs text-sky-950 truncate">{rightName}</p>
                <p className="text-[11px] font-bold text-sky-700 tabular-nums">
                  {formatPositionText(rightIndex)}
                </p>
              </div>
            </div>
          </div>

          <div className="flex-1 min-h-0 w-full bg-white rounded-2xl border border-sky-200 p-1 shadow-xs flex items-center justify-center overflow-hidden">
            <CauThangTap2Board
              level={selectedLevel}
              leftIndex={leftIndex}
              rightIndex={rightIndex}
              activeTurn={turn}
              highlightedCellIndex={highlightedCellIndex}
              activeSpecialLinkId={activeSpecialLinkId}
              motionOverride={motionOverride}
              sparkleCellIndex={sparkleCellIndex}
              leftLabel={leftName}
              rightLabel={rightName}
            />
          </div>

          <div className="shrink-0">{comparisonBox}</div>

          <div className="flex items-center justify-between gap-2.5 bg-white border-2 border-sky-300 rounded-2xl px-3 py-1.5 sm:py-2 shadow-sm shrink-0">
            <WhitePipDice3D
              value={dieFace}
              motion={diceMotion}
              justLanded={dieJustLanded}
              className="w-12 h-12 sm:w-14 sm:h-14"
            />
            <button
              type="button"
              disabled={!canHumanRoll}
              onClick={handleHumanRoll}
              className={`flex-1 min-h-[46px] sm:min-h-[50px] px-4 rounded-2xl font-display font-black text-base inline-flex items-center justify-center gap-2 shadow-md transition-transform ${
                canHumanRoll
                  ? 'bg-gradient-to-b from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 active:scale-95 text-white cursor-pointer'
                  : 'bg-slate-200 text-slate-500 cursor-not-allowed shadow-none'
              }`}
            >
              <Dices className="w-5 h-5 shrink-0" />
              <span>{rollBtnText}</span>
            </button>
          </div>

          {overlayModals}
        </div>

        <AudioUnlockPrompt soundEnabled={soundEnabled} />

        <PauseGameModal
          isOpen={pauseCtrl.isPaused}
          onResume={() => {
            tap2Audio.playButtonPop();
            pauseCtrl.resumeGame();
          }}
          onConfirmRestart={() => {
            tap2Audio.playButtonPop();
            if (selectedMode) startFreshMatch(selectedLevel, selectedMode);
          }}
          onConfirmExit={handleBackToLibrary}
        />
      </div>
    );
  }

  // =========================================================================
  // MÀN HÌNH 4B: TỰ ĐỘNG TOÀN MÀN HÌNH (100dvh, KHÔNG CUỘN, BÀN CHƠI RỘNG TỐI ĐA ~70-75%)
  // =========================================================================
  return (
    <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-br from-[#E6F4FE] via-[#F2FBE8] to-[#FFFBEB] flex items-center justify-center overflow-hidden nhat-trung-viewport">
      <div
        data-game-paused={pauseCtrl.isPaused ? 'true' : 'false'}
        inert={pauseCtrl.isPaused || undefined}
        className="tobi-stage-full relative flex flex-col p-1 lg:p-1.5 gap-1"
      >
        {/* THANH ĐIỀU KHIỂN TRÊN CÙNG SIÊU GỌN */}
        <header className="w-full h-[40px] lg:h-[44px] shrink-0 bg-white/95 border-2 border-sky-200/90 rounded-2xl px-2 lg:px-3 flex items-center justify-between gap-2 shadow-xs">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => requestActionWithConfirm({ type: 'back_library' })}
              aria-label="Quay lại kho trò chơi"
              className="min-h-[30px] px-2.5 py-0.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 font-display font-extrabold text-xs lg:text-sm inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Quay lại</span>
            </button>

            <h1 className="font-display font-black text-sm lg:text-base xl:text-lg text-slate-900 truncate">
              CẦU THANG – CẦU TRƯỢT
            </h1>

            <span
              className={`hidden md:inline-flex items-center px-2.5 py-0.5 rounded-lg font-display font-extrabold text-[11px] lg:text-xs whitespace-nowrap shrink-0 ${
                isAdvanced
                  ? 'bg-amber-100 text-amber-900'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {isAdvanced ? 'NÂNG CAO – BÉ CHINH PHỤC' : 'CƠ BẢN – BÉ LÀM QUEN'}
            </span>
          </div>

          <StageTurnBanner
            side={turn}
            mode={selectedMode ?? 'vs_tobi'}
            leftName={leftName}
            rightName={rightName}
            finished={phase === 'finished'}
          />

          <div className="flex items-center gap-1.5 shrink-0">
            {canEditTeams && (
              <button
                type="button"
                onClick={() => {
                  tap2Audio.playButtonPop();
                  setEditingTeams(true);
                }}
                className="min-h-[30px] px-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 font-display font-bold text-xs inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Edit3 className="w-3.5 h-3.5 text-sky-600" />
                <span className="hidden lg:inline">Tên đội</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => requestActionWithConfirm({ type: 'restart' })}
              className="min-h-[30px] px-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 font-display font-extrabold text-xs inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-700" />
              <span className="hidden sm:inline">Chơi lại</span>
            </button>
            <button
              type="button"
              onClick={() => requestActionWithConfirm({ type: 'back_guide' })}
              className="min-h-[30px] px-2.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-slate-800 font-display font-extrabold text-xs inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            >
              <PlayCircle className="w-3.5 h-3.5 text-sky-600" />
              <span className="hidden sm:inline">Hướng dẫn</span>
            </button>
            <GameVolumeControl
              soundEnabled={soundEnabled}
              onToggleSound={handleSoundToggle}
              tone="sky"
              size="sm"
            />
            {phase !== 'finished' && (
              <PauseGameButton
                showLabel
                className="!h-8"
                onClick={() => {
                  tap2Audio.playButtonPop();
                  pauseCtrl.pauseGame();
                }}
              />
            )}
          </div>
        </header>

        {/* THÂN SÂN CHƠI 3 CỘT: ƯU TIÊN TỐI ĐA DIỆN TÍCH CHO BÀN CHƠI */}
        <div className="flex-1 min-h-0 grid grid-cols-[minmax(142px,14.5%)_minmax(0,1fr)_minmax(196px,19.5%)] gap-1 lg:gap-1.5">
          {/* BÊN TRÁI: Người chơi 1 (Đỏ cam) + Xúc xắc trắng + Nút GIEO XÚC XẮC */}
          <aside className="min-h-0 flex flex-col justify-between gap-1.5 [@media(max-height:560px)]:gap-1">
            <div
              className={`rounded-2xl border-2 p-2 [@media(max-height:560px)]:p-1.5 shadow-xs transition-all ${getPlayerCardFrameClasses(
                'left',
                turn === 'left',
                phase === 'finished'
              )}`}
            >
              <div className="flex items-center gap-1.5">
                {selectedMode === 'vs_tobi' ? (
                  <StudentAvatarSvg className="w-8 h-8 lg:w-10 lg:h-10 [@media(max-height:560px)]:w-7 [@media(max-height:560px)]:h-7 shrink-0" />
                ) : (
                  <ChickTeamSvg className="w-8 h-8 lg:w-10 lg:h-10 [@media(max-height:560px)]:w-7 [@media(max-height:560px)]:h-7 shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <Tap2PawnBadge side="left" className="w-4 h-4 lg:w-5 lg:h-5 shrink-0" />
                    <p className="font-display font-black text-xs lg:text-sm xl:text-base text-orange-950 truncate">
                      {leftName}
                    </p>
                  </div>
                  <p className="text-[11px] lg:text-xs font-bold text-orange-700 tabular-nums">
                    {formatPositionText(leftIndex)}
                  </p>
                </div>
              </div>
              <div className="mt-1.5 h-2 w-full rounded-full bg-orange-100 overflow-hidden">
                <div
                  className="h-full bg-orange-500 rounded-full transition-all duration-300"
                  style={{ width: `${Math.round((leftIndex / FINISH_INDEX) * 100)}%` }}
                />
              </div>
              <div className="mt-1.5 [@media(max-height:560px)]:hidden">
                <PlayerTurnBadge
                  side="left"
                  isActive={turn === 'left'}
                  finished={phase === 'finished'}
                  mode={selectedMode ?? 'vs_tobi'}
                />
              </div>
            </div>

            <div className="flex-1 min-h-0 rounded-2xl border-2 border-sky-300 bg-gradient-to-b from-white to-sky-50/90 p-2 [@media(max-height:560px)]:p-1.5 flex flex-col items-center justify-center gap-2 [@media(max-height:560px)]:gap-1 shadow-sm">
              <WhitePipDice3D
                value={dieFace}
                motion={diceMotion}
                justLanded={dieJustLanded}
                className="w-20 h-20 lg:w-24 lg:h-24 xl:w-28 xl:h-28 [@media(max-height:560px)]:w-12 [@media(max-height:560px)]:h-12"
              />

              <button
                type="button"
                disabled={!canHumanRoll}
                onClick={handleHumanRoll}
                className={`w-full min-h-[46px] lg:min-h-[54px] [@media(max-height:560px)]:min-h-[44px] px-2 py-2 [@media(max-height:560px)]:py-1 rounded-2xl font-display font-black text-xs lg:text-sm xl:text-base tracking-wide inline-flex items-center justify-center gap-1.5 shadow-md transition-all duration-150 ${
                  canHumanRoll
                    ? 'bg-gradient-to-b from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 active:scale-95 text-white cursor-pointer shadow-orange-500/25'
                    : 'bg-slate-200 text-slate-500 cursor-not-allowed shadow-none'
                }`}
              >
                <Dices className="w-4 h-4 lg:w-5 lg:h-5 shrink-0" />
                <span className="truncate">{rollBtnText}</span>
              </button>

              <p className="text-xs lg:text-sm font-extrabold text-center text-sky-900 leading-tight">
                {phase === 'rolling'
                  ? 'Xúc xắc đang xoay chậm...'
                  : phase === 'holding_result' && rolledDots !== null
                    ? `Gieo được ${rolledDots} chấm! Cùng đếm nhé!`
                    : phase === 'moving' && stepProgress
                      ? `Đang đi bước ${stepProgress.current}/${stepProgress.total}`
                      : phase === 'waiting_answer'
                        ? isAdvanced
                          ? 'Chọn phép tính bé hơn bên phải!'
                          : 'Chọn số bé hơn bên phải!'
                        : selectedMode === 'vs_tobi' && turn === 'right'
                          ? 'TOBI chuẩn bị gieo xúc xắc...'
                          : 'Nhấn để gieo xúc xắc!'}
              </p>
            </div>
          </aside>

          {/* CHÍNH GIỮA: BÀN CHƠI SVG 30 Ô RỘNG TỐI ĐA */}
          <main className="min-h-0 min-w-0 flex items-center justify-center bg-white/92 border-2 border-sky-200 rounded-2xl p-0.5 lg:p-1 shadow-sm overflow-hidden">
            {isBoardValid ? (
              <CauThangTap2Board
                level={selectedLevel}
                leftIndex={leftIndex}
                rightIndex={rightIndex}
                activeTurn={turn}
                highlightedCellIndex={highlightedCellIndex}
                activeSpecialLinkId={activeSpecialLinkId}
                motionOverride={motionOverride}
                sparkleCellIndex={sparkleCellIndex}
                leftLabel={leftName}
                rightLabel={rightName}
              />
            ) : (
              <p className="text-sm font-bold text-rose-700">Dữ liệu bàn chơi không hợp lệ.</p>
            )}
          </main>

          {/* BÊN PHẢI: Người chơi 2 (Xanh dương) + TOBI + Khung câu hỏi cố định */}
          <aside className="min-h-0 flex flex-col justify-between gap-1.5 [@media(max-height:560px)]:gap-1">
            <div
              className={`rounded-2xl border-2 p-2 [@media(max-height:560px)]:p-1.5 shadow-xs transition-all ${getPlayerCardFrameClasses(
                'right',
                turn === 'right',
                phase === 'finished'
              )}`}
            >
              <div className="flex items-center gap-1.5">
                {selectedMode === 'vs_tobi' ? (
                  <TobiMascot mood={tobiMood} size="xs" />
                ) : (
                  <BunnyTeamSvg className="w-8 h-8 lg:w-10 lg:h-10 [@media(max-height:560px)]:w-7 [@media(max-height:560px)]:h-7 shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <Tap2PawnBadge side="right" className="w-4 h-4 lg:w-5 lg:h-5 shrink-0" />
                    <p className="font-display font-black text-xs lg:text-sm xl:text-base text-sky-950 truncate">
                      {rightName}
                    </p>
                  </div>
                  <p className="text-[11px] lg:text-xs font-bold text-sky-700 tabular-nums">
                    {formatPositionText(rightIndex)}
                  </p>
                </div>
              </div>
              <div className="mt-1.5 h-2 w-full rounded-full bg-sky-100 overflow-hidden">
                <div
                  className="h-full bg-sky-500 rounded-full transition-all duration-300"
                  style={{ width: `${Math.round((rightIndex / FINISH_INDEX) * 100)}%` }}
                />
              </div>
              <div className="mt-1.5 [@media(max-height:560px)]:hidden">
                <PlayerTurnBadge
                  side="right"
                  isActive={turn === 'right'}
                  finished={phase === 'finished'}
                  mode={selectedMode ?? 'vs_tobi'}
                />
              </div>
            </div>

            <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-1.5">
              {selectedMode === 'two_teams' && (
                <div className="flex items-center justify-center shrink-0 [@media(max-height:560px)]:hidden">
                  <TobiMascot mood={tobiMood} size="xs" />
                </div>
              )}
              {comparisonBox}
            </div>
          </aside>
        </div>

        {overlayModals}
      </div>

      <AudioUnlockPrompt soundEnabled={soundEnabled} />

      <PauseGameModal
        isOpen={pauseCtrl.isPaused}
        onResume={() => {
          tap2Audio.playButtonPop();
          pauseCtrl.resumeGame();
        }}
        onConfirmRestart={() => {
          tap2Audio.playButtonPop();
          if (selectedMode) startFreshMatch(selectedLevel, selectedMode);
        }}
        onConfirmExit={handleBackToLibrary}
      />
    </div>
  );
}
