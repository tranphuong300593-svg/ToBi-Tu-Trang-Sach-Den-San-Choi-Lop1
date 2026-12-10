/**
 * Bộ tổng hợp âm thanh Web Audio API riêng cho trò chơi 01 – NHẶT TRỨNG.
 * - Tạo âm thanh trực tiếp bằng mã nguồn (không tệp ngoài, không API trả phí).
 * - Âm lượng dịu nhẹ phù hợp lớp học, chống chồng âm, hỗ trợ tắt tiếng & dừng ngay lập tức.
 */

import { bgmEngine } from '../../utils/bgmEngine';
import { gameAudioMaster } from '../../utils/gameAudioMaster';

class NhatTrungAudioEngine {
  private activeSources = new Set<AudioScheduledSourceNode>();
  private enabled = true;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (!next) {
      this.stopAll();
    }
  }

  /**
   * Khởi tạo hoặc kích hoạt AudioContext ngay từ thao tác nhấn nút của người chơi
   * để tránh trình duyệt chặn âm thanh tự động.
   */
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

  /** Dừng ngay lập tức toàn bộ âm thanh đang phát hoặc đã lên lịch (khi chơi lại / tắt tiếng / thoát) */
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

  /** Tạo 1 tiếng "lộc / cộc" mô phỏng viên xúc xắc lăn nảy trên mặt gỗ */
  private scheduleWoodenKnock(
    ctx: AudioContext,
    out: GainNode,
    startTime: number,
    pitchHz: number,
    volume: number
  ): void {
    // 1. Thân tiếng gõ gỗ ngắn gọn (triangle + pitch drop nhanh)
    this.scheduleNote(ctx, out, pitchHz, startTime, 0.042, 'triangle', volume, pitchHz * 0.62);

    // 2. Xung nhiễu lọc băng thông ngắn tạo cảm giác va chạm giòn vui tai
    const frameCount = Math.max(1, Math.floor(ctx.sampleRate * 0.028));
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
    nGain.gain.setValueAtTime(volume * 0.7, startTime);
    nGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.028);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(out);

    this.registerSource(noise);
    noise.start(startTime);
    noise.stop(startTime + 0.032);
  }

  /**
   * 1. Âm thanh lắc xúc xắc "lộc cộc" chậm rãi, giảm tốc dần trong 4 giây trước khi dừng hẳn.
   */
  public playDiceRollSequence(): void {
    gameAudioMaster.duck('dice', 4050);
    const audio = this.getReadyAudio();
    if (!audio) return;
    this.stopAll();

    const { ctx, out } = audio;
    const base = ctx.currentTime + 0.02;

    const knocks: Array<{ offset: number; pitch: number; vol: number }> = [
      { offset: 0.0, pitch: 540, vol: 0.13 },
      { offset: 0.25, pitch: 700, vol: 0.14 },
      { offset: 0.52, pitch: 510, vol: 0.13 },
      { offset: 0.8, pitch: 760, vol: 0.14 },
      { offset: 1.1, pitch: 580, vol: 0.14 },
      { offset: 1.42, pitch: 810, vol: 0.13 },
      { offset: 1.76, pitch: 530, vol: 0.13 },
      { offset: 2.12, pitch: 720, vol: 0.12 },
      { offset: 2.5, pitch: 610, vol: 0.12 },
      { offset: 2.9, pitch: 670, vol: 0.11 },
      { offset: 3.36, pitch: 560, vol: 0.1 },
      { offset: 3.7, pitch: 520, vol: 0.085 },
    ];

    for (const k of knocks) {
      this.scheduleWoodenKnock(ctx, out, base + k.offset, k.pitch, k.vol);
    }
  }

  /**
   * Tiếng "ting" ngắn, trong trẻo ngay khoảnh khắc xúc xắc dừng lại.
   */
  public playDiceStopTing(): void {
    gameAudioMaster.duck('dice_stop', 600);
    const audio = this.getReadyAudio();
    if (!audio) return;

    const { ctx, out } = audio;
    const now = ctx.currentTime + 0.005;
    // Chuông trong trẻo C6 + hòa âm nhẹ C7
    this.scheduleNote(ctx, out, 1046.5, now, 0.24, 'sine', 0.16);
    this.scheduleNote(ctx, out, 2093.0, now, 0.14, 'sine', 0.055);
  }

  /**
   * 2. Âm thanh chọn đúng quả trứng: "Ting ting ting!" (4 nốt đi lên trong trẻo, ~0.75s).
   */
  public playEggCorrectTing(): void {
    gameAudioMaster.duck('correct', 900);
    const audio = this.getReadyAudio();
    if (!audio) return;
    this.stopAll();

    const { ctx, out } = audio;
    const base = ctx.currentTime + 0.01;
    // Giai điệu thưởng điểm C5 -> E5 -> G5 -> C6
    const melody: Array<{ freq: number; offset: number; dur: number; vol: number }> = [
      { freq: 523.25, offset: 0.0, dur: 0.14, vol: 0.15 },
      { freq: 659.25, offset: 0.1, dur: 0.14, vol: 0.16 },
      { freq: 783.99, offset: 0.2, dur: 0.16, vol: 0.17 },
      { freq: 1046.5, offset: 0.31, dur: 0.42, vol: 0.19 },
    ];

    for (const note of melody) {
      this.scheduleNote(ctx, out, note.freq, base + note.offset, note.dur, 'triangle', note.vol);
      this.scheduleNote(ctx, out, note.freq * 2, base + note.offset, note.dur * 0.6, 'sine', note.vol * 0.28);
    }
  }

  /**
   * 3. Âm thanh chọn sai: tiếng "boop" nhẹ nhàng, dễ thương, không gây áp lực.
   */
  public playEggWrongBoop(): void {
    gameAudioMaster.duck('wrong', 450);
    const audio = this.getReadyAudio();
    if (!audio) return;
    this.stopAll();

    const { ctx, out } = audio;
    const now = ctx.currentTime + 0.01;
    this.scheduleNote(ctx, out, 370, now, 0.19, 'sine', 0.14, 245);
  }

  /**
   * 4. Âm thanh chuyển lượt khi không còn trứng phù hợp (êm dịu).
   */
  public playNoMatchTurnSwitch(): void {
    gameAudioMaster.duck('move', 450);
    const audio = this.getReadyAudio();
    if (!audio) return;
    this.stopAll();

    const { ctx, out } = audio;
    const now = ctx.currentTime + 0.01;
    this.scheduleNote(ctx, out, 440, now, 0.14, 'sine', 0.1);
    this.scheduleNote(ctx, out, 392, now + 0.14, 0.18, 'sine', 0.09);
  }

  /**
   * 5. Giai điệu chiến thắng vui tươi kéo dài ~2.5 giây khi đạt đủ 6/6 quả trứng.
   */
  public playVictoryFanfare(): void {
    bgmEngine.pauseForVictory();
    const audio = this.getReadyAudio();
    if (!audio) return;
    this.stopAll();

    const { ctx, out } = audio;
    const base = ctx.currentTime + 0.02;

    const lead: Array<{ freq: number; offset: number; dur: number; vol: number }> = [
      { freq: 523.25, offset: 0.0, dur: 0.16, vol: 0.16 }, // C5
      { freq: 659.25, offset: 0.15, dur: 0.16, vol: 0.16 }, // E5
      { freq: 783.99, offset: 0.3, dur: 0.18, vol: 0.17 }, // G5
      { freq: 1046.5, offset: 0.48, dur: 0.28, vol: 0.19 }, // C6
      { freq: 783.99, offset: 0.8, dur: 0.15, vol: 0.15 }, // G5
      { freq: 880.0, offset: 0.95, dur: 0.15, vol: 0.16 }, // A5
      { freq: 987.77, offset: 1.1, dur: 0.16, vol: 0.17 }, // B5
      { freq: 1046.5, offset: 1.28, dur: 0.32, vol: 0.19 }, // C6
      { freq: 1318.51, offset: 1.64, dur: 0.18, vol: 0.18 }, // E6
      { freq: 1174.66, offset: 1.84, dur: 0.18, vol: 0.17 }, // D6
      { freq: 1046.5, offset: 2.04, dur: 0.62, vol: 0.2 }, // C6 kết trọn vẹn ~2.65s
    ];

    for (const note of lead) {
      this.scheduleNote(ctx, out, note.freq, base + note.offset, note.dur, 'triangle', note.vol);
      this.scheduleNote(
        ctx,
        out,
        note.freq * 2,
        base + note.offset,
        Math.min(note.dur * 0.65, 0.28),
        'sine',
        note.vol * 0.22
      );
    }

    // Hợp âm đệm vui nhộn nhẹ nhàng
    const chords: Array<{ freqs: number[]; offset: number; dur: number }> = [
      { freqs: [261.63, 329.63, 392.0], offset: 0.0, dur: 0.42 },
      { freqs: [349.23, 440.0, 523.25], offset: 0.8, dur: 0.42 },
      { freqs: [261.63, 392.0, 523.25], offset: 2.04, dur: 0.62 },
    ];

    for (const chord of chords) {
      for (const f of chord.freqs) {
        this.scheduleNote(ctx, out, f, base + chord.offset, chord.dur, 'sine', 0.055);
      }
    }
  }
}

export const nhatTrungAudio = new NhatTrungAudioEngine();
