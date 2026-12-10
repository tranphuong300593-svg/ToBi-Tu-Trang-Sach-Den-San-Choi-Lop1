/**
 * Hệ thống âm thanh dịu nhẹ bằng Web Audio API (không phụ thuộc tệp ngoài hay dịch vụ trả phí).
 * Không sử dụng âm thanh gây căng thẳng khi học sinh trả lời chưa đúng.
 * Kết nối qua bộ điều phối chung gameAudioMaster (AudioContext dùng chung + Audio Ducking).
 */

import { gameAudioMaster } from './gameAudioMaster';

class TobiSoundEngine {
  private enabled = true;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    gameAudioMaster.setSfxEnabled(next);
  }

  private getReadyAudio(): { ctx: AudioContext; out: GainNode } | null {
    if (!this.enabled || typeof window === 'undefined') {
      return null;
    }
    return gameAudioMaster.getSfxBus(this.enabled);
  }

  private playTone(
    freq: number,
    durationSec: number,
    delaySec = 0,
    type: OscillatorType = 'sine',
    peakGain = 0.16
  ): void {
    const audio = this.getReadyAudio();
    if (!audio) return;
    const { ctx, out } = audio;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(Math.min(0.28, peakGain * 1.25), now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    osc.connect(gain);
    gain.connect(out);

    osc.start(now);
    osc.stop(now + durationSec + 0.03);
  }

  /** Tiếng bấm nút nhẹ nhàng (~65%) */
  public playClick(): void {
    gameAudioMaster.duck('button', 160);
    this.playTone(540, 0.09, 0, 'sine', 0.09);
  }

  /** Tiếng tung xúc xắc êm ái */
  public playDice(): void {
    gameAudioMaster.duck('dice', 450);
    this.playTone(380, 0.06, 0, 'triangle', 0.1);
    this.playTone(460, 0.06, 0.06, 'triangle', 0.1);
    this.playTone(580, 0.08, 0.12, 'triangle', 0.11);
  }

  /** Tiếng khen khi trả lời đúng */
  public playCorrect(): void {
    gameAudioMaster.duck('correct', 700);
    this.playTone(523.25, 0.14, 0, 'sine', 0.14); // C5
    this.playTone(659.25, 0.14, 0.11, 'sine', 0.14); // E5
    this.playTone(783.99, 0.24, 0.22, 'sine', 0.15); // G5
  }

  /** Âm thanh trung tính, êm dịu khi học sinh cần thử lại (không gây giật mình/căng thẳng) */
  public playGentleRetry(): void {
    gameAudioMaster.duck('wrong', 450);
    this.playTone(392.0, 0.14, 0, 'sine', 0.08); // G4
    this.playTone(349.23, 0.18, 0.12, 'sine', 0.07); // F4
  }

  /** Tiếng nhận ngôi sao */
  public playStar(): void {
    gameAudioMaster.duck('action', 450);
    this.playTone(659.25, 0.12, 0, 'triangle', 0.12);
    this.playTone(880.0, 0.22, 0.1, 'triangle', 0.13);
  }

  /** Giai điệu chúc mừng hoàn thành thử thách */
  public playCelebrate(): void {
    gameAudioMaster.duck('correct', 950);
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.playTone(freq, idx === notes.length - 1 ? 0.36 : 0.15, idx * 0.11, 'sine', 0.15);
    });
  }
}

export const soundEngine = new TobiSoundEngine();
