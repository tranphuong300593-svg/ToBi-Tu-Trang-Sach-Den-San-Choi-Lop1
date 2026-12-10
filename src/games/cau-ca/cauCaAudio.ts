/**
 * Hệ thống âm thanh Web Audio API cho Trò chơi số 04 – CÂU CÁ (Mức Cơ bản):
 * - Kết nối qua gameAudioMaster để cân bằng âm lượng chung toàn website.
 * - Tiếng Pop vui nhộn khi bấm nút.
 * - Chuỗi tiếng lộc cộc cân đối cho cả hai xúc xắc trong 3s xoay + 1s giảm tốc (không chồng chéo).
 * - Tiếng "Ting!" trong trẻo khi xúc xắc dừng.
 * - Tiếng bong bóng nước khi nhấn chọn cá.
 * - Tiếng nước bắn + chuỗi 4 nốt nhạc vui tươi khi câu đúng cá.
 * - Tiếng "Boop" nhẹ nhàng, vui tai khi chọn nhầm cá.
 * - Tiếng chuông nhỏ vui tai khi cá bay vào giỏ.
 * - Tiếng chuông chiến thắng + nhạc chúc mừng sôi động 2–4 giây khi câu đủ 5 con cá.
 */
import { bgmEngine } from '../../utils/bgmEngine';
import { gameAudioMaster } from '../../utils/gameAudioMaster';

class CauCaAudioEngine {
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

  private playWoodClack(pitch = 430, volume = 0.115): void {
    this.playTone(pitch, 0.055, 'triangle', volume, 0, pitch * 0.56);
  }

  /** Nhấn nút: tiếng Pop vui nhộn */
  playButtonPop(): void {
    gameAudioMaster.duck('button', 160);
    this.playTone(540, 0.065, 'sine', 0.13, 0, 740);
  }

  /** Gieo hai xúc xắc: chuỗi tiếng lộc cộc đơn âm nhịp nhàng trong 3s + giảm tốc 1s (không chồng chéo) */
  playSlowDiceRollSequence(): void {
    this.stopAll();
    gameAudioMaster.duck('dice', 3950);
    const clackDelays = [
      0, 260, 520, 790, 1080, 1380, 1700, 2040, 2390, 2760, 3160, 3580,
    ];
    clackDelays.forEach((delay, idx) => {
      this.schedule(() => {
        // Xen kẽ cao độ nhẹ giữa tiếng gõ của xúc xắc A và xúc xắc B mà không phát đè cùng lúc
        const pitch = idx % 2 === 0 ? 390 + ((idx * 37) % 140) : 450 + ((idx * 41) % 140);
        const vol = idx >= 10 ? 0.095 : 0.125;
        this.playWoodClack(pitch, vol);
      }, delay);
    });
  }

  /** Xúc xắc dừng: tiếng "Ting!" rõ ràng */
  playDiceStopTing(): void {
    gameAudioMaster.duck('dice_stop', 650);
    this.playTone(1046.5, 0.24, 'sine', 0.15, 0);
    this.playTone(1567.98, 0.34, 'triangle', 0.11, 0.04);
  }

  /** Nhấn chọn cá: tiếng bong bóng nước */
  playFishBubbleTap(): void {
    gameAudioMaster.duck('button', 220);
    this.playTone(420, 0.09, 'sine', 0.11, 0, 860);
  }

  /** Câu đúng cá: tiếng nước bắn kết hợp chuỗi 4 nốt nhạc vui tươi */
  playFishCatchSuccess(): void {
    gameAudioMaster.duck('correct', 1050);
    // Nước bắn vui nhộn
    this.playTone(300, 0.11, 'sine', 0.11, 0, 760);
    this.playTone(460, 0.13, 'triangle', 0.09, 0.04, 940);
    // Chuỗi 4 nốt chúc mừng rộn ràng
    this.playTone(523.25, 0.12, 'sine', 0.14, 0.12); // C5
    this.playTone(659.25, 0.12, 'sine', 0.14, 0.21); // E5
    this.playTone(783.99, 0.13, 'sine', 0.14, 0.30); // G5
    this.playTone(1046.5, 0.24, 'triangle', 0.15, 0.39); // C6
  }

  /** Cá bay vào giỏ: tiếng chuông nhỏ vui tai */
  playBasketDropChime(): void {
    gameAudioMaster.duck('action', 550);
    this.playTone(880, 0.12, 'sine', 0.12, 0);
    this.playTone(1174.66, 0.2, 'triangle', 0.12, 0.08);
  }

  /** Câu sai cá: tiếng Boop nhẹ nhàng, vui tai */
  playWrongBoop(): void {
    gameAudioMaster.duck('wrong', 450);
    this.playTone(310, 0.13, 'sine', 0.11, 0, 235);
    this.playTone(245, 0.14, 'sine', 0.08, 0.11, 210);
  }

  /** Âm thanh nhẹ khi chuyển lượt */
  public playTurnSwitch(): void {
    gameAudioMaster.duck('move', 350);
    this.playTone(493.88, 0.09, 'sine', 0.085, 0, 587.33);
  }

  /** Câu được con cá thứ 5 + nhạc chiến thắng sôi động 2–4 giây */
  playVictoryFanfare(): void {
    this.stopAll();
    bgmEngine.pauseForVictory();
    // Tiếng chuông chiến thắng mở màn
    this.playTone(1046.5, 0.25, 'triangle', 0.16, 0);
    this.playTone(1318.51, 0.28, 'sine', 0.14, 0.08);

    // Giai điệu chúc mừng sôi động (~2.5 giây)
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

export const cauCaAudio = new CauCaAudioEngine();
