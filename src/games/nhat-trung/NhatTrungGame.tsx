import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronLeft,
  Dices,
  Edit3,
  Play,
  PlayCircle,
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
import {
  calculateStudentFirstTryStars,
  createMatchId,
  type RecordCompletionOptions,
} from '../../utils/achievements';
import type { HintContext } from '../../utils/hintSystemData';
import { useLearningFeedbackController } from '../../utils/learningFeedback';
import { TobiMascot, TobiVectorSvg } from '../../components/TobiMascot';
import { getMediaAsset } from '../../config/mediaAssets';
import { soundEngine } from '../../utils/soundEngine';
import { useGameBgm } from '../../utils/bgmEngine';
import { useGuideVideoMusic } from '../../utils/guideVideoMusic';
import { usePausableGameController } from '../../utils/gamePauseController';
import { useViewportLayout } from '../../utils/useViewportLayout';
import {
  createSmartDiceTracker,
  markSmartDiceCollectionProgress,
  resetSmartDiceTracker,
  type SmartDiceTracker,
} from '../../utils/smartDice';
import {
  createEggBoard,
  findValidEggIds,
  isEggValidForTarget,
  pickRandomValidAdvancedPair,
  rollDiceValues,
  TARGET_EGGS_TO_WIN,
  validateEggBoard,
} from './boardData';
import {
  BunnyTeamSvg,
  ChickTeamSvg,
  DiceFace3D,
  StudentAvatarSvg,
  WickerEggBasket,
} from './EggVisuals';
import { nhatTrungAudio } from './nhatTrungAudio';
import { NhatTrungBoard, type FlyingEggState } from './NhatTrungBoard';
import type { EggBoardData, EggGamePhase, NhatTrungMode, TurnOwner } from './types';

interface NhatTrungGameProps {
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

type PendingResetAction =
  | { type: 'level'; level: DifficultyLevel }
  | { type: 'mode'; mode: NhatTrungMode }
  | { type: 'back_setup' };

const CORRECT_PRAISES = [
  'Chính xác!',
  'Giỏi quá!',
  'Tuyệt vời!',
  'Bé làm tốt lắm!',
] as const;

const TOBI_PREPARE_MS = 1000;
const ROLL_FACE_CHANGE_MS = [0, 250, 520, 800, 1100, 1420, 1760, 2120, 2500, 2900] as const;
const ROLL_DECELERATE_AT_MS = 3000;
const ROLL_DECEL_FACE_1_MS = 3360;
const ROLL_DECEL_FACE_2_MS = 3700;
const ROLL_STOP_AT_MS = 4000;
const RESULT_HOLD_MS = 3000;
const TOBI_THINK_MS = 2200;

/**
 * Trò chơi số 01 – NHẶT TRỨNG (Hoàn thiện cả Mức Cơ bản 1–6 và Mức Nâng cao 2–10).
 * - Mức Cơ bản: 1 xúc xắc (1–6), giữ nguyên toàn bộ bàn chơi, luật chơi & thành tích.
 * - Mức Nâng cao: 2 xúc xắc xanh dương + vàng cam chọn từ 33 cặp hợp lệ (tổng 2–10,
 *   tuyệt đối không vượt quá 10), không hiển thị đáp án trước khi chọn đúng.
 * - Tự động phủ toàn màn hình 100dvh ngay khi vào chơi (16:9 ba cột 20%–60%–20%),
 *   tái sử dụng toàn bộ âm thanh Web Audio API và hiệu ứng sinh động.
 */
export function NhatTrungGame({
  game,
  progress,
  soundEnabled,
  onToggleSound,
  onBackLibrary,
  onViewAchievements,
  onRecordCompletion,
}: NhatTrungGameProps) {
  // Quy trình truy cập: Video hướng dẫn ('guide') -> Chọn mức độ ('choose_level') -> Chọn hình thức ('choose_mode') -> Toàn màn hình ('playing')
  const [stage, setStage] = useState<'guide' | 'choose_level' | 'choose_mode' | 'playing'>('guide');
  const [selectedLevel, setSelectedLevel] = useState<DifficultyLevel>('basic');
  const [selectedMode, setSelectedMode] = useState<NhatTrungMode>('vs_tobi');

  const { width, height, isPortrait, isPhonePortrait, isCompactLandscape } = useViewportLayout();
  const isNarrowPortrait = isPortrait && width < 380;
  const isShortPortrait = isPortrait && height < 640;
  const guideVideoRef = useRef<HTMLVideoElement | null>(null);
  const guideVideoAsset = useMemo(() => getMediaAsset(game.guideVideoKey), [game.guideVideoKey]);

  const stopGuideVideo = useCallback(() => {
    const vid = guideVideoRef.current;
    if (vid) {
      vid.pause();
      vid.currentTime = 0;
    }
  }, []);

  // Tên 2 đội (giáo viên có thể đổi trước khi bắt đầu)
  const [team1Name, setTeam1Name] = useState<string>('Đội Gà Con');
  const [team2Name, setTeam2Name] = useState<string>('Đội Thỏ Trắng');
  const [editingTeams, setEditingTeams] = useState<boolean>(false);

  // Dữ liệu bàn chơi & trạng thái trận đấu
  const [board, setBoard] = useState<EggBoardData>(() => createEggBoard('basic'));
  const [phase, setPhase] = useState<EggGamePhase>('waiting_roll');
  const [turn, setTurn] = useState<TurnOwner>('left');
  const [diceFaces, setDiceFaces] = useState<number[]>([1]);
  const [targetValue, setTargetValue] = useState<number | null>(null);
  const [leftBasket, setLeftBasket] = useState<number[]>([]);
  const [rightBasket, setRightBasket] = useState<number[]>([]);
  const [winner, setWinner] = useState<TurnOwner | null>(null);
  const [earnedStars, setEarnedStars] = useState<number>(1);
  const [matchReward, setMatchReward] = useState<MatchCompletionReward | null>(null);

  useGameBgm(game.id, stage, phase === 'finished' || Boolean(winner));
  useGuideVideoMusic(game.guideVideoKey, guideVideoRef, stage === 'guide', soundEnabled);

  // Hiệu ứng xúc xắc dừng, tăng điểm giỏ trứng, trứng rung & phản hồi TOBI
  const [diceLanded, setDiceLanded] = useState<boolean>(false);
  const [diceMotion, setDiceMotion] = useState<'idle' | 'rolling_slow' | 'decelerating_slow' | 'holding'>('idle');
  const [scorePopSide, setScorePopSide] = useState<TurnOwner | null>(null);
  const [shakingEggId, setShakingEggId] = useState<string | null>(null);
  const [flyingEgg, setFlyingEgg] = useState<FlyingEggState | null>(null);
  const [tobiMood, setTobiMood] = useState<FeedbackMood>('welcome');
  const [tobiMessage, setTobiMessage] = useState<string>('Cùng nhặt trứng nào!');
  const [pendingAction, setPendingAction] = useState<PendingResetAction | null>(null);
  const [learningInfoOpen, setLearningInfoOpen] = useState<boolean>(false);

  // Điều khiển tạm dừng thực sự & quản lý bộ đếm thời gian an toàn
  const pauseCtrl = usePausableGameController();
  const {
    clearAllTimers,
    clearTimeoutTask,
    resetAndClearAll,
    scheduleTimeout,
  } = pauseCtrl;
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

  // Kiểm chứng tính hợp lệ toán học của bàn chơi (dev safeguard)
  const boardCheck = useMemo(() => validateEggBoard(board), [board]);

  // Đồng bộ trạng thái bật/tắt âm thanh với Web Audio engine riêng của trò Nhặt trứng
  useEffect(() => {
    nhatTrungAudio.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // Khóa cuộn nền của trang website trong toàn bộ trải nghiệm toàn màn hình của trò Nhặt trứng
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Hủy toàn bộ bộ đếm, dừng video hướng dẫn và dừng âm thanh đang chạy khi rời trò chơi
  useEffect(() => {
    return () => {
      stopGuideVideo();
      resetAndClearAll();
      nhatTrungAudio.stopAll();
      resetSmartDiceTracker(smartDiceTrackerRef.current);
    };
  }, [resetAndClearAll, stopGuideVideo]);

  const leftName = selectedMode === 'vs_tobi' ? 'Bé' : team1Name.trim() || 'Đội Gà Con';
  const rightName = selectedMode === 'vs_tobi' ? 'TOBI' : team2Name.trim() || 'Đội Thỏ Trắng';
  const isAdvanced = selectedLevel === 'advanced';

  const isMatchInProgress =
    stage === 'playing' &&
    phase !== 'finished' &&
    (leftBasket.length > 0 || rightBasket.length > 0 || targetValue !== null || phase !== 'waiting_roll');

  const startFreshMatch = useCallback(
    (level: DifficultyLevel, mode: NhatTrungMode, enterBoard = true) => {
      resetAndClearAll();
      nhatTrungAudio.stopAll();
      nhatTrungAudio.unlock();
      recordedWinRef.current = false;
      matchIdRef.current = createMatchId(game.id, level);
      taskCounterRef.current = 0;
      currentTaskKeyRef.current = '';
      finalActiveElapsedMsRef.current = 0;
      resetLearningMatch();
      resetSmartDiceTracker(smartDiceTrackerRef.current);

      const freshBoard = createEggBoard(level);
      setSelectedLevel(level);
      setSelectedMode(mode);
      setBoard(freshBoard);
      setPhase('waiting_roll');
      setTurn('left');
      setDiceFaces(level === 'advanced' ? [1, 1] : [1]);
      setDiceLanded(false);
      setDiceMotion('idle');
      setScorePopSide(null);
      setTargetValue(null);
      setLeftBasket([]);
      setRightBasket([]);
      setWinner(null);
      setEarnedStars(1);
      setMatchReward(null);
      setShakingEggId(null);
      setFlyingEgg(null);
      setEditingTeams(false);
      setPendingAction(null);
      setTobiMood('welcome');
      setTobiMessage(
        mode === 'vs_tobi' ? 'Đến lượt bé rồi!' : `Đến lượt ${team1Name.trim() || 'Đội Gà Con'}!`
      );

      if (enterBoard) {
        setStage('playing');
      }
    },
    [game.id, resetAndClearAll, resetLearningMatch, team1Name]
  );

  // Chuyển sang lượt tiếp theo (không cuộn trang, không làm dịch chuyển bàn chơi)
  const advanceTurn = useCallback(
    (nextOwner: TurnOwner, modeSnapshot: NhatTrungMode) => {
      setTurn(nextOwner);
      setTargetValue(null);
      setShakingEggId(null);
      setFlyingEgg(null);
      setDiceLanded(false);
      setDiceMotion('idle');
      clearLearningSideTask(nextOwner);

      if (modeSnapshot === 'vs_tobi' && nextOwner === 'right') {
        setPhase('tobi_thinking');
        setTobiMood('welcome');
        setTobiMessage('Đến lượt TOBI nhé!');
      } else {
        setPhase('waiting_roll');
        setTobiMood('welcome');
        setTobiMessage(
          modeSnapshot === 'vs_tobi'
            ? 'Đến lượt bé rồi!'
            : `Đến lượt ${
                nextOwner === 'left'
                  ? team1Name.trim() || 'Đội Gà Con'
                  : team2Name.trim() || 'Đội Thỏ Trắng'
              }!`
        );
      }
    },
    [clearLearningSideTask, team1Name, team2Name]
  );

  // Thực hiện hiệu ứng ngôi sao lấp lánh, trứng nảy bay về giỏ, tăng điểm & kiểm tra thắng 6/6
  const collectValidEgg = useCallback(
    (
      eggId: string,
      collector: TurnOwner,
      currentBoard: EggBoardData,
      currentLeft: number[],
      currentRight: number[],
      modeSnapshot: NhatTrungMode,
      levelSnapshot: DifficultyLevel,
      rolledDiceSnapshot: number[]
    ) => {
      const cell = currentBoard.cellMap[eggId];
      if (!cell || cell.picked) return;
      markSmartDiceCollectionProgress(smartDiceTrackerRef.current);

      const patternIndex = cell.eggPatternIndex ?? 0;
      const startY = cell.center.y + (cell.orientation === 'up' ? 3 : -3);

      // Phát ngay giai điệu "Ting ting ting!" đi lên trong trẻo (0.5–1 giây)
      nhatTrungAudio.playEggCorrectTing();

      const randomPraise =
        CORRECT_PRAISES[Math.floor(Math.random() * CORRECT_PRAISES.length)];

      // Mức nâng cao: sau khi chọn đúng, hiển thị ngắn gọn phép cộng đúng (ví dụ: "3 + 5 = 8. Chính xác!")
      const equationPrefix =
        levelSnapshot === 'advanced' && rolledDiceSnapshot.length === 2
          ? `${rolledDiceSnapshot[0]} + ${rolledDiceSnapshot[1]} = ${
              rolledDiceSnapshot[0] + rolledDiceSnapshot[1]
            }. `
          : '';

      setPhase('flying_egg');
      setTobiMood('correct');
      setTobiMessage(
        modeSnapshot === 'vs_tobi' && collector === 'right'
          ? `${equationPrefix}TOBI tìm thấy 1 quả trứng!`
          : `${equationPrefix}${randomPraise}`
      );
      setFlyingEgg({
        eggId,
        patternIndex,
        startX: cell.center.x,
        startY,
        targetSide: collector,
      });

      scheduleTimeout(() => {
        const updatedCells = currentBoard.cells.map((c) =>
          c.id === eggId ? { ...c, picked: true } : c
        );
        const updatedMap: Record<string, (typeof updatedCells)[number]> = {};
        for (const c of updatedCells) {
          updatedMap[c.id] = c;
        }
        const nextBoard: EggBoardData = {
          ...currentBoard,
          cells: updatedCells,
          cellMap: updatedMap,
        };

        const nextLeft =
          collector === 'left' ? [...currentLeft, patternIndex] : currentLeft;
        const nextRight =
          collector === 'right' ? [...currentRight, patternIndex] : currentRight;

        setBoard(nextBoard);
        setLeftBasket(nextLeft);
        setRightBasket(nextRight);
        setFlyingEgg(null);

        // Hiệu ứng tăng điểm sinh động trên bộ đếm trứng
        setScorePopSide(collector);
        scheduleTimeout(() => {
          setScorePopSide((cur) => (cur === collector ? null : cur));
        }, 480);

        // Kiểm tra điều kiện chiến thắng 6/6
        const collectorCount = collector === 'left' ? nextLeft.length : nextRight.length;
        if (collectorCount >= TARGET_EGGS_TO_WIN) {
          finalActiveElapsedMsRef.current = pauseCtrl.getActiveElapsedMs();
          setPhase('finished');
          setWinner(collector);

          // Phát giai điệu chiến thắng vui tươi ~2.5 giây
          nhatTrungAudio.playVictoryFanfare();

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
                didWin: collector === 'left',
              });
              setMatchReward(reward ?? null);
            }
            if (collector === 'left') {
              setTobiMood('complete');
              setTobiMessage('Tuyệt vời! Bé đã chiến thắng!');
            } else {
              setTobiMood('encourage');
              setTobiMessage('Bạn đã rất cố gắng! Cùng Tô bi thử lại nhé!');
            }
          } else {
            setTobiMood('complete');
            const winLabel =
              collector === 'left'
                ? team1Name.trim() || 'Đội Gà Con'
                : team2Name.trim() || 'Đội Thỏ Trắng';
            setTobiMessage(`Chúc mừng ${winLabel} đã chiến thắng!`);
          }
          return;
        }

        setPhase('switching_turn');
        const nextOwner: TurnOwner = collector === 'left' ? 'right' : 'left';
        // Giữ thời gian ngắn để học sinh kịp nhìn phép cộng đúng ở mức nâng cao trước khi chuyển lượt
        scheduleTimeout(
          () => {
            advanceTurn(nextOwner, modeSnapshot);
          },
          levelSnapshot === 'advanced' ? 620 : 380
        );
      }, 700);
    },
    [
      advanceTurn,
      game.id,
      getLearningStatsSnapshot,
      onRecordCompletion,
      pauseCtrl,
      scheduleTimeout,
      team1Name,
      team2Name,
    ]
  );

  // Xử lý gieo xúc xắc chậm rãi chuẩn 7 giây (3s lăn + 1s giảm tốc + Ting! + 3s giữ kết quả)
  // Xác định trước cặp kết quả hợp lệ (từ 33 cặp <= 10 cho mức nâng cao) trước khi chạy hiệu ứng!
  const executeDiceRoll = useCallback(
    (
      roller: TurnOwner,
      currentBoard: EggBoardData,
      currentLeft: number[],
      currentRight: number[],
      modeSnapshot: NhatTrungMode,
      levelSnapshot: DifficultyLevel
    ) => {
      // Xác định kết quả hợp lệ NGAY TRƯỚC hiệu ứng gieo (tuyệt đối không đổi kết quả sau khi dừng)
      const predeterminedRoll = rollDiceValues(
        levelSnapshot,
        currentBoard,
        smartDiceTrackerRef.current
      );

      const rollPreviewFaces = (avoidTarget?: number): number[] => {
        if (levelSnapshot === 'advanced') {
          let pair = pickRandomValidAdvancedPair();
          for (let i = 0; i < 6 && avoidTarget !== undefined && pair[0] + pair[1] === avoidTarget; i++) {
            pair = pickRandomValidAdvancedPair();
          }
          return [pair[0], pair[1]];
        }
        let face = Math.floor(Math.random() * 6) + 1;
        for (let i = 0; i < 6 && avoidTarget !== undefined && face === avoidTarget; i++) {
          face = Math.floor(Math.random() * 6) + 1;
        }
        return [face];
      };

      setPhase('rolling');
      setDiceMotion('rolling_slow');
      setTargetValue(null);
      setShakingEggId(null);
      setDiceLanded(false);
      setTobiMood('welcome');
      setTobiMessage(
        modeSnapshot === 'vs_tobi' && roller === 'right'
          ? 'TOBI đang gieo xúc xắc...'
          : 'Xúc xắc đang lăn, cùng quan sát nhé!'
      );

      // Phát một chuỗi âm thanh "lộc cộc, lộc cộc" giảm tốc dần đồng bộ
      nhatTrungAudio.playDiceRollSequence();

      // Giai đoạn 1 (0 -> 3000ms): Lăn chậm, đổi mặt giãn thưa dần
      ROLL_FACE_CHANGE_MS.forEach((delayMs, idx) => {
        scheduleTimeout(() => {
          const avoid = idx >= ROLL_FACE_CHANGE_MS.length - 3 ? predeterminedRoll.targetValue : undefined;
          setDiceFaces(rollPreviewFaces(avoid));
        }, delayMs);
      });

      // Giai đoạn 2 (3000 -> 4000ms): Giảm tốc mượt từ từ trước khi dừng
      scheduleTimeout(() => {
        setDiceMotion('decelerating_slow');
      }, ROLL_DECELERATE_AT_MS);

      scheduleTimeout(() => {
        setDiceFaces(rollPreviewFaces(predeterminedRoll.targetValue));
      }, ROLL_DECEL_FACE_1_MS);

      scheduleTimeout(() => {
        setDiceFaces(rollPreviewFaces(predeterminedRoll.targetValue));
      }, ROLL_DECEL_FACE_2_MS);

      // Giai đoạn 3 (4000 -> 7000ms): Dừng hẳn tại kết quả, phát "Ting!" & giữ kết quả đủ 3 giây
      scheduleTimeout(() => {
        setDiceFaces(predeterminedRoll.dice);
        setTargetValue(predeterminedRoll.targetValue);
        setDiceLanded(true);
        setDiceMotion('holding');
        setPhase('holding_result');

        nhatTrungAudio.playDiceStopTing();
        setTobiMood('welcome');
        setTobiMessage('Cùng đếm chấm trên xúc xắc nhé!');

        scheduleTimeout(() => {
          setDiceLanded(false);
        }, 360);

        scheduleTimeout(() => {
          setDiceMotion('idle');
          const validIds = findValidEggIds(currentBoard, predeterminedRoll.targetValue);

          if (validIds.length === 0) {
            setPhase('no_match');
            scheduleTimeout(() => {
              nhatTrungAudio.playNoMatchTurnSwitch();
            }, 220);
            setTobiMood('encourage');
            setTobiMessage('Không còn trứng phù hợp. Chuyển lượt nhé!');
            scheduleTimeout(() => {
              const nextOwner: TurnOwner = roller === 'left' ? 'right' : 'left';
              advanceTurn(nextOwner, modeSnapshot);
            }, 1500);
            return;
          }

          if (modeSnapshot === 'vs_tobi' && roller === 'right') {
            setPhase('tobi_thinking');
            setTobiMood('welcome');
            setTobiMessage(
              levelSnapshot === 'advanced'
                ? 'TOBI đang tính tổng hai xúc xắc...'
                : 'TOBI đang quan sát bàn chơi...'
            );
            scheduleTimeout(() => {
              const pickedId = validIds[Math.floor(Math.random() * validIds.length)];
              collectValidEgg(
                pickedId,
                'right',
                currentBoard,
                currentLeft,
                currentRight,
                modeSnapshot,
                levelSnapshot,
                predeterminedRoll.dice
              );
            }, TOBI_THINK_MS);
            return;
          }

          // Lượt người chơi / đội chơi -> Chờ tự tính tổng và chọn trứng (KHÔNG hiển thị tổng hay gợi ý)
          taskCounterRef.current += 1;
          currentTaskKeyRef.current = `nhat-trung-${roller}-${taskCounterRef.current}-${predeterminedRoll.targetValue}`;
          clearLearningBanner();
          setPhase('waiting_pick');
          setTobiMood('welcome');
          setTobiMessage(
            levelSnapshot === 'advanced'
              ? 'Hãy cộng số chấm hai xúc xắc rồi chọn trứng nhé!'
              : 'Hãy đếm chấm và chọn 1 quả trứng nhé!'
          );
        }, RESULT_HOLD_MS);
      }, ROLL_STOP_AT_MS);
    },
    [
      advanceTurn,
      clearLearningBanner,
      collectValidEgg,
      scheduleTimeout,
    ]
  );

  // Tự động kích hoạt lượt chơi của TOBI khi chuyển sang TOBI
  useEffect(() => {
    if (
      stage !== 'playing' ||
      selectedMode !== 'vs_tobi' ||
      turn !== 'right' ||
      phase !== 'tobi_thinking' ||
      targetValue !== null
    ) {
      return;
    }

    const id = scheduleTimeout(() => {
      executeDiceRoll(
        'right',
        board,
        leftBasket,
        rightBasket,
        selectedMode,
        selectedLevel
      );
    }, TOBI_PREPARE_MS);

    return () => {
      clearTimeoutTask(id);
    };
  }, [
    stage,
    selectedMode,
    selectedLevel,
    turn,
    phase,
    targetValue,
    board,
    leftBasket,
    rightBasket,
    clearTimeoutTask,
    executeDiceRoll,
    scheduleTimeout,
  ]);

  // Hỗ trợ phím Esc mở cửa sổ tạm dừng khi đang ở trên bàn chơi
  useEffect(() => {
    if (
      stage !== 'playing' ||
      phase === 'finished' ||
      Boolean(winner) ||
      Boolean(pendingAction) ||
      editingTeams
    ) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || pauseCtrl.isPausedRef.current) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      e.preventDefault();
      soundEngine.playClick();
      pauseCtrl.pauseGame();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, phase, winner, pendingAction, editingTeams, pauseCtrl]);

  // Người chơi nhấn nút "GIEO XÚC XẮC"
  const handleHumanRoll = () => {
    if (pauseCtrl.isPausedRef.current) return;
    if (stage !== 'playing' || phase !== 'waiting_roll') return;
    if (selectedMode === 'vs_tobi' && turn === 'right') return;
    nhatTrungAudio.unlock();
    setEditingTeams(false);
    executeDiceRoll(
      turn,
      board,
      leftBasket,
      rightBasket,
      selectedMode,
      selectedLevel
    );
  };

  // Người chơi nhấn chọn một quả trứng trên bàn chơi
  const handleSelectEgg = (eggId: string) => {
    if (pauseCtrl.isPausedRef.current) return;
    if (stage !== 'playing') return;
    if (phase !== 'waiting_pick' || targetValue === null) return;
    if (selectedMode === 'vs_tobi' && turn === 'right') return;

    const eggCell = board.cellMap[eggId];
    if (!eggCell || eggCell.type !== 'egg' || eggCell.picked) return;

    nhatTrungAudio.unlock();
    setPhase('checking');

    const isValid = isEggValidForTarget(board, eggId, targetValue);
    const taskKey = currentTaskKeyRef.current || `egg-${turn}-${targetValue}`;
    const isHumanSide = selectedMode === 'two_teams' || turn === 'left';

    if (isValid) {
      recordLearningCorrect({
        side: turn,
        taskKey,
        isHuman: isHumanSide,
        countTowardsEval: selectedMode === 'two_teams' || turn === 'left',
      });
      collectValidEgg(
        eggId,
        turn,
        board,
        leftBasket,
        rightBasket,
        selectedMode,
        selectedLevel,
        diceFaces
      );
    } else {
      // Chọn sai: tiếng "boop" nhẹ nhàng, trứng rung nhẹ, không tiết lộ đáp án, cho chọn lại
      nhatTrungAudio.playEggWrongBoop();
      recordLearningWrong({
        side: turn,
        taskKey,
        isHuman: isHumanSide,
        playSound: false,
      });
      setShakingEggId(eggId);
      setTobiMood('retry');
      setTobiMessage(selectedLevel === 'advanced' ? 'Bé hãy tính lại nhé!' : 'Bạn thử lại nhé!');
      setPhase('waiting_pick');
      scheduleTimeout(() => {
        setShakingEggId((current) => (current === eggId ? null : current));
      }, 450);
    }
  };

  const handleSoundButtonClick = () => {
    nhatTrungAudio.unlock();
    if (soundEnabled) {
      nhatTrungAudio.stopAll();
    }
    onToggleSound();
  };

  // Xử lý đổi mức độ / hình thức chơi (có xác nhận nếu đang chơi dở)
  const requestLevelChange = (nextLevel: DifficultyLevel) => {
    nhatTrungAudio.unlock();
    soundEngine.playClick();
    if (isMatchInProgress) {
      setPendingAction({ type: 'level', level: nextLevel });
      return;
    }
    setSelectedLevel(nextLevel);
    setStage('choose_mode');
  };

  const requestModeChange = (nextMode: NhatTrungMode) => {
    nhatTrungAudio.unlock();
    soundEngine.playClick();
    if (isMatchInProgress && nextMode !== selectedMode) {
      setPendingAction({ type: 'mode', mode: nextMode });
      return;
    }
    startFreshMatch(selectedLevel, nextMode, true);
  };

  const requestBackToSetup = () => {
    soundEngine.playClick();
    if (isMatchInProgress) {
      setPendingAction({ type: 'back_setup' });
    } else {
      resetAndClearAll();
      nhatTrungAudio.stopAll();
      setStage('guide');
    }
  };

  const confirmPendingAction = () => {
    if (!pendingAction) return;
    soundEngine.playClick();
    const action = pendingAction;
    setPendingAction(null);
    if (action.type === 'level') {
      startFreshMatch(action.level, selectedMode, true);
    } else if (action.type === 'mode') {
      startFreshMatch(selectedLevel, action.mode, true);
    } else if (action.type === 'back_setup') {
      resetAndClearAll();
      nhatTrungAudio.stopAll();
      resetSmartDiceTracker(smartDiceTrackerRef.current);
      setStage('guide');
    }
  };

  const handleBackToLibrary = () => {
    stopGuideVideo();
    soundEngine.playClick();
    resetAndClearAll();
    nhatTrungAudio.stopAll();
    onBackLibrary(game.volume);
  };

  const canHumanRoll =
    stage === 'playing' &&
    phase === 'waiting_roll' &&
    !(selectedMode === 'vs_tobi' && turn === 'right');

  const canHumanPickEgg =
    stage === 'playing' &&
    phase === 'waiting_pick' &&
    targetValue !== null &&
    !(selectedMode === 'vs_tobi' && turn === 'right');

  const canEditTeamNames =
    stage === 'playing' &&
    selectedMode === 'two_teams' &&
    phase === 'waiting_roll' &&
    leftBasket.length === 0 &&
    rightBasket.length === 0 &&
    targetValue === null;

  const remainingEggsCount = board.cells.filter((c) => c.type === 'egg' && !c.picked).length;
  const activeTurnLabel =
    phase === 'finished'
      ? 'Kết thúc ván chơi'
      : turn === 'left'
        ? `Lượt: ${leftName}`
        : `Lượt: ${rightName}`;

  const rollButtonLabel =
    phase === 'rolling'
      ? 'Đang gieo...'
      : phase === 'holding_result'
        ? 'Quan sát...'
        : phase === 'tobi_thinking'
          ? 'Lượt TOBI'
          : phase === 'waiting_pick'
            ? 'Chọn trứng'
            : 'GIEO XÚC XẮC';

  const activeLevelProgress = progress?.[selectedLevel];

  // =========================================================================
  // GIAI ĐOẠN 1: MÀN HÌNH VIDEO HƯỚNG DẪN GỌN TRONG 1 MÀN HÌNH (KHÔNG CUỘN)
  // Thứ tự: Nút quay lại nhỏ (trên trái) -> Tiêu đề NHẶT TRỨNG -> Video 16:9 -> Nút CHƠI NGAY
  // =========================================================================
  if (stage === 'guide') {
    const videoSrc =
      guideVideoAsset.src ?? '/assets/aistudio/H__ng_d_n_tr__ch_i_Nh_t_tr_ng_fbd7ca88.mp4';

    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#F0F9FF] via-[#F6FCEE] to-[#FFFDF4] flex flex-col overflow-y-auto pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
        <div className="flex-1 w-full max-w-3xl mx-auto px-2.5 sm:px-6 py-2 sm:py-4 flex flex-col items-center justify-between gap-1.5 sm:gap-3">
          {/* Thanh trên cùng: Nút quay lại nhỏ ở góc trên bên trái */}
          <div className="w-full flex items-center justify-between gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleBackToLibrary}
              aria-label="Quay lại kho trò chơi"
              className="min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-slate-800 font-display font-extrabold text-[11px] sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Quay lại</span>
            </button>

            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              <LearningInfoButton
                className="!min-h-[40px] !px-2 sm:!px-3 !text-[11px] sm:!text-sm"
                onClick={() => {
                  const vid = guideVideoRef.current;
                  if (vid && !vid.paused) vid.pause();
                  soundEngine.playClick();
                  setLearningInfoOpen(true);
                }}
              />
              <button
                type="button"
                onClick={handleSoundButtonClick}
                aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                className="min-w-[40px] min-h-[40px] px-2 sm:px-2.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-800 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer shrink-0"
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

          {/* Khu trung tâm: Tiêu đề NHẶT TRỨNG -> Video 16:9 -> Nút CHƠI NGAY (luôn trọn trong 1 màn hình) */}
          <div
            className={`w-full flex-1 min-h-0 flex flex-col items-center justify-center ${
              isCompactLandscape ? 'gap-1.5' : 'gap-2.5 sm:gap-4'
            }`}
          >
            <h1
              className={`font-display font-black tracking-tight text-sky-950 text-center leading-tight shrink-0 ${
                isCompactLandscape ? 'text-lg sm:text-2xl' : 'text-2xl sm:text-3xl'
              }`}
            >
              NHẶT TRỨNG
            </h1>

            {/* Khung video ngang 16:9 (480–540px trên máy tính, tự co giãn theo chiều rộng & dvh) */}
            <div className="nhat-trung-guide-video rounded-2xl sm:rounded-3xl border-[3px] border-sky-200 bg-sky-950 shadow-lg shadow-sky-200/60 overflow-hidden shrink-0">
              <video
                ref={guideVideoRef}
                src={videoSrc}
                controls
                playsInline
                preload="metadata"
                aria-label="Video TOBI hướng dẫn chơi trò Nhặt trứng"
                className="w-full h-full object-contain block bg-sky-950"
              />
            </div>

            {/* Nút CHƠI NGAY nổi bật ngay bên dưới video */}
            <button
              type="button"
              onClick={() => {
                stopGuideVideo();
                nhatTrungAudio.unlock();
                soundEngine.playClick();
                setStage('choose_level');
              }}
              className={`${
                isCompactLandscape ? 'min-h-[44px] px-7 py-2 text-base' : 'min-h-[50px] sm:min-h-[56px] px-8 sm:px-11 py-2.5 text-base sm:text-xl'
              } rounded-2xl bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 active:scale-95 text-white font-display font-black tracking-wide inline-flex items-center justify-center gap-2.5 shadow-lg shadow-emerald-600/25 transition-transform duration-150 cursor-pointer shrink-0`}
            >
              <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-current shrink-0" />
              <span>CHƠI NGAY</span>
            </button>
          </div>

          {/* Khoảng đệm nhỏ cân đối phần chân */}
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
  // GIAI ĐOẠN 2: CHỌN MỨC ĐỘ (CƠ BẢN – BÉ LÀM QUEN / NÂNG CAO – BÉ CHINH PHỤC)
  // (Video hướng dẫn đã được ẩn hoàn toàn)
  // =========================================================================
  if (stage === 'choose_level') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#F0F9FF] via-[#F6FCEE] to-[#FFFDF4] flex flex-col overflow-y-auto pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-2.5 sm:py-5 flex flex-col items-center justify-between gap-2 sm:gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setStage('guide');
              }}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Xem lại video</span>
            </button>

            <button
              type="button"
              onClick={handleSoundButtonClick}
              aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              className="min-w-[40px] min-h-[40px] px-2.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-800 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-sky-600" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
              <span className="hidden sm:inline">{soundEnabled ? 'Âm thanh' : 'Đã tắt'}</span>
            </button>
          </div>

          <div
            className={`w-full flex-1 flex flex-col items-center justify-center ${
              isCompactLandscape ? 'gap-2.5' : 'gap-4 sm:gap-6'
            }`}
          >
            <div className="flex flex-col items-center text-center gap-1">
              <TobiMascot mood="welcome" size={isCompactLandscape ? 'xs' : 'sm'} />
              <h1
                className={`font-display font-black text-slate-900 ${
                  isCompactLandscape ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
                }`}
              >
                NHẶT TRỨNG
              </h1>
              <p className="font-display text-sm sm:text-lg font-extrabold text-sky-800">
                Chọn mức độ chơi
              </p>
            </div>

            <div
              className={`w-full max-w-2xl grid ${
                isCompactLandscape
                  ? 'grid-cols-2 gap-2.5'
                  : 'grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4'
              }`}
            >
              <button
                type="button"
                onClick={() => requestLevelChange('basic')}
                className={`group rounded-3xl bg-white hover:bg-emerald-50 active:scale-[0.98] border-2 border-emerald-400 shadow-md flex flex-col items-center justify-center text-center gap-1.5 sm:gap-2 transition-all cursor-pointer ${
                  isCompactLandscape
                    ? 'min-h-[96px] p-3'
                    : 'min-h-[108px] sm:min-h-[136px] p-4 sm:p-5'
                }`}
              >
                <span className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Star className="w-5 h-5 sm:w-6 sm:h-6 fill-current" />
                </span>
                <span className="font-display text-base sm:text-xl font-black text-emerald-950 leading-tight">
                  CƠ BẢN – BÉ LÀM QUEN
                </span>
                <span className="text-xs sm:text-sm font-semibold text-emerald-700">
                  1 xúc xắc · Số từ 1 đến 6
                </span>
                {(progress?.basic.plays ?? 0) > 0 && (
                  <StarRewardStrip earned={progress?.basic.bestStars ?? 0} total={3} size="sm" />
                )}
              </button>

              <button
                type="button"
                onClick={() => requestLevelChange('advanced')}
                className={`group rounded-3xl bg-white hover:bg-amber-50 active:scale-[0.98] border-2 border-amber-400 shadow-md flex flex-col items-center justify-center text-center gap-1.5 sm:gap-2 transition-all cursor-pointer ${
                  isCompactLandscape
                    ? 'min-h-[96px] p-3'
                    : 'min-h-[108px] sm:min-h-[136px] p-4 sm:p-5'
                }`}
              >
                <span className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Trophy className="w-5 h-5 sm:w-6 sm:h-6" />
                </span>
                <span className="font-display text-base sm:text-xl font-black text-amber-950 leading-tight">
                  NÂNG CAO – BÉ CHINH PHỤC
                </span>
                <span className="text-xs sm:text-sm font-semibold text-amber-800">
                  2 xúc xắc · Cộng tổng đến 10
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
  // GIAI ĐOẠN 3: CHỌN HÌNH THỨC CHƠI (CHƠI CÙNG TOBI / THI ĐẤU HAI ĐỘI)
  // Chọn xong tự động vào ngay bàn chơi toàn màn hình 16:9!
  // =========================================================================
  if (stage === 'choose_mode') {
    return (
      <div className="fixed inset-0 z-50 w-full h-[100dvh] bg-gradient-to-b from-[#F0F9FF] via-[#F6FCEE] to-[#FFFDF4] flex flex-col overflow-y-auto pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
        <div className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-2.5 sm:py-5 flex flex-col items-center justify-between gap-2 sm:gap-3">
          <div className="w-full flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setStage('choose_level');
              }}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-slate-800 font-display font-extrabold text-xs sm:text-sm inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Chọn mức độ</span>
            </button>

            <button
              type="button"
              onClick={handleSoundButtonClick}
              aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              className="min-w-[40px] min-h-[40px] px-2.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-800 inline-flex items-center justify-center gap-1 text-xs font-bold shadow-2xs transition-colors cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-sky-600" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
              <span className="hidden sm:inline">{soundEnabled ? 'Âm thanh' : 'Đã tắt'}</span>
            </button>
          </div>

          <div
            className={`w-full flex-1 flex flex-col items-center justify-center ${
              isCompactLandscape ? 'gap-2.5' : 'gap-4 sm:gap-6'
            }`}
          >
            <div className="flex flex-col items-center text-center gap-1">
              <p
                className={`font-display text-xs sm:text-sm font-black tracking-wide ${
                  isAdvanced ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                {isAdvanced ? 'NÂNG CAO – BÉ CHINH PHỤC' : 'CƠ BẢN – BÉ LÀM QUEN'}
              </p>
              <h1
                className={`font-display font-black text-slate-900 ${
                  isCompactLandscape ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
                }`}
              >
                Chọn hình thức chơi
              </h1>
            </div>

            <div
              className={`w-full max-w-2xl grid ${
                isCompactLandscape
                  ? 'grid-cols-2 gap-2.5'
                  : 'grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4'
              }`}
            >
              <button
                type="button"
                onClick={() => requestModeChange('vs_tobi')}
                className={`group rounded-3xl bg-sky-50 hover:bg-sky-100/90 active:scale-[0.98] border-2 border-sky-400 shadow-md flex flex-col items-center justify-center text-center gap-1.5 sm:gap-2 transition-all cursor-pointer ${
                  isCompactLandscape
                    ? 'min-h-[96px] p-3'
                    : 'min-h-[108px] sm:min-h-[132px] p-4 sm:p-5'
                }`}
              >
                <div className="flex items-center -space-x-2">
                  <StudentAvatarSvg className="w-10 h-10 sm:w-12 sm:h-12" />
                  <TobiMascot size="xs" />
                </div>
                <span className="font-display text-base sm:text-xl font-black text-sky-950 leading-tight">
                  Chơi cùng TOBI
                </span>
                <span className="text-xs sm:text-sm font-semibold text-sky-700">
                  Bé thi nhặt trứng với TOBI
                </span>
              </button>

              <button
                type="button"
                onClick={() => requestModeChange('two_teams')}
                className={`group rounded-3xl bg-amber-50 hover:bg-amber-100/90 active:scale-[0.98] border-2 border-amber-400 shadow-md flex flex-col items-center justify-center text-center gap-1.5 sm:gap-2 transition-all cursor-pointer ${
                  isCompactLandscape
                    ? 'min-h-[96px] p-3'
                    : 'min-h-[108px] sm:min-h-[132px] p-4 sm:p-5'
                }`}
              >
                <div className="flex items-center -space-x-2">
                  <ChickTeamSvg className="w-10 h-10 sm:w-12 sm:h-12" />
                  <BunnyTeamSvg className="w-10 h-10 sm:w-12 sm:h-12" />
                </div>
                <span className="font-display text-base sm:text-xl font-black text-amber-950 leading-tight">
                  Thi đấu hai đội
                </span>
                <span className="text-xs sm:text-sm font-semibold text-amber-800">
                  Đội Gà Con &amp; Đội Thỏ Trắng
                </span>
              </button>
            </div>

            {(activeLevelProgress?.plays ?? 0) > 0 && (
              <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-600">
                <span className="font-semibold">
                  Thành tích mức {isAdvanced ? 'Nâng cao' : 'Cơ bản'}:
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
  // CÁC HỘP THOẠI NỔI DÙNG CHUNG (XÁC NHẬN ĐỔI CHẾ ĐỘ, ĐỔI TÊN ĐỘI, CHIẾN THẮNG)
  // Hiển thị dạng lớp phủ tạm thời, không thay đổi chiều cao hay xê dịch bàn chơi
  // =========================================================================
  const overlayModals = (
    <>
      {pendingAction && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-label="Xác nhận bắt đầu ván mới"
          className="absolute inset-0 z-30 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-3"
        >
          <div className="w-full max-w-sm max-h-[calc(100dvh-24px)] overflow-y-auto overscroll-contain rounded-2xl bg-white border-2 border-amber-300 p-4 shadow-xl text-center space-y-3">
            <p className="font-display font-black text-base text-slate-900">
              Ván chơi đang diễn ra. Em có muốn bắt đầu ván mới không?
            </p>
            <div className="flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={confirmPendingAction}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-display font-extrabold text-sm whitespace-nowrap cursor-pointer"
              >
                Đồng ý
              </button>
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-display font-bold text-sm whitespace-nowrap cursor-pointer"
              >
                Chơi tiếp
              </button>
            </div>
          </div>
        </div>
      )}

      {editingTeams && canEditTeamNames && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Đổi tên hai đội"
          className="absolute inset-0 z-30 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-3"
        >
          <div className="w-full max-w-md max-h-[calc(100dvh-24px)] overflow-y-auto overscroll-contain rounded-2xl bg-white border-2 border-amber-300 p-4 shadow-xl space-y-3">
            <p className="font-display font-black text-base text-slate-900">
              Đặt tên cho 2 đội thi đấu
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-bold text-amber-800">Tên Đội 1 (Vàng cam)</span>
                <input
                  type="text"
                  maxLength={24}
                  value={team1Name}
                  onChange={(e) => setTeam1Name(e.target.value)}
                  className="mt-1 w-full min-h-[44px] px-3 rounded-xl border border-amber-300 bg-amber-50/40 text-sm font-bold text-slate-900 focus:outline-2 focus:outline-amber-500"
                />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-sky-800">Tên Đội 2 (Xanh dương)</span>
                <input
                  type="text"
                  maxLength={24}
                  value={team2Name}
                  onChange={(e) => setTeam2Name(e.target.value)}
                  className="mt-1 w-full min-h-[44px] px-3 rounded-xl border border-sky-300 bg-sky-50/40 text-sm font-bold text-slate-900 focus:outline-2 focus:outline-sky-500"
                />
              </label>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setEditingTeams(false);
                }}
                className="min-h-[44px] px-5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-extrabold text-sm cursor-pointer"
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
        gameTitle="NHẶT TRỨNG"
        level={selectedLevel}
        mode={selectedMode}
        outcome={winner === 'right' ? 'right' : 'left'}
        leftSide={{
          name: leftName,
          avatar:
            selectedMode === 'vs_tobi' ? (
              <StudentAvatarSvg className="w-6 h-6" />
            ) : (
              <ChickTeamSvg className="w-6 h-6" />
            ),
          countLabel: `${leftBasket.length}/${TARGET_EGGS_TO_WIN} trứng`,
        }}
        rightSide={{
          name: rightName,
          avatar:
            selectedMode === 'vs_tobi' ? (
              <TobiMascot mood="welcome" size="xs" className="!w-6 !h-6" />
            ) : (
              <BunnyTeamSvg className="w-6 h-6" />
            ),
          countLabel: `${rightBasket.length}/${TARGET_EGGS_TO_WIN} trứng`,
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
          soundEngine.playClick();
          startFreshMatch(selectedLevel, selectedMode, true);
        }}
        onViewAchievements={
          onViewAchievements
            ? () => {
                stopGuideVideo();
                resetAndClearAll();
                nhatTrungAudio.stopAll();
                soundEngine.playClick();
                onViewAchievements();
              }
            : undefined
        }
        onChangeLevel={() => {
          soundEngine.playClick();
          resetAndClearAll();
          nhatTrungAudio.stopAll();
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
        soundEngine.playClick();
        pauseCtrl.resumeGame();
      }}
      onConfirmRestart={() => {
        soundEngine.playClick();
        resetAndClearAll();
        nhatTrungAudio.stopAll();
        startFreshMatch(selectedLevel, selectedMode, true);
      }}
      onConfirmExit={() => {
        stopGuideVideo();
        soundEngine.playClick();
        resetAndClearAll();
        nhatTrungAudio.stopAll();
        onBackLibrary(game.volume);
      }}
    />
  );

  const nextModeToSwitch: NhatTrungMode =
    selectedMode === 'vs_tobi' ? 'two_teams' : 'vs_tobi';

  const activeHintContext: HintContext | null =
    targetValue !== null
      ? {
          gameId: game.id,
          level: selectedLevel,
          dieValue: diceFaces[0] ?? 1,
          dicePair: isAdvanced ? [diceFaces[0] ?? 1, diceFaces[1] ?? 1] : undefined,
        }
      : null;

  // Cụm xúc xắc dùng chung: 1 xúc xắc trắng (Cơ bản) hoặc 2 xúc xắc Xanh dương + Vàng cam có dấu + (Nâng cao)
  const renderDiceCluster = (context: 'stage16x9' | 'portrait' | 'phoneLandscape') => {
    if (!isAdvanced) {
      return (
        <div
          className={
            context === 'stage16x9'
              ? 'w-[clamp(68px,9cqw,118px)] h-[clamp(68px,9cqw,118px)] flex items-center justify-center shrink-0'
              : context === 'phoneLandscape'
                ? 'w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center shrink-0'
                : 'w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center shrink-0'
          }
        >
          <DiceFace3D
            value={diceFaces[0] ?? 1}
            variant="classic"
            rolling={phase === 'rolling'}
            landed={diceLanded}
            motionStage={diceMotion}
            className="w-full h-full"
          />
        </div>
      );
    }

    return (
      <div
        className={
          context === 'stage16x9'
            ? 'w-full h-[clamp(60px,8.5cqw,108px)] flex items-center justify-center gap-[clamp(3px,0.5cqw,8px)] shrink-0'
            : 'flex items-center justify-center gap-1 sm:gap-1.5 shrink-0'
        }
        aria-label={`Hai xúc xắc: ${diceFaces[0] ?? 1} chấm cộng ${diceFaces[1] ?? 1} chấm`}
      >
        <div
          className={
            context === 'stage16x9'
              ? 'w-[clamp(48px,6.4cqw,88px)] h-[clamp(48px,6.4cqw,88px)] shrink-0'
              : context === 'phoneLandscape'
                ? 'w-9 h-9 sm:w-11 sm:h-11 shrink-0'
                : 'w-11 h-11 sm:w-13 sm:h-13 shrink-0'
          }
        >
          <DiceFace3D
            value={diceFaces[0] ?? 1}
            variant="blue"
            rolling={phase === 'rolling'}
            landed={diceLanded}
            motionStage={diceMotion}
            className="w-full h-full"
          />
        </div>

        <span
          className={
            context === 'stage16x9'
              ? 'font-display font-black text-[clamp(18px,2.2cqw,32px)] text-slate-700 leading-none select-none shrink-0'
              : context === 'phoneLandscape'
                ? 'font-display font-black text-base sm:text-lg text-slate-700 leading-none select-none shrink-0'
                : 'font-display font-black text-lg sm:text-xl text-slate-700 leading-none select-none shrink-0'
          }
          aria-hidden="true"
        >
          +
        </span>

        <div
          className={
            context === 'stage16x9'
              ? 'w-[clamp(48px,6.4cqw,88px)] h-[clamp(48px,6.4cqw,88px)] shrink-0'
              : context === 'phoneLandscape'
                ? 'w-9 h-9 sm:w-11 sm:h-11 shrink-0'
                : 'w-11 h-11 sm:w-13 sm:h-13 shrink-0'
          }
        >
          <DiceFace3D
            value={diceFaces[1] ?? 1}
            variant="orange"
            rolling={phase === 'rolling'}
            landed={diceLanded}
            motionStage={diceMotion}
            className="w-full h-full"
          />
        </div>
      </div>
    );
  };

  const leftTurnActive = turn === 'left' && phase !== 'finished';
  const rightTurnActive = turn === 'right' && phase !== 'finished';

  // =========================================================================
  // GIAI ĐOẠN 2A: BỐ CỤC THÍCH ỨNG RIÊNG CHO ĐIỆN THOẠI & TABLET ĐẶT DỌC
  // - Bao phủ 100dvh + safe-area, không cuộn dọc/ngang, xếp tầng tách bạch
  // - Trên 320px–430px: thanh gợi ý TOBI tách riêng toàn chiều rộng phía trên cụm xúc xắc
  // =========================================================================
  if (isPortrait) {
    return (
      <div className="nhat-trung-viewport fixed inset-0 z-50 w-full h-[100dvh] bg-[#ECF8E4] flex flex-col overflow-hidden pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
        <div
          data-game-paused={pauseCtrl.isPaused ? 'true' : 'false'}
          inert={pauseCtrl.isPaused || undefined}
          className="relative flex-1 min-h-0 flex flex-col max-w-2xl w-full mx-auto px-2 sm:px-3 py-1.5 sm:py-2 gap-1.5 sm:gap-2 overflow-hidden"
        >
          <header className="shrink-0 rounded-2xl bg-white border border-lime-200 px-2 sm:px-2.5 py-1.5 flex items-center justify-between gap-1.5 sm:gap-2 shadow-2xs">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <button
                type="button"
                onClick={handleBackToLibrary}
                aria-label="Quay lại kho trò chơi"
                className="min-w-[40px] min-h-[40px] px-2 sm:px-2.5 rounded-xl bg-lime-50 hover:bg-lime-100 border border-lime-200 text-lime-900 inline-flex items-center justify-center gap-1 text-[11px] sm:text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 shrink-0" />
                <span>Quay lại</span>
              </button>
              <div className="min-w-0">
                <p className="font-display text-xs sm:text-sm font-black text-slate-900 truncate leading-tight">
                  NHẶT TRỨNG ·{' '}
                  <span className={isAdvanced ? 'text-amber-700' : 'text-emerald-700'}>
                    {isAdvanced ? 'NÂNG CAO' : 'Cơ bản'}
                  </span>
                </p>
                <p className="text-[11px] font-extrabold text-sky-700 truncate leading-tight">
                  {activeTurnLabel}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[11px] sm:text-xs font-black text-lime-800 whitespace-nowrap shrink-0 tabular-nums">
                {remainingEggsCount}/16
              </span>
              {!isGameFinished && (
                <PauseGameButton
                  className="!w-[40px] !h-[40px]"
                  onClick={() => {
                    soundEngine.playClick();
                    pauseCtrl.pauseGame();
                  }}
                />
              )}
            </div>
          </header>

          {/* Lời nhắc nhỏ xoay ngang điện thoại (ẩn trên máy quá ngắn <640px để ưu tiên diện tích bàn chơi) */}
          {isPhonePortrait && !isShortPortrait && (
            <ClassroomPortraitBanner message="Xoay ngang điện thoại để bàn chơi rộng hơn nhé!" />
          )}

          {/* Hai thẻ giỏ trứng đồng bộ màu Đỏ cam (Trái) & Xanh dương (Phải) */}
          <div className="shrink-0 grid grid-cols-2 gap-1.5 sm:gap-2">
            <div
              className={`rounded-2xl border-2 px-2 py-1.5 sm:px-2.5 sm:py-2 flex items-center justify-between gap-1.5 transition-all ${getPlayerCardFrameClasses(
                'left',
                leftTurnActive,
                phase === 'finished'
              )}`}
            >
              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                {selectedMode === 'vs_tobi' ? (
                  <StudentAvatarSvg className="w-7 h-7 sm:w-9 sm:h-9 shrink-0" />
                ) : (
                  <ChickTeamSvg className="w-7 h-7 sm:w-9 sm:h-9 shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[11px] sm:text-xs font-black text-orange-950 truncate leading-tight">
                    {leftName}
                  </p>
                  <p
                    className={`text-[11px] sm:text-xs font-black text-orange-700 tabular-nums leading-tight inline-block ${
                      scorePopSide === 'left' ? 'animate-score-pop' : ''
                    }`}
                  >
                    {leftBasket.length}/{TARGET_EGGS_TO_WIN}
                    {isNarrowPortrait ? '' : ' trứng'}
                  </p>
                </div>
              </div>
              <WickerEggBasket
                collectedPatterns={leftBasket}
                accentColor={CLASSROOM_SIDE_THEME.left.hex}
                className="w-9 h-6 sm:w-12 sm:h-8 shrink-0"
              />
            </div>

            <div
              className={`rounded-2xl border-2 px-2 py-1.5 sm:px-2.5 sm:py-2 flex items-center justify-between gap-1.5 transition-all ${getPlayerCardFrameClasses(
                'right',
                rightTurnActive,
                phase === 'finished'
              )}`}
            >
              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                {selectedMode === 'vs_tobi' ? (
                  <TobiMascot mood={tobiMood} size="xs" className="!w-7 !h-7 sm:!w-9 sm:!h-9 shrink-0" />
                ) : (
                  <BunnyTeamSvg className="w-7 h-7 sm:w-9 sm:h-9 shrink-0" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[11px] sm:text-xs font-black text-sky-950 truncate leading-tight">
                    {rightName}
                  </p>
                  <p
                    className={`text-[11px] sm:text-xs font-black text-sky-700 tabular-nums leading-tight inline-block ${
                      scorePopSide === 'right' ? 'animate-score-pop' : ''
                    }`}
                  >
                    {rightBasket.length}/{TARGET_EGGS_TO_WIN}
                    {isNarrowPortrait ? '' : ' trứng'}
                  </p>
                </div>
              </div>
              <WickerEggBasket
                collectedPatterns={rightBasket}
                accentColor={CLASSROOM_SIDE_THEME.right.hex}
                className="w-9 h-6 sm:w-12 sm:h-8 shrink-0"
              />
            </div>
          </div>

          {/* Bàn chơi tam giác tự co khít theo cả chiều rộng & chiều cao khả dụng */}
          <section
            aria-label="Bàn chơi Nhặt trứng"
            className="flex-1 min-h-0 overflow-hidden rounded-2xl bg-gradient-to-b from-[#EDFCE0] to-[#FEFCE8] border-2 border-lime-300 p-1 sm:p-1.5 flex items-center justify-center"
          >
            {!boardCheck.valid && <p className="sr-only">{boardCheck.errors[0]}</p>}
            <NhatTrungBoard
              board={board}
              canPickEgg={canHumanPickEgg}
              shakingEggId={shakingEggId}
              flyingEgg={flyingEgg}
              onSelectEgg={handleSelectEgg}
              layoutMode="portrait"
            />
          </section>

          {/* Cụm điều khiển đáy: tách rõ 3 hàng (Gợi ý TOBI toàn chiều ngang -> Xúc xắc + Nút Gieo lớn -> Tiện ích) */}
          <div className="shrink-0 rounded-2xl bg-white/95 backdrop-blur-sm border-2 border-sky-200 p-1.5 sm:p-2.5 shadow-md space-y-1.5">
            {/* Hàng 1: Lời nhắc / Gợi ý TOBI chiếm đủ chiều rộng để không bị ép chữ nhiều dòng */}
            <div className="rounded-xl bg-sky-50/75 border border-sky-100 px-2 py-1">
              <TobiHintInlineBar
                banner={learningFb.banner}
                hintContext={activeHintContext}
                defaultPrompt={tobiMessage}
                isPaused={pauseCtrl.isPaused}
                onToggleHelper={setLearningHelperOpen}
                compact
                popoverPosition="top"
              />
            </div>

            {/* Hàng 2: Xúc xắc 3D sắc nét + Nút GIEO XÚC XẮC lớn dễ chạm */}
            <div className="flex items-center justify-between gap-2">
              {renderDiceCluster('portrait')}

              <button
                type="button"
                onClick={handleHumanRoll}
                disabled={!canHumanRoll}
                className={`flex-1 min-h-[46px] sm:min-h-[50px] px-3 py-2 rounded-xl font-display font-black text-xs sm:text-sm tracking-wide inline-flex items-center justify-center gap-1.5 shadow-sm whitespace-nowrap transition-all cursor-pointer disabled:from-slate-200 disabled:to-slate-200 disabled:bg-slate-200 disabled:text-slate-500 disabled:ring-0 disabled:cursor-not-allowed disabled:shadow-none ${
                  turn === 'right' && selectedMode === 'two_teams'
                    ? CLASSROOM_SIDE_THEME.right.rollButton
                    : CLASSROOM_SIDE_THEME.left.rollButton
                }`}
              >
                <Dices className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                <span>{rollButtonLabel}</span>
              </button>
            </div>

            {/* Hàng 3: Các nút chức năng phụ dễ bấm (xếp dọc gọn trên <380px để không tràn chữ) */}
            <div
              className={`grid ${canEditTeamNames ? 'grid-cols-5' : 'grid-cols-4'} gap-1 sm:gap-1.5 pt-1 border-t border-slate-100`}
            >
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  startFreshMatch(selectedLevel, selectedMode, true);
                }}
                className={`min-h-[42px] sm:min-h-[44px] px-0.5 sm:px-1.5 py-1 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-950 font-display font-bold inline-flex items-center justify-center whitespace-nowrap cursor-pointer ${
                  isNarrowPortrait ? 'flex-col gap-0.5 text-[10px] leading-none' : 'flex-row gap-1 text-xs'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Chơi lại</span>
              </button>
              <button
                type="button"
                onClick={requestBackToSetup}
                className={`min-h-[42px] sm:min-h-[44px] px-0.5 sm:px-1.5 py-1 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 font-display font-bold inline-flex items-center justify-center whitespace-nowrap cursor-pointer ${
                  isNarrowPortrait ? 'flex-col gap-0.5 text-[10px] leading-none' : 'flex-row gap-1 text-xs'
                }`}
              >
                <PlayCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Hướng dẫn</span>
              </button>
              <button
                type="button"
                onClick={handleSoundButtonClick}
                className={`min-h-[42px] sm:min-h-[44px] px-0.5 sm:px-1.5 py-1 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 font-display font-bold inline-flex items-center justify-center whitespace-nowrap cursor-pointer ${
                  isNarrowPortrait ? 'flex-col gap-0.5 text-[10px] leading-none' : 'flex-row gap-1 text-xs'
                }`}
              >
                {soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                )}
                <span>{soundEnabled ? 'Âm thanh' : 'Đã tắt'}</span>
              </button>
              <button
                type="button"
                onClick={() => requestModeChange(nextModeToSwitch)}
                className={`min-h-[42px] sm:min-h-[44px] px-0.5 sm:px-1.5 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 font-display font-bold inline-flex items-center justify-center whitespace-nowrap cursor-pointer ${
                  isNarrowPortrait ? 'flex-col gap-0.5 text-[10px] leading-none' : 'flex-row gap-1 text-xs'
                }`}
              >
                <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                <span>{selectedMode === 'vs_tobi' ? '2 đội' : 'TOBI'}</span>
              </button>
              {canEditTeamNames && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setEditingTeams(true);
                  }}
                  aria-label="Đổi tên 2 đội"
                  className={`min-h-[42px] sm:min-h-[44px] px-0.5 sm:px-1.5 py-1 rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-900 font-display font-bold inline-flex items-center justify-center whitespace-nowrap cursor-pointer ${
                    isNarrowPortrait ? 'flex-col gap-0.5 text-[10px] leading-none' : 'flex-row gap-1 text-xs'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5 shrink-0" />
                  <span>Tên đội</span>
                </button>
              )}
            </div>
          </div>

          {overlayModals}
        </div>
        <AudioUnlockPrompt soundEnabled={soundEnabled} />
        {pauseModalElement}
      </div>
    );
  }

  // =========================================================================
  // GIAI ĐOẠN 2B-1: BỐ CỤC HAI VÙNG RIÊNG CHO ĐIỆN THOẠI XOAY NGANG (height <= 560px)
  // - Trái: Bàn chơi mở rộng tối đa (~62–66% chiều rộng)
  // - Phải: Bảng điểm 2 bên + Lời nhắn TOBI + Xúc xắc & Nút Gieo lớn + Tiện ích gọn
  // =========================================================================
  if (isCompactLandscape) {
    return (
      <div className="nhat-trung-viewport fixed inset-0 z-50 w-full h-[100dvh] bg-[#E2F3D7] flex flex-col overflow-hidden pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
        <div
          aria-label={`Sân chơi Nhặt trứng mức ${isAdvanced ? 'Nâng cao' : 'Cơ bản'} ngang trên điện thoại`}
          data-game-paused={pauseCtrl.isPaused ? 'true' : 'false'}
          inert={pauseCtrl.isPaused || undefined}
          className="relative flex-1 min-h-0 flex flex-col bg-white overflow-hidden"
        >
          {/* Thanh tiêu đề mỏng một hàng không cắt chữ */}
          <header className="shrink-0 h-[42px] px-2 sm:px-3 bg-gradient-to-r from-[#F4FCEB] via-white to-[#F0F9FF] border-b border-lime-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <button
                type="button"
                onClick={handleBackToLibrary}
                aria-label="Quay lại kho trò chơi"
                className="min-h-[34px] px-2 rounded-lg bg-white hover:bg-lime-50 border border-lime-300 text-slate-800 font-display font-extrabold text-[11px] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5 text-lime-700 shrink-0" />
                <span>Quay lại</span>
              </button>

              <div className="flex items-center gap-1 min-w-0">
                <h1 className="font-display font-black text-xs sm:text-sm text-slate-900 whitespace-nowrap truncate">
                  NHẶT TRỨNG
                </h1>
                <span className="text-slate-300 text-xs shrink-0" aria-hidden="true">·</span>
                <span
                  className={`font-display font-black text-[11px] sm:text-xs whitespace-nowrap truncate ${
                    isAdvanced ? 'text-amber-700' : 'text-emerald-700'
                  }`}
                >
                  {isAdvanced ? 'Nâng cao' : 'Cơ bản'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <StageTurnBanner
                side={turn}
                mode={selectedMode}
                leftName={leftName}
                rightName={rightName}
                finished={phase === 'finished'}
                icon={<Star className="w-3 h-3 fill-current shrink-0" />}
                className="!px-2 !py-0.5 !text-[11px] max-w-[165px] sm:max-w-none truncate"
              />
              <span className="font-display font-black text-[11px] text-lime-800 whitespace-nowrap tabular-nums">
                {remainingEggsCount}/16
              </span>
              {!isGameFinished && (
                <PauseGameButton
                  className="!w-[34px] !h-[34px]"
                  onClick={() => {
                    soundEngine.playClick();
                    pauseCtrl.pauseGame();
                  }}
                />
              )}
            </div>
          </header>

          {/* Vùng chơi 2 cột tối ưu chiều ngang điện thoại */}
          <div className="flex-1 min-h-0 flex flex-row gap-1.5 p-1.5 bg-[#F7FCEB] overflow-hidden">
            {/* VÙNG TRÁI: BÀN CHƠI TAM GIÁC CHIẾM TỐI ĐA DIỆN TÍCH */}
            <section
              aria-label="Bàn chơi Nhặt trứng"
              className="flex-1 min-w-0 min-h-0 rounded-xl bg-gradient-to-b from-[#EDFCE0] to-[#FEFCE8] border border-lime-300 p-1 flex items-center justify-center overflow-hidden"
            >
              {!boardCheck.valid && <p className="sr-only">{boardCheck.errors[0]}</p>}
              <NhatTrungBoard
                board={board}
                canPickEgg={canHumanPickEgg}
                shakingEggId={shakingEggId}
                flyingEgg={flyingEgg}
                onSelectEgg={handleSelectEgg}
                layoutMode="stage16x9"
              />
            </section>

            {/* VÙNG PHẢI: BẢNG ĐIỂM + LỜI NHẮN TOBI + XÚC XẮC + NÚT ĐIỀU KHIỂN (không overflow-hidden để popover gợi ý mở mượt) */}
            <aside
              aria-label="Bảng điểm và điều khiển trò chơi"
              className="w-[clamp(248px,41vw,320px)] shrink-0 min-h-0 flex flex-col justify-between gap-1.5"
            >
              {/* 1. Hai thẻ điểm gọn 1 hàng */}
              <div className="shrink-0 grid grid-cols-2 gap-1.5">
                <div
                  className={`rounded-xl border-2 px-2 py-1 flex items-center justify-between gap-1 transition-all ${getPlayerCardFrameClasses(
                    'left',
                    leftTurnActive,
                    phase === 'finished'
                  )}`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    {selectedMode === 'vs_tobi' ? (
                      <StudentAvatarSvg className="w-6 h-6 shrink-0" />
                    ) : (
                      <ChickTeamSvg className="w-6 h-6 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="font-display text-[11px] font-black text-orange-950 truncate leading-tight">
                        {leftName}
                      </p>
                      <p
                        className={`text-xs font-black text-orange-700 tabular-nums leading-tight inline-block ${
                          scorePopSide === 'left' ? 'animate-score-pop' : ''
                        }`}
                      >
                        {leftBasket.length}/{TARGET_EGGS_TO_WIN}
                      </p>
                    </div>
                  </div>
                </div>

                <div
                  className={`rounded-xl border-2 px-2 py-1 flex items-center justify-between gap-1 transition-all ${getPlayerCardFrameClasses(
                    'right',
                    rightTurnActive,
                    phase === 'finished'
                  )}`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    {selectedMode === 'vs_tobi' ? (
                      <TobiMascot mood={tobiMood} size="xs" className="!w-6 !h-6 shrink-0" />
                    ) : (
                      <BunnyTeamSvg className="w-6 h-6 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="font-display text-[11px] font-black text-sky-950 truncate leading-tight">
                        {rightName}
                      </p>
                      <p
                        className={`text-xs font-black text-sky-700 tabular-nums leading-tight inline-block ${
                          scorePopSide === 'right' ? 'animate-score-pop' : ''
                        }`}
                      >
                        {rightBasket.length}/{TARGET_EGGS_TO_WIN}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Thanh thông báo & gợi ý TOBI */}
              <div
                className={`shrink-0 rounded-xl border px-2 py-1 transition-colors ${
                  rightTurnActive
                    ? 'bg-sky-50 border-sky-300'
                    : tobiMood === 'retry'
                      ? 'bg-amber-50 border-amber-300'
                      : tobiMood === 'correct' || tobiMood === 'complete'
                        ? 'bg-emerald-50 border-emerald-300'
                        : 'bg-white border-lime-200'
                }`}
              >
                <TobiHintInlineBar
                  banner={learningFb.banner}
                  hintContext={activeHintContext}
                  defaultPrompt={tobiMessage}
                  isPaused={pauseCtrl.isPaused}
                  onToggleHelper={setLearningHelperOpen}
                  compact
                  popoverPosition="bottom"
                />
              </div>

              {/* 3. Khu vực xúc xắc + nút GIEO XÚC XẮC lớn ở giữa vùng phải */}
              <div className="flex-1 min-h-[58px] rounded-xl bg-white border-2 border-amber-300 px-2 py-1.5 flex items-center justify-between gap-1.5 shadow-2xs">
                {renderDiceCluster('phoneLandscape')}

                <button
                  type="button"
                  onClick={handleHumanRoll}
                  disabled={!canHumanRoll}
                  className={`flex-1 min-h-[44px] h-full max-h-[56px] px-1.5 sm:px-2 rounded-xl font-display font-black text-[11.5px] sm:text-sm tracking-wide inline-flex items-center justify-center gap-1 shadow-sm whitespace-nowrap transition-all cursor-pointer disabled:from-slate-200 disabled:to-slate-200 disabled:bg-slate-200 disabled:text-slate-500 disabled:ring-0 disabled:cursor-not-allowed disabled:shadow-none ${
                    turn === 'right' && selectedMode === 'two_teams'
                      ? CLASSROOM_SIDE_THEME.right.rollButton
                      : CLASSROOM_SIDE_THEME.left.rollButton
                  }`}
                >
                  <Dices className="w-4 h-4 shrink-0" />
                  <span>{rollButtonLabel}</span>
                </button>
              </div>

              {/* 4. Thanh chức năng nhanh */}
              <div
                className={`shrink-0 grid ${canEditTeamNames ? 'grid-cols-5' : 'grid-cols-4'} gap-1`}
              >
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    startFreshMatch(selectedLevel, selectedMode, true);
                  }}
                  aria-label="Chơi lại"
                  className="min-h-[40px] px-1 rounded-lg bg-amber-400 hover:bg-amber-500 text-slate-950 font-display font-black text-[10.5px] inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>Lại</span>
                </button>
                <button
                  type="button"
                  onClick={requestBackToSetup}
                  aria-label="Xem hướng dẫn"
                  className="min-h-[40px] px-1 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 font-display font-bold text-[10.5px] inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <PlayCircle className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>Video</span>
                </button>
                <button
                  type="button"
                  onClick={handleSoundButtonClick}
                  aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                  className="min-h-[40px] px-1 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 font-display font-bold text-[10.5px] inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  {soundEnabled ? (
                    <Volume2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                  <span>{soundEnabled ? 'Loa' : 'Tắt'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => requestModeChange(nextModeToSwitch)}
                  aria-label="Đổi hình thức chơi"
                  className="min-h-[40px] px-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 font-display font-bold text-[10.5px] inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>{selectedMode === 'vs_tobi' ? '2 đội' : 'TOBI'}</span>
                </button>
                {canEditTeamNames && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setEditingTeams(true);
                    }}
                    aria-label="Đổi tên 2 đội"
                    className="min-h-[40px] px-1 rounded-lg bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-900 font-display font-bold text-[10.5px] inline-flex items-center justify-center cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 shrink-0" />
                  </button>
                )}
              </div>
            </aside>
          </div>

          {overlayModals}
        </div>
        <AudioUnlockPrompt soundEnabled={soundEnabled} />
        {pauseModalElement}
      </div>
    );
  }

  // =========================================================================
  // GIAI ĐOẠN 2B-2: GIỮ NGUYÊN TOÀN BỘ GIAO DIỆN MÁY TÍNH / IPAD NGANG / TIVI (height > 560px)
  // - Ba cột 20% – 60% – 20%, không thanh cuộn dọc/ngang
  // =========================================================================
  return (
    <div className="nhat-trung-viewport fixed inset-0 z-50 w-full h-[100dvh] bg-[#E2F3D7] flex items-center justify-center p-0.5 sm:p-1 overflow-hidden pt-[max(2px,env(safe-area-inset-top))] pb-[max(2px,env(safe-area-inset-bottom))] pl-[max(2px,env(safe-area-inset-left))] pr-[max(2px,env(safe-area-inset-right))]">
      <div
        aria-label={`Sân chơi Nhặt trứng mức ${isAdvanced ? 'Nâng cao' : 'Cơ bản'} toàn màn hình`}
        data-game-paused={pauseCtrl.isPaused ? 'true' : 'false'}
        inert={pauseCtrl.isPaused || undefined}
        className="tobi-stage-full relative rounded-xl sm:rounded-2xl bg-white border-2 border-lime-300 shadow-lg flex flex-col overflow-hidden"
      >
        {/* =================================================================
            1. THANH THÔNG TIN PHÍA TRÊN GỌN GÀNG
           ================================================================= */}
        <header className="shrink-0 h-[clamp(34px,6.2cqh,44px)] px-[clamp(8px,1.2cqw,16px)] bg-gradient-to-r from-[#F4FCEB] via-white to-[#F0F9FF] border-b border-lime-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-[clamp(8px,1.1cqw,14px)] min-w-0">
            <button
              type="button"
              onClick={handleBackToLibrary}
              aria-label="Quay lại kho trò chơi"
              className="h-[clamp(26px,4.6cqh,34px)] px-[clamp(8px,0.95cqw,12px)] rounded-xl bg-white hover:bg-lime-50 border border-lime-300 text-slate-800 font-display font-extrabold text-[clamp(10px,1.1cqw,13px)] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-[clamp(13px,1.25cqw,16px)] h-[clamp(13px,1.25cqw,16px)] text-lime-700 shrink-0" />
              <span>Quay lại</span>
            </button>

            <div className="flex items-center gap-1.5 min-w-0">
              <h1 className="font-display font-black text-[clamp(12px,1.45cqw,19px)] text-slate-900 whitespace-nowrap">
                NHẶT TRỨNG
              </h1>
              <span className="text-slate-300 text-xs" aria-hidden="true">·</span>
              <span
                className={`font-display font-black text-[clamp(10px,1.12cqw,14px)] whitespace-nowrap truncate ${
                  isAdvanced ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                {isAdvanced ? 'NÂNG CAO – BÉ CHINH PHỤC' : 'Cơ bản'}
              </span>
            </div>
          </div>

          {/* Giữa: Thông báo lượt chơi chuẩn màu Đỏ cam / Xanh dương */}
          <StageTurnBanner
            side={turn}
            mode={selectedMode}
            leftName={leftName}
            rightName={rightName}
            finished={phase === 'finished'}
            icon={<Star className="w-[clamp(13px,1.25cqw,16px)] h-[clamp(13px,1.25cqw,16px)] fill-current shrink-0" />}
            className="h-[clamp(26px,4.8cqh,34px)] text-[clamp(11px,1.3cqw,16px)]"
          />

          {/* Phải: Số trứng còn lại & nút Tạm dừng */}
          <div className="flex items-center gap-2 shrink-0">
            <p className="font-display font-black text-[clamp(11px,1.2cqw,15px)] text-lime-800 whitespace-nowrap shrink-0 tabular-nums">
              Còn {remainingEggsCount}/16 trứng
            </p>
            {!isGameFinished && (
              <PauseGameButton
                showLabel
                className="!h-[clamp(26px,4.6cqh,34px)] !w-[clamp(26px,4.6cqh,34px)] lg:!w-auto"
                onClick={() => {
                  soundEngine.playClick();
                  pauseCtrl.pauseGame();
                }}
              />
            )}
          </div>
        </header>

        {/* =================================================================
            2. KHU VỰC BÀN CHƠI 3 CỘT MỞ RỘNG TỐI ĐA BÀN TRÒ CHƠI (~69% GIỮA)
           ================================================================= */}
        <div className="flex-1 min-h-0 grid grid-cols-[minmax(144px,15.5%)_minmax(0,1fr)_minmax(144px,15.5%)] bg-[#F7FCEB]">
          {/* ---------------------------------------------------------------
              BÊN TRÁI – NGƯỜI CHƠI 1 (ĐỎ CAM) + GIỎ + XÚC XẮC + NÚT GIEO LỚN
             --------------------------------------------------------------- */}
          <aside
            aria-label={`Khu vực ${leftName} và xúc xắc`}
            className="min-w-0 min-h-0 p-[clamp(5px,0.8cqw,10px)] flex flex-col gap-[clamp(5px,0.9cqh,9px)]"
          >
            {/* Thẻ Người chơi 1 (luôn màu Đỏ cam) */}
            <div
              className={`flex-1 min-h-0 rounded-2xl border-2 p-[clamp(6px,0.8cqw,12px)] flex flex-col items-center justify-between transition-all ${getPlayerCardFrameClasses(
                'left',
                leftTurnActive,
                phase === 'finished'
              )}`}
            >
              <div className="w-full flex items-center gap-[clamp(5px,0.7cqw,10px)] min-w-0">
                {selectedMode === 'vs_tobi' ? (
                  <StudentAvatarSvg className="w-[clamp(28px,3.4cqw,46px)] h-[clamp(28px,3.4cqw,46px)] shrink-0" />
                ) : (
                  <ChickTeamSvg className="w-[clamp(28px,3.4cqw,46px)] h-[clamp(28px,3.4cqw,46px)] shrink-0" />
                )}
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="font-display font-black text-[clamp(12px,1.35cqw,18px)] text-orange-950 truncate leading-tight">
                    {leftName}
                  </p>
                  <PlayerTurnBadge
                    side="left"
                    mode={selectedMode}
                    isActive={leftTurnActive}
                    finished={phase === 'finished'}
                    customName={leftName}
                    className="max-w-full truncate"
                  />
                </div>
              </div>

              <div className="w-full flex-1 min-h-0 flex items-center justify-center py-0.5">
                <WickerEggBasket
                  collectedPatterns={leftBasket}
                  accentColor={CLASSROOM_SIDE_THEME.left.hex}
                  className="w-full max-w-[clamp(68px,11.5cqw,144px)] max-h-full h-auto"
                />
              </div>

              <div className="w-full flex items-baseline justify-center gap-1 pt-0.5 border-t border-orange-200/70">
                <span
                  className={`font-display font-black text-[clamp(18px,2.4cqw,32px)] leading-none text-orange-700 tabular-nums inline-block ${
                    scorePopSide === 'left' ? 'animate-score-pop' : ''
                  }`}
                >
                  {leftBasket.length}/{TARGET_EGGS_TO_WIN}
                </span>
                <span className="text-[clamp(10px,1cqw,13px)] font-bold text-slate-600">
                  quả trứng
                </span>
              </div>
            </div>

            {/* Khu vực xúc xắc lớn + Nút GIEO XÚC XẮC */}
            <div className="shrink-0 rounded-2xl bg-white border-2 border-amber-300 p-[clamp(6px,0.85cqw,12px)] flex flex-col items-center justify-between gap-[clamp(6px,1cqh,10px)] shadow-xs">
              <p className="w-full text-center font-display font-black text-[clamp(10px,1.08cqw,13.5px)] text-slate-700 truncate leading-none">
                {selectedMode === 'two_teams'
                  ? `${isAdvanced ? '2 xúc xắc' : 'Xúc xắc'} · ${turn === 'left' ? leftName : rightName}`
                  : isAdvanced
                    ? 'Cộng 2 xúc xắc'
                    : 'Xúc xắc'}
              </p>

              {renderDiceCluster('stage16x9')}

              <button
                type="button"
                onClick={handleHumanRoll}
                disabled={!canHumanRoll}
                className={`w-full h-[clamp(44px,8.2cqh,60px)] px-2 rounded-2xl font-display font-black text-[clamp(12px,1.42cqw,19px)] tracking-wide inline-flex items-center justify-center gap-1.5 shadow-md whitespace-nowrap transition-all cursor-pointer disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-500 disabled:ring-0 disabled:cursor-not-allowed disabled:shadow-none ${
                  turn === 'right' && selectedMode === 'two_teams'
                    ? CLASSROOM_SIDE_THEME.right.rollButton
                    : CLASSROOM_SIDE_THEME.left.rollButton
                }`}
              >
                <Dices className="w-[clamp(16px,1.7cqw,24px)] h-[clamp(16px,1.7cqw,24px)] shrink-0" />
                <span>{rollButtonLabel}</span>
              </button>
            </div>
          </aside>

          {/* ---------------------------------------------------------------
              Ở GIỮA (~69%) – TOÀN BỘ BÀN CHƠI TAM GIÁC 8 HÀNG RÕ NÉT
             --------------------------------------------------------------- */}
          <section
            aria-label="Bàn chơi Nhặt trứng"
            className="min-w-0 min-h-0 p-[clamp(2px,0.4cqw,6px)] flex items-center justify-center"
          >
            {!boardCheck.valid && <p className="sr-only">{boardCheck.errors[0]}</p>}
            <NhatTrungBoard
              board={board}
              canPickEgg={canHumanPickEgg}
              shakingEggId={shakingEggId}
              flyingEgg={flyingEgg}
              onSelectEgg={handleSelectEgg}
              layoutMode="stage16x9"
            />
          </section>

          {/* ---------------------------------------------------------------
              BÊN PHẢI – ĐỐI THỦ (XANH DƯƠNG) + GIỎ + PHẢN HỒI TOBI
             --------------------------------------------------------------- */}
          <aside
            aria-label={`Khu vực ${rightName}`}
            className="min-w-0 min-h-0 p-[clamp(5px,0.8cqw,10px)] flex flex-col gap-[clamp(5px,0.9cqh,9px)]"
          >
            {/* Thẻ Người chơi 2 (luôn màu Xanh dương) */}
            <div
              className={`flex-1 min-h-0 rounded-2xl border-2 p-[clamp(6px,0.8cqw,12px)] flex flex-col items-center justify-between transition-all ${getPlayerCardFrameClasses(
                'right',
                rightTurnActive,
                phase === 'finished'
              )}`}
            >
              <div className="w-full flex items-center gap-[clamp(5px,0.7cqw,10px)] min-w-0">
                {selectedMode === 'vs_tobi' ? (
                  <div className="w-[clamp(28px,3.4cqw,46px)] h-[clamp(28px,3.4cqw,46px)] shrink-0">
                    <TobiVectorSvg mood={tobiMood} />
                  </div>
                ) : (
                  <BunnyTeamSvg className="w-[clamp(28px,3.4cqw,46px)] h-[clamp(28px,3.4cqw,46px)] shrink-0" />
                )}
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="font-display font-black text-[clamp(12px,1.35cqw,18px)] text-sky-950 truncate leading-tight">
                    {rightName}
                  </p>
                  <PlayerTurnBadge
                    side="right"
                    mode={selectedMode}
                    isActive={rightTurnActive}
                    finished={phase === 'finished'}
                    isThinking={selectedMode === 'vs_tobi' && rightTurnActive && phase === 'rolling'}
                    customName={rightName}
                    className="max-w-full truncate"
                  />
                </div>
              </div>

              <div className="w-full flex-1 min-h-0 flex items-center justify-center py-0.5">
                <WickerEggBasket
                  collectedPatterns={rightBasket}
                  accentColor={CLASSROOM_SIDE_THEME.right.hex}
                  className="w-full max-w-[clamp(68px,11.5cqw,144px)] max-h-full h-auto"
                />
              </div>

              <div className="w-full flex items-baseline justify-center gap-1 pt-0.5 border-t border-sky-200/70">
                <span
                  className={`font-display font-black text-[clamp(18px,2.4cqw,32px)] leading-none text-sky-700 tabular-nums inline-block ${
                    scorePopSide === 'right' ? 'animate-score-pop' : ''
                  }`}
                >
                  {rightBasket.length}/{TARGET_EGGS_TO_WIN}
                </span>
                <span className="text-[clamp(10px,1cqw,13px)] font-bold text-slate-600">
                  quả trứng
                </span>
              </div>
            </div>

            {/* Khung hiệu ứng lượt chơi, động viên & gợi ý 3 mức của TOBI */}
            <div
              className={`shrink-0 h-[clamp(96px,23cqh,164px)] rounded-2xl border-2 p-[clamp(6px,0.9cqw,12px)] flex flex-col justify-between transition-colors ${
                rightTurnActive
                  ? 'bg-sky-50 border-sky-400'
                  : tobiMood === 'retry'
                    ? 'bg-amber-50 border-amber-300'
                    : tobiMood === 'correct' || tobiMood === 'complete'
                      ? 'bg-emerald-50 border-emerald-300'
                      : 'bg-white border-lime-200'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span className="font-display font-black text-[clamp(10.5px,1.1cqw,14px)] text-teal-800 truncate">
                  {rightTurnActive
                    ? selectedMode === 'vs_tobi'
                      ? 'Lượt của TOBI'
                      : `Lượt ${rightName}`
                    : 'TOBI nhắn bé'}
                </span>
              </div>

              <TobiHintInlineBar
                banner={learningFb.banner}
                hintContext={activeHintContext}
                defaultPrompt={tobiMessage}
                isPaused={pauseCtrl.isPaused}
                onToggleHelper={setLearningHelperOpen}
                compact
                popoverPosition="top"
              />

              <p className="text-[clamp(9px,0.92cqw,11.5px)] font-bold text-slate-500 truncate">
                {isAdvanced
                  ? 'Tìm trứng có 3 số bằng tổng 2 xúc xắc'
                  : 'Tìm trứng có 3 số giống xúc xắc'}
              </p>
            </div>
          </aside>
        </div>

        {/* =================================================================
            3. THANH CHỨC NĂNG PHÍA DƯỚI GỌN GÀNG (1 HÀNG)
           ================================================================= */}
        <footer className="shrink-0 h-[clamp(34px,6.2cqh,44px)] px-[clamp(8px,1.2cqw,16px)] bg-white border-t border-lime-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-[clamp(6px,0.9cqw,10px)] flex-nowrap overflow-x-auto">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                startFreshMatch(selectedLevel, selectedMode, true);
              }}
              className="h-[clamp(26px,4.6cqh,34px)] px-[clamp(9px,1.1cqw,14px)] rounded-xl bg-amber-400 hover:bg-amber-500 active:scale-[0.98] text-slate-950 font-display font-black text-[clamp(10px,1.1cqw,13.5px)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-[clamp(12px,1.2cqw,15px)] h-[clamp(12px,1.2cqw,15px)] shrink-0" />
              <span>Chơi lại</span>
            </button>

            <button
              type="button"
              onClick={requestBackToSetup}
              className="h-[clamp(26px,4.6cqh,34px)] px-[clamp(9px,1.1cqw,14px)] rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 font-display font-extrabold text-[clamp(10px,1.1cqw,13.5px)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <PlayCircle className="w-[clamp(12px,1.2cqw,15px)] h-[clamp(12px,1.2cqw,15px)] text-sky-600 shrink-0" />
              <span>Hướng dẫn</span>
            </button>

            <GameVolumeControl
              soundEnabled={soundEnabled}
              onToggleSound={handleSoundButtonClick}
              tone="emerald"
            />

            <button
              type="button"
              onClick={() => requestModeChange(nextModeToSwitch)}
              className="h-[clamp(26px,5cqh,36px)] px-[clamp(9px,1.1cqw,14px)] rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 font-display font-extrabold text-[clamp(10px,1.1cqw,13.5px)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="w-[clamp(12px,1.2cqw,15px)] h-[clamp(12px,1.2cqw,15px)] text-emerald-700 shrink-0" />
              <span>
                Đổi chế độ ({selectedMode === 'vs_tobi' ? '2 đội' : 'Cùng TOBI'})
              </span>
            </button>

            {canEditTeamNames && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setEditingTeams(true);
                }}
                className="h-[clamp(26px,5cqh,36px)] px-[clamp(8px,1cqw,12px)] rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 font-display font-bold text-[clamp(10px,1.05cqw,13px)] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <Edit3 className="w-[clamp(12px,1.2cqw,15px)] h-[clamp(12px,1.2cqw,15px)] shrink-0" />
                <span>Đổi tên đội</span>
              </button>
            )}
          </div>

          <p className="hidden lg:block font-display font-bold text-[clamp(10px,1.05cqw,13px)] text-lime-800 whitespace-nowrap shrink-0">
            {selectedMode === 'vs_tobi' ? 'Chế độ: Chơi cùng TOBI' : 'Chế độ: Thi đấu 2 đội'}
          </p>
        </footer>

        {overlayModals}
      </div>
      <AudioUnlockPrompt soundEnabled={soundEnabled} />
      {pauseModalElement}
    </div>
  );
}
