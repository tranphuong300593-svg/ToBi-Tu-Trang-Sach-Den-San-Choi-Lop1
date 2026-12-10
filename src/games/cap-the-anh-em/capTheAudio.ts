/**
 * Bộ tổng hợp âm thanh Web Audio API cho trò chơi 03 – CẶP TẤM THẺ ANH EM (Toán 1 – Tập một).
 * Đầy đủ các hiệu ứng âm thanh dịu nhẹ, phù hợp lớp học, chống chồng âm:
 * - Nhấn nút: tiếng "pop" nhẹ nhàng
 * - Lật thẻ: tiếng "tách" vui tai
 * - Ghép đúng: giai điệu chúc mừng "Ting ting ting!" 4 nốt đi lên
 * - Thu thẻ: âm thanh lấp lánh (sparkle arpeggio)
 * - Ghép sai: tiếng "boop" nhẹ nhàng
 * - Úp lại thẻ: tiếng "tách" nhỏ êm
 * - Chiến thắng: giai điệu vui tươi ~2.5 giây
 */

import { bgmEngine } from '../../utils/bgmEngine';
import { gameAudioMaster } from '../../utils/gameAudioMaster';

class CapTheAudioEngine {
  private activeSources = new Set<AudioScheduledSourceNode>();
  private enabled = true;

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (!next) {
      this.stopAll();
    }
  }

  public unlock(): void {
    gameAudioMaster.unlock();
  }

  private getReadyAudio(): { ctx: AudioContext; out: GainNode } | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    return gameAudioMaster.getSfxBus(this.enabled);
  }

  private registerSource(node: AudioScheduledSourceNode): void {
    this.activeSources.add(node);
    node.onended = () => {
      this.activeSources.delete(node);
    };
  }

  public stopAll(): void {
    for (const src of this.activeSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Bỏ qua nếu đã kết thúc
      }
    }
    this.activeSources.clear();
  }

  private scheduleNote(
    ctx: AudioContext,
    out: GainNode,
    freq: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    peakGain: number,
    endFreq?: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration);
    }

    gain.gain.setValueAtTime(0.0008, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.015, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    osc.connect(gain);
    gain.connect(out);

    this.registerSource(osc);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  /** Nhấn nút: tiếng "pop" nhẹ nhàng */
  public playButtonPop(): void {
    gameAudioMaster.duck('button', 160);
    const audio = this.getReadyAudio();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime + 0.005;
    this.scheduleNote(ctx, out, 520, now, 0.065, 'sine', 0.11, 760);
  }

  /** Lật thẻ: tiếng "tách" vui tai */
  public playCardFlipUp(): void {
    gameAudioMaster.duck('action', 280);
    const audio = this.getReadyAudio();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime + 0.004;
    this.scheduleNote(ctx, out, 620, now, 0.055, 'triangle', 0.14, 980);
    this.scheduleNote(ctx, out, 1240, now + 0.012, 0.04, 'sine', 0.06, 1520);
  }

  /** Úp lại thẻ: tiếng "tách" nhỏ êm */
  public playCardFlipDown(): void {
    gameAudioMaster.duck('button', 220);
    const audio = this.getReadyAudio();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime + 0.004;
    this.scheduleNote(ctx, out, 540, now, 0.06, 'triangle', 0.1, 340);
  }

  /** Ghép đúng: giai điệu chúc mừng "Ting ting ting!" 4 nốt nhạc đi lên */
  public playMatchChime(): void {
    gameAudioMaster.duck('correct', 950);
    const audio = this.getReadyAudio();
    if (!audio) return;
    this.stopAll();
    const { ctx, out } = audio;
    const base = ctx.currentTime + 0.01;
    const notes = [
      { freq: 523.25, offset: 0.0, dur: 0.13, vol: 0.14 },
      { freq: 659.25, offset: 0.095, dur: 0.13, vol: 0.15 },
      { freq: 783.99, offset: 0.19, dur: 0.15, vol: 0.16 },
      { freq: 1046.5, offset: 0.29, dur: 0.36, vol: 0.18 },
    ];
    for (const n of notes) {
      this.scheduleNote(ctx, out, n.freq, base + n.offset, n.dur, 'triangle', n.vol);
      this.scheduleNote(ctx, out, n.freq * 2, base + n.offset, n.dur * 0.55, 'sine', n.vol * 0.26);
    }
  }

  /** Thu thẻ bay về hộp: âm thanh lấp lánh nhẹ nhàng */
  public playCollectSparkle(): void {
    gameAudioMaster.duck('action', 600);
    const audio = this.getReadyAudio();
    if (!audio) return;
    const { ctx, out } = audio;
    const base = ctx.currentTime + 0.008;
    const freqs = [880, 1046.5, 1318.51, 1567.98, 2093.0];
    freqs.forEach((f, idx) => {
      this.scheduleNote(ctx, out, f, base + idx * 0.055, 0.16, 'sine', 0.09);
    });
  }

  /** Ghép sai: tiếng "boop" nhẹ nhàng, thân thiện */
  public playMismatchBoop(): void {
    gameAudioMaster.duck('wrong', 450);
    const audio = this.getReadyAudio();
    if (!audio) return;
    this.stopAll();
    const { ctx, out } = audio;
    const now = ctx.currentTime + 0.01;
    this.scheduleNote(ctx, out, 350, now, 0.19, 'sine', 0.13, 235);
  }

  /** Chiến thắng (đủ 2 cặp thẻ): giai điệu vui tươi ~2.5 giây */
  public playVictoryFanfare(): void {
    bgmEngine.pauseForVictory();
    const audio = this.getReadyAudio();
    if (!audio) return;
    this.stopAll();
    const { ctx, out } = audio;
    const base = ctx.currentTime + 0.02;

    const lead = [
      { freq: 523.25, offset: 0.0, dur: 0.15, vol: 0.15 },
      { freq: 659.25, offset: 0.14, dur: 0.15, vol: 0.15 },
      { freq: 783.99, offset: 0.28, dur: 0.17, vol: 0.16 },
      { freq: 1046.5, offset: 0.46, dur: 0.26, vol: 0.18 },
      { freq: 783.99, offset: 0.78, dur: 0.15, vol: 0.15 },
      { freq: 880.0, offset: 0.93, dur: 0.15, vol: 0.16 },
      { freq: 987.77, offset: 1.08, dur: 0.16, vol: 0.17 },
      { freq: 1046.5, offset: 1.26, dur: 0.3, vol: 0.18 },
      { freq: 1318.51, offset: 1.62, dur: 0.17, vol: 0.17 },
      { freq: 1174.66, offset: 1.82, dur: 0.17, vol: 0.16 },
      { freq: 1046.5, offset: 2.02, dur: 0.56, vol: 0.19 },
    ];

    for (const note of lead) {
      this.scheduleNote(ctx, out, note.freq, base + note.offset, note.dur, 'triangle', note.vol);
      this.scheduleNote(
        ctx,
        out,
        note.freq * 2,
        base + note.offset,
        Math.min(note.dur * 0.6, 0.25),
        'sine',
        note.vol * 0.2
      );
    }

    const chords = [
      { freqs: [261.63, 329.63, 392.0], offset: 0.0, dur: 0.4 },
      { freqs: [349.23, 440.0, 523.25], offset: 0.78, dur: 0.4 },
      { freqs: [261.63, 392.0, 523.25], offset: 2.02, dur: 0.56 },
    ];
    for (const chord of chords) {
      for (const f of chord.freqs) {
        this.scheduleNote(ctx, out, f, base + chord.offset, chord.dur, 'sine', 0.05);
      }
    }
  }
}

export const capTheAudio = new CapTheAudioEngine();
