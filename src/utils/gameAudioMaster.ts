/**
 * Bộ điều phối âm thanh trung tâm dùng chung cho toàn bộ website "TOBI – TỪ TRANG SÁCH ĐẾN SÂN CHƠI".
 * - Sở hữu 1 AudioContext dùng chung nối qua DynamicsCompressorNode -> destination để âm thanh trong, ấm, rõ trên TV/máy chiếu lớp học.
 * - Tách bạch 4 kênh âm lượng độc lập:
 *   1. Master Gain (âm lượng tổng hệ thống)
 *   2. Music Gain (nhạc nền, mặc định 14% — luôn nhỏ hơn hiệu ứng)
 *   3. SFX Gain (hiệu ứng xúc xắc, di chuyển, trả lời đúng/sai, ăn mừng — mặc định 90%)
 *   4. Voice Gain (giọng nói/video hướng dẫn TOBI — ưu tiên cao nhất)
 * - Hỗ trợ Audio Ducking mượt mà (200–450ms), giữ mức giảm sâu nhất khi nhiều hiệu ứng nối tiếp nhau,
 *   và tắt êm nhạc nền khi chiến thắng để không đè lên fanfare chúc mừng.
 */

const SFX_VOLUME_KEY = 'tobi_game_audio_volume_v1';
const BGM_VOLUME_KEY = 'tobi_game_bgm_volume_v1';
const BGM_ENABLED_KEY = 'tobi_game_bgm_enabled_v1';

const DEFAULT_MASTER_VOLUME = 1.0;
const DEFAULT_SFX_VOLUME = 0.9;
const DEFAULT_MUSIC_VOLUME = 0.14; // 14% (trong khoảng 12–15%)

export type DuckCategory =
  | 'button'
  | 'wrong'
  | 'move'
  | 'action'
  | 'dice'
  | 'dice_stop'
  | 'correct'
  | 'voice'
  | 'victory';

const DUCK_RATIOS: Record<DuckCategory, number> = {
  button: 0.72,
  wrong: 0.58,
  move: 0.44,
  action: 0.38,
  dice: 0.32,
  dice_stop: 0.28,
  correct: 0.24,
  voice: 0.04,
  victory: 0.0,
};

interface DuckWindow {
  id: number;
  ratio: number;
  expiresAt: number;
  timerId: number | null;
}

type AudioListener = () => void;

interface LegacyAttachedBus {
  ctx: AudioContext;
  gainNode: GainNode;
  isEngineEnabled: () => boolean;
}

class GameAudioMaster {
  private sharedCtx: AudioContext | null = null;
  private compressorNode: DynamicsCompressorNode | null = null;
  private masterGainNode: GainNode | null = null;
  private sfxBusNode: GainNode | null = null;
  private musicBusNode: GainNode | null = null;
  private duckGainNode: GainNode | null = null;
  private voiceBusNode: GainNode | null = null;

  private masterVolume = DEFAULT_MASTER_VOLUME;
  private sfxVolume: number;
  private sfxEnabled = true;
  private musicVolume: number;
  private musicEnabled: boolean;
  private voiceVolume = 1.0;

  private listeners = new Set<AudioListener>();
  private legacyBuses: LegacyAttachedBus[] = [];
  private activeDucks: DuckWindow[] = [];
  private persistentDucks = new Map<string, number>();
  private nextDuckId = 1;
  private victorySilence = false;
  private gamePaused = false;
  private currentDuckRatio = 1.0;
  private gestureListenersBound = false;

  constructor() {
    this.sfxVolume = this.loadNumber(SFX_VOLUME_KEY, DEFAULT_SFX_VOLUME);
    this.musicVolume = this.loadNumber(BGM_VOLUME_KEY, DEFAULT_MUSIC_VOLUME);
    this.musicEnabled = this.loadBoolean(BGM_ENABLED_KEY, true);
    this.bindPassiveGestureUnlock();
  }

  private loadNumber(key: string, fallback: number): number {
    if (typeof window === 'undefined') return fallback;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return fallback;
      const parsed = Number(raw);
      if (!Number.isFinite(parsed)) return fallback;
      return Math.max(0, Math.min(1, parsed));
    } catch {
      return fallback;
    }
  }

  private loadBoolean(key: string, fallback: boolean): boolean {
    if (typeof window === 'undefined') return fallback;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return fallback;
      return raw === 'true';
    } catch {
      return fallback;
    }
  }

  private persist(key: string, val: string): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(key, val);
    } catch {
      // Bỏ qua lỗi localStorage
    }
  }

  // ==========================================
  // Truy cập & cập nhật trạng thái các kênh
  // ==========================================

  /** Âm lượng hiệu ứng (tương thích với API cũ getVolume) */
  public getVolume(): number {
    return this.sfxVolume;
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public isSfxEnabled(): boolean {
    return this.sfxEnabled;
  }

  public isMuted(): boolean {
    return !this.sfxEnabled;
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public getMasterVolume(): number {
    return this.masterVolume;
  }

  public getVoiceVolume(): number {
    return this.voiceVolume;
  }

  public isVictorySilent(): boolean {
    return this.victorySilence;
  }

  public isGamePaused(): boolean {
    return this.gamePaused;
  }

  /**
   * Tạm dừng / tiếp tục đồng bộ toàn bộ AudioContext khi bật cửa sổ TẠM DỪNG TRÒ CHƠI.
   * Giữ nguyên tuyệt đối trạng thái bật/tắt âm thanh và âm lượng người dùng đã chọn.
   */
  public setGamePaused(paused: boolean): void {
    if (this.gamePaused === paused) return;
    this.gamePaused = paused;

    if (typeof window === 'undefined') return;

    if (paused) {
      if (this.sharedCtx && this.sharedCtx.state === 'running') {
        void this.sharedCtx.suspend().catch(() => {});
      }
      for (const bus of this.legacyBuses) {
        if (bus.ctx.state === 'running') {
          void bus.ctx.suspend().catch(() => {});
        }
      }
    } else {
      if (this.sharedCtx && this.sharedCtx.state === 'suspended') {
        void this.sharedCtx.resume().catch(() => {});
      }
      for (const bus of this.legacyBuses) {
        if (bus.ctx.state === 'suspended') {
          void bus.ctx.resume().catch(() => {});
        }
      }
      this.syncAllBuses();
    }
  }

  /** Hệ số gain chuẩn cho SFX theo mức âm lượng hiện tại */
  public getEffectiveGain(engineEnabled = true): number {
    if (!engineEnabled || !this.sfxEnabled || this.sfxVolume <= 0.001) return 0;
    return (0.28 + this.sfxVolume * 1.52) * this.masterVolume;
  }

  /**
   * Hệ số gain chuẩn cho nhạc nền (luôn giữ êm dịu hơn nhiều so với SFX).
   * Ở mặc định 14% (0.14), gain ~ 0.217 so với SFX ~ 1.65 (tức ~13% mức SFX).
   */
  public getEffectiveMusicGain(): number {
    if (!this.musicEnabled || this.musicVolume <= 0.001) return 0;
    const curved = Math.min(0.85, this.musicVolume * 1.55);
    return curved * this.masterVolume;
  }

  public setVolume(next: number): void {
    this.setSfxVolume(next);
  }

  public setSfxVolume(next: number): void {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(next) ? next : DEFAULT_SFX_VOLUME));
    this.sfxVolume = clamped;
    if (clamped > 0.001 && !this.sfxEnabled) {
      this.sfxEnabled = true;
    }
    this.persist(SFX_VOLUME_KEY, String(Math.round(this.sfxVolume * 100) / 100));
    this.syncAllBuses();
    this.emit();
  }

  public setSfxEnabled(next: boolean): void {
    this.sfxEnabled = next;
    this.syncAllBuses();
    this.emit();
  }

  public setMuted(next: boolean): void {
    this.setSfxEnabled(!next);
  }

  public setMusicVolume(next: number): void {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(next) ? next : DEFAULT_MUSIC_VOLUME));
    this.musicVolume = clamped;
    if (clamped > 0.001 && !this.musicEnabled) {
      this.musicEnabled = true;
      this.persist(BGM_ENABLED_KEY, 'true');
    }
    this.persist(BGM_VOLUME_KEY, String(Math.round(this.musicVolume * 100) / 100));
    this.syncMusicBus();
    this.emit();
  }

  public setMusicEnabled(next: boolean): void {
    this.musicEnabled = next;
    this.persist(BGM_ENABLED_KEY, next ? 'true' : 'false');
    this.syncMusicBus(true);
    this.emit();
  }

  public toggleMusicEnabled(): boolean {
    const next = !this.musicEnabled;
    if (next && this.musicVolume <= 0.005) {
      this.musicVolume = DEFAULT_MUSIC_VOLUME;
      this.persist(BGM_VOLUME_KEY, String(DEFAULT_MUSIC_VOLUME));
    }
    this.setMusicEnabled(next);
    return next;
  }

  public subscribe(listener: AudioListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    for (const listener of this.listeners) {
      try {
        listener();
      } catch {
        // Bỏ qua lỗi listener
      }
    }
  }

  // ==========================================
  // Khởi tạo AudioContext & Graph 4 kênh dùng chung
  // ==========================================

  private ensureGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.sharedCtx || this.sharedCtx.state === 'closed') {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;

        const ctx = new AudioCtx();
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-14, ctx.currentTime);
        compressor.knee.setValueAtTime(16, ctx.currentTime);
        compressor.ratio.setValueAtTime(6, ctx.currentTime);
        compressor.attack.setValueAtTime(0.003, ctx.currentTime);
        compressor.release.setValueAtTime(0.14, ctx.currentTime);
        compressor.connect(ctx.destination);

        const master = ctx.createGain();
        master.gain.setValueAtTime(this.masterVolume, ctx.currentTime);
        master.connect(compressor);

        const sfx = ctx.createGain();
        sfx.gain.setValueAtTime(this.getEffectiveGain(true), ctx.currentTime);
        sfx.connect(master);

        const duck = ctx.createGain();
        duck.gain.setValueAtTime(this.computeTargetDuckRatio(), ctx.currentTime);
        duck.connect(master);

        const music = ctx.createGain();
        music.gain.setValueAtTime(this.getEffectiveMusicGain(), ctx.currentTime);
        music.connect(duck);

        const voice = ctx.createGain();
        voice.gain.setValueAtTime(this.voiceVolume, ctx.currentTime);
        voice.connect(master);

        this.sharedCtx = ctx;
        this.compressorNode = compressor;
        this.masterGainNode = master;
        this.sfxBusNode = sfx;
        this.duckGainNode = duck;
        this.musicBusNode = music;
        this.voiceBusNode = voice;

        ctx.addEventListener('statechange', () => {
          this.emit();
        });
      }

      if (this.sharedCtx.state === 'suspended' && !this.gamePaused) {
        void this.sharedCtx
          .resume()
          .then(() => {
            this.emit();
          })
          .catch(() => {
            this.emit();
          });
      }
      return this.sharedCtx;
    } catch {
      return null;
    }
  }

  private bindPassiveGestureUnlock(): void {
    if (typeof window === 'undefined' || this.gestureListenersBound) return;
    this.gestureListenersBound = true;
    const handleGesture = () => {
      if (this.gamePaused) return;
      if (this.sharedCtx && this.sharedCtx.state === 'suspended') {
        this.unlockFromGesture();
      }
    };
    window.addEventListener('pointerdown', handleGesture, { passive: true, capture: true });
    window.addEventListener('touchstart', handleGesture, { passive: true, capture: true });
    window.addEventListener('keydown', handleGesture, { passive: true, capture: true });
  }

  public needsGestureUnlock(): boolean {
    if (typeof window === 'undefined' || this.gamePaused) return false;
    if (!this.sfxEnabled && !this.musicEnabled) return false;
    return Boolean(this.sharedCtx && this.sharedCtx.state === 'suspended');
  }

  public unlockFromGesture(): void {
    const ctx = this.ensureGraph();
    if (!ctx) return;
    if (!this.gamePaused && ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          this.syncAllBuses();
          this.emit();
        })
        .catch(() => {});
    }
    for (const bus of this.legacyBuses) {
      if (!this.gamePaused && bus.ctx.state === 'suspended') {
        void bus.ctx.resume().catch(() => {});
      }
    }
  }

  public getSharedContext(): AudioContext | null {
    return this.ensureGraph();
  }

  public getSfxBus(engineEnabled = true): { ctx: AudioContext; out: GainNode } | null {
    if (!engineEnabled) return null;
    const ctx = this.ensureGraph();
    if (!ctx || !this.sfxBusNode) return null;
    try {
      this.sfxBusNode.gain.setValueAtTime(this.getEffectiveGain(engineEnabled), ctx.currentTime);
    } catch {
      // Bỏ qua lỗi Web Audio
    }
    return { ctx, out: this.sfxBusNode };
  }

  public getMusicBus(): { ctx: AudioContext; out: GainNode } | null {
    const ctx = this.ensureGraph();
    if (!ctx || !this.musicBusNode) return null;
    return { ctx, out: this.musicBusNode };
  }

  public getVoiceBus(): { ctx: AudioContext; out: GainNode } | null {
    const ctx = this.ensureGraph();
    if (!ctx || !this.voiceBusNode) return null;
    return { ctx, out: this.voiceBusNode };
  }

  public unlock(): void {
    this.unlockFromGesture();
  }

  public syncAllBuses(): void {
    this.legacyBuses = this.legacyBuses.filter((bus) => bus.ctx.state !== 'closed');
    for (const bus of this.legacyBuses) {
      try {
        const target = this.getEffectiveGain(bus.isEngineEnabled());
        bus.gainNode.gain.setValueAtTime(target, bus.ctx.currentTime);
      } catch {
        // Bỏ qua lỗi Web Audio
      }
    }

    if (this.sharedCtx && this.sharedCtx.state !== 'closed') {
      try {
        const now = this.sharedCtx.currentTime;
        this.sfxBusNode?.gain.setValueAtTime(this.getEffectiveGain(true), now);
        this.masterGainNode?.gain.setValueAtTime(this.masterVolume, now);
        this.voiceBusNode?.gain.setValueAtTime(this.voiceVolume, now);
      } catch {
        // Bỏ qua lỗi Web Audio
      }
    }
    this.syncMusicBus();
  }

  private syncMusicBus(smooth = false): void {
    if (!this.sharedCtx || this.sharedCtx.state === 'closed' || !this.musicBusNode) return;
    try {
      const now = this.sharedCtx.currentTime;
      const target = this.getEffectiveMusicGain();
      const param = this.musicBusNode.gain;
      if (smooth) {
        const current = Number.isFinite(param.value) ? param.value : target;
        param.cancelScheduledValues(now);
        param.setValueAtTime(Math.max(0, current), now);
        param.linearRampToValueAtTime(target, now + 0.18);
      } else {
        param.cancelScheduledValues(now);
        param.setValueAtTime(target, now);
      }
    } catch {
      // Bỏ qua lỗi Web Audio
    }
  }

  /**
   * Giữ tương thích với toàn bộ các engine âm thanh trò chơi gọi attachMasterBus.
   * Nếu truyền cùng sharedCtx thì nối thẳng vào kênh SFX tập trung.
   */
  public attachMasterBus(ctx: AudioContext, isEngineEnabled: () => boolean): GainNode {
    if (this.sharedCtx && ctx === this.sharedCtx && this.sfxBusNode) {
      const sfxLocalGain = ctx.createGain();
      sfxLocalGain.gain.setValueAtTime(isEngineEnabled() ? 1 : 0, ctx.currentTime);
      sfxLocalGain.connect(this.sfxBusNode);
      return sfxLocalGain;
    }

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(this.getEffectiveGain(isEngineEnabled()), ctx.currentTime);

    try {
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-14, ctx.currentTime);
      compressor.knee.setValueAtTime(16, ctx.currentTime);
      compressor.ratio.setValueAtTime(6, ctx.currentTime);
      compressor.attack.setValueAtTime(0.003, ctx.currentTime);
      compressor.release.setValueAtTime(0.14, ctx.currentTime);

      masterGain.connect(compressor);
      compressor.connect(ctx.destination);
    } catch {
      masterGain.connect(ctx.destination);
    }

    this.legacyBuses.push({ ctx, gainNode: masterGain, isEngineEnabled });
    return masterGain;
  }

  // ==========================================
  // Audio Ducking mượt mà (200–450ms)
  // ==========================================

  public computeTargetDuckRatio(): number {
    if (this.victorySilence) return 0;
    const now = Date.now();
    this.activeDucks = this.activeDucks.filter((d) => d.expiresAt > now);
    let minRatio = 1.0;
    for (const d of this.activeDucks) {
      if (d.ratio < minRatio) minRatio = d.ratio;
    }
    for (const ratio of this.persistentDucks.values()) {
      if (ratio < minRatio) minRatio = ratio;
    }
    return Math.max(0, Math.min(1, minRatio));
  }

  public getCurrentDuckRatio(): number {
    return this.currentDuckRatio;
  }

  private applyDuckRamp(customRampSec?: number): void {
    const nextRatio = this.computeTargetDuckRatio();
    const prevRatio = this.currentDuckRatio;
    this.currentDuckRatio = nextRatio;

    if (!this.sharedCtx || this.sharedCtx.state === 'closed' || !this.duckGainNode) return;
    try {
      const now = this.sharedCtx.currentTime;
      const param = this.duckGainNode.gain;
      const current = Number.isFinite(param.value) ? Math.max(0, Math.min(1, param.value)) : prevRatio;
      const isLowering = nextRatio < current - 0.005;
      const rampSec = customRampSec ?? (isLowering ? 0.22 : 0.44);

      param.cancelScheduledValues(now);
      param.setValueAtTime(current, now);
      param.linearRampToValueAtTime(nextRatio, now + Math.max(0.05, rampSec));
    } catch {
      // Bỏ qua lỗi Web Audio
    }
  }

  /**
   * Tự động giảm âm lượng nhạc nền khi có hiệu ứng quan trọng hoặc giọng nói TOBI.
   * Giữ mức giảm sâu nhất nếu nhiều hiệu ứng phát nối tiếp nhau rồi mới hồi phục mượt mà.
   */
  public duck(category: DuckCategory, durationMs = 700): void {
    if (category === 'victory') {
      this.setVictorySilence(true);
      return;
    }
    const ratio = DUCK_RATIOS[category];
    const safeMs = Math.max(160, durationMs);
    const id = this.nextDuckId++;
    const expiresAt = Date.now() + safeMs;

    let timerId: number | null = null;
    if (typeof window !== 'undefined') {
      timerId = window.setTimeout(() => {
        this.activeDucks = this.activeDucks.filter((d) => d.id !== id);
        this.applyDuckRamp();
      }, safeMs + 15);
    }

    this.activeDucks.push({ id, ratio, expiresAt, timerId });
    this.applyDuckRamp();
  }

  /** Duck theo trạng thái kéo dài (ví dụ video TOBI đang phát) */
  public setPersistentDuck(sourceKey: string, active: boolean, ratio = 0.03): void {
    if (active) {
      this.persistentDucks.set(sourceKey, Math.max(0, Math.min(1, ratio)));
    } else {
      this.persistentDucks.delete(sourceKey);
    }
    this.applyDuckRamp();
  }

  /** Giảm êm nhạc nền về 0 khi công bố chiến thắng, hoặc mở lại cho ván mới */
  public setVictorySilence(active: boolean): void {
    this.victorySilence = active;
    this.applyDuckRamp(active ? 0.26 : 0.38);
  }

  /** Xóa toàn bộ cửa sổ duck tạm (khi rời bàn chơi hoặc chơi lại) */
  public resetDucks(): void {
    for (const d of this.activeDucks) {
      if (d.timerId !== null && typeof window !== 'undefined') {
        window.clearTimeout(d.timerId);
      }
    }
    this.activeDucks = [];
    this.victorySilence = false;
    this.applyDuckRamp(0.2);
  }
}

export const gameAudioMaster = new GameAudioMaster();
