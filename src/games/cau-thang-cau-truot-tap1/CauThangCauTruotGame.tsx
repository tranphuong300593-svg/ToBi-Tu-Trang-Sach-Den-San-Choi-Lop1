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
} from '../../types/game';
import {
  AudioUnlockPrompt,
  CLASSROOM_SIDE_THEME,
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
import { TobiMascot } from '../../components/TobiMascot';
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
  resetSmartDiceTracker,
  type SmartDiceTracker,
} from '../../utils/smartDice';
import { useGameBgm } from '../../utils/bgmEngine';
import { useGuideVideoMusic } from '../../utils/guideVideoMusic';
import { usePausableGameController } from '../../utils/gamePauseController';
import { useViewportLayout } from '../../utils/useViewportLayout';
import {
  ADVANCED_BOARD_CELL_BY_INDEX,
  BOARD_CELL_BY_INDEX,
  FINISH_INDEX,
  getLargerExpressionIndex,
  getLargerNumber,
  getPieceAnchor,
  rollFairDie,
  rollSmartRaceDie,
  sampleLadderPoint,
  sampleSlidePoint,
  SPECIAL_LINK_FROM_INDEX,
  START_INDEX,
  validateAdvancedBoardIntegrity,
  validateBoardIntegrity,
} from './boardData';
import {
  CauThangBoard,
  GreenDice3D,
  PlayerPawnBadge,
  type PieceMotionOverride,
} from './BoardVisuals';
import { cauThangAudio } from './cauThangAudio';
import type {
  CtctMode,
  CtctPhase,
  MathExpressionItem,
  PlayerSide,
  SpecialLink,
} from './types';

type ActiveChallenge =
  | { level: 'basic'; pair: readonly [number, number] }
  | { level: 'advanced'; expressions: readonly [MathExpressionItem, MathExpressionItem] };

interface CauThangCauTruotGameProps {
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

const CORRECT_PRAISES = ['Chính xác!', 'Giỏi quá!', 'Tuyệt vời!'] as const;

const TOBI_PREPARE_MS = 1000;
const ROLL_FACE_CHANGE_MS = [0, 250, 520, 800, 1100, 1420, 1760, 2120, 2500, 2900] as const;
const ROLL_DECELERATE_AT_MS = 3000;
const ROLL_DECEL_FACE_1_MS = 3360;
const ROLL_DECEL_FACE_2_MS = 3700;
const ROLL_STOP_AT_MS = 4000;
const RESULT_HOLD_MS = 3000;


/**
 * TRÒ CHƠI SỐ 02 – CẦU THANG – CẦU TRƯỢT (MỨC CƠ BẢN – TOÁN 1 TẬP MỘT)
 * - Bàn chơi SVG 6 hàng × 5 cột giống chính xác 100% SGK Kết nối tri thức với cuộc sống.
 * - Quy trình 4 màn hình chuẩn: Video hướng dẫn -> Chọn mức độ -> Chọn hình thức chơi -> Tự động toàn màn hình 16:9.
 * - 2 hình thức: Chơi cùng TOBI (Bé – xanh dương vs TOBI – cam) & Hai đội chơi (Đội Gà Con vs Đội Thỏ Trắng).
 * - Khi dừng ở ô số: học sinh chọn số lớn hơn; chỉ kích hoạt cầu thang / cầu trượt sau khi hoàn thành so sánh.
 */
export function CauThangCauTruotGame({
  game,
  progress,
  soundEnabled,
  onToggleSound,
  onBackLibrary,
  onViewAchievements,
  onRecordCompletion,
}: CauThangCauTruotGameProps) {
  const [stage, setStage] = useState<ScreenStage>('guide');
  const [selectedLevel, setSelectedLevel] = useState<DifficultyLevel>('basic');
  const [selectedMode, setSelectedMode] = useState<CtctMode | null>(null);

  const { isPortrait, isPhonePortrait } = useViewportLayout();
  const guideVideoRef = useRef<HTMLVideoElement | null>(null);
  const guideVideoAsset = useMemo(() => getMediaAsset(game.guideVideoKey), [game.guideVideoKey]);

  // Kiểm chứng toán học cấu trúc bàn chơi SGK (Cơ bản & Nâng cao)
  const isBoardValid = useMemo(
    () => (selectedLevel === 'advanced' ? validateAdvancedBoardIntegrity() : validateBoardIntegrity()),
    [selectedLevel]
  );

  // Tên 2 đội (giáo viên có thể đổi trước lượt gieo đầu tiên)
  const [team1Name, setTeam1Name] = useState<string>('Đội Gà Con');
  const [team2Name, setTeam2Name] = useState<string>('Đội Thỏ Trắng');
  const [editingTeams, setEditingTeams] = useState<boolean>(false);

  // Trạng thái trận đấu
  const [phase, setPhase] = useState<CtctPhase>('waiting_roll');
  const [turn, setTurn] = useState<PlayerSide>('blue');
  const [blueIndex, setBlueIndex] = useState<number>(START_INDEX);
  const [orangeIndex, setOrangeIndex] = useState<number>(START_INDEX);
  const [diceValue, setDiceValue] = useState<number>(1);
  const [diceLanded, setDiceLanded] = useState<boolean>(false);
  const [diceMotion, setDiceMotion] = useState<'idle' | 'rolling_slow' | 'decelerating_slow' | 'holding'>('idle');
  const [winner, setWinner] = useState<PlayerSide | null>(null);
  const [earnedStars, setEarnedStars] = useState<number>(1);
  const [matchReward, setMatchReward] = useState<MatchCompletionReward | null>(null);

  useGameBgm(game.id, stage, phase === 'finished' || Boolean(winner));
  useGuideVideoMusic(game.guideVideoKey, guideVideoRef, stage === 'guide', soundEnabled);

  // Trạng thái câu hỏi so sánh (Cơ bản: 2 số; Nâng cao: 2 phép tính) & hiệu ứng hoạt ảnh
  const [activeChallenge, setActiveChallenge] = useState<ActiveChallenge | null>(null);
  const [answeredCorrectly, setAnsweredCorrectly] = useState<boolean>(false);
  const [comparisonEquation, setComparisonEquation] = useState<string | null>(null);
  const [shakingOptionIdx, setShakingOptionIdx] = useState<number | null>(null);
  const [highlightedCellIndex, setHighlightedCellIndex] = useState<number | null>(null);
  const [sparkleCellIndex, setSparkleCellIndex] = useState<number | null>(null);
  const [activeSpecialLinkId, setActiveSpecialLinkId] = useState<SpecialLink['id'] | null>(null);
  const [motionOverride, setMotionOverride] = useState<PieceMotionOverride | null>(null);
  const [tobiMood, setTobiMood] = useState<FeedbackMood>('welcome');
  const [tobiMessage, setTobiMessage] = useState<string>('Gieo xúc xắc để bắt đầu nào!');
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmAction | null>(null);
  const [learningInfoOpen, setLearningInfoOpen] = useState<boolean>(false);

  // Bộ điều khiển tạm dừng thực sự (đóng băng cả timeout, interval & animationLoop RAF)
  const pauseCtrl = usePausableGameController();
  const {
    animateLoop: scheduleAnimateLoop,
    clearAllTimers,
    clearTimeoutTask,
    resetAndClearAll,
    scheduleTimeout,
  } = pauseCtrl;

  // Ref chống stale closure trong chuỗi hoạt ảnh async & dọn sạch timer khi thoát / chơi lại
  const sessionTokenRef = useRef<number>(0);
  const recordedWinRef = useRef<boolean>(false);
  const matchIdRef = useRef<string>(createMatchId(game.id, 'basic'));
  const taskCounterRef = useRef<number>(0);
  const currentTaskKeyRef = useRef<string>('');
  const finalActiveElapsedMsRef = useRef<number>(0);
  const smartDiceTrackerRef = useRef<SmartDiceTracker>(createSmartDiceTracker());
  const learningFb = useLearningFeedbackController();
  const {
    clearBanner: clearLearningBanner,
    clearSideTask: clearLearningSideTask,
    getStatsSnapshot: getLearningStatsSnapshot,
    recordCorrectAttempt: recordLearningCorrect,
    recordWrongAttempt: recordLearningWrong,
    resetMatch: resetLearningMatch,
    setHelperOpen: setLearningHelperOpen,
  } = learningFb;

  const stopGuideVideo = useCallback(() => {
    const vid = guideVideoRef.current;
    if (vid) {
      vid.pause();
      vid.currentTime = 0;
    }
  }, []);

  const clearAllAsync = useCallback(() => {
    sessionTokenRef.current += 1;
    clearAllTimers();
  }, [clearAllTimers]);

  const scheduleTrackedTimeout = useCallback(
    (fn: () => void, ms: number) => {
      const token = sessionTokenRef.current;
      return scheduleTimeout(() => {
        if (sessionTokenRef.current !== token) return;
        fn();
      }, ms);
    },
    [scheduleTimeout]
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

  // Đồng bộ bật/tắt âm thanh với engine Web Audio
  useEffect(() => {
    cauThangAudio.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // Khóa cuộn nền của trang website trong giao diện toàn màn hình
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Dọn dẹp toàn bộ tác vụ, video và âm thanh khi rời trò chơi
  useEffect(() => {
    const tracker = smartDiceTrackerRef.current;
    return () => {
      stopGuideVideo();
      sessionTokenRef.current += 1;
      resetAndClearAll();
      resetSmartDiceTracker(tracker);
      cauThangAudio.stopAll();
    };
  }, [resetAndClearAll, stopGuideVideo]);

  const blueName = selectedMode === 'vs_tobi' ? 'Bé' : team1Name.trim() || 'Đội Gà Con';
  const orangeName = selectedMode === 'vs_tobi' ? 'TOBI' : team2Name.trim() || 'Đội Thỏ Trắng';
  const isAdvanced = selectedLevel === 'advanced';

  const isMatchInProgress =
    stage === 'playing' &&
    phase !== 'finished' &&
    (blueIndex > START_INDEX || orangeIndex > START_INDEX || phase !== 'waiting_roll');

  // Khởi tạo ván mới sạch hoàn toàn theo mức độ & hình thức đã chọn
  const startFreshMatch = useCallback(
    (level: DifficultyLevel, mode: CtctMode) => {
      sessionTokenRef.current += 1;
      resetAndClearAll();
      resetSmartDiceTracker(smartDiceTrackerRef.current);
      cauThangAudio.stopAll();
      cauThangAudio.unlock();
      recordedWinRef.current = false;
      matchIdRef.current = createMatchId(game.id, level);
      taskCounterRef.current = 0;
      currentTaskKeyRef.current = '';
      finalActiveElapsedMsRef.current = 0;
      resetLearningMatch();

      setSelectedLevel(level);
      setSelectedMode(mode);
      setPhase('waiting_roll');
      setTurn('blue');
      setBlueIndex(START_INDEX);
      setOrangeIndex(START_INDEX);
      setDiceValue(1);
      setDiceLanded(false);
      setDiceMotion('idle');
      setWinner(null);
      setEarnedStars(1);
      setMatchReward(null);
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
    [game.id, resetAndClearAll, resetLearningMatch, team1Name]
  );

  // Chuyển lượt sau khi kết thúc đầy đủ bước đi + so sánh (+ leo thang / trượt nếu có)
  const finishTurnAndSwitch = useCallback(
    (currentSide: PlayerSide, modeSnapshot: CtctMode) => {
      const nextSide: PlayerSide = currentSide === 'blue' ? 'orange' : 'blue';
      clearLearningSideTask(nextSide === 'blue' ? 'left' : 'right');
      setPhase('switching_turn');
      setDiceMotion('idle');
      setActiveChallenge(null);
      setAnsweredCorrectly(false);
      setComparisonEquation(null);
      setShakingOptionIdx(null);
      setHighlightedCellIndex(null);
      setSparkleCellIndex(null);
      setActiveSpecialLinkId(null);
      setMotionOverride(null);

      scheduleTrackedTimeout(() => {
        setTurn(nextSide);
        setPhase('waiting_roll');
        setTobiMood('welcome');
        if (modeSnapshot === 'vs_tobi') {
          setTobiMessage(
            nextSide === 'blue' ? 'Đến lượt bé rồi! Hãy gieo xúc xắc nhé!' : 'Đến lượt TOBI nhé!'
          );
        } else {
          const nextLabel =
            nextSide === 'blue'
              ? team1Name.trim() || 'Đội Gà Con'
              : team2Name.trim() || 'Đội Thỏ Trắng';
          setTobiMessage(`Đến lượt ${nextLabel}!`);
        }
      }, 360);
    },
    [clearLearningSideTask, scheduleTrackedTimeout, team1Name, team2Name]
  );

  // Kết thúc chiến thắng khi về đến ô ĐÍCH (ô 29)
  const triggerVictory = useCallback(
    (
      winSide: PlayerSide,
      levelSnapshot: DifficultyLevel,
      modeSnapshot: CtctMode
    ) => {
      finalActiveElapsedMsRef.current = pauseCtrl.getActiveElapsedMs();
      setPhase('finished');
      setWinner(winSide);
      setActiveChallenge(null);
      setAnsweredCorrectly(false);
      setMotionOverride(null);
      setHighlightedCellIndex(FINISH_INDEX);
      cauThangAudio.playVictoryFanfare();

      if (modeSnapshot === 'vs_tobi') {
        const snap = getLearningStatsSnapshot();
        const stars = calculateStudentFirstTryStars({
          evaluatedTasks: snap.evaluatedTasks,
          firstTryCorrectTasks: snap.firstTryCorrectTasks,
        });
        setEarnedStars(stars);
        if (!recordedWinRef.current) {
          recordedWinRef.current = true;
          const reward = onRecordCompletion(game.id, levelSnapshot, stars, {
            matchId: matchIdRef.current,
            didWin: winSide === 'blue',
          });
          setMatchReward(reward ?? null);
        }
        if (winSide === 'blue') {
          setTobiMood('complete');
          setTobiMessage('Tuyệt vời! Bé đã về đích và chiến thắng!');
        } else {
          setTobiMood('encourage');
          setTobiMessage('Bạn đã rất cố gắng! Cùng Tô bi thử lại nhé!');
        }
      } else {
        // Thi đấu hai đội: tuyệt đối không ghi nhận vào thành tích cá nhân
        setTobiMood('complete');
        const label =
          winSide === 'blue'
            ? team1Name.trim() || 'Đội Gà Con'
            : team2Name.trim() || 'Đội Thỏ Trắng';
        setTobiMessage(`Chúc mừng ${label} đã về đích trước!`);
      }
    },
    [game.id, getLearningStatsSnapshot, onRecordCompletion, pauseCtrl, team1Name, team2Name]
  );

  // Thực hiện hiệu ứng leo cầu thang (theo từng bậc) hoặc trượt cầu trượt (theo đường cong mượt)
  const executeSpecialTransition = useCallback(
    (
      side: PlayerSide,
      link: SpecialLink,
      otherSideIndex: number,
      modeSnapshot: CtctMode
    ) => {
      setActiveSpecialLinkId(link.id);
      setSparkleCellIndex(null);

      if (link.type === 'ladder') {
        setPhase('climbing');
        setTobiMood('correct');
        setTobiMessage('Tuyệt quá! Leo cầu thang nào!');
        cauThangAudio.playClimbLadder();

        const ladderId = link.id as 'ladder-1' | 'ladder-2';
        const finalAnchor = getPieceAnchor(link.toIndex, side, link.toIndex === otherSideIndex);

        // Di chuyển bám sát từng bậc thang (nhịp nảy nhẹ theo 7 bậc)
        animateLoop(
          1050,
          (t) => {
            const pt = sampleLadderPoint(ladderId, t);
            const rungBounce = Math.abs(Math.sin(t * Math.PI * 7)) * 4.5;
            const sway = Math.sin(t * Math.PI * 7) * 5;
            setMotionOverride({
              side,
              x: pt.x,
              y: pt.y - rungBounce,
              scale: 1.08,
              tiltDeg: sway,
            });
          },
          () => {
            // Đưa nhẹ quân cờ vào đúng vị trí nghỉ tại ô đầu cầu thang
            const endPt = sampleLadderPoint(ladderId, 1);
            animateLoop(
              220,
              (u) => {
                setMotionOverride({
                  side,
                  x: endPt.x + (finalAnchor.x - endPt.x) * u,
                  y: endPt.y + (finalAnchor.y - endPt.y) * u,
                  scale: 1 + (1 - u) * 0.08,
                  tiltDeg: 0,
                });
              },
              () => {
                if (side === 'blue') setBlueIndex(link.toIndex);
                else setOrangeIndex(link.toIndex);
                setHighlightedCellIndex(link.toIndex);
                setMotionOverride(null);
                // Kết thúc lượt ngay sau khi leo xong, không hỏi thêm câu hỏi tại ô mới
                scheduleTrackedTimeout(() => {
                  finishTurnAndSwitch(side, modeSnapshot);
                }, 460);
              }
            );
          }
        );
      } else {
        setPhase('sliding');
        setTobiMood('encourage');
        setTobiMessage('Không sao, cố lên nhé!');
        cauThangAudio.playSlideDown();

        const slideId = link.id as 'slide-1' | 'slide-2';
        const finalAnchor = getPieceAnchor(link.toIndex, side, link.toIndex === otherSideIndex);
        const slideTilt = slideId === 'slide-1' ? -18 : 18;

        // Trượt mượt theo đúng đường cong Bezier của cầu trượt
        animateLoop(
          920,
          (t) => {
            // Ease-in nhẹ tạo cảm giác trượt thật sinh động
            const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            const pt = sampleSlidePoint(slideId, eased);
            setMotionOverride({
              side,
              x: pt.x,
              y: pt.y - 4,
              scale: 1.06,
              tiltDeg: slideTilt * Math.sin(t * Math.PI),
            });
          },
          () => {
            const endPt = sampleSlidePoint(slideId, 1);
            animateLoop(
              220,
              (u) => {
                setMotionOverride({
                  side,
                  x: endPt.x + (finalAnchor.x - endPt.x) * u,
                  y: endPt.y + (finalAnchor.y - endPt.y) * u,
                  scale: 1 + (1 - u) * 0.06,
                  tiltDeg: 0,
                });
              },
              () => {
                if (side === 'blue') setBlueIndex(link.toIndex);
                else setOrangeIndex(link.toIndex);
                setHighlightedCellIndex(link.toIndex);
                setMotionOverride(null);
                // Kết thúc lượt ngay sau khi trượt xong, không hỏi thêm câu hỏi tại ô mới
                scheduleTrackedTimeout(() => {
                  finishTurnAndSwitch(side, modeSnapshot);
                }, 480);
              }
            );
          }
        );
      }
    },
    [animateLoop, finishTurnAndSwitch, scheduleTrackedTimeout]
  );

  // Sau khi chọn đúng đáp án tại ô dừng -> hiển thị kết quả củng cố -> kiểm tra cầu thang / cầu trượt -> chuyển lượt
  const handleCorrectComparisonCompleted = useCallback(
    (
      side: PlayerSide,
      landedIndex: number,
      challenge: ActiveChallenge,
      otherSideIndex: number,
      modeSnapshot: CtctMode
    ) => {
      const praise = CORRECT_PRAISES[Math.floor(Math.random() * CORRECT_PRAISES.length)];
      cauThangAudio.playCorrectAnswer();
      setAnsweredCorrectly(true);
      setSparkleCellIndex(landedIndex);
      setTobiMood('correct');

      if (challenge.level === 'basic') {
        const larger = getLargerNumber(challenge.pair);
        const smaller = challenge.pair[0] === larger ? challenge.pair[1] : challenge.pair[0];
        setComparisonEquation(`${larger} > ${smaller}`);
        setTobiMessage(
          modeSnapshot === 'vs_tobi' && side === 'orange'
            ? `TOBI chọn số ${larger}. ${larger} > ${smaller}!`
            : `${praise} ${larger} > ${smaller}!`
        );
      } else {
        const [e0, e1] = challenge.expressions;
        const largerIdx = getLargerExpressionIndex(challenge.expressions);
        const largerExpr = challenge.expressions[largerIdx];
        const smallerExpr = challenge.expressions[largerIdx === 0 ? 1 : 0];
        setComparisonEquation(`${largerExpr.result} > ${smallerExpr.result}`);
        setTobiMessage(
          modeSnapshot === 'vs_tobi' && side === 'orange'
            ? `TOBI tính: ${e0.display} = ${e0.result}, ${e1.display} = ${e1.result}. Chọn ${largerExpr.display}!`
            : `${praise} ${largerExpr.display} = ${largerExpr.result} > ${smallerExpr.display} = ${smallerExpr.result}`
        );
      }

      const specialLink = SPECIAL_LINK_FROM_INDEX[landedIndex];
      const pauseMs = challenge.level === 'advanced' ? 1400 : 950;
      scheduleTrackedTimeout(() => {
        if (specialLink) {
          executeSpecialTransition(side, specialLink, otherSideIndex, modeSnapshot);
        } else {
          finishTurnAndSwitch(side, modeSnapshot);
        }
      }, pauseMs);
    },
    [executeSpecialTransition, finishTurnAndSwitch, scheduleTrackedTimeout]
  );

  // Di chuyển quân cờ tuần tự từng ô một theo đường zích zắc (không dịch chuyển tức thời)
  const walkPieceStepByStep = useCallback(
    (
      side: PlayerSide,
      startIdx: number,
      steps: number,
      otherSideIndex: number,
      levelSnapshot: DifficultyLevel,
      modeSnapshot: CtctMode
    ) => {
      const targetIdx = Math.min(FINISH_INDEX, startIdx + steps);
      setPhase('moving');

      const stepForward = (currentIdx: number, stepNum: number) => {
        if (currentIdx >= targetIdx) {
          // Đã dừng hẳn ở ô đích của lượt đi
          setMotionOverride(null);
          setHighlightedCellIndex(targetIdx);

          if (targetIdx >= FINISH_INDEX) {
            scheduleTrackedTimeout(() => {
              triggerVictory(side, levelSnapshot, modeSnapshot);
            }, 260);
            return;
          }

          let challenge: ActiveChallenge | null = null;
          if (levelSnapshot === 'advanced') {
            const advCell = ADVANCED_BOARD_CELL_BY_INDEX[targetIdx];
            if (advCell && advCell.kind === 'numbers' && advCell.expressions) {
              challenge = { level: 'advanced', expressions: advCell.expressions };
            }
          } else {
            const basicCell = BOARD_CELL_BY_INDEX[targetIdx];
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

          if (modeSnapshot === 'vs_tobi' && side === 'orange') {
            // Lượt TOBI: suy nghĩ >= 2 giây để học sinh quan sát và nhẩm cùng TOBI
            setPhase('tobi_answering');
            setTobiMood('welcome');
            setTobiMessage(
              levelSnapshot === 'advanced'
                ? 'TOBI đang tính nhẩm hai phép tính...'
                : 'TOBI đang so sánh hai số...'
            );
            const thinkMs = 2100 + Math.floor(Math.random() * 400);
            const capturedChallenge = challenge;
            scheduleTrackedTimeout(() => {
              handleCorrectComparisonCompleted(
                'orange',
                targetIdx,
                capturedChallenge,
                otherSideIndex,
                modeSnapshot
              );
            }, thinkMs);
          } else {
            // Lượt học sinh / đội chơi
            taskCounterRef.current += 1;
            currentTaskKeyRef.current = `ctct1-${side}-${targetIdx}-${taskCounterRef.current}`;
            clearLearningBanner();
            setPhase('waiting_answer');
            setTobiMood('welcome');
            setTobiMessage(
              levelSnapshot === 'advanced'
                ? 'Bé tính nhẩm rồi chọn phép tính lớn hơn nhé!'
                : 'Số nào lớn hơn? Bé hãy chọn nhé!'
            );
          }
          return;
        }

        const nextIdx = currentIdx + 1;
        const fromPt = getPieceAnchor(currentIdx, side, currentIdx === otherSideIndex);
        const toPt = getPieceAnchor(nextIdx, side, nextIdx === otherSideIndex);

        cauThangAudio.playStepHop(stepNum);

        animateLoop(
          320,
          (t) => {
            // Quỹ đạo nhảy hình vòng cung nhẹ giữa hai ô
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
            if (side === 'blue') setBlueIndex(nextIdx);
            else setOrangeIndex(nextIdx);
            setHighlightedCellIndex(nextIdx);
            scheduleTrackedTimeout(() => {
              stepForward(nextIdx, stepNum + 1);
            }, 140);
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
      scheduleTrackedTimeout,
      triggerVictory,
    ]
  );

  // Thực hiện gieo xúc xắc chuẩn 7 giây (3s lăn + 1s giảm tốc + Ting! + 3s giữ kết quả) -> di chuyển quân cờ
  const executeDiceRoll = useCallback(
    (
      roller: PlayerSide,
      currentBlueIdx: number,
      currentOrangeIdx: number,
      levelSnapshot: DifficultyLevel,
      modeSnapshot: CtctMode
    ) => {
      const rollerStartIdx = roller === 'blue' ? currentBlueIdx : currentOrangeIdx;
      const otherIdx = roller === 'blue' ? currentOrangeIdx : currentBlueIdx;
      const rolledResult = rollSmartRaceDie(
        rollerStartIdx,
        roller === 'blue' ? 'left' : 'right',
        smartDiceTrackerRef.current
      );

      const rollPreviewDie = (avoidVal?: number) => {
        let v = rollFairDie();
        for (let i = 0; i < 6 && avoidVal !== undefined && v === avoidVal; i++) {
          v = rollFairDie();
        }
        return v;
      };

      setPhase('rolling');
      setDiceMotion('rolling_slow');
      setDiceLanded(false);
      setActiveChallenge(null);
      setAnsweredCorrectly(false);
      setComparisonEquation(null);
      setShakingOptionIdx(null);
      setSparkleCellIndex(null);
      setActiveSpecialLinkId(null);
      setTobiMood('welcome');
      setTobiMessage(
        modeSnapshot === 'vs_tobi' && roller === 'orange'
          ? 'TOBI đang gieo xúc xắc...'
          : 'Xúc xắc đang lăn, cùng quan sát nhé!'
      );

      cauThangAudio.playDiceRollSequence();

      ROLL_FACE_CHANGE_MS.forEach((delayMs, idx) => {
        scheduleTrackedTimeout(() => {
          const avoid = idx >= ROLL_FACE_CHANGE_MS.length - 3 ? rolledResult : undefined;
          setDiceValue(rollPreviewDie(avoid));
        }, delayMs);
      });

      scheduleTrackedTimeout(() => {
        setDiceMotion('decelerating_slow');
      }, ROLL_DECELERATE_AT_MS);

      scheduleTrackedTimeout(() => {
        setDiceValue(rollPreviewDie(rolledResult));
      }, ROLL_DECEL_FACE_1_MS);

      scheduleTrackedTimeout(() => {
        setDiceValue(rollPreviewDie(rolledResult));
      }, ROLL_DECEL_FACE_2_MS);

      scheduleTrackedTimeout(() => {
        setDiceValue(rolledResult);
        setDiceLanded(true);
        setDiceMotion('holding');
        setPhase('holding_result');
        cauThangAudio.playDiceStopTing();

        const moverLabel =
          roller === 'blue'
            ? modeSnapshot === 'vs_tobi'
              ? 'Bé'
              : team1Name.trim() || 'Đội Gà Con'
            : modeSnapshot === 'vs_tobi'
              ? 'TOBI'
              : team2Name.trim() || 'Đội Thỏ Trắng';

        setTobiMood('welcome');
        setTobiMessage(`${moverLabel} gieo được ${rolledResult} chấm! Cùng đếm nhé!`);

        scheduleTrackedTimeout(() => {
          setDiceLanded(false);
        }, 340);

        scheduleTrackedTimeout(() => {
          setDiceMotion('idle');
          setTobiMessage(`${moverLabel} đi ${rolledResult} bước nào!`);
          walkPieceStepByStep(
            roller,
            rollerStartIdx,
            rolledResult,
            otherIdx,
            levelSnapshot,
            modeSnapshot
          );
        }, RESULT_HOLD_MS);
      }, ROLL_STOP_AT_MS);
    },
    [scheduleTrackedTimeout, team1Name, team2Name, walkPieceStepByStep]
  );

  // Tự động kích hoạt lượt gieo xúc xắc của TOBI trong chế độ "Chơi cùng TOBI"
  useEffect(() => {
    if (
      stage !== 'playing' ||
      selectedMode !== 'vs_tobi' ||
      turn !== 'orange' ||
      phase !== 'waiting_roll'
    ) {
      return;
    }

    const id = scheduleTrackedTimeout(() => {
      executeDiceRoll('orange', blueIndex, orangeIndex, selectedLevel, 'vs_tobi');
    }, TOBI_PREPARE_MS);

    return () => {
      clearTimeoutTask(id);
    };
  }, [
    stage,
    selectedLevel,
    selectedMode,
    turn,
    phase,
    blueIndex,
    orangeIndex,
    clearTimeoutTask,
    executeDiceRoll,
    scheduleTrackedTimeout,
  ]);

  // Hỗ trợ phím Esc mở cửa sổ tạm dừng khi đang ở trên bàn chơi
  useEffect(() => {
    if (
      stage !== 'playing' ||
      phase === 'finished' ||
      Boolean(winner) ||
      Boolean(pendingConfirm) ||
      editingTeams
    ) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || pauseCtrl.isPausedRef.current) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      e.preventDefault();
      cauThangAudio.playButtonPop();
      pauseCtrl.pauseGame();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, phase, winner, pendingConfirm, editingTeams, pauseCtrl]);

  // Học sinh / đội chơi nhấn nút GIEO XÚC XẮC
  const handleHumanRoll = () => {
    if (pauseCtrl.isPausedRef.current) return;
    if (stage !== 'playing' || phase !== 'waiting_roll' || !selectedMode) return;
    if (selectedMode === 'vs_tobi' && turn === 'orange') return;
    cauThangAudio.unlock();
    cauThangAudio.playButtonPop();
    setEditingTeams(false);
    executeDiceRoll(turn, blueIndex, orangeIndex, selectedLevel, selectedMode);
  };

  // Học sinh / đội chơi nhấn chọn đáp án (số lớn hơn ở Cơ bản / phép tính có kết quả lớn hơn ở Nâng cao)
  const handleSelectOption = (chosenIndex: 0 | 1) => {
    if (pauseCtrl.isPausedRef.current) return;
    if (stage !== 'playing' || phase !== 'waiting_answer' || !activeChallenge || !selectedMode) {
      return;
    }
    if (answeredCorrectly) return;
    if (selectedMode === 'vs_tobi' && turn === 'orange') return;

    cauThangAudio.unlock();
    const landedIdx = turn === 'blue' ? blueIndex : orangeIndex;
    const otherIdx = turn === 'blue' ? orangeIndex : blueIndex;

    const correctIndex: 0 | 1 =
      activeChallenge.level === 'basic'
        ? activeChallenge.pair[0] > activeChallenge.pair[1]
          ? 0
          : 1
        : getLargerExpressionIndex(activeChallenge.expressions);

    const feedbackSide = turn === 'blue' ? 'left' : 'right';
    const taskKey = currentTaskKeyRef.current || `ctct1-${turn}-${landedIdx}`;
    const isHumanSide = selectedMode === 'two_teams' || turn === 'blue';

    if (chosenIndex === correctIndex) {
      recordLearningCorrect({
        side: feedbackSide,
        taskKey,
        isHuman: isHumanSide,
        countTowardsEval: selectedMode === 'two_teams' || turn === 'blue',
      });
      handleCorrectComparisonCompleted(turn, landedIdx, activeChallenge, otherIdx, selectedMode);
    } else {
      // Chọn sai: rung nhẹ thẻ vừa chọn, tiếng boop nhẹ, không tiết lộ đáp án, không trừ điểm, cho chọn lại
      cauThangAudio.playWrongBoop();
      recordLearningWrong({
        side: feedbackSide,
        taskKey,
        isHuman: isHumanSide,
        playSound: false,
      });
      setShakingOptionIdx(chosenIndex);
      setTobiMood('retry');
      setTobiMessage(
        activeChallenge.level === 'advanced'
          ? 'Bé hãy tính lại nhé!'
          : 'Bạn thử lại nhé!'
      );
      scheduleTrackedTimeout(() => {
        setShakingOptionIdx((cur) => (cur === chosenIndex ? null : cur));
      }, 420);
    }
  };

  const handleSoundToggle = () => {
    cauThangAudio.unlock();
    if (soundEnabled) {
      cauThangAudio.stopAll();
    }
    onToggleSound();
  };

  const handleBackToLibrary = () => {
    stopGuideVideo();
    cauThangAudio.playButtonPop();
    sessionTokenRef.current += 1;
    resetAndClearAll();
    cauThangAudio.stopAll();
    onBackLibrary(game.volume);
  };

  const requestActionWithConfirm = (action: PendingConfirmAction) => {
    cauThangAudio.playButtonPop();
    if (isMatchInProgress) {
      setPendingConfirm(action);
      return;
    }
    if (action.type === 'restart' && selectedMode) {
      startFreshMatch(selectedLevel, selectedMode);
    } else if (action.type === 'back_guide') {
      sessionTokenRef.current += 1;
      resetAndClearAll();
      resetSmartDiceTracker(smartDiceTrackerRef.current);
      cauThangAudio.stopAll();
      setStage('guide');
    } else if (action.type === 'back_library') {
      handleBackToLibrary();
    }
  };

  const confirmPending = () => {
    if (!pendingConfirm) return;
    const act = pendingConfirm;
    setPendingConfirm(null);
    cauThangAudio.playButtonPop();
    if (act.type === 'restart' && selectedMode) {
      startFreshMatch(selectedLevel, selectedMode);
    } else if (act.type === 'back_guide') {
      sessionTokenRef.current += 1;
      resetAndClearAll();
      resetSmartDiceTracker(smartDiceTrackerRef.current);
      cauThangAudio.stopAll();
      setStage('guide');
    } else if (act.type === 'back_library') {
      handleBackToLibrary();
    }
  };

  const canHumanRoll =
    stage === 'playing' &&
    phase === 'waiting_roll' &&
    !(selectedMode === 'vs_tobi' && turn === 'orange');

  const canEditTeams =
    stage === 'playing' &&
    selectedMode === 'two_teams' &&
    phase === 'waiting_roll' &&
    blueIndex === START_INDEX &&
    orangeIndex === START_INDEX;

  const activeTurnLabel =
    phase === 'finished'
      ? 'Kết thúc ván chơi'
      : turn === 'blue'
        ? `Lượt: ${blueName}`
        : `Lượt: ${orangeName}`;

  const rollBtnText =
    phase === 'rolling'
      ? 'Đang gieo...'
      : phase === 'holding_result'
        ? 'Quan sát...'
        : phase === 'moving'
          ? 'Đang đi...'
          : phase === 'waiting_answer'
            ? isAdvanced
              ? 'Chọn phép tính'
              : 'Chọn số lớn hơn'
            : phase === 'climbing'
              ? 'Leo cầu thang!'
              : phase === 'sliding'
                ? 'Trượt xuống!'
                : selectedMode === 'vs_tobi' && turn === 'orange'
                  ? 'Lượt TOBI'
                  : 'GIEO XÚC XẮC';

  const formatPositionText = (idx: number) => {
    if (idx <= START_INDEX) return 'Ô Xuất phát';
    if (idx >= FINISH_INDEX) return 'Về Đích!';
    return `Bước ${idx}/${FINISH_INDEX}`;
  };

  const activeLevelProgress = progress?.[selectedLevel];

  // =========================================================================
  // MÀN HÌNH 1: VIDEO HƯỚNG DẪN (GỌN TRONG 1 MÀN HÌNH, TỈ LỆ 16:9)
  // Thứ tự: Nút quay lại nhỏ -> Tiêu đề -> "Cùng TOBI tìm hiểu cách chơi nhé!" -> Video 16:9 -> Nút CHƠI NGAY
  // =========================================================================
  if (stage === 'guide') {
    const videoSrc =
      guideVideoAsset.src ??
      '/assets/aistudio/H__ng_d_n_tr__C_u_thang_c_u_tr__t_T_p_1_e74bcfd0.mp4';

    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#F0F9FF] via-[#F4FCEB] to-[#FFFDF4] flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-2.5 sm:py-4 flex flex-col items-center justify-between gap-2 sm:gap-3">
          {/* Thanh trên cùng: Nút quay lại nhỏ ở góc trên bên trái */}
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

            <div className="flex items-center gap-1.5 shrink-0">
              <LearningInfoButton
                onClick={() => {
                  const vid = guideVideoRef.current;
                  if (vid && !vid.paused) vid.pause();
                  cauThangAudio.playButtonPop();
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

          {/* Khu trung tâm: Tiêu đề -> Dòng phụ -> Video 16:9 -> Nút CHƠI NGAY (luôn trọn 1 màn hình) */}
          <div className="w-full flex-1 min-h-0 flex flex-col items-center justify-center gap-2 sm:gap-3">
            <div className="flex flex-col items-center text-center gap-0.5 shrink-0">
              <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight text-sky-950 leading-tight">
                CẦU THANG – CẦU TRƯỢT
              </h1>
              <p className="font-display text-xs sm:text-sm font-extrabold text-sky-700">
                Cùng TOBI tìm hiểu cách chơi nhé!
              </p>
            </div>

            {/* Khung video ngang 16:9 (480–540px trên máy tính, tự co giãn theo chiều rộng & dvh) */}
            <div className="ctct-guide-video rounded-2xl sm:rounded-3xl border-[3px] border-sky-200 bg-sky-950 shadow-lg shadow-sky-200/60 overflow-hidden shrink-0">
              <video
                ref={guideVideoRef}
                src={videoSrc}
                controls
                playsInline
                preload="metadata"
                aria-label="Video TOBI hướng dẫn chơi trò Cầu thang – Cầu trượt Tập một"
                className="w-full h-full object-contain block bg-sky-950"
              />
            </div>

            {/* Nút CHƠI NGAY nổi bật ngay bên dưới video */}
            <button
              type="button"
              onClick={() => {
                stopGuideVideo();
                cauThangAudio.unlock();
                cauThangAudio.playButtonPop();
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
          onClose={() => setLearningInfoOpen(false)}
        />
      </div>
    );
  }

  // =========================================================================
  // MÀN HÌNH 2: CHỌN MỨC ĐỘ (Video hướng dẫn đã ẩn hoàn toàn)
  // - CƠ BẢN – BÉ LÀM QUEN: xanh dương pastel + biểu tượng ngôi sao
  // - NÂNG CAO – BÉ CHINH PHỤC: vàng cam pastel + biểu tượng cúp vàng (chờ phát triển)
  // =========================================================================
  if (stage === 'choose_level') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#F0F9FF] via-[#F4FCEB] to-[#FFFDF4] flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                cauThangAudio.playButtonPop();
                setStage('guide');
              }}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Xem lại video</span>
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
                Chọn mức độ chơi
              </p>
            </div>

            <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              {/* CƠ BẢN – BÉ LÀM QUEN: màu xanh dương pastel, biểu tượng ngôi sao */}
              <button
                type="button"
                onClick={() => {
                  cauThangAudio.unlock();
                  cauThangAudio.playButtonPop();
                  setSelectedLevel('basic');
                  setSelectedMode(null);
                  setStage('choose_mode');
                }}
                className="group min-h-[124px] sm:min-h-[144px] p-5 rounded-3xl bg-sky-50 hover:bg-sky-100/90 active:scale-[0.98] border-2 border-sky-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-sky-200/80 text-sky-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Star className="w-6 h-6 fill-current" />
                </span>
                <span className="font-display text-lg sm:text-xl font-black text-sky-950">
                  CƠ BẢN – BÉ LÀM QUEN
                </span>
                <span className="text-xs sm:text-sm font-semibold text-sky-700">
                  So sánh hai số trong phạm vi 10
                </span>
                {(progress?.basic.plays ?? 0) > 0 && (
                  <StarRewardStrip earned={progress?.basic.bestStars ?? 0} total={3} size="sm" />
                )}
              </button>

              {/* NÂNG CAO – BÉ CHINH PHỤC: màu vàng cam pastel, biểu tượng cúp vàng */}
              <button
                type="button"
                onClick={() => {
                  cauThangAudio.unlock();
                  cauThangAudio.playButtonPop();
                  setSelectedLevel('advanced');
                  setSelectedMode(null);
                  setStage('choose_mode');
                }}
                className="group min-h-[124px] sm:min-h-[144px] p-5 rounded-3xl bg-amber-50 hover:bg-amber-100/90 active:scale-[0.98] border-2 border-amber-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-amber-200/80 text-amber-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Trophy className="w-6 h-6 fill-amber-400 text-amber-700" />
                </span>
                <span className="font-display text-lg sm:text-xl font-black text-amber-950">
                  NÂNG CAO – BÉ CHINH PHỤC
                </span>
                <span className="text-xs sm:text-sm font-semibold text-amber-800">
                  So sánh hai phép tính cộng, trừ phạm vi 10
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
  // MÀN HÌNH 3: CHỌN HÌNH THỨC CHƠI (CHƠI CÙNG TOBI – tím pastel / HAI ĐỘI CHƠI – hồng pastel)
  // Không tự động chọn sẵn; nhấn chọn là mở ngay bàn chơi toàn màn hình!
  // =========================================================================
  if (stage === 'choose_mode') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#F0F9FF] via-[#F4FCEB] to-[#FFFDF4] flex flex-col overflow-y-auto">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-3 sm:py-5 flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                cauThangAudio.playButtonPop();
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
            </div>

            <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              {/* CHƠI CÙNG TOBI: hình minh họa rô-bốt TOBI, màu tím pastel */}
              <button
                type="button"
                onClick={() => {
                  cauThangAudio.unlock();
                  cauThangAudio.playButtonPop();
                  startFreshMatch(selectedLevel, 'vs_tobi');
                }}
                className="group min-h-[124px] sm:min-h-[144px] p-5 rounded-3xl bg-purple-50 hover:bg-purple-100/90 active:scale-[0.98] border-2 border-purple-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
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

              {/* HAI ĐỘI CHƠI: hình minh họa hai đội thi đấu, màu hồng pastel */}
              <button
                type="button"
                onClick={() => {
                  cauThangAudio.unlock();
                  cauThangAudio.playButtonPop();
                  startFreshMatch(selectedLevel, 'two_teams');
                }}
                className="group min-h-[124px] sm:min-h-[144px] p-5 rounded-3xl bg-pink-50 hover:bg-pink-100/90 active:scale-[0.98] border-2 border-pink-300 shadow-md flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer"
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
          className="absolute inset-0 z-30 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-3"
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
          aria-label="Đổi tên hai đội"
          className="absolute inset-0 z-30 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-3"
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
                  cauThangAudio.playButtonPop();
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
        outcome={winner === 'orange' ? 'right' : 'left'}
        leftSide={{
          name: blueName,
          avatar:
            selectedMode === 'vs_tobi' ? (
              <StudentAvatarSvg className="w-6 h-6" />
            ) : (
              <ChickTeamSvg className="w-6 h-6" />
            ),
          countLabel:
            blueIndex >= FINISH_INDEX ? `Ô ${FINISH_INDEX}/${FINISH_INDEX} · ĐÍCH` : formatPositionText(blueIndex),
        }}
        rightSide={{
          name: orangeName,
          avatar:
            selectedMode === 'vs_tobi' ? (
              <TobiMascot mood="welcome" size="xs" className="!w-6 !h-6" />
            ) : (
              <BunnyTeamSvg className="w-6 h-6" />
            ),
          countLabel:
            orangeIndex >= FINISH_INDEX ? `Ô ${FINISH_INDEX}/${FINISH_INDEX} · ĐÍCH` : formatPositionText(orangeIndex),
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
          cauThangAudio.playButtonPop();
          if (selectedMode) startFreshMatch(selectedLevel, selectedMode);
        }}
        onViewAchievements={
          onViewAchievements
            ? () => {
                stopGuideVideo();
                sessionTokenRef.current += 1;
                resetAndClearAll();
                cauThangAudio.stopAll();
                cauThangAudio.playButtonPop();
                onViewAchievements();
              }
            : undefined
        }
        onChangeLevel={() => {
          cauThangAudio.playButtonPop();
          sessionTokenRef.current += 1;
          resetAndClearAll();
          cauThangAudio.stopAll();
          setStage('choose_level');
        }}
        onExploreOtherGames={handleBackToLibrary}
      />
    </>
  );

  const isGameFinished = phase === 'finished' || Boolean(winner);
  const pauseModalElement = (
    <PauseGameModal
      isOpen={pauseCtrl.isPaused}
      onResume={() => {
        cauThangAudio.playButtonPop();
        pauseCtrl.resumeGame();
      }}
      onConfirmRestart={() => {
        cauThangAudio.playButtonPop();
        sessionTokenRef.current += 1;
        resetAndClearAll();
        cauThangAudio.stopAll();
        if (selectedMode) startFreshMatch(selectedLevel, selectedMode);
      }}
      onConfirmExit={() => {
        stopGuideVideo();
        cauThangAudio.playButtonPop();
        sessionTokenRef.current += 1;
        resetAndClearAll();
        cauThangAudio.stopAll();
        onBackLibrary(game.volume);
      }}
    />
  );

  // =========================================================================
  // KHỐI CÂU HỎI SO SÁNH (Cơ bản: Số nào lớn hơn? | Nâng cao: Phép tính nào có kết quả lớn hơn?)
  // Cố định kích thước để tuyệt đối không làm xê dịch bàn chơi!
  // =========================================================================
  const comparisonBox = (
    <div
      className={`w-full rounded-2xl border-2 p-2.5 lg:p-3 flex flex-col items-center justify-between gap-2 transition-colors ${
        phase === 'waiting_answer'
          ? 'bg-amber-50/90 border-amber-400 shadow-sm'
          : answeredCorrectly
            ? 'bg-emerald-50/90 border-emerald-400'
            : 'bg-white/95 border-sky-200'
      }`}
    >
      {/* Hàng tiêu đề câu hỏi / lời khen */}
      <div className="w-full text-center min-h-[26px] flex items-center justify-center gap-1">
        {answeredCorrectly ? (
          <span className="inline-flex items-center gap-1 font-display font-black text-sm xl:text-base text-emerald-700 animate-star-pop">
            <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
            <span>{comparisonEquation ?? 'Chính xác!'}</span>
          </span>
        ) : activeChallenge ? (
          <p className="font-display font-black text-sm xl:text-base text-amber-950 leading-tight">
            {activeChallenge.level === 'advanced'
              ? 'Phép tính nào có kết quả lớn hơn?'
              : 'Số nào lớn hơn?'}
          </p>
        ) : (
          <p className="font-display font-extrabold text-xs xl:text-sm text-sky-800">
            Lời nhắn từ TOBI
          </p>
        )}
      </div>

      {/* Khu vực 2 thẻ lựa chọn bằng nhau HOẶC lời động viên của TOBI */}
      {activeChallenge ? (
        activeChallenge.level === 'basic' ? (
          <div className="w-full grid grid-cols-2 gap-2.5">
            {([0, 1] as const).map((idx) => {
              const val = activeChallenge.pair[idx];
              const isLarger = val === getLargerNumber(activeChallenge.pair);
              const showCorrectHighlight = answeredCorrectly && isLarger;
              const isShaking = shakingOptionIdx === idx;
              const isInteractive = phase === 'waiting_answer' && !answeredCorrectly;

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!isInteractive}
                  onClick={() => handleSelectOption(idx)}
                  aria-label={`Chọn số ${val}`}
                  className={`min-h-[68px] xl:min-h-[82px] rounded-2xl border-2 font-display font-black text-4xl xl:text-5xl tabular-nums flex items-center justify-center transition-all ${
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
          <div className="w-full grid grid-cols-2 md:grid-cols-1 gap-2">
            {([0, 1] as const).map((idx) => {
              const exprItem = activeChallenge.expressions[idx];
              const largerIdx = getLargerExpressionIndex(activeChallenge.expressions);
              const showCorrectHighlight = answeredCorrectly && idx === largerIdx;
              const isShaking = shakingOptionIdx === idx;
              const isInteractive = phase === 'waiting_answer' && !answeredCorrectly;

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!isInteractive}
                  onClick={() => handleSelectOption(idx)}
                  aria-label={`Chọn phép tính ${exprItem.display}`}
                  className={`min-h-[56px] xl:min-h-[68px] px-2.5 rounded-2xl border-2 font-display font-black text-2xl xl:text-[28px] tabular-nums whitespace-nowrap flex items-center justify-center transition-all ${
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
        <div className="w-full min-h-[68px] xl:min-h-[76px] rounded-xl bg-sky-50/75 border border-sky-100 px-3 py-2 flex items-center justify-center text-center">
          <p className="font-display font-extrabold text-sm xl:text-base text-sky-950 leading-snug">
            {tobiMessage}
          </p>
        </div>
      )}

      {/* Dải phản hồi & gợi ý 3 mức dưới thẻ lựa chọn */}
      <div className="w-full min-h-[34px] flex items-center px-0.5">
        <TobiHintInlineBar
          banner={learningFb.banner}
          hintContext={
            activeChallenge
              ? ({
                  gameId: game.id,
                  level: activeChallenge.level,
                  compareNumbers:
                    activeChallenge.level === 'basic'
                      ? [activeChallenge.pair[0], activeChallenge.pair[1]]
                      : undefined,
                  compareExpressions:
                    activeChallenge.level === 'advanced'
                      ? [
                          activeChallenge.expressions[0].display,
                          activeChallenge.expressions[1].display,
                        ]
                      : undefined,
                } satisfies HintContext)
              : null
          }
          defaultPrompt={
            activeChallenge
              ? tobiMessage
              : phase === 'climbing'
                ? 'Leo theo từng bậc thang!'
                : phase === 'sliding'
                  ? 'Trượt xuống rồi cố lên nhé!'
                  : isAdvanced
                    ? 'Tính nhẩm rồi chọn phép tính lớn hơn!'
                    : 'Dừng ở ô nào, chọn số lớn hơn!'
          }
          isPaused={pauseCtrl.isPaused}
          onToggleHelper={setLearningHelperOpen}
          compact
          popoverPosition="top"
        />
      </div>
    </div>
  );

  // =========================================================================
  // MÀN HÌNH 4A: ĐIỆN THOẠI ĐẶT DỌC (Gợi ý xoay ngang + bố cục thích ứng gọn gàng)
  // =========================================================================
  if (isPortrait) {
    return (
      <div className="nhat-trung-viewport fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#EAF6FF] via-[#F5FCEB] to-[#FFFDF4] flex flex-col overflow-hidden">
        <div
          data-game-paused={pauseCtrl.isPaused ? 'true' : 'false'}
          inert={pauseCtrl.isPaused || undefined}
          className="relative flex-1 min-h-0 max-w-2xl w-full mx-auto flex flex-col gap-1.5 sm:gap-2 p-2 sm:p-3 overflow-hidden"
        >
          {/* Thanh trên gọn */}
          <div className="flex items-center justify-between gap-1.5 bg-white/95 border border-sky-200 rounded-2xl px-2.5 py-1.5 shadow-2xs shrink-0">
            <button
              type="button"
              onClick={() => requestActionWithConfirm({ type: 'back_library' })}
              className="min-h-[36px] px-2.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 font-display font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer"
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
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => requestActionWithConfirm({ type: 'restart' })}
                aria-label="Chơi lại"
                className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 inline-flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleSoundToggle}
                aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 inline-flex items-center justify-center cursor-pointer"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              {!isGameFinished && (
                <PauseGameButton
                  onClick={() => {
                    cauThangAudio.playButtonPop();
                    pauseCtrl.pauseGame();
                  }}
                />
              )}
            </div>
          </div>

          {/* Gợi ý xoay ngang thân thiện */}
          {isPhonePortrait && (
            <ClassroomPortraitBanner message="Xoay ngang màn hình để chơi rộng và thuận tiện hơn nhé!" />
          )}

          {/* Hai thẻ người chơi tóm tắt (Trái: Đỏ cam · Phải: Xanh dương) */}
          <div className="grid grid-cols-2 gap-2 shrink-0">
            <div
              className={`rounded-2xl border-2 px-2.5 py-1.5 flex items-center gap-2 transition-all ${getPlayerCardFrameClasses(
                'left',
                turn === 'blue',
                phase === 'finished'
              )}`}
            >
              <PlayerPawnBadge side="blue" className="w-7 h-7 shrink-0" />
              <div className="min-w-0">
                <p className="font-display font-black text-xs text-orange-950 truncate">{blueName}</p>
                <p className="text-[11px] font-bold text-orange-700 tabular-nums">
                  {formatPositionText(blueIndex)}
                </p>
              </div>
            </div>
            <div
              className={`rounded-2xl border-2 px-2.5 py-1.5 flex items-center gap-2 transition-all ${getPlayerCardFrameClasses(
                'right',
                turn === 'orange',
                phase === 'finished'
              )}`}
            >
              <PlayerPawnBadge side="orange" className="w-7 h-7 shrink-0" />
              <div className="min-w-0">
                <p className="font-display font-black text-xs text-sky-950 truncate">
                  {orangeName}
                </p>
                <p className="text-[11px] font-bold text-sky-700 tabular-nums">
                  {formatPositionText(orangeIndex)}
                </p>
              </div>
            </div>
          </div>

          {/* Bàn chơi SVG tự co giãn vừa màn hình dọc, không cuộn */}
          <div className="flex-1 min-h-0 w-full bg-white rounded-2xl border border-sky-200 p-1 shadow-xs flex items-center justify-center overflow-hidden">
            <CauThangBoard
              level={selectedLevel}
              blueIndex={blueIndex}
              orangeIndex={orangeIndex}
              activeTurn={turn}
              highlightedCellIndex={highlightedCellIndex}
              activeSpecialLinkId={activeSpecialLinkId}
              motionOverride={motionOverride}
              sparkleCellIndex={sparkleCellIndex}
              blueLabel={blueName}
              orangeLabel={orangeName}
            />
          </div>

          {/* Khung câu hỏi so sánh */}
          <div className="shrink-0">{comparisonBox}</div>

          {/* Khu vực xúc xắc & nút gieo */}
          <div className="flex items-center justify-between gap-2.5 bg-white border-2 border-lime-300 rounded-2xl px-3 py-1.5 sm:py-2 shadow-sm shrink-0">
            <GreenDice3D
              value={diceValue}
              rolling={phase === 'rolling'}
              landed={diceLanded}
              motionStage={diceMotion}
              className="w-12 h-12 sm:w-16 sm:h-16"
            />
            <button
              type="button"
              disabled={!canHumanRoll}
              onClick={handleHumanRoll}
              className={`flex-1 min-h-[46px] sm:min-h-[52px] px-4 rounded-2xl font-display font-black text-sm sm:text-base inline-flex items-center justify-center gap-2 shadow-md transition-transform ${
                canHumanRoll
                  ? 'bg-gradient-to-b from-lime-500 to-emerald-600 hover:from-lime-600 hover:to-emerald-700 active:scale-95 text-white cursor-pointer'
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
        {pauseModalElement}
      </div>
    );
  }

  // =========================================================================
  // MÀN HÌNH 4B: TỰ ĐỘNG TOÀN MÀN HÌNH NGANG 16:9 (3 CỘT 20% – 60% – 20%, KHÔNG CUỘN)
  // =========================================================================
  return (
    <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-br from-[#E6F4FE] via-[#F2FBE8] to-[#FFFBEB] flex items-center justify-center overflow-hidden nhat-trung-viewport">
      {/* Khung sân chơi lấp đầy toàn màn hình khả dụng */}
      <div
        data-game-paused={pauseCtrl.isPaused ? 'true' : 'false'}
        inert={pauseCtrl.isPaused || undefined}
        className="tobi-stage-full relative flex flex-col p-1 lg:p-1.5 gap-1 lg:gap-1.5"
      >
        {/* THANH PHÍA TRÊN: Quay lại · Tên trò chơi · Nhãn Cơ bản · Lượt chơi · Thanh chức năng gọn */}
        <header className="w-full h-[40px] lg:h-[44px] shrink-0 bg-white/95 border-2 border-sky-200/90 rounded-2xl px-2 lg:px-3 flex items-center justify-between gap-2 shadow-xs">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => requestActionWithConfirm({ type: 'back_library' })}
              aria-label="Quay lại kho trò chơi"
              className="min-h-[32px] px-2.5 py-1 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 font-display font-extrabold text-xs lg:text-sm inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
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

          {/* Thông báo lượt chơi nổi bật giữa thanh trên */}
          <StageTurnBanner
            side={turn === 'blue' ? 'left' : 'right'}
            mode={selectedMode ?? 'vs_tobi'}
            leftName={blueName}
            rightName={orangeName}
            finished={phase === 'finished'}
          />

          {/* Thanh chức năng nhỏ gọn: Chơi lại · Hướng dẫn · Âm lượng */}
          <div className="flex items-center gap-1.5 shrink-0">
            {canEditTeams && (
              <button
                type="button"
                onClick={() => {
                  cauThangAudio.playButtonPop();
                  setEditingTeams(true);
                }}
                className="min-h-[32px] px-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 font-display font-bold text-xs inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Edit3 className="w-3.5 h-3.5 text-sky-600" />
                <span className="hidden lg:inline">Tên đội</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => requestActionWithConfirm({ type: 'restart' })}
              className="min-h-[32px] px-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 font-display font-extrabold text-xs inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-700" />
              <span className="hidden sm:inline">Chơi lại</span>
            </button>
            <button
              type="button"
              onClick={() => requestActionWithConfirm({ type: 'back_guide' })}
              className="min-h-[32px] px-2.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-slate-800 font-display font-extrabold text-xs inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            >
              <PlayCircle className="w-3.5 h-3.5 text-sky-600" />
              <span className="hidden sm:inline">Hướng dẫn</span>
            </button>
            <GameVolumeControl
              soundEnabled={soundEnabled}
              onToggleSound={handleSoundToggle}
              tone="sky"
            />
            {!isGameFinished && (
              <PauseGameButton
                showLabel
                className="!h-8"
                onClick={() => {
                  cauThangAudio.playButtonPop();
                  pauseCtrl.pauseGame();
                }}
              />
            )}
          </div>
        </header>

        {/* THÂN SÂN CHƠI 3 CỘT MỞ RỘNG TỐI ĐA BÀN CHƠI */}
        <div className="flex-1 min-h-0 grid grid-cols-[minmax(146px,15%)_minmax(0,1fr)_minmax(186px,19%)] gap-1.5 lg:gap-2">
          {/* ==============================================================
              KHU VỰC BÊN TRÁI: Người chơi 1 (Đỏ cam) + Xúc xắc xanh lá + Nút Gieo
             ============================================================== */}
          <aside className="min-h-0 flex flex-col justify-between gap-2">
            {/* Thẻ người chơi / đội thứ nhất (Quân đỏ cam) */}
            <div
              className={`rounded-2xl border-2 p-2 lg:p-2.5 shadow-xs transition-all ${getPlayerCardFrameClasses(
                'left',
                turn === 'blue',
                phase === 'finished'
              )}`}
            >
              <div className="flex items-center gap-2">
                {selectedMode === 'vs_tobi' ? (
                  <StudentAvatarSvg className="w-10 h-10 lg:w-11 lg:h-11 shrink-0" />
                ) : (
                  <ChickTeamSvg className="w-10 h-10 lg:w-11 lg:h-11 shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <PlayerPawnBadge side="blue" className="w-5 h-5 shrink-0" />
                    <p className="font-display font-black text-xs lg:text-sm xl:text-base text-orange-950 truncate">
                      {blueName}
                    </p>
                  </div>
                  <p className="text-[11px] lg:text-xs font-bold text-orange-700 tabular-nums">
                    {formatPositionText(blueIndex)}
                  </p>
                </div>
              </div>
              {/* Thanh tiến trình nhỏ gọn đến ĐÍCH */}
              <div className="mt-1.5 h-2 w-full rounded-full bg-orange-100 overflow-hidden">
                <div
                  className="h-full bg-orange-500 rounded-full transition-all duration-300"
                  style={{ width: `${Math.round((blueIndex / FINISH_INDEX) * 100)}%` }}
                />
              </div>
              <div className="mt-1.5">
                <PlayerTurnBadge
                  side="left"
                  isActive={turn === 'blue'}
                  finished={phase === 'finished'}
                  mode={selectedMode ?? 'vs_tobi'}
                />
              </div>
            </div>

            {/* Khu vực xúc xắc màu xanh lá cây & Nút GIEO XÚC XẮC nổi bật */}
            <div className="flex-1 min-h-0 rounded-2xl border-2 border-lime-300 bg-gradient-to-b from-white to-lime-50/80 p-2.5 flex flex-col items-center justify-center gap-2.5 shadow-sm">
              <GreenDice3D
                value={diceValue}
                rolling={phase === 'rolling'}
                landed={diceLanded}
                motionStage={diceMotion}
                className="w-20 h-20 lg:w-28 lg:h-28 xl:w-32 xl:h-32"
              />

              <button
                type="button"
                disabled={!canHumanRoll}
                onClick={handleHumanRoll}
                className={`w-full min-h-[48px] lg:min-h-[56px] px-2.5 py-2 rounded-2xl font-display font-black text-xs lg:text-sm xl:text-base tracking-wide inline-flex items-center justify-center gap-1.5 shadow-md transition-all duration-150 ${
                  canHumanRoll
                    ? 'bg-gradient-to-b from-lime-500 to-emerald-600 hover:from-lime-600 hover:to-emerald-700 active:scale-95 text-white cursor-pointer shadow-emerald-600/25'
                    : 'bg-slate-200 text-slate-500 cursor-not-allowed shadow-none'
                }`}
              >
                <Dices className="w-4 h-4 lg:w-5 lg:h-5 shrink-0" />
                <span className="truncate">{rollBtnText}</span>
              </button>

              <p className="text-xs lg:text-sm font-extrabold text-center text-emerald-900 leading-tight">
                {phase === 'waiting_roll'
                  ? selectedMode === 'vs_tobi' && turn === 'orange'
                    ? 'TOBI chuẩn bị gieo xúc xắc...'
                    : 'Nhấn để gieo xúc xắc!'
                  : phase === 'waiting_answer'
                    ? isAdvanced
                      ? 'Hãy chọn phép tính lớn hơn bên phải!'
                      : 'Hãy chọn số lớn hơn bên phải!'
                    : activeTurnLabel}
              </p>
            </div>
          </aside>

          {/* ==============================================================
              KHU VỰC TRUNG TÂM: Toàn bộ bàn chơi SVG 30 ô giống chính xác SGK
             ============================================================== */}
          <main className="min-h-0 min-w-0 flex items-center justify-center bg-white/90 border-2 border-sky-200 rounded-2xl p-1 lg:p-1.5 shadow-sm overflow-hidden">
            {isBoardValid ? (
              <CauThangBoard
                level={selectedLevel}
                blueIndex={blueIndex}
                orangeIndex={orangeIndex}
                activeTurn={turn}
                highlightedCellIndex={highlightedCellIndex}
                activeSpecialLinkId={activeSpecialLinkId}
                motionOverride={motionOverride}
                sparkleCellIndex={sparkleCellIndex}
                blueLabel={blueName}
                orangeLabel={orangeName}
              />
            ) : (
              <p className="text-sm font-bold text-rose-700">Dữ liệu bàn chơi không hợp lệ.</p>
            )}
          </main>

          {/* ==============================================================
              KHU VỰC BÊN PHẢI: TOBI / Đội 2 (Xanh dương) + Khung câu hỏi so sánh cố định
             ============================================================== */}
          <aside className="min-h-0 flex flex-col justify-between gap-2">
            {/* Thẻ nhân vật TOBI / Đội thứ hai (Quân xanh dương) */}
            <div
              className={`rounded-2xl border-2 p-2 lg:p-2.5 shadow-xs transition-all ${getPlayerCardFrameClasses(
                'right',
                turn === 'orange',
                phase === 'finished'
              )}`}
            >
              <div className="flex items-center gap-2">
                {selectedMode === 'vs_tobi' ? (
                  <TobiMascot mood={tobiMood} size="xs" />
                ) : (
                  <BunnyTeamSvg className="w-10 h-10 lg:w-11 lg:h-11 shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <PlayerPawnBadge side="orange" className="w-5 h-5 shrink-0" />
                    <p className="font-display font-black text-xs lg:text-sm xl:text-base text-sky-950 truncate">
                      {orangeName}
                    </p>
                  </div>
                  <p className="text-[11px] lg:text-xs font-bold text-sky-700 tabular-nums">
                    {formatPositionText(orangeIndex)}
                  </p>
                </div>
              </div>
              <div className="mt-1.5 h-2 w-full rounded-full bg-sky-100 overflow-hidden">
                <div
                  className="h-full bg-sky-500 rounded-full transition-all duration-300"
                  style={{ width: `${Math.round((orangeIndex / FINISH_INDEX) * 100)}%` }}
                />
              </div>
              <div className="mt-1.5">
                <PlayerTurnBadge
                  side="right"
                  isActive={turn === 'orange'}
                  finished={phase === 'finished'}
                  mode={selectedMode ?? 'vs_tobi'}
                />
              </div>
            </div>

            {/* Nhân vật TOBI dẫn trò chơi (ở chế độ 2 đội) hoặc đồng hành + Khung câu hỏi cố định */}
            <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-1.5">
              {selectedMode === 'two_teams' && (
                <div className="flex items-center justify-center shrink-0">
                  <TobiMascot mood={tobiMood} size="xs" />
                </div>
              )}
              {comparisonBox}
            </div>
          </aside>
        </div>

        {/* Lớp phủ hộp thoại */}
        {overlayModals}
      </div>
      <AudioUnlockPrompt soundEnabled={soundEnabled} />
      {pauseModalElement}
    </div>
  );
}
