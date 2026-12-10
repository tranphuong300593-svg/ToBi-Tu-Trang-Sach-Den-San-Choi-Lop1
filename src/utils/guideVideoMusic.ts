/**
 * Hệ thống NHẠC NỀN VIDEO HƯỚNG DẪN TOBI (dùng chung đồng bộ cho cả 12 video trò chơi Toán 1).
 * -----------------------------------------------------------------------------------------
 * - Giai điệu nguyên bản mang dấu ấn riêng của TOBI:
 *   + Tiết tấu 96 BPM (8th-note = 0.3125s), vui tươi, trong sáng, háo hức khám phá.
 *   + Âm sắc nhẹ nhàng: Piano, Ukulele, Marimba, Chuông nhỏ (Celesta) và Chuông gỗ siêu nhẹ.
 *   + Tuyệt đối KHÔNG có trống mạnh, KHÔNG âm bass lớn, KHÔNG lời hát.
 * - Cơ chế Audio Ducking chính xác theo lời thoại thực tế của TOBI ở từng video:
 *   + Giọng TOBI giữ nguyên 100% nguyên bản từ <video>.
 *   + Hiệu chuẩn mức nhạc nền theo độ lớn RMS thực tế (meanDb) của từng video để giọng TOBI luôn
 *     nổi bật (tối thiểu +18dB đến +21dB so với nhạc nền trên TV/máy chiếu cuối lớp học).
 *   + Nhạc nền khi TOBI chưa nói / kết thúc lời: ~19% (18–20%).
 *   + Nhạc nền khi TOBI đang nói: ~9.5% (8–12%).
 *   + Nhạc nền trong khoảng nghỉ giữa các câu: ~13.5% (12–15%).
 *   + Tăng mượt trong 0.65s đầu; giảm dần trong 1.8–2.0s cuối (riêng guide-12 Đưa ong về tổ
 *     giảm dần trong 42s–44s và kết thúc hoàn toàn đúng giây 44).
 * - Tách bạch hoàn toàn với nhạc nền bàn chơi (bgmEngine); không bao giờ phát chồng lấn.
 */
import { useEffect, useRef, type RefObject } from 'react';
import { bgmEngine } from './bgmEngine';
import { gameAudioMaster } from './gameAudioMaster';

type SilenceWindow = readonly [number, number];

export interface GuideVideoAudioProfile {
  durationSec: number;
  meanDb: number;
  fadeOutStartSec: number;
  silences: readonly SilenceWindow[];
}

export const GUIDE_VIDEO_PROFILES: Record<string, GuideVideoAudioProfile> = {
  'guide-01': {
    durationSec: 36.8,
    meanDb: -30.6,
    fadeOutStartSec: 35.0,
    silences: [
      [1.5, 2.0],
      [2.47, 2.99],
      [4.67, 5.16],
      [8.49, 9.0],
      [9.72, 10.08],
      [10.57, 11.01],
      [11.83, 12.29],
      [16.64, 17.16],
      [17.95, 18.33],
      [19.33, 19.79],
      [23.19, 23.56],
      [24.95, 25.45],
      [26.85, 27.39],
      [28.85, 29.32],
      [31.83, 32.33],
      [33.81, 34.3],
      [36.35, 36.8],
    ],
  },
  'guide-02': {
    durationSec: 42.77,
    meanDb: -30.6,
    fadeOutStartSec: 40.9,
    silences: [
      [1.5, 1.99],
      [3.01, 3.53],
      [3.97, 4.47],
      [6.35, 6.64],
      [7.28, 7.76],
      [9.3, 9.56],
      [11.23, 11.73],
      [12.46, 12.85],
      [13.36, 13.8],
      [14.65, 15.12],
      [17.79, 18.28],
      [18.99, 19.4],
      [21.79, 22.29],
      [23.08, 23.5],
      [27.14, 27.64],
      [28.97, 29.42],
      [30.45, 30.97],
      [32.17, 32.65],
      [33.75, 34.24],
      [36.73, 37.23],
      [38.71, 39.21],
      [42.38, 42.77],
    ],
  },
  'guide-03': {
    durationSec: 41.97,
    meanDb: -30.5,
    fadeOutStartSec: 40.1,
    silences: [
      [1.5, 1.99],
      [2.97, 3.5],
      [3.94, 4.45],
      [7.2, 7.68],
      [10.05, 10.55],
      [11.12, 11.61],
      [13.53, 14.02],
      [14.75, 15.17],
      [18.32, 18.81],
      [19.63, 20.08],
      [22.98, 23.46],
      [24.89, 25.33],
      [26.92, 27.41],
      [28.12, 28.5],
      [30.03, 30.54],
      [32.75, 33.22],
      [36.21, 36.71],
      [38.19, 38.68],
      [41.56, 41.97],
    ],
  },
  'guide-04': {
    durationSec: 33.87,
    meanDb: -27.1,
    fadeOutStartSec: 32.0,
    silences: [
      [1.02, 1.47],
      [2.15, 3.14],
      [3.45, 3.73],
      [6.35, 7.35],
      [7.75, 8.0],
      [9.16, 9.4],
      [10.8, 11.75],
      [12.4, 12.67],
      [14.93, 15.88],
      [16.55, 16.84],
      [19.51, 20.47],
      [21.07, 21.34],
      [22.92, 23.9],
      [25.63, 26.6],
      [27.78, 28.02],
      [29.04, 29.99],
      [30.95, 31.44],
      [33.37, 33.87],
    ],
  },
  'guide-05': {
    durationSec: 34.2,
    meanDb: -30.5,
    fadeOutStartSec: 32.4,
    silences: [
      [1.5, 1.99],
      [2.97, 3.49],
      [3.93, 4.42],
      [7.53, 8.01],
      [8.56, 9.06],
      [11.36, 11.85],
      [12.64, 13.04],
      [16.19, 16.68],
      [17.49, 17.92],
      [20.72, 21.23],
      [21.98, 22.42],
      [24.24, 24.74],
      [26.57, 27.04],
      [29.5, 30.01],
      [31.49, 31.99],
      [33.77, 34.2],
    ],
  },
  'guide-06': {
    durationSec: 35.57,
    meanDb: -30.3,
    fadeOutStartSec: 33.7,
    silences: [
      [1.5, 1.99],
      [3.07, 3.57],
      [6.7, 7.18],
      [7.7, 8.2],
      [12.11, 12.62],
      [13.31, 13.71],
      [17.79, 18.29],
      [19.09, 19.51],
      [23.18, 23.66],
      [25.2, 25.46],
      [27.13, 27.62],
      [30.14, 30.63],
      [32.11, 32.61],
      [35.13, 35.57],
    ],
  },
  'guide-07': {
    durationSec: 34.4,
    meanDb: -25.8,
    fadeOutStartSec: 32.5,
    silences: [
      [1.11, 1.58],
      [2.42, 3.06],
      [3.52, 3.79],
      [5.95, 6.95],
      [7.45, 7.72],
      [12.31, 13.2],
      [14.01, 14.26],
      [16.16, 16.64],
      [17.57, 17.82],
      [19.76, 20.63],
      [22.39, 22.66],
      [24.14, 25.03],
      [29.56, 30.42],
      [31.66, 32.12],
      [34.15, 34.4],
    ],
  },
  'guide-08': {
    durationSec: 37.87,
    meanDb: -30.4,
    fadeOutStartSec: 36.0,
    silences: [
      [1.5, 1.99],
      [2.97, 3.5],
      [3.94, 4.45],
      [7.64, 8.12],
      [8.63, 9.12],
      [13.11, 13.61],
      [14.39, 14.77],
      [18.13, 18.63],
      [19.45, 19.88],
      [23.08, 23.57],
      [24.31, 24.77],
      [26.57, 27.06],
      [29.99, 30.45],
      [32.77, 33.26],
      [34.74, 35.24],
      [37.44, 37.87],
    ],
  },
  'guide-09': {
    durationSec: 34.47,
    meanDb: -26.0,
    fadeOutStartSec: 32.6,
    silences: [
      [1.13, 1.6],
      [2.46, 3.41],
      [3.86, 4.11],
      [6.38, 6.62],
      [7.33, 8.3],
      [8.87, 9.14],
      [13.94, 14.86],
      [15.67, 15.92],
      [18.76, 19.68],
      [20.65, 20.92],
      [23.62, 24.54],
      [26.09, 26.37],
      [27.55, 28.03],
      [29.33, 29.62],
      [30.71, 31.62],
      [32.92, 33.12],
    ],
  },
  'guide-10': {
    durationSec: 37.2,
    meanDb: -30.4,
    fadeOutStartSec: 35.3,
    silences: [
      [1.22, 1.74],
      [4.6, 5.08],
      [5.39, 5.87],
      [6.38, 6.79],
      [7.4, 7.84],
      [10.63, 11.13],
      [11.6, 12.05],
      [14.17, 14.66],
      [15.17, 15.6],
      [19.67, 20.14],
      [20.86, 21.29],
      [23.33, 23.82],
      [25.87, 26.35],
      [29.28, 29.78],
      [31.26, 31.76],
      [34.03, 34.52],
      [36.79, 37.2],
    ],
  },
  'guide-11': {
    durationSec: 41.98,
    meanDb: -30.5,
    fadeOutStartSec: 40.1,
    silences: [
      [1.5, 1.99],
      [2.45, 2.92],
      [6.3, 6.8],
      [7.57, 8.03],
      [10.89, 11.39],
      [12.18, 12.61],
      [15.03, 15.51],
      [16.31, 16.74],
      [20.22, 20.72],
      [23.77, 24.25],
      [25.0, 25.49],
      [27.16, 27.66],
      [29.2, 29.46],
      [31.13, 31.63],
      [34.33, 34.79],
      [37.25, 37.75],
      [39.23, 39.72],
      [41.59, 41.98],
    ],
  },
  'guide-12': {
    // Video Đưa ong về tổ đã cắt trực tiếp còn đúng 44.00 giây; nhạc nền giảm dần 42s–44s và kết thúc đúng 44s
    durationSec: 44.0,
    meanDb: -25.0,
    fadeOutStartSec: 42.0,
    silences: [
      [0.45, 0.71],
      [2.78, 3.04],
      [5.67, 6.62],
      [7.49, 7.75],
      [8.94, 9.22],
      [12.28, 13.15],
      [13.92, 14.15],
      [18.08, 18.95],
      [19.88, 20.16],
      [24.24, 24.7],
      [25.62, 25.8],
      [27.44, 28.31],
      [28.65, 28.94],
      [30.54, 30.83],
      [33.02, 33.93],
      [37.7, 38.14],
      [41.16, 42.05],
      [43.58, 43.81],
    ],
  },
};

// Nhịp 96 BPM (8th-note = 0.3125s), chu kì 64 bước = 20.00 giây liền mạch (cung G trưởng ấm áp, rộn ràng)
const GUIDE_BPM = 96;
const STEP_DURATION_SEC = 60 / GUIDE_BPM / 2;

const N = {
  _: 0,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  Fs4: 369.99,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  Fs5: 739.99,
  G5: 783.99,
};

// Giai điệu đặc trưng của TOBI (đoạn A rộn ràng + đoạn B phiêu lưu khám phá, không trống mạnh)
const TOBI_GUIDE_MELODY: readonly number[] = [
  // Ô nhịp 1-2: Motif nhận diện TOBI (D5-G5-B4-D5-E5-D5...)
  N.D5, N.G5, N.B4, N.D5, N.E5, N.D5, N.B4, N._,
  N.C5, N.E5, N.D5, N.B4, N.A4, N.B4, N.G4, N._,
  // Ô nhịp 3-4: Khám phá háo hức
  N.G4, N.B4, N.D5, N.G5, N.Fs5, N.E5, N.D5, N._,
  N.E5, N.D5, N.C5, N.B4, N.A4, N.D5, N.B4, N._,
  // Ô nhịp 5-6: Nhảy múa nhẹ nhàng cùng Marimba & Ukulele
  N.D5, N.E5, N.G5, N.E5, N.D5, N.B4, N.G4, N._,
  N.A4, N.C5, N.E5, N.C5, N.B4, N.D5, N.G5, N._,
  // Ô nhịp 7-8: Kết câu trong sáng trước khi lặp mượt
  N.E5, N.G5, N.Fs5, N.D5, N.E5, N.C5, N.B4, N._,
  N.A4, N.B4, N.D5, N.B4, N.G4, N._, N.G4, N._,
];

const TOBI_GUIDE_HARMONY: readonly number[] = [
  N.G4, N._, N.B4, N._, N.C4, N._, N.G4, N._,
  N.E4, N._, N.G4, N._, N.D4, N._, N.G4, N._,
  N.B4, N._, N.G4, N._, N.D4, N._, N.B4, N._,
  N.C4, N._, N.E4, N._, N.D4, N._, N.G4, N._,
  N.G4, N._, N.B4, N._, N.G4, N._, N.B4, N._,
  N.C4, N._, N.E4, N._, N.D4, N._, N.G4, N._,
  N.C4, N._, N.D4, N._, N.E4, N._, N.G4, N._,
  N.D4, N._, N.D4, N._, N.B4, N._, N.G4, N._,
];

const TOBI_GUIDE_SOFT_BASS: readonly number[] = [
  N.G3, N._, N._, N._, N.C4, N._, N._, N._,
  N.A3, N._, N._, N._, N.D4, N._, N.G3, N._,
  N.G3, N._, N._, N._, N.B3, N._, N._, N._,
  N.C4, N._, N._, N._, N.D4, N._, N.G3, N._,
  N.G3, N._, N._, N._, N.B3, N._, N._, N._,
  N.C4, N._, N._, N._, N.D4, N._, N.G3, N._,
  N.C4, N._, N._, N._, N.B3, N._, N._, N._,
  N.D4, N._, N._, N._, N.G3, N._, N._, N._,
];

const INTRO_RATIO = 0.19; // 18–20% khi TOBI chưa bắt đầu nói
const SPEAKING_RATIO = 0.095; // 8–12% khi TOBI đang nói
const PAUSE_RATIO = 0.135; // 12–15% trong khoảng nghỉ giữa các câu
const OUTRO_RATIO = 0.19; // 18–20% sau câu cuối, rồi giảm về 0%
const FALLBACK_LOW_RATIO = 0.09; // 8–10% nếu không xác định được hồ sơ thoại

/**
 * Tính tỉ lệ âm lượng nhạc nền tại thời điểm `timeSec` dựa trên khoảng nghỉ/nói thực tế của TOBI.
 */
export function computeGuideDuckRatioAtTime(
  guideKey: string,
  timeSec: number,
  actualVideoDurationSec?: number
): number {
  const profile = GUIDE_VIDEO_PROFILES[guideKey];
  const duration =
    profile?.durationSec ??
    (Number.isFinite(actualVideoDurationSec) && (actualVideoDurationSec ?? 0) > 0
      ? (actualVideoDurationSec as number)
      : 36);

  if (timeSec >= duration - 0.04) {
    return 0;
  }

  const fadeIn = Math.min(1, Math.max(0, timeSec / 0.65));

  const fadeOutStart = profile?.fadeOutStartSec ?? Math.max(0, duration - 1.8);
  let fadeOut = 1;
  if (timeSec >= fadeOutStart) {
    const fadeSpan = Math.max(0.4, duration - fadeOutStart);
    fadeOut = Math.max(0, Math.min(1, (duration - timeSec) / fadeSpan));
  }

  if (!profile) {
    return FALLBACK_LOW_RATIO * fadeIn * fadeOut;
  }

  let baseRatio = SPEAKING_RATIO;
  const silences = profile.silences;
  const lastSilence = silences[silences.length - 1];
  const trailingSilenceStart =
    lastSilence && lastSilence[1] >= duration - 0.12 ? lastSilence[0] : null;

  if (timeSec < 0.28) {
    baseRatio = INTRO_RATIO;
  } else if (trailingSilenceStart !== null && timeSec >= trailingSilenceStart) {
    baseRatio = OUTRO_RATIO;
  } else {
    for (const [sStart, sEnd] of silences) {
      if (timeSec >= sStart + 0.04 && timeSec <= sEnd - 0.04) {
        baseRatio = PAUSE_RATIO;
        break;
      }
    }
  }

  return baseRatio * fadeIn * fadeOut;
}

/**
 * Hiệu chuẩn gain phát Web Audio tương ứng với độ lớn RMS thực tế (dBFS) của video gốc.
 * Với triangle/sine/marimba có hệ số đỉnh ~0.42, gain = 10^(meanDb/20) / 0.42 giúp 100% của
 * referenceVoiceGain khớp với 100% RMS giọng nói thực tế của video đó.
 */
export function getCalibratedVoiceReferenceGain(guideKey: string): number {
  const meanDb = GUIDE_VIDEO_PROFILES[guideKey]?.meanDb ?? -29.0;
  const speechRms = Math.pow(10, meanDb / 20);
  return Math.min(0.24, Math.max(0.05, speechRms / 0.42));
}

class GuideVideoMusicController {
  private activeSessionToken = 0;
  private activeVideoEl: HTMLVideoElement | null = null;
  private activeGuideKey: string | null = null;
  private isPlaying = false;
  private soundEnabled = true;

  private masterGainNode: GainNode | null = null;
  private schedulerId: number | null = null;
  private stepIndex = 0;
  private nextStepTime = 0;
  private scheduledSources = new Set<AudioScheduledSourceNode>();

  public isRunning(): boolean {
    return this.isPlaying;
  }

  public getActiveGuideKey(): string | null {
    return this.activeGuideKey;
  }

  private ensureMasterGain(ctx: AudioContext): GainNode | null {
    try {
      if (!this.masterGainNode || this.masterGainNode.context !== ctx) {
        if (this.masterGainNode) {
          try {
            this.masterGainNode.disconnect();
          } catch {
            // Bỏ qua
          }
        }
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.connect(ctx.destination);
        this.masterGainNode = gain;
      }
      return this.masterGainNode;
    } catch {
      return null;
    }
  }

  public startForVideo(
    guideKey: string,
    videoEl: HTMLVideoElement,
    soundEnabled: boolean
  ): void {
    if (typeof window === 'undefined') return;

    // Đảm bảo nhạc nền bàn chơi dừng hoàn toàn trước khi phát nhạc nền video hướng dẫn
    bgmEngine.stop();

    const isSameSession =
      this.isPlaying &&
      this.activeVideoEl === videoEl &&
      this.activeGuideKey === guideKey;

    this.soundEnabled = soundEnabled;
    this.activeVideoEl = videoEl;
    this.activeGuideKey = guideKey;

    if (isSameSession && this.schedulerId !== null) {
      this.updateEnvelopeNow(0.14);
      return;
    }

    this.stopScheduledNodes();
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }

    const ctx = gameAudioMaster.getSharedContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const masterGain = this.ensureMasterGain(ctx);
    if (!masterGain) return;

    this.activeSessionToken += 1;
    this.isPlaying = true;
    this.syncStepToVideoTime(videoEl.currentTime);
    this.nextStepTime = ctx.currentTime + 0.04;

    const initialTarget = this.computeCurrentTargetGain();
    try {
      const now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.gain.linearRampToValueAtTime(Math.max(0.0001, initialTarget), now + 0.16);
    } catch {
      // Bỏ qua
    }

    this.schedulerId = window.setInterval(() => {
      this.pump();
    }, 85);
    this.pump();
  }

  public syncStepToVideoTime(currentTimeSec: number): void {
    const safeTime = Math.max(0, Number.isFinite(currentTimeSec) ? currentTimeSec : 0);
    const step = Math.floor(safeTime / STEP_DURATION_SEC) % TOBI_GUIDE_MELODY.length;
    this.stepIndex = step;
    const ctx = gameAudioMaster.getSharedContext();
    if (ctx) {
      this.nextStepTime = ctx.currentTime + 0.03;
    }
    this.stopScheduledNodes();
    this.updateEnvelopeNow(0.12);
  }

  public setSoundEnabled(next: boolean): void {
    this.soundEnabled = next;
    this.updateEnvelopeNow(0.08);
  }

  public pause(): void {
    this.isPlaying = false;
    if (typeof window !== 'undefined' && this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    this.rampOutAndClear(0.08);
  }

  public stop(): void {
    this.activeSessionToken += 1;
    this.isPlaying = false;
    this.activeVideoEl = null;
    this.activeGuideKey = null;
    if (typeof window !== 'undefined' && this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    this.rampOutAndClear(0.06);
  }

  private rampOutAndClear(rampSec: number): void {
    const ctx = gameAudioMaster.getSharedContext();
    if (ctx && this.masterGainNode && this.masterGainNode.context === ctx) {
      try {
        const now = ctx.currentTime;
        const curr = Number.isFinite(this.masterGainNode.gain.value)
          ? this.masterGainNode.gain.value
          : 0;
        this.masterGainNode.gain.cancelScheduledValues(now);
        this.masterGainNode.gain.setValueAtTime(Math.max(0, curr), now);
        this.masterGainNode.gain.linearRampToValueAtTime(0, now + rampSec);
      } catch {
        // Bỏ qua
      }
    }
    const token = this.activeSessionToken;
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        if (!this.isPlaying && this.activeSessionToken === token) {
          this.stopScheduledNodes();
        } else if (!this.isPlaying) {
          this.stopScheduledNodes();
        }
      }, Math.round(rampSec * 1000) + 25);
    } else {
      this.stopScheduledNodes();
    }
  }

  private computeCurrentTargetGain(): number {
    if (!this.isPlaying || !this.activeVideoEl || !this.activeGuideKey) return 0;
    const video = this.activeVideoEl;
    if (!this.soundEnabled || video.muted || video.paused || video.ended) return 0;
    if (video.readyState < 2) return 0;

    const vol = Math.max(0, Math.min(1, Number.isFinite(video.volume) ? video.volume : 1));
    if (vol <= 0.001) return 0;

    const ratio = computeGuideDuckRatioAtTime(
      this.activeGuideKey,
      video.currentTime,
      video.duration
    );
    const refGain = getCalibratedVoiceReferenceGain(this.activeGuideKey);
    return refGain * ratio * vol;
  }

  public updateEnvelopeNow(rampSec = 0.16): void {
    const ctx = gameAudioMaster.getSharedContext();
    if (!ctx || !this.masterGainNode || this.masterGainNode.context !== ctx) return;
    const target = this.computeCurrentTargetGain();
    try {
      const now = ctx.currentTime;
      const curr = Number.isFinite(this.masterGainNode.gain.value)
        ? this.masterGainNode.gain.value
        : target;
      this.masterGainNode.gain.cancelScheduledValues(now);
      this.masterGainNode.gain.setValueAtTime(Math.max(0, curr), now);
      this.masterGainNode.gain.linearRampToValueAtTime(Math.max(0, target), now + rampSec);
    } catch {
      // Bỏ qua
    }
  }

  private pump(): void {
    if (!this.isPlaying || !this.activeVideoEl || !this.activeGuideKey) return;
    const video = this.activeVideoEl;

    if (video.paused || video.ended) {
      this.pause();
      return;
    }

    this.updateEnvelopeNow(0.16);

    if (!this.soundEnabled || video.muted || video.volume <= 0.001 || video.readyState < 2) {
      return;
    }

    const ctx = gameAudioMaster.getSharedContext();
    if (!ctx || !this.masterGainNode || this.masterGainNode.context !== ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
      return;
    }

    const lookaheadSec = 0.25;
    if (this.nextStepTime < ctx.currentTime - 0.45) {
      this.nextStepTime = ctx.currentTime + 0.04;
    }

    while (this.nextStepTime < ctx.currentTime + lookaheadSec) {
      this.scheduleStep(ctx, this.masterGainNode, this.stepIndex, this.nextStepTime);
      this.nextStepTime += STEP_DURATION_SEC;
      this.stepIndex = (this.stepIndex + 1) % TOBI_GUIDE_MELODY.length;
    }
  }

  private registerSource(node: AudioScheduledSourceNode): void {
    this.scheduledSources.add(node);
    node.onended = () => {
      this.scheduledSources.delete(node);
    };
  }

  private stopScheduledNodes(): void {
    for (const src of this.scheduledSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Bỏ qua
      }
    }
    this.scheduledSources.clear();
  }

  private scheduleStep(
    ctx: AudioContext,
    out: GainNode,
    step: number,
    startTime: number
  ): void {
    const leadFreq = TOBI_GUIDE_MELODY[step];
    const harmFreq = TOBI_GUIDE_HARMONY[step];
    const bassFreq = TOBI_GUIDE_SOFT_BASS[step];

    // Ukulele / Piano giai điệu chính sáng trong
    if (leadFreq > 0) {
      const useCelestaBell = step % 16 === 0 || step % 16 === 4;
      this.playTone(
        ctx,
        out,
        leadFreq,
        startTime,
        STEP_DURATION_SEC * 1.4,
        useCelestaBell ? 'sine' : 'triangle',
        useCelestaBell ? 0.48 : 0.42,
        2400
      );
    }

    // Marimba đệm hợp âm êm dịu
    if (harmFreq > 0) {
      this.playTone(
        ctx,
        out,
        harmFreq,
        startTime,
        STEP_DURATION_SEC * 1.5,
        'sine',
        0.22,
        1800
      );
    }

    // Bass tròn siêu nhẹ (không ù, không lớn)
    if (bassFreq > 0) {
      this.playTone(
        ctx,
        out,
        bassFreq,
        startTime,
        STEP_DURATION_SEC * 1.8,
        'sine',
        0.24,
        700
      );
    }

    // Chuông gỗ siêu nhẹ giữ nhịp vui tươi (không dùng trống mạnh)
    if (step % 8 === 2 || step % 8 === 6) {
      this.playSoftWoodTick(ctx, out, startTime, step % 8 === 2 ? 780 : 660, 0.08);
    }
  }

  private playTone(
    ctx: AudioContext,
    out: GainNode,
    freq: number,
    startTime: number,
    dur: number,
    wave: OscillatorType,
    peakGain: number,
    cutoffHz: number
  ): void {
    try {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = wave;
      osc.frequency.setValueAtTime(freq, startTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoffHz, startTime);
      filter.frequency.exponentialRampToValueAtTime(Math.max(420, cutoffHz * 0.55), startTime + dur);

      gain.gain.setValueAtTime(0.0005, startTime);
      gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);

      this.registerSource(osc);
      osc.start(startTime);
      osc.stop(startTime + dur + 0.04);
    } catch {
      // Bỏ qua lỗi Web Audio
    }
  }

  private playSoftWoodTick(
    ctx: AudioContext,
    out: GainNode,
    startTime: number,
    pitch: number,
    peakGain: number
  ): void {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch, startTime);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.65, startTime + 0.036);

      gain.gain.setValueAtTime(0.0005, startTime);
      gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.04);

      osc.connect(gain);
      gain.connect(out);

      this.registerSource(osc);
      osc.start(startTime);
      osc.stop(startTime + 0.05);
    } catch {
      // Bỏ qua lỗi Web Audio
    }
  }
}

export const guideVideoMusic = new GuideVideoMusicController();

/**
 * Hook dùng chung cho toàn bộ 12 màn hình video hướng dẫn:
 * - Đồng bộ phát / tạm dừng / tua / phát lại / tắt tiếng / điều chỉnh âm lượng với <video>.
 * - Tự động dừng và giải phóng toàn bộ âm thanh khi rời màn hình hướng dẫn hoặc chuyển trang.
 * - Không bao giờ tự phát khi mới mở trang.
 */
export function useGuideVideoMusic(
  guideKey: string,
  videoRef: RefObject<HTMLVideoElement | null>,
  isGuideActive: boolean,
  soundEnabled: boolean
): void {
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  useEffect(() => {
    guideVideoMusic.setSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    if (!isGuideActive) {
      guideVideoMusic.stop();
      return;
    }

    const videoEl = videoRef.current;
    if (!videoEl) return;

    const handlePlayOrPlaying = () => {
      if (videoEl.paused || videoEl.ended) return;
      guideVideoMusic.startForVideo(guideKey, videoEl, soundEnabledRef.current);
    };

    const handlePauseOrWaiting = () => {
      guideVideoMusic.pause();
    };

    const handleSeeked = () => {
      if (!videoEl.paused && !videoEl.ended) {
        guideVideoMusic.syncStepToVideoTime(videoEl.currentTime);
      }
    };

    const handleVolumeChange = () => {
      guideVideoMusic.updateEnvelopeNow(0.08);
    };

    const handleEnded = () => {
      guideVideoMusic.stop();
    };

    videoEl.addEventListener('play', handlePlayOrPlaying);
    videoEl.addEventListener('playing', handlePlayOrPlaying);
    videoEl.addEventListener('pause', handlePauseOrWaiting);
    videoEl.addEventListener('waiting', handlePauseOrWaiting);
    videoEl.addEventListener('stalled', handlePauseOrWaiting);
    videoEl.addEventListener('seeked', handleSeeked);
    videoEl.addEventListener('volumechange', handleVolumeChange);
    videoEl.addEventListener('ended', handleEnded);

    // Nếu video đã đang phát sẵn khi hook gắn lại
    if (!videoEl.paused && !videoEl.ended) {
      guideVideoMusic.startForVideo(guideKey, videoEl, soundEnabledRef.current);
    }

    return () => {
      videoEl.removeEventListener('play', handlePlayOrPlaying);
      videoEl.removeEventListener('playing', handlePlayOrPlaying);
      videoEl.removeEventListener('pause', handlePauseOrWaiting);
      videoEl.removeEventListener('waiting', handlePauseOrWaiting);
      videoEl.removeEventListener('stalled', handlePauseOrWaiting);
      videoEl.removeEventListener('seeked', handleSeeked);
      videoEl.removeEventListener('volumechange', handleVolumeChange);
      videoEl.removeEventListener('ended', handleEnded);
      guideVideoMusic.stop();
    };
  }, [guideKey, isGuideActive, videoRef]);
}
