/**
 * Hệ thống âm thanh Web Audio API cho Trò chơi số 08 – CÁNH CỤT CÂU CÁ:
 * - Chuỗi tiếng lộc cộc khi xúc xắc xoay 3s + giảm tốc 1s.
 * - Tiếng "Ting!" trong trẻo khi xúc xắc dừng hẳn.
 * - Tiếng bước chân lạch bạch vui nhộn khi chim cánh cụt di chuyển từng ô.
 * - Tiếng nước bắn nhẹ & chuông chúc mừng khi câu đúng cá.
 * - Tiếng nhắc nhở nhẹ nhàng khi chọn nhầm cá & nhạc chúc mừng Nhà vô địch câu cá.
 * - Hủy toàn bộ timer ngay khi tắt tiếng hoặc rời bàn chơi.
 */
import { bgmEngine } from '../../utils/bgmEngine';
import { gameAudioMaster } from '../../utils/gameAudioMaster';

class PenguinFishingAudioEngine {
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
        // Bỏ qua nếu node đã kết thúc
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
    gain.gain.linearRampToValueAtTime(volume * 1.2, now + 0.015);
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

  private playWoodClack(pitch = 440, volume = 0.12): void {
    this.playTone(pitch, 0.055, 'triangle', volume, 0, pitch * 0.56);
  }

  playButtonPop(): void {
    gameAudioMaster.duck('button', 160);
    this.playTone(540, 0.06, 'sine', 0.12, 0, 700);
  }

  /** Chuỗi tiếng lộc cộc đồng bộ với 3s xoay chậm + 1s giảm tốc */
  playSlowDiceRollSequence(): void {
    this.stopAll();
    gameAudioMaster.duck('dice', 3950);
    const clackDelays = [
      0, 260, 520, 790, 1080, 1380, 1700, 2040, 2390, 2760, 3160, 3580,
    ];
    clackDelays.forEach((delay, idx) => {
      this.schedule(() => {
        const pitch = 370 + ((idx * 53) % 180);
        const vol = idx >= 10 ? 0.09 : 0.125;
        this.playWoodClack(pitch, vol);
      }, delay);
    });
  }

  /** Tiếng "Ting!" trong trẻo khi xúc xắc dừng hẳn */
  playDiceStopTing(): void {
    gameAudioMaster.duck('dice_stop', 650);
    this.playTone(1046.5, 0.24, 'sine', 0.15, 0);
    this.playTone(1567.98, 0.34, 'triangle', 0.11, 0.04);
  }

  /** Tiếng bước chân lạch bạch vui nhộn khi chim cánh cụt di chuyển trên băng */
  playPenguinStep(stepIndex: number): void {
    gameAudioMaster.duck('move', 420);
    const scale = [392, 440, 493.88, 523.25, 587.33, 659.25];
    const base = scale[stepIndex % scale.length];
    this.playTone(base, 0.09, 'triangle', 0.1, 0, base * 1.16);
    this.playTone(210, 0.06, 'sine', 0.05, 0.02, 160);
  }

  /** Tiếng nước bắn nhẹ & chuông chúc mừng khi câu đúng cá */
  playFishCatchSuccess(): void {
    gameAudioMaster.duck('correct', 950);
    // Nước bắn nhẹ
    this.playTone(320, 0.12, 'sine', 0.1, 0, 780);
    this.playTone(480, 0.14, 'triangle', 0.08, 0.05, 920);
    // Chuông chúc mừng
    this.playTone(587.33, 0.13, 'sine', 0.14, 0.12);
    this.playTone(783.99, 0.15, 'sine', 0.14, 0.21);
    this.playTone(1046.5, 0.26, 'triangle', 0.15, 0.3);
  }

  /** Âm thanh nhắc nhở nhẹ nhàng khi chọn sai cá */
  playWrongGentle(): void {
    gameAudioMaster.duck('wrong', 450);
    this.playTone(300, 0.14, 'triangle', 0.1, 0, 255);
    this.playTone(255, 0.16, 'sine', 0.09, 0.12, 225);
  }

  /** Âm thanh nhẹ khi chuyển lượt */
  playTurnSwitch(): void {
    gameAudioMaster.duck('move', 350);
    this.playTone(493.88, 0.09, 'sine', 0.08, 0, 587.33);
  }

  /** Nhạc chiến thắng khi câu hết cả 5 con cá */
  playVictoryFanfare(): void {
    this.stopAll();
    bgmEngine.pauseForVictory();
    const melody: Array<[number, number, number]> = [
      [523.25, 0.15, 0],
      [659.25, 0.15, 0.13],
      [783.99, 0.18, 0.26],
      [1046.5, 0.34, 0.42],
      [783.99, 0.14, 0.72],
      [1046.5, 0.48, 0.86],
    ];
    melody.forEach(([freq, dur, delay]) => {
      this.playTone(freq, dur, 'triangle', 0.15, delay);
    });
  }
}

export const penguinAudio = new PenguinFishingAudioEngine();
