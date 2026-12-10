/**
 * Hệ thống âm thanh Web Audio API cho Trò chơi số 07 – ĐƯỜNG ĐẾN ĐẢO GIẤU VÀNG:
 * - Đồng bộ với tốc độ gieo xúc xắc chuẩn (3s lăn chậm + 1s giảm tốc + "Ting!").
 * - Sóng nước nhẹ khi tàu thám hiểm di chuyển từng ô.
 * - Hiệu ứng gió căng buồm khi đi theo hướng mũi tên từ ô tam giác xanh.
 * - Chúc mừng khi đọc số đúng, nhắc nhở nhẹ khi sai, mở rương kho báu & nhạc chiến thắng.
 * - Quản lý timer an toàn, không chồng chéo âm thanh, tắt/bật tức thì.
 */
import { bgmEngine } from '../../utils/bgmEngine';
import { gameAudioMaster } from '../../utils/gameAudioMaster';

class TreasureOceanAudioEngine {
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
    this.playTone(pitch, 0.055, 'triangle', volume, 0, pitch * 0.55);
  }

  playButtonPop(): void {
    gameAudioMaster.duck('button', 160);
    this.playTone(520, 0.06, 'sine', 0.12, 0, 680);
  }

  /** Chuỗi tiếng lộc cộc đồng bộ với 3 giây lăn chậm + 1 giây giảm tốc của xúc xắc */
  playSlowDiceRollSequence(): void {
    this.stopAll();
    gameAudioMaster.duck('dice', 3950);
    const clackDelays = [
      0, 260, 520, 790, 1080, 1380, 1700, 2040, 2390, 2760, 3160, 3580,
    ];
    clackDelays.forEach((delay, idx) => {
      this.schedule(() => {
        const pitch = 360 + ((idx * 53) % 180);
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

  /** Âm thanh sóng nước nhẹ nhàng khi tàu lướt sang ô kế tiếp */
  playWaveStep(stepIndex: number): void {
    gameAudioMaster.duck('move', 420);
    const scale = [392, 440, 493.88, 523.25, 587.33, 659.25];
    const baseFreq = scale[stepIndex % scale.length];
    this.playTone(baseFreq, 0.14, 'sine', 0.1, 0, baseFreq * 1.08);
    this.playTone(240, 0.16, 'triangle', 0.045, 0.02, 310);
  }

  /** Âm thanh đặc biệt khi tàu di chuyển theo hướng mũi tên của ô tam giác xanh */
  playTriangleArrowWhoosh(direction: 'forward' | 'backward'): void {
    gameAudioMaster.duck('action', 750);
    if (direction === 'forward') {
      this.playTone(440, 0.14, 'triangle', 0.13, 0, 660);
      this.playTone(587.33, 0.18, 'sine', 0.14, 0.1, 880);
      this.playTone(880, 0.26, 'sine', 0.14, 0.22, 1174.66);
    } else {
      this.playTone(620, 0.16, 'triangle', 0.12, 0, 460);
      this.playTone(490, 0.2, 'sine', 0.12, 0.12, 340);
      this.playTone(360, 0.24, 'triangle', 0.1, 0.24, 290);
    }
  }

  /** Âm thanh vui nhộn khi đọc số chính xác */
  playCorrectChime(): void {
    gameAudioMaster.duck('correct', 900);
    this.playTone(587.33, 0.13, 'sine', 0.14, 0);
    this.playTone(783.99, 0.15, 'sine', 0.14, 0.09);
    this.playTone(1046.5, 0.24, 'triangle', 0.15, 0.18);
  }

  /** Âm thanh nhắc nhở nhẹ nhàng khi chọn sai */
  playWrongGentle(): void {
    gameAudioMaster.duck('wrong', 450);
    this.playTone(310, 0.14, 'triangle', 0.1, 0, 265);
    this.playTone(260, 0.16, 'sine', 0.09, 0.12, 235);
  }

  playTurnSwitch(): void {
    gameAudioMaster.duck('move', 350);
    this.playTone(493.88, 0.09, 'sine', 0.08, 0, 587.33);
  }

  /** Âm thanh mở rương kho báu & đồng tiền vàng lấp lánh */
  playTreasureChestOpen(): void {
    gameAudioMaster.duck('action', 700);
    this.playTone(330, 0.16, 'triangle', 0.1, 0, 440);
    const sparkleNotes = [1046.5, 1318.51, 1567.98, 2093.0];
    sparkleNotes.forEach((f, idx) => {
      this.playTone(f, 0.22, 'sine', 0.1, 0.14 + idx * 0.07);
    });
  }

  /** Nhạc chúc mừng chiến thắng khám phá Đảo giấu vàng */
  playVictoryFanfare(): void {
    this.stopAll();
    bgmEngine.pauseForVictory();
    this.playTreasureChestOpen();
    const melody: Array<[number, number, number]> = [
      [523.25, 0.16, 0.42],
      [659.25, 0.16, 0.56],
      [783.99, 0.18, 0.7],
      [1046.5, 0.38, 0.86],
      [783.99, 0.14, 1.18],
      [1046.5, 0.5, 1.32],
    ];
    melody.forEach(([freq, dur, delay]) => {
      this.playTone(freq, dur, 'triangle', 0.15, delay);
    });
  }
}

export const treasureAudio = new TreasureOceanAudioEngine();
