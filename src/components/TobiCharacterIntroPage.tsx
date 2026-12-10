import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AudioLines,
  Award,
  ChevronLeft,
  Compass,
  Gamepad2,
  HeartHandshake,
  Lightbulb,
  PlayCircle,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SITE_INFO } from '../data/games';
import { gameAudioMaster } from '../utils/gameAudioMaster';
import { soundEngine } from '../utils/soundEngine';

interface TobiCharacterIntroPageProps {
  soundEnabled: boolean;
  onBackHome: () => void;
}

const TOBI_OFFICIAL_IMAGE_SRC = '/assets/aistudio/image_bc096a68.png';
const TOBI_GREETING_AUDIO_SRC = '/assets/aistudio/NGHE_TOBI_CH_O_538d3f99.mp3';

const TOBI_GREETING_SPEECH =
  'Xin chào! Mình là TOBI. Rất vui được đồng hành cùng các bạn. Cùng chơi, cùng học và khám phá thật nhiều điều thú vị nhé!';

const TOBI_ROLES = [
  {
    title: 'Người bạn đồng hành',
    description: 'Cùng học sinh khám phá 12 trò chơi Toán học.',
    icon: Gamepad2,
    ringClass: 'from-sky-400 to-blue-600',
    surfaceClass: 'from-[#EFF8FF] to-white border-sky-200',
    iconBgClass: 'bg-sky-600 text-white',
    titleClass: 'text-sky-950',
  },
  {
    title: 'Người hướng dẫn',
    description: 'Giới thiệu luật chơi, hướng dẫn cách chơi.',
    icon: PlayCircle,
    ringClass: 'from-teal-400 to-emerald-600',
    surfaceClass: 'from-[#ECFDF5] to-white border-teal-200',
    iconBgClass: 'bg-teal-600 text-white',
    titleClass: 'text-teal-950',
  },
  {
    title: 'Người thử thách',
    description: 'Đưa ra những câu hỏi và nhiệm vụ học tập.',
    icon: Lightbulb,
    ringClass: 'from-amber-400 to-orange-500',
    surfaceClass: 'from-[#FFFBEB] to-white border-amber-200',
    iconBgClass: 'bg-amber-400 text-slate-950',
    titleClass: 'text-amber-950',
  },
  {
    title: 'Người cổ vũ',
    description: 'Động viên, khích lệ khi học sinh trả lời.',
    icon: HeartHandshake,
    ringClass: 'from-rose-400 to-pink-500',
    surfaceClass: 'from-[#FFF1F2] to-white border-rose-200',
    iconBgClass: 'bg-rose-500 text-white',
    titleClass: 'text-rose-950',
  },
  {
    title: 'Người ghi nhận',
    description: 'Đồng hành cùng các em trên hành trình tích lũy thành tích.',
    icon: Award,
    ringClass: 'from-indigo-400 to-sky-600',
    surfaceClass: 'from-[#EEF2FF] to-white border-indigo-200',
    iconBgClass: 'bg-indigo-600 text-white',
    titleClass: 'text-indigo-950',
  },
] as const;

export function TobiCharacterIntroPage({
  soundEnabled,
  onBackHome,
}: TobiCharacterIntroPageProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playTokenRef = useRef(0);
  const isMountedRef = useRef(true);

  const stopGreeting = useCallback(() => {
    playTokenRef.current += 1;
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      try {
        if (audio.currentTime > 0) {
          audio.currentTime = 0;
        }
      } catch {
        // Bỏ qua nếu luồng media chưa sẵn sàng tua về đầu
      }
    }
    if (isMountedRef.current) {
      setIsSpeaking(false);
    }
  }, []);

  const releaseGreetingAudio = useCallback(() => {
    playTokenRef.current += 1;
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.onended = null;
      audio.onerror = null;
      audio.onpause = null;
      audio.removeAttribute('src');
      try {
        audio.load();
      } catch {
        // Bỏ qua lỗi giải phóng trình phát audio
      }
      audioRef.current = null;
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      releaseGreetingAudio();
    };
  }, [releaseGreetingAudio]);

  useEffect(() => {
    if (!soundEnabled && isSpeaking) {
      stopGreeting();
    }
  }, [soundEnabled, isSpeaking, stopGreeting]);

  const getOrCreateGreetingAudio = useCallback((): HTMLAudioElement | null => {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      return null;
    }
    if (audioRef.current) {
      return audioRef.current;
    }

    const audio = new Audio(TOBI_GREETING_AUDIO_SRC);
    audio.preload = 'auto';
    audio.loop = false;
    audio.setAttribute('playsinline', '');

    audio.onended = () => {
      if (!isMountedRef.current) return;
      setIsSpeaking(false);
    };

    audio.onpause = () => {
      // Nếu vừa gọi pause() rồi play() lại ngay trong cùng thao tác nhấn lại, audio.paused sẽ là false
      if (!isMountedRef.current || !audio.paused || audio.ended) return;
      setIsSpeaking(false);
    };

    audio.onerror = () => {
      if (!isMountedRef.current) return;
      setIsSpeaking(false);
      setSpeechNotice('Không thể phát audio lời chào lúc này. Hãy thử chạm lại nút nhé!');
    };

    audioRef.current = audio;
    return audio;
  }, []);

  const handleToggleGreeting = () => {
    setSpeechNotice(null);

    if (!soundEnabled) {
      stopGreeting();
      setSpeechNotice('Âm thanh đang tắt. Hãy bật nút Âm thanh ở góc trên để nghe lời chào của TOBI nhé!');
      return;
    }

    const audio = getOrCreateGreetingAudio();
    if (!audio) {
      setIsSpeaking(false);
      setSpeechNotice('Trình duyệt hiện tại không hỗ trợ phát tệp âm thanh MP3.');
      return;
    }

    const token = ++playTokenRef.current;

    // Nếu đang phát, dừng bản hiện tại và tua về 0 để phát lại từ đầu (không phát chồng)
    if (!audio.paused || isSpeaking) {
      audio.pause();
    }
    try {
      if (audio.currentTime > 0) {
        audio.currentTime = 0;
      }
    } catch {
      // Bỏ qua nếu luồng media chưa sẵn sàng tua về đầu
    }

    const voiceVol = gameAudioMaster.getVoiceVolume();
    audio.volume = Number.isFinite(voiceVol) ? Math.max(0, Math.min(1, voiceVol)) : 1;

    setIsSpeaking(true);

    try {
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((err: unknown) => {
          if (!isMountedRef.current || token !== playTokenRef.current) return;
          const errName = err instanceof Error ? err.name : '';
          if (errName === 'AbortError') return;
          setIsSpeaking(false);
          setSpeechNotice('Không thể phát âm thanh trên thiết bị. Hãy kiểm tra âm lượng phương tiện và thử lại nhé!');
        });
      }
    } catch {
      if (isMountedRef.current && token === playTokenRef.current) {
        setIsSpeaking(false);
        setSpeechNotice('Không thể phát âm thanh trên thiết bị. Hãy thử lại nhé!');
      }
    }
  };

  return (
    <main className="w-full bg-gradient-to-b from-[#E6F4FE] via-[#F7FBFF] to-[#FFFDF5] pb-14">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 space-y-8 sm:space-y-10">
        {/* Thanh điều hướng quay lại trang chủ */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              stopGreeting();
              onBackHome();
            }}
            className="min-h-[44px] px-4 py-2 rounded-full bg-white hover:bg-sky-50 border-2 border-sky-200 text-sky-900 text-sm font-bold inline-flex items-center gap-2 shadow-2xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="w-4 h-4 shrink-0" />
            <span>Quay lại trang chủ</span>
          </button>

          <span className="text-xs sm:text-sm font-bold text-sky-900">
            {SITE_INFO.school} · Giới thiệu nhân vật TOBI
          </span>
        </div>

        {/* =================================================================
            PHẦN 1 & 2 & 3. KHUNG NHÂN VẬT TOBI CHÍNH THỨC + LỜI CHÀO
           ================================================================= */}
        <section
          aria-labelledby="tobi-intro-heading"
          className="relative rounded-[36px] bg-gradient-to-br from-[#DDF1FF] via-[#F0F9FF] to-[#FFFDF4] border-2 border-sky-200 p-5 sm:p-8 lg:p-10 shadow-sm overflow-hidden"
        >
          {/* Chi tiết mây trời và sao trang trí nền phía sau (không che khuất nhân vật) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-12 w-56 h-56 rounded-full bg-sky-200/35 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-14 -left-14 w-64 h-64 rounded-full bg-amber-200/35 blur-2xl"
          />

          <div className="relative z-10 flex flex-col lg:flex-row items-center gap-7 lg:gap-10">
            {/* Hình ảnh nhân vật robot TOBI chính thức (giữ nguyên 100%, không cắt, không kéo giãn) */}
            <div className="flex flex-col items-center shrink-0">
              <div className="rounded-[34px] bg-gradient-to-b from-[#BAE6FD] via-[#E0F2FE] to-[#DCFCE7] p-2.5 sm:p-3 border-2 border-white shadow-lg shadow-sky-200/70">
                <div className="rounded-[26px] bg-white p-1.5 sm:p-2 overflow-hidden">
                  <img
                    src={TOBI_OFFICIAL_IMAGE_SRC}
                    alt="Nhân vật robot TOBI – Người bạn đồng hành khám phá Toán 1"
                    width={340}
                    height={454}
                    referrerPolicy="no-referrer"
                    className="w-[210px] sm:w-[250px] md:w-[270px] h-auto block object-contain rounded-[22px]"
                  />
                </div>
              </div>
              <div className="mt-3 inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-sky-900">
                <Star aria-hidden="true" className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0" />
                <span>GIỚI THIỆU NHÂN VẬT TOBI</span>
                <Star aria-hidden="true" className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0" />
              </div>
            </div>

            {/* Nội dung giới thiệu nhân vật */}
            <div className="flex-1 space-y-5 text-center lg:text-left">
              <div className="space-y-2">
                <p className="text-xs sm:text-sm font-extrabold text-sky-700 tracking-wide">
                  GIỚI THIỆU NHÂN VẬT TOBI
                </p>
                <h1
                  id="tobi-intro-heading"
                  className="font-display text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-sky-950 leading-tight"
                >
                  XIN CHÀO! MÌNH LÀ TOBI!
                </h1>
              </div>

              <div className="rounded-3xl bg-white/95 border-2 border-sky-100 p-5 sm:p-6 space-y-3 text-sm sm:text-base font-medium text-slate-700 leading-relaxed shadow-2xs">
                <p>
                  “Xin chào các bạn nhỏ! Mình là{' '}
                  <strong className="text-sky-950 font-extrabold">TOBI</strong> – người bạn robot
                  đồng hành cùng các bạn trong hành trình khám phá thế giới Toán học.
                </p>
                <p>
                  Mình sẽ cùng các bạn tham gia những trò chơi thú vị, chinh phục thử thách, khám
                  phá kiến thức mới và tích lũy thật nhiều ngôi sao, huy hiệu.
                </p>
                <p>
                  Mỗi trò chơi là một hành trình mới. Mỗi thử thách là một cơ hội để chúng mình học
                  hỏi và tiến bộ.
                </p>
                <p className="font-display font-extrabold text-sky-900">
                  Các bạn đã sẵn sàng khám phá cùng mình chưa?”
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            PHẦN 4. VAI TRÒ CỦA TOBI (5 THẺ BIỂU TƯỢNG TRÒN SINH ĐỘNG)
           ================================================================= */}
        <section aria-labelledby="tobi-roles-heading" className="space-y-6">
          <div className="text-center space-y-1.5">
            <h2
              id="tobi-roles-heading"
              className="font-display text-xl sm:text-2xl md:text-3xl font-black text-sky-950"
            >
              VAI TRÒ CỦA TOBI TRONG HÀNH TRÌNH HỌC TOÁN
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Năm nhiệm vụ thân thiện của robot TOBI trong mọi giờ học và trò chơi
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-5 items-stretch">
            {TOBI_ROLES.map((role) => {
              const IconComp = role.icon;
              return (
                <article
                  key={role.title}
                  className={`rounded-3xl border-2 bg-gradient-to-b p-5 flex flex-col items-center text-center gap-3.5 shadow-sm ${role.surfaceClass}`}
                >
                  <div
                    className={`w-16 h-16 rounded-full bg-gradient-to-b ${role.ringClass} p-1 shadow-sm shrink-0`}
                  >
                    <div
                      className={`w-full h-full rounded-full border-2 border-white flex items-center justify-center ${role.iconBgClass}`}
                    >
                      <IconComp className="w-7 h-7" />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className={`font-display text-base sm:text-lg font-black ${role.titleClass}`}>
                      {role.title}
                    </h3>
                    <p className="text-xs sm:text-sm font-medium text-slate-700 leading-relaxed">
                      {role.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* =================================================================
            PHẦN 5A. LỜI CHÀO BẰNG GIỌNG NÓI CỦA TOBI
           ================================================================= */}
        <section
          aria-labelledby="tobi-voice-heading"
          className="rounded-[32px] bg-white border-2 border-amber-200 p-6 sm:p-8 shadow-sm"
        >
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2.5 text-center md:text-left flex-1">
              <h2
                id="tobi-voice-heading"
                className="font-display text-lg sm:text-xl font-black text-amber-950"
              >
                Nghe lời chào từ TOBI
              </h2>
              <p className="font-display text-base sm:text-lg font-extrabold text-sky-950 leading-relaxed">
                “{TOBI_GREETING_SPEECH}”
              </p>
              {speechNotice && (
                <p className="text-xs sm:text-sm font-semibold text-amber-800">{speechNotice}</p>
              )}
            </div>

            <button
              type="button"
              onClick={handleToggleGreeting}
              aria-label={isSpeaking ? 'Đang phát lời chào TOBI, nhấn để phát lại từ đầu' : 'Nghe TOBI chào bạn'}
              title={isSpeaking ? 'Đang phát — nhấn để phát lại từ đầu' : 'Nghe TOBI chào bạn'}
              className={`min-h-[52px] px-6 py-3 rounded-full font-display font-black text-sm sm:text-base inline-flex items-center justify-center gap-2.5 shadow-sm transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                isSpeaking
                  ? 'bg-rose-500 hover:bg-rose-600 text-white'
                  : 'bg-amber-400 hover:bg-amber-500 text-slate-950'
              }`}
            >
              {!soundEnabled ? (
                <>
                  <VolumeX className="w-5 h-5 shrink-0" />
                  <span>Bật âm thanh để nghe</span>
                </>
              ) : isSpeaking ? (
                <>
                  <AudioLines className="w-5 h-5 shrink-0" />
                  <span>Đang phát lời chào</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-5 h-5 shrink-0" />
                  <span>Nghe TOBI chào bạn</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* =================================================================
            PHẦN 5B. LỜI KẾT & NÚT CÙNG TOBI KHÁM PHÁ VỀ TRANG CHỦ
           ================================================================= */}
        <section
          aria-label="Lời kết Giới thiệu nhân vật TOBI"
          className="rounded-[36px] bg-gradient-to-r from-[#DBEAFE] via-[#E0F2FE] to-[#FEF3C7] border-2 border-sky-200 p-6 sm:p-10 text-center space-y-5 shadow-sm"
        >
          <div className="flex justify-center">
            <span className="w-14 h-14 rounded-full bg-white text-amber-500 border-2 border-amber-200 flex items-center justify-center shadow-2xs">
              <Sparkles className="w-7 h-7" />
            </span>
          </div>

          <p className="font-display text-xl sm:text-2xl md:text-3xl font-black text-sky-950 leading-snug">
            TOBI – NGƯỜI BẠN NHỎ, NIỀM VUI LỚN!
          </p>

          <div className="pt-1 flex justify-center">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                stopGreeting();
                onBackHome();
              }}
              className="min-h-[54px] px-8 py-3.5 rounded-full bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 active:scale-[0.99] text-white font-display font-black text-base sm:text-lg inline-flex items-center justify-center gap-2.5 shadow-md transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Compass className="w-5 h-5 shrink-0" />
              <span>CÙNG TOBI KHÁM PHÁ</span>
            </button>
          </div>
        </section>

        <footer className="pt-1 text-center text-xs sm:text-sm text-slate-500">
          <p className="font-semibold text-slate-700">{SITE_INFO.title}</p>
          <p className="mt-0.5">
            {SITE_INFO.school} · Thiết kế và phát triển nội dung: Cô giáo Trần Thị Phượng
          </p>
        </footer>
      </div>
    </main>
  );
}
