/**
 * Bộ tổng hợp âm thanh Web Audio API cho trò chơi 02 – CẦU THANG – CẦU TRƯỢT (Tập một).
 * Kế thừa kiến trúc âm thanh dịu nhẹ, chống chồng âm của trò Nhặt trứng và bổ sung:
 * - Nhấn nút: "pop" nhẹ nhàng
 * - Gieo xúc xắc: "lộc cộc" vui tai + tiếng "ting" trong trẻo khi dừng
 * - Quân cờ di chuyển từng ô: "bíp, bíp, bíp" nhẹ nhàng
 * - Chọn đúng số lớn hơn: giai điệu 4 nốt đi lên chúc mừng
 * - Chọn sai: tiếng "boop" êm dịu
 * - Leo cầu thang: giai điệu vui tươi đi lên theo từng bậc
 * - Trượt cầu trượt: tiếng "vùuu" trượt xuống sinh động
 * - Về đích: giai điệu chiến thắng rộn ràng
 */

import { bgmEngine } from '../../utils/bgmEngine';
import { gameAudioMaster } from '../../utils/gameAudioMaster';

class CauThangAudioEngine {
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

  private scheduleWoodenKnock(
    ctx: AudioContext,
    out: GainNode,
    startTime: number,
    pitchHz: number,
    volume: number
  ): void {
    this.scheduleNote(ctx, out, pitchHz, startTime, 0.042, 'triangle', volume, pitchHz * 0.62);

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
    filter.frequency.setValueAtTime(pitchHz * 2.1, startTime);
    filter.Q.setValueAtTime(2.6, startTime);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(volume * 0.65, startTime);
    nGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.026);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(out);

    this.registerSource(noise);
    noise.start(startTime);
    noise.stop(startTime + 0.03);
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

  /** Gieo xúc xắc: tiếng "lộc cộc" chậm rãi giảm tốc dần trong 4 giây */
  public playDiceRollSequence(): void {
    gameAudioMaster.duck('dice', 4050);
    const audio = this.getReadyAudio();
    if (!audio) return;
    this.stopAll();

    const { ctx, out } = audio;
    const base = ctx.currentTime + 0.02;
    const knocks = [
      { offset: 0.0, pitch: 540, vol: 0.13 },
      { offset: 0.25, pitch: 720, vol: 0.14 },
      { offset: 0.52, pitch: 490, vol: 0.13 },
      { offset: 0.8, pitch: 790, vol: 0.14 },
      { offset: 1.1, pitch: 580, vol: 0.14 },
      { offset: 1.42, pitch: 820, vol: 0.13 },
      { offset: 1.76, pitch: 520, vol: 0.13 },
      { offset: 2.12, pitch: 700, vol: 0.12 },
      { offset: 2.5, pitch: 610, vol: 0.12 },
      { offset: 2.9, pitch: 660, vol: 0.11 },
      { offset: 3.36, pitch: 560, vol: 0.1 },
      { offset: 3.7, pitch: 520, vol: 0.085 },
    ];
    for (const k of knocks) {
      this.scheduleWoodenKnock(ctx, out, base + k.offset, k.pitch, k.vol);
    }
  }

  /** Xúc xắc dừng: tiếng "ting" trong trẻo */
  public playDiceStopTing(): void {
    gameAudioMaster.duck('dice_stop', 600);
    const audio = this.getReadyAudio();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime + 0.005;
    this.scheduleNote(ctx, out, 1046.5, now, 0.22, 'sine', 0.15);
    this.scheduleNote(ctx, out, 2093.0, now, 0.13, 'sine', 0.05);
  }

  /** Quân cờ nhảy từng ô: tiếng "bíp" nhẹ nhàng tăng nhẹ theo nhịp bước */
  public playStepHop(stepIndex: number): void {
    gameAudioMaster.duck('move', 420);
    const audio = this.getReadyAudio();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime + 0.005;
    const scale = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0];
    const freq = scale[stepIndex % scale.length];
    this.scheduleNote(ctx, out, freq, now, 0.1, 'triangle', 0.13, freq * 1.08);
  }

  /** Chọn đúng số lớn hơn: giai điệu "Ting ting ting!" 4 nốt đi lên */
  public playCorrectAnswer(): void {
    gameAudioMaster.duck('correct', 950);
    const audio = this.getReadyAudio();
    if (!audio) return;
    this.stopAll();
    const { ctx, out } = audio;
    const base = ctx.currentTime + 0.01;
    const melody = [
      { freq: 523.25, offset: 0.0, dur: 0.13, vol: 0.14 },
      { freq: 659.25, offset: 0.095, dur: 0.13, vol: 0.15 },
      { freq: 783.99, offset: 0.19, dur: 0.15, vol: 0.16 },
      { freq: 1046.5, offset: 0.29, dur: 0.36, vol: 0.18 },
    ];
    for (const note of melody) {
      this.scheduleNote(ctx, out, note.freq, base + note.offset, note.dur, 'triangle', note.vol);
      this.scheduleNote(ctx, out, note.freq * 2, base + note.offset, note.dur * 0.55, 'sine', note.vol * 0.26);
    }
  }

  /** Chọn sai: tiếng "boop" nhẹ nhàng, thân thiện */
  public playWrongBoop(): void {
    gameAudioMaster.duck('wrong', 450);
    const audio = this.getReadyAudio();
    if (!audio) return;
    this.stopAll();
    const { ctx, out } = audio;
    const now = ctx.currentTime + 0.01;
    this.scheduleNote(ctx, out, 360, now, 0.19, 'sine', 0.13, 240);
  }

  /** Leo cầu thang: chuỗi nốt đi lên vui tươi khớp từng bậc thang (~1.05s) */
  public playClimbLadder(): void {
    gameAudioMaster.duck('action', 1200);
    const audio = this.getReadyAudio();
    if (!audio) return;
    this.stopAll();
    const { ctx, out } = audio;
    const base = ctx.currentTime + 0.02;
    const rungNotes = [440, 493.88, 554.37, 659.25, 739.99, 880, 987.77, 1174.66];
    rungNotes.forEach((freq, idx) => {
      const t = base + idx * 0.115;
      const dur = idx === rungNotes.length - 1 ? 0.32 : 0.13;
      this.scheduleNote(ctx, out, freq, t, dur, 'triangle', 0.15);
      this.scheduleNote(ctx, out, freq * 2, t, dur * 0.5, 'sine', 0.04);
    });
  }

  /** Trượt cầu trượt: tiếng "Vùuu!" trượt xuống sinh động (~0.95s) */
  public playSlideDown(): void {
    gameAudioMaster.duck('action', 1100);
    const audio = this.getReadyAudio();
    if (!audio) return;
    this.stopAll();
    const { ctx, out } = audio;
    const base = ctx.currentTime + 0.02;

    // 1. Tiếng trượt pitch-glide mềm mượt từ cao xuống thấp
    this.scheduleNote(ctx, out, 940, base, 0.78, 'sine', 0.16, 230);
    this.scheduleNote(ctx, out, 1410, base + 0.03, 0.58, 'triangle', 0.06, 360);

    // 2. Tiếng gió "vù" nhẹ nhàng lọc băng thông
    const durSec = 0.72;
    const frameCount = Math.max(1, Math.floor(ctx.sampleRate * durSec));
    const buffer = ctx.createBuffer(1, frameCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i++) {
      const env = Math.sin((Math.PI * i) / frameCount);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, base);
    filter.frequency.exponentialRampToValueAtTime(380, base + durSec);
    filter.Q.setValueAtTime(1.8, base);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.055, base);
    nGain.gain.exponentialRampToValueAtTime(0.001, base + durSec);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(out);

    this.registerSource(noise);
    noise.start(base);
    noise.stop(base + durSec + 0.02);

    // 3. Tiếng tiếp đất "bụp" dễ thương ở cuối cầu trượt
    this.scheduleNote(ctx, out, 310, base + 0.78, 0.12, 'triangle', 0.12, 220);
  }

  /** Về đích: giai điệu chiến thắng rộn ràng (~2.5s) */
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
      { freq: 1046.5, offset: 2.02, dur: 0.58, vol: 0.19 },
    ];

    for (const note of lead) {
      this.scheduleNote(ctx, out, note.freq, base + note.offset, note.dur, 'triangle', note.vol);
      this.scheduleNote(
        ctx,
        out,
        note.freq * 2,
        base + note.offset,
        Math.min(note.dur * 0.6, 0.26),
        'sine',
        note.vol * 0.2
      );
    }

    const chords = [
      { freqs: [261.63, 329.63, 392.0], offset: 0.0, dur: 0.4 },
      { freqs: [349.23, 440.0, 523.25], offset: 0.78, dur: 0.4 },
      { freqs: [261.63, 392.0, 523.25], offset: 2.02, dur: 0.58 },
    ];
    for (const chord of chords) {
      for (const f of chord.freqs) {
        this.scheduleNote(ctx, out, f, base + chord.offset, chord.dur, 'sine', 0.05);
      }
    }
  }
}

export const cauThangAudio = new CauThangAudioEngine();
