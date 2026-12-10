/**
 * Hệ thống âm thanh Web Audio API cho Trò chơi số 05 – CHỌN TẤM THẺ NÀO? (Mức Cơ bản):
 * - Kết nối qua gameAudioMaster để cân bằng âm lượng chung toàn website.
 * - Nhấn nút: Pop vui nhộn.
 * - Gieo xúc xắc: chuỗi tiếng lộc cộc 3s xoay + 1s giảm tốc (không chồng chéo).
 * - Xúc xắc dừng: tiếng Ting! trong trẻo.
 * - Nhấn chọn thẻ: tiếng Click nhẹ nhàng.
 * - Chọn đúng: chuỗi 4 nốt nhạc vui tươi.
 * - Lật úp thẻ + thắp sao: tiếng lật thẻ kết hợp chuông sáng.
 * - Chọn sai: tiếng Boop nhẹ nhàng.
 * - Chiến thắng (thẻ thứ 6): tiếng chuông chiến thắng + nhạc chúc mừng 2.5–3 giây.
 */
import { bgmEngine } from '../../utils/bgmEngine';
import { gameAudioMaster } from '../../utils/gameAudioMaster';

class ChonTheAudioEngine {
  private activeSources = new Set<AudioScheduledSourceNode>();
  private enabled = true;
  private pendingTimers: number[] = [];

  private getReadyAudio(): { ctx: AudioContext; out: GainNode } | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    return gameAudioMaster.getSfxBus(this.enabled);
  }

  private schedule(fn: () => void, ms: number): void {
    const id = window.setTimeout(() => {
      this.pendingTimers = this.pendingTimers.filter((t) => t !== id);
      if (!this.enabled) return;
      fn();
    }, ms);
    this.pendingTimers.push(id);
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stopAll();
    }
  }

  unlock(): void {
    gameAudioMaster.unlock();
  }

  stopAll(): void {
    for (const id of this.pendingTimers) {
      window.clearTimeout(id);
    }
    this.pendingTimers = [];
    for (const src of this.activeSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Bỏ qua nếu node đã dừng
      }
    }
    this.activeSources.clear();
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    volume = 0.16,
    delaySec = 0,
    endFreq?: number
  ): void {
    const audio = this.getReadyAudio();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (typeof endFreq === 'number') {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume * 1.25, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(out);
    this.activeSources.add(osc);
    osc.onended = () => {
      this.activeSources.delete(osc);
    };
    osc.start(now);
    osc.stop(now + durationSec + 0.03);
  }

  private playWoodClack(pitch = 430, volume = 0.12): void {
    this.playTone(pitch, 0.055, 'triangle', volume, 0, pitch * 0.56);
  }

  /** Nhấn nút: tiếng Pop vui nhộn */
  playButtonPop(): void {
    gameAudioMaster.duck('button', 160);
    this.playTone(540, 0.065, 'sine', 0.13, 0, 740);
  }

  /** Gieo xúc xắc: tiếng lộc cộc 3s xoay + 1s giảm tốc (không chồng chéo) */
  playSlowDiceRollSequence(): void {
    this.stopAll();
    gameAudioMaster.duck('dice', 3950);
    const clackDelays = [
      0, 260, 520, 790, 1080, 1380, 1700, 2040, 2390, 2760, 3160, 3580,
    ];
    clackDelays.forEach((delay, idx) => {
      this.schedule(() => {
        const pitch = 400 + ((idx * 43) % 150);
        const vol = idx >= 10 ? 0.095 : 0.125;
        this.playWoodClack(pitch, vol);
      }, delay);
    });
  }

  /** Xúc xắc dừng: tiếng Ting rõ ràng */
  playDiceStopTing(): void {
    gameAudioMaster.duck('dice_stop', 650);
    this.playTone(1046.5, 0.24, 'sine', 0.15, 0);
    this.playTone(1567.98, 0.34, 'triangle', 0.11, 0.04);
  }

  /** Nhấn chọn thẻ: tiếng Click nhẹ nhàng */
  playCardTapClick(): void {
    gameAudioMaster.duck('button', 180);
    this.playTone(620, 0.055, 'sine', 0.1, 0, 790);
  }

  /** Chọn đúng: chuỗi 4 nốt nhạc vui tươi */
  playCorrectCardChime(): void {
    gameAudioMaster.duck('correct', 950);
    this.playTone(523.25, 0.12, 'sine', 0.14, 0);
    this.playTone(659.25, 0.12, 'sine', 0.14, 0.09);
    this.playTone(783.99, 0.13, 'sine', 0.14, 0.18);
    this.playTone(1046.5, 0.24, 'triangle', 0.15, 0.28);
  }

  /** Lật úp thẻ + thắp sáng ngôi sao: tiếng lật mềm + chuông sáng */
  playCardFlipAndStar(): void {
    gameAudioMaster.duck('action', 600);
    this.playTone(340, 0.09, 'triangle', 0.1, 0, 580);
    this.playTone(880, 0.13, 'sine', 0.12, 0.08);
    this.playTone(1318.51, 0.22, 'triangle', 0.12, 0.16);
  }

  /** Chọn sai: tiếng Boop nhẹ nhàng */
  playWrongBoop(): void {
    gameAudioMaster.duck('wrong', 450);
    this.playTone(310, 0.13, 'sine', 0.11, 0, 235);
    this.playTone(245, 0.14, 'sine', 0.08, 0.11, 210);
  }

  /** Chuyển lượt nhẹ nhàng */
  playTurnSwitch(): void {
    gameAudioMaster.duck('move', 350);
    this.playTone(493.88, 0.09, 'sine', 0.085, 0, 587.33);
  }

  /** Úp được tấm thẻ thứ 6 + nhạc chúc mừng sôi động */
  playVictoryFanfare(): void {
    this.stopAll();
    bgmEngine.pauseForVictory();
    this.playTone(1046.5, 0.25, 'triangle', 0.16, 0);
    this.playTone(1318.51, 0.28, 'sine', 0.14, 0.08);

    const melody: Array<[number, number, number]> = [
      [523.25, 0.16, 0.28],
      [659.25, 0.16, 0.44],
      [783.99, 0.18, 0.60],
      [1046.5, 0.32, 0.78],
      [783.99, 0.16, 1.10],
      [880.0, 0.16, 1.26],
      [1046.5, 0.24, 1.44],
      [1318.51, 0.26, 1.70],
      [1567.98, 0.52, 1.98],
    ];
    melody.forEach(([freq, dur, delay]) => {
      this.playTone(freq, dur, 'triangle', 0.15, delay);
    });
  }
}

export const chonTheAudio = new ChonTheAudioEngine();
