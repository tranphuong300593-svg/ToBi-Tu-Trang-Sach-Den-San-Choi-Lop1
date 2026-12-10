/**
 * Bộ tổng hợp âm thanh Web Audio API cho trò chơi số 11 – HÁI NẤM (Toán 1 – Tập hai).
 * Không dùng tệp ngoài hay API trả phí, chống chồng âm và bảo vệ try/catch tuyệt đối:
 * - Nhấn nút: tiếng "pop" nhẹ nhàng
 * - Gieo xúc xắc: tiếng lộc cộc vui tai (~0.92s)
 * - Xúc xắc dừng: tiếng "Ting!" trong trẻo
 * - Hái đúng nấm: giai điệu "Ting ting ting!" đi lên 4 nốt
 * - Nấm bật khỏi mặt đất & bay về giỏ: tiếng "pop!" vui nhộn + âm lấp lánh
 * - Chọn sai: tiếng "boop" nhẹ nhàng, thân thiện
 * - Chuyển lượt: âm thanh ngắn dễ thương
 * - Hòa 3–3: âm thanh chúc mừng ấm áp nhẹ nhàng
 * - Chiến thắng (4 nấm): giai điệu vui nhộn ~2.5 giây
 */

import { bgmEngine } from '../../utils/bgmEngine';
import { gameAudioMaster } from '../../utils/gameAudioMaster';

class HaiNamAudioEngine {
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
        // Bỏ qua nếu node đã kết thúc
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
    try {
      const safeStart = Math.max(ctx.currentTime, startTime);
      const safeDuration = Math.max(0.02, duration);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freq), safeStart);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(40, endFreq),
          safeStart + safeDuration
        );
      }

      gain.gain.setValueAtTime(0.0008, safeStart);
      gain.gain.linearRampToValueAtTime(
        Math.max(0.002, peakGain),
        safeStart + Math.min(0.015, safeDuration * 0.25)
      );
      gain.gain.exponentialRampToValueAtTime(0.0008, safeStart + safeDuration);

      osc.connect(gain);
      gain.connect(out);

      this.registerSource(osc);
      osc.start(safeStart);
      osc.stop(safeStart + safeDuration + 0.02);
    } catch {
      // Không bao giờ để lỗi âm thanh làm gián đoạn trò chơi
    }
  }

  private scheduleWoodenKnock(
    ctx: AudioContext,
    out: GainNode,
    startTime: number,
    pitchHz: number,
    volume: number
  ): void {
    try {
      const safeStart = Math.max(ctx.currentTime, startTime);
      this.scheduleNote(ctx, out, pitchHz, safeStart, 0.042, 'triangle', volume, pitchHz * 0.62);

      const frameCount = Math.max(1, Math.floor(ctx.sampleRate * 0.026));
      const buffer = ctx.createBuffer(1, frameCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < frameCount; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (frameCount * 0.35));
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(pitchHz * 2.1, safeStart);
      filter.Q.setValueAtTime(2.6, safeStart);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(Math.max(0.002, volume * 0.65), safeStart);
      nGain.gain.exponentialRampToValueAtTime(0.001, safeStart + 0.026);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(out);

      this.registerSource(noise);
      noise.start(safeStart);
      noise.stop(safeStart + 0.03);
    } catch {
      // Không bao giờ để lỗi âm thanh làm gián đoạn trò chơi
    }
  }

  /** Nhấn nút: tiếng "pop" nhẹ nhàng */
  public playButtonPop(): void {
    gameAudioMaster.duck('button', 160);
    const audio = this.getReadyAudio();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime + 0.004;
    this.scheduleNote(ctx, out, 520, now, 0.065, 'sine', 0.11, 760);
  }

  /** Gieo xúc xắc: tiếng "lộc cộc" vui tai (~0.92s) */
  public playDiceRollSequence(): void {
    gameAudioMaster.duck('dice', 950);
    const audio = this.getReadyAudio();
    if (!audio) return;
    this.stopAll();

    const { ctx, out } = audio;
    const base = ctx.currentTime + 0.01;
    const knocks = [
      { offset: 0.0, pitch: 540, vol: 0.13 },
      { offset: 0.075, pitch: 720, vol: 0.14 },
      { offset: 0.145, pitch: 490, vol: 0.13 },
      { offset: 0.22, pitch: 790, vol: 0.15 },
      { offset: 0.305, pitch: 580, vol: 0.14 },
      { offset: 0.4, pitch: 840, vol: 0.14 },
      { offset: 0.51, pitch: 520, vol: 0.13 },
      { offset: 0.635, pitch: 700, vol: 0.12 },
      { offset: 0.775, pitch: 610, vol: 0.1 },
    ];
    for (const k of knocks) {
      this.scheduleWoodenKnock(ctx, out, base + k.offset, k.pitch, k.vol);
    }
  }

  /**
   * Gieo xúc xắc chậm rãi & giảm tốc dần (~3.25s) dành cho TOBI & Đội Thỏ Trắng ở Mức nâng cao:
   * Tiếng lộc cộc rõ từng nhịp, giãn thưa dần khi xúc xắc chuẩn bị dừng.
   */
  public playSlowDiceRollSequence(): void {
    gameAudioMaster.duck('dice', 3300);
    const audio = this.getReadyAudio();
    if (!audio) return;
    this.stopAll();

    const { ctx, out } = audio;
    const base = ctx.currentTime + 0.015;
    const knocks = [
      { offset: 0.0, pitch: 540, vol: 0.13 },
      { offset: 0.22, pitch: 720, vol: 0.14 },
      { offset: 0.45, pitch: 500, vol: 0.13 },
      { offset: 0.69, pitch: 780, vol: 0.14 },
      { offset: 0.95, pitch: 560, vol: 0.14 },
      { offset: 1.23, pitch: 820, vol: 0.14 },
      { offset: 1.53, pitch: 520, vol: 0.13 },
      { offset: 1.86, pitch: 740, vol: 0.13 },
      { offset: 2.22, pitch: 590, vol: 0.12 },
      { offset: 2.6, pitch: 690, vol: 0.11 },
      { offset: 2.96, pitch: 610, vol: 0.095 },
    ];
    for (const k of knocks) {
      this.scheduleWoodenKnock(ctx, out, base + k.offset, k.pitch, k.vol);
    }
  }

  /**
   * Gieo xúc xắc chậm rãi cho MỨC CƠ BẢN: 3 giây lăn + 1 giây giảm tốc từ từ (tổng 4 giây, dừng tại 4.0s + "Ting!").
   * Tiếng lộc cộc đồng bộ hoàn toàn với chuyển động thực tế và giãn thưa dần ở giây cuối.
   */
  public playBasicSlowDiceRollSequence(): void {
    gameAudioMaster.duck('dice', 3950);
    const audio = this.getReadyAudio();
    if (!audio) return;
    this.stopAll();

    const { ctx, out } = audio;
    const base = ctx.currentTime + 0.015;
    const knocks = [
      { offset: 0.0, pitch: 540, vol: 0.13 },
      { offset: 0.25, pitch: 720, vol: 0.14 },
      { offset: 0.52, pitch: 500, vol: 0.13 },
      { offset: 0.8, pitch: 780, vol: 0.14 },
      { offset: 1.1, pitch: 560, vol: 0.14 },
      { offset: 1.42, pitch: 820, vol: 0.14 },
      { offset: 1.76, pitch: 520, vol: 0.13 },
      { offset: 2.12, pitch: 740, vol: 0.13 },
      { offset: 2.5, pitch: 590, vol: 0.125 },
      { offset: 2.9, pitch: 700, vol: 0.115 },
      { offset: 3.3, pitch: 630, vol: 0.1 },
      { offset: 3.68, pitch: 560, vol: 0.085 },
    ];
    for (const k of knocks) {
      this.scheduleWoodenKnock(ctx, out, base + k.offset, k.pitch, k.vol);
    }
  }

  /** Xúc xắc dừng: tiếng "Ting!" trong trẻo */
  public playDiceStopTing(): void {
    gameAudioMaster.duck('dice_stop', 650);
    const audio = this.getReadyAudio();
    if (!audio) return;
    this.stopAll();
    const { ctx, out } = audio;
    const now = ctx.currentTime + 0.005;
    this.scheduleNote(ctx, out, 1046.5, now, 0.24, 'sine', 0.16);
    this.scheduleNote(ctx, out, 2093.0, now, 0.14, 'sine', 0.055);
  }

  /** Hái đúng nấm: giai điệu chúc mừng "Ting ting ting!" 4 nốt đi lên */
  public playCorrectMelody(): void {
    gameAudioMaster.duck('correct', 950);
    const audio = this.getReadyAudio();
    if (!audio) return;
    this.stopAll();
    const { ctx, out } = audio;
    const base = ctx.currentTime + 0.008;
    const notes = [
      { freq: 523.25, offset: 0.0, dur: 0.12, vol: 0.14 },
      { freq: 659.25, offset: 0.085, dur: 0.12, vol: 0.15 },
      { freq: 783.99, offset: 0.17, dur: 0.14, vol: 0.16 },
      { freq: 1046.5, offset: 0.26, dur: 0.32, vol: 0.17 },
    ];
    for (const n of notes) {
      this.scheduleNote(ctx, out, n.freq, base + n.offset, n.dur, 'triangle', n.vol);
      this.scheduleNote(ctx, out, n.freq * 2, base + n.offset, n.dur * 0.5, 'sine', n.vol * 0.24);
    }
  }

  /** Nấm bật khỏi mặt đất ("pop!") và bay về giỏ (âm thanh lấp lánh) */
  public playMushroomPopAndFly(): void {
    gameAudioMaster.duck('action', 600);
    const audio = this.getReadyAudio();
    if (!audio) return;
    const { ctx, out } = audio;
    const base = ctx.currentTime + 0.005;
    // Tiếng "pop" vui nhộn khi nấm bật khỏi mặt đất
    this.scheduleNote(ctx, out, 340, base, 0.075, 'sine', 0.14, 780);
    // Âm thanh lấp lánh khi bay về giỏ
    const freqs = [880, 1046.5, 1318.51, 1567.98, 2093.0];
    freqs.forEach((f, idx) => {
      this.scheduleNote(ctx, out, f, base + 0.055 + idx * 0.05, 0.14, 'sine', 0.085);
    });
  }

  /** Chọn sai: tiếng "boop" nhẹ nhàng, không gây căng thẳng */
  public playWrongBoop(): void {
    gameAudioMaster.duck('wrong', 450);
    const audio = this.getReadyAudio();
    if (!audio) return;
    this.stopAll();
    const { ctx, out } = audio;
    const now = ctx.currentTime + 0.008;
    this.scheduleNote(ctx, out, 350, now, 0.19, 'sine', 0.13, 235);
  }

  /** Chuyển lượt: âm thanh ngắn dễ thương */
  public playTurnSwitch(): void {
    gameAudioMaster.duck('move', 350);
    const audio = this.getReadyAudio();
    if (!audio) return;
    this.stopAll();
    const { ctx, out } = audio;
    const now = ctx.currentTime + 0.006;
    this.scheduleNote(ctx, out, 587.33, now, 0.1, 'sine', 0.1);
    this.scheduleNote(ctx, out, 783.99, now + 0.085, 0.14, 'triangle', 0.11);
  }

  /** Hòa 3 – 3: âm thanh chúc mừng nhẹ nhàng, ấm áp */
  public playDrawChime(): void {
    bgmEngine.pauseForVictory();
    const audio = this.getReadyAudio();
    if (!audio) return;
    this.stopAll();
    const { ctx, out } = audio;
    const base = ctx.currentTime + 0.015;
    const notes = [
      { freq: 523.25, offset: 0.0, dur: 0.18, vol: 0.14 },
      { freq: 659.25, offset: 0.16, dur: 0.18, vol: 0.14 },
      { freq: 783.99, offset: 0.32, dur: 0.22, vol: 0.15 },
      { freq: 659.25, offset: 0.56, dur: 0.18, vol: 0.13 },
      { freq: 783.99, offset: 0.76, dur: 0.42, vol: 0.15 },
    ];
    for (const n of notes) {
      this.scheduleNote(ctx, out, n.freq, base + n.offset, n.dur, 'triangle', n.vol);
    }
  }

  /** Chiến thắng (đủ 4 cây nấm): giai điệu vui nhộn ~2.5 giây */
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

export const haiNamAudio = new HaiNamAudioEngine();
