/**
 * Hệ thống âm thanh Web Audio API cho Trò chơi số 06 – BẮT GÀ (Trang trại gà vui nhộn):
 * - Chuẩn hóa âm lượng bằng gameAudioMaster (Master Gain + DynamicsCompressorNode) to, trong, không rè.
 * - Tiếng Pop khi nhấn nút, tiếng lộc cộc 3s + giảm tốc 1s khi gieo xúc xắc, tiếng Ting! khi dừng.
 * - Tiếng bước chân nhún nhảy vui nhộn từng bước di chuyển.
 * - Tiếng Click khi nhấn chọn gà, tiếng gà kêu vui tươi + nốt nhạc chúc mừng khi bắt đúng.
 * - Tiếng Boop nhẹ khi chọn sai, tiếng vút + chuông nhỏ khi gà bay vào giỏ, nhạc chiến thắng 2.5–3s.
 */
import { bgmEngine } from '../../utils/bgmEngine';
import { gameAudioMaster } from '../../utils/gameAudioMaster';
import type { ChickenKind } from './types';

class BatGaAudioEngine {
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

  private playWoodClack(pitch = 430, volume = 0.125): void {
    this.playTone(pitch, 0.055, 'triangle', volume, 0, pitch * 0.55);
  }

  /** Nhấn nút: tiếng Pop vui nhộn */
  playButtonPop(): void {
    gameAudioMaster.duck('button', 160);
    this.playTone(540, 0.065, 'sine', 0.13, 0, 720);
  }

  /** Gieo xúc xắc: tiếng lộc cộc sinh động suốt 3s xoay + 1s giảm tốc */
  playSlowDiceRollSequence(): void {
    this.stopAll();
    gameAudioMaster.duck('dice', 3950);
    const clackDelays = [
      0, 260, 520, 790, 1080, 1380, 1700, 2040, 2390, 2760, 3160, 3580,
    ];
    clackDelays.forEach((delay, idx) => {
      this.schedule(() => {
        const pitch = 380 + ((idx * 57) % 185);
        const vol = idx >= 10 ? 0.095 : 0.13;
        this.playWoodClack(pitch, vol);
      }, delay);
    });
  }

  /** Xúc xắc dừng: tiếng Ting rõ ràng */
  playDiceStopTing(): void {
    gameAudioMaster.duck('dice_stop', 650);
    this.playTone(1046.5, 0.24, 'sine', 0.16, 0);
    this.playTone(1567.98, 0.34, 'triangle', 0.115, 0.04);
  }

  /** Quân cờ di chuyển từng bước: tiếng bước chân nhún vui tai */
  playFarmerStep(stepIndex: number): void {
    gameAudioMaster.duck('move', 420);
    const scale = [392, 440, 493.88, 523.25, 587.33, 659.25];
    const base = scale[stepIndex % scale.length];
    this.playTone(base, 0.09, 'triangle', 0.11, 0, base * 1.18);
    this.playTone(220, 0.06, 'sine', 0.055, 0.02, 165);
  }

  /** Nhấn chọn gà: tiếng Click nhẹ nhàng */
  playChickenTapClick(): void {
    gameAudioMaster.duck('button', 180);
    this.playTone(620, 0.045, 'sine', 0.09, 0, 820);
  }

  /** Bắt đúng gà: tiếng gà trống gáy / gà mái kêu / gà con chíp chíp + 4 nốt nhạc vui tươi */
  playChickenCatchSuccess(kind: ChickenKind = 'chick'): void {
    gameAudioMaster.duck('correct', 1200);
    if (kind === 'rooster') {
      // Tiếng gà trống gáy "ò ó o o..." rộn ràng
      this.playTone(440, 0.1, 'triangle', 0.12, 0, 523.25);
      this.playTone(587.33, 0.1, 'triangle', 0.125, 0.1, 659.25);
      this.playTone(698.46, 0.12, 'triangle', 0.13, 0.2, 740);
      this.playTone(622.25, 0.24, 'triangle', 0.12, 0.33, 466.16);
      // Chuỗi 4 nốt nhạc chúc mừng
      this.playTone(523.25, 0.11, 'sine', 0.14, 0.6);
      this.playTone(659.25, 0.11, 'sine', 0.145, 0.7);
      this.playTone(783.99, 0.13, 'sine', 0.15, 0.8);
      this.playTone(1046.5, 0.25, 'triangle', 0.16, 0.91);
      return;
    }

    if (kind === 'hen') {
      // Tiếng gà mái kêu "cục tác, cục tác" ấm áp
      this.playTone(340, 0.08, 'triangle', 0.115, 0, 490);
      this.playTone(430, 0.1, 'triangle', 0.12, 0.09, 320);
      this.playTone(360, 0.08, 'triangle', 0.115, 0.2, 540);
      // Chuỗi 4 nốt nhạc chúc mừng
      this.playTone(523.25, 0.11, 'sine', 0.14, 0.34);
      this.playTone(659.25, 0.11, 'sine', 0.145, 0.44);
      this.playTone(783.99, 0.13, 'sine', 0.15, 0.54);
      this.playTone(1046.5, 0.25, 'triangle', 0.16, 0.65);
      return;
    }

    // Tiếng gà con kêu chíp chíp vui tươi
    this.playTone(920, 0.07, 'sine', 0.11, 0, 1340);
    this.playTone(1040, 0.08, 'sine', 0.115, 0.09, 1480);
    // Chuỗi 4 nốt nhạc chúc mừng
    this.playTone(523.25, 0.12, 'sine', 0.145, 0.21);
    this.playTone(659.25, 0.12, 'sine', 0.145, 0.31);
    this.playTone(783.99, 0.14, 'sine', 0.15, 0.41);
    this.playTone(1046.5, 0.26, 'triangle', 0.16, 0.52);
  }

  /** Gà bay vào giỏ & tăng số gà: tiếng vút + chuông nhỏ vui tai */
  playChickenFlyAndScore(isFifthChicken = false): void {
    gameAudioMaster.duck('action', 650);
    this.playTone(420, 0.22, 'sine', 0.09, 0, 880);
    this.playTone(880, 0.14, 'triangle', 0.13, 0.18);
    this.playTone(1174.66, 0.24, 'sine', 0.145, 0.28);
    if (isFifthChicken) {
      this.playTone(1567.98, 0.38, 'triangle', 0.16, 0.42);
    }
  }

  /** Bắt sai gà: tiếng Boop nhẹ nhàng */
  playWrongBoop(): void {
    gameAudioMaster.duck('wrong', 450);
    this.playTone(300, 0.13, 'triangle', 0.11, 0, 240);
    this.playTone(245, 0.15, 'sine', 0.095, 0.11, 210);
  }

  /** Âm thanh nhẹ khi chuyển lượt */
  playTurnSwitch(): void {
    gameAudioMaster.duck('move', 350);
    this.playTone(493.88, 0.09, 'sine', 0.085, 0, 587.33);
  }

  /** Chiến thắng: đoạn nhạc chúc mừng sôi động (~2.5 giây) */
  playVictoryFanfare(): void {
    this.stopAll();
    bgmEngine.pauseForVictory();
    const melody: Array<[number, number, number]> = [
      [523.25, 0.14, 0],
      [659.25, 0.14, 0.13],
      [783.99, 0.16, 0.26],
      [1046.5, 0.28, 0.41],
      [783.99, 0.14, 0.7],
      [880.0, 0.14, 0.84],
      [1046.5, 0.26, 0.99],
      [1318.51, 0.52, 1.26],
    ];
    melody.forEach(([freq, dur, delay]) => {
      this.playTone(freq, dur, 'triangle', 0.155, delay);
    });
  }
}

export const batGaAudio = new BatGaAudioEngine();
