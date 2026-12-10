import { SITE_INFO } from '../data/games';
import { TobiVectorSvg } from './TobiMascot';

/**
 * Khung giữ chỗ minh họa vector đúng tỉ lệ 16:9 cho Banner đầu trang (`banner-header.png`).
 * Chỉ hiển thị khi giáo viên chưa cung cấp ảnh `banner-header.png`.
 */
export function HeaderBannerPlaceholder() {
  return (
    <div className="relative w-full h-full overflow-hidden bg-gradient-to-br from-[#0284C7] via-[#0EA5E9] to-[#14B8A6] text-white select-none">
      {/* Họa tiết toán học nhẹ nhàng */}
      <svg
        viewBox="0 0 1280 720"
        className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
        aria-hidden="true"
      >
        <circle cx="150" cy="120" r="140" fill="#FFFFFF" fillOpacity="0.25" />
        <circle cx="1140" cy="600" r="190" fill="#FDE047" fillOpacity="0.3" />
        <rect x="920" y="70" width="90" height="90" rx="22" fill="#FFFFFF" fillOpacity="0.2" transform="rotate(14 965 115)" />
        <circle cx="640" cy="660" r="120" fill="#FFFFFF" fillOpacity="0.14" />
      </svg>

      <div className="relative z-10 h-full w-full grid grid-cols-12 items-center px-5 py-4 sm:px-10 sm:py-8 md:px-14">
        {/* Khu vực nội dung tiêu đề */}
        <div className="col-span-7 sm:col-span-8 flex flex-col justify-center gap-1.5 sm:gap-3">
          <p className="text-[11px] sm:text-sm md:text-base font-semibold tracking-wide text-amber-200">
            {SITE_INFO.school} · {SITE_INFO.teacher}
          </p>
          <h1 className="font-display text-lg sm:text-3xl md:text-4xl lg:text-5xl font-black leading-tight text-white drop-shadow-sm">
            {SITE_INFO.title}
          </h1>
          <p className="text-xs sm:text-base md:text-lg font-medium text-sky-50 max-w-xl leading-snug">
            {SITE_INFO.message}
          </p>
          <p className="hidden sm:block text-xs md:text-sm text-sky-100/95">
            {SITE_INFO.subject} · {SITE_INFO.slogan}
          </p>
        </div>

        {/* Khu vực minh họa TOBI & sách Toán 1 */}
        <div className="col-span-5 sm:col-span-4 flex flex-col items-center justify-center">
          <div className="w-24 h-24 sm:w-44 sm:h-44 md:w-56 md:h-56 animate-tobi-float">
            <TobiVectorSvg mood="welcome" />
          </div>
          <span className="mt-1 text-[10px] sm:text-xs font-medium text-white/85 text-center">
            Khung ảnh 16:9 · banner-header.png
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Khung giữ chỗ minh họa vector đúng tỉ lệ 16:9 cho Banner chân trang (`banner-footer.png`).
 */
export function FooterBannerPlaceholder() {
  return (
    <div className="relative w-full h-full overflow-hidden bg-gradient-to-r from-[#0369A1] via-[#0284C7] to-[#0D9488] text-white select-none">
      <svg
        viewBox="0 0 1280 720"
        className="absolute inset-0 w-full h-full opacity-20 pointer-events-none"
        aria-hidden="true"
      >
        <circle cx="190" cy="560" r="180" fill="#FDE047" fillOpacity="0.32" />
        <circle cx="1080" cy="140" r="150" fill="#FFFFFF" fillOpacity="0.22" />
        <path
          d="M0 580 Q320 490 640 560 T1280 510 L1280 720 L0 720 Z"
          fill="#FFFFFF"
          fillOpacity="0.16"
        />
      </svg>

      <div className="relative z-10 h-full w-full grid grid-cols-12 items-center px-5 py-4 sm:px-10 md:px-14">
        <div className="col-span-4 sm:col-span-4 flex items-center justify-center">
          <div className="w-24 h-24 sm:w-40 sm:h-40 md:w-52 md:h-52">
            <TobiVectorSvg mood="complete" />
          </div>
        </div>
        <div className="col-span-8 sm:col-span-8 flex flex-col justify-center gap-1.5 sm:gap-3 pl-2 sm:pl-4">
          <p className="text-[11px] sm:text-sm font-semibold text-amber-200">
            {SITE_INFO.teacher} &amp; Rô-bốt TOBI · {SITE_INFO.school}
          </p>
          <p className="font-display text-xl sm:text-4xl md:text-5xl font-black text-white leading-tight">
            {SITE_INFO.footerWish}
          </p>
          <p className="text-xs sm:text-base text-sky-50 max-w-lg">
            Mỗi ngày luyện tập một chút cùng TOBI để thêm yêu môn Toán lớp 1 em nhé!
          </p>
          <span className="text-[10px] sm:text-xs text-white/80">
            Khung ảnh 16:9 · banner-footer.png
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Ảnh đại diện 4:3 cho video TOBI đứng trong không gian vũ trụ (`tobi-intro-poster.png`).
 */
export function TobiSpacePoster() {
  return (
    <div className="relative w-full h-full overflow-hidden bg-gradient-to-b from-[#082F49] via-[#0C4A6E] to-[#0369A1] text-white select-none">
      {/* Bầu trời vũ trụ với các vì sao & hành tinh */}
      <svg
        viewBox="0 0 800 600"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        {/* Các ngôi sao lấp lánh */}
        <circle cx="90" cy="80" r="3" fill="#FEF08A" />
        <circle cx="170" cy="145" r="2" fill="#E0F2FE" />
        <circle cx="280" cy="65" r="2.5" fill="#FFFFFF" />
        <circle cx="520" cy="90" r="3" fill="#FEF08A" />
        <circle cx="660" cy="130" r="2.5" fill="#FFFFFF" />
        <circle cx="720" cy="70" r="3.5" fill="#FDE047" />
        <circle cx="130" cy="430" r="2.5" fill="#BAE6FD" />
        <circle cx="690" cy="410" r="3" fill="#FEF08A" />

        {/* Hành tinh xanh ngọc có vành đai */}
        <circle cx="140" cy="180" r="44" fill="#14B8A6" fillOpacity="0.85" />
        <ellipse
          cx="140"
          cy="182"
          rx="74"
          ry="16"
          stroke="#FDE047"
          strokeWidth="5"
          fill="none"
          transform="rotate(-18 140 182)"
        />

        {/* Hành tinh vàng nhỏ */}
        <circle cx="660" cy="195" r="30" fill="#F59E0B" fillOpacity="0.9" />
        <circle cx="650" cy="186" r="7" fill="#FDE047" fillOpacity="0.7" />

        {/* Mặt đất hành tinh toán học */}
        <ellipse cx="400" cy="590" rx="460" ry="110" fill="#0EA5E9" fillOpacity="0.35" />
        <ellipse cx="400" cy="605" rx="380" ry="85" fill="#38BDF8" fillOpacity="0.3" />

        {/* Ký hiệu số học nhẹ trong vũ trụ */}
        <text x="110" y="340" fill="#BAE6FD" fillOpacity="0.35" fontFamily="Nunito, sans-serif" fontWeight="800" fontSize="42">
          +
        </text>
        <text x="645" y="330" fill="#FDE047" fillOpacity="0.4" fontFamily="Nunito, sans-serif" fontWeight="800" fontSize="42">
          1 2 3
        </text>
      </svg>

      <div className="relative z-10 h-full w-full flex flex-col items-center justify-center p-6 text-center">
        <div className="w-32 h-32 sm:w-44 sm:h-44 animate-tobi-float">
          <TobiVectorSvg mood="welcome" />
        </div>
        <p className="mt-2 font-display text-lg sm:text-2xl font-extrabold text-white drop-shadow">
          Xin chào các bạn nhỏ lớp 1!
        </p>
        <p className="mt-1 text-xs sm:text-sm text-sky-100 max-w-md">
          Mình là TOBI. Hãy cùng cô Phượng và mình khám phá 12 trò chơi Toán 1 thật vui nhé!
        </p>
      </div>
    </div>
  );
}

/**
 * Tranh minh họa vector riêng biệt, đúng tỉ lệ 4:3 cho từng trò chơi (01 -> 12).
 * Không dùng emoji; tự động được thay thế bằng ảnh `game-01.png`..`game-12.png` khi giáo viên cung cấp.
 */
export function GameCardArtwork({ order, title }: { order: number; title: string }) {
  return (
    <div
      className="relative w-full h-full overflow-hidden select-none"
      role="img"
      aria-label={`Minh họa trò chơi ${order}: ${title}`}
    >
      <svg
        viewBox="0 0 400 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
      >
        {renderGameScene(order)}
      </svg>
    </div>
  );
}

function renderGameScene(order: number) {
  switch (order) {
    case 1: // 01. Nhặt trứng
      return (
        <>
          <rect width="400" height="300" fill="#FEF9E7" />
          <circle cx="330" cy="60" r="34" fill="#FDE047" />
          <path d="M0 210 Q120 175 240 205 T400 195 L400 300 L0 300 Z" fill="#86EFAC" />
          <path d="M0 245 Q200 220 400 250 L400 300 L0 300 Z" fill="#4ADE80" />
          {/* Giỏ đan */}
          <path d="M120 195 H280 L262 260 H138 Z" fill="#D97706" stroke="#92400E" strokeWidth="4" />
          <path d="M130 220 H270 M135 240 H265" stroke="#F59E0B" strokeWidth="4" />
          <path d="M150 195 C150 135, 250 135, 250 195" stroke="#B45309" strokeWidth="8" fill="none" />
          {/* Những quả trứng mang số */}
          <ellipse cx="165" cy="186" rx="22" ry="28" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="3" />
          <text x="165" y="193" textAnchor="middle" fill="#0369A1" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="20">3</text>
          <ellipse cx="205" cy="176" rx="22" ry="28" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="3" />
          <text x="205" y="183" textAnchor="middle" fill="#0D9488" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="20">5</text>
          <ellipse cx="240" cy="188" rx="21" ry="27" fill="#FFFFFF" stroke="#0284C7" strokeWidth="3" />
          <text x="240" y="195" textAnchor="middle" fill="#D97706" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="20">8</text>
        </>
      );

    case 2: // 02. Cầu thang – Cầu trượt (Tập 1)
      return (
        <>
          <rect width="400" height="300" fill="#E0F2FE" />
          {/* Lưới bàn cờ 4x3 */}
          <rect x="44" y="42" width="312" height="216" rx="20" fill="#FFFFFF" stroke="#0284C7" strokeWidth="4" />
          {[0, 1, 2, 3].map((col) =>
            [0, 1, 2].map((row) => (
              <rect
                key={`${col}-${row}`}
                x={60 + col * 72}
                y={58 + row * 64}
                width="64"
                height="56"
                rx="10"
                fill={(col + row) % 2 === 0 ? '#E0F2FE' : '#FEF9C3'}
                stroke="#BAE6FD"
                strokeWidth="2"
              />
            ))
          )}
          {/* Số ô cờ */}
          <text x="92" y="220" textAnchor="middle" fill="#0369A1" fontFamily="Nunito, sans-serif" fontWeight="800" fontSize="18">1</text>
          <text x="164" y="220" textAnchor="middle" fill="#0369A1" fontFamily="Nunito, sans-serif" fontWeight="800" fontSize="18">2</text>
          <text x="236" y="220" textAnchor="middle" fill="#0369A1" fontFamily="Nunito, sans-serif" fontWeight="800" fontSize="18">3</text>
          <text x="308" y="92" textAnchor="middle" fill="#D97706" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="18">10</text>
          {/* Cầu thang xanh ngọc */}
          <line x1="100" y1="210" x2="170" y2="90" stroke="#0D9488" strokeWidth="7" strokeLinecap="round" />
          <line x1="122" y1="218" x2="192" y2="98" stroke="#0D9488" strokeWidth="7" strokeLinecap="round" />
          <line x1="115" y1="190" x2="136" y2="198" stroke="#14B8A6" strokeWidth="5" />
          <line x1="133" y1="158" x2="154" y2="166" stroke="#14B8A6" strokeWidth="5" />
          <line x1="151" y1="126" x2="172" y2="134" stroke="#14B8A6" strokeWidth="5" />
          {/* Cầu trượt vàng */}
          <path d="M290 95 C260 130, 290 175, 240 220" stroke="#F59E0B" strokeWidth="14" strokeLinecap="round" fill="none" />
          <path d="M290 95 C260 130, 290 175, 240 220" stroke="#FDE047" strokeWidth="6" strokeLinecap="round" fill="none" />
        </>
      );

    case 3: // 03. Cặp thẻ anh em
      return (
        <>
          <rect width="400" height="300" fill="#F0FDFA" />
          <circle cx="70" cy="60" r="46" fill="#CCFBF1" />
          <circle cx="340" cy="240" r="54" fill="#E0F2FE" />
          {/* Hai tấm thẻ anh em ghép đôi */}
          <g transform="rotate(-7 140 155)">
            <rect x="78" y="76" width="118" height="152" rx="20" fill="#FFFFFF" stroke="#0D9488" strokeWidth="5" />
            <rect x="92" y="90" width="90" height="124" rx="12" fill="#CCFBF1" />
            <text x="137" y="168" textAnchor="middle" fill="#0F766E" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="54">4</text>
          </g>
          <g transform="rotate(7 265 155)">
            <rect x="206" y="76" width="118" height="152" rx="20" fill="#FFFFFF" stroke="#0284C7" strokeWidth="5" />
            <rect x="220" y="90" width="90" height="124" rx="12" fill="#E0F2FE" />
            <text x="265" y="168" textAnchor="middle" fill="#0369A1" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="54">6</text>
          </g>
          {/* Cầu nối tổng 10 */}
          <circle cx="200" cy="150" r="24" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="4" />
          <text x="200" y="158" textAnchor="middle" fill="#FFFFFF" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="22">+</text>
        </>
      );

    case 4: // 04. Câu cá
      return (
        <>
          <rect width="400" height="300" fill="#E0F2FE" />
          <path d="M0 120 Q100 100 200 120 T400 115 L400 300 L0 300 Z" fill="#38BDF8" />
          <path d="M0 165 Q100 148 200 165 T400 160 L400 300 L0 300 Z" fill="#0284C7" fillOpacity="0.65" />
          {/* Cần câu */}
          <path d="M60 35 Q160 25 225 75" stroke="#92400E" strokeWidth="7" strokeLinecap="round" fill="none" />
          <line x1="225" y1="75" x2="225" y2="178" stroke="#FFFFFF" strokeWidth="2.5" strokeDasharray="5 4" />
          {/* Cá vàng */}
          <ellipse cx="140" cy="205" rx="44" ry="25" fill="#FACC15" stroke="#CA8A04" strokeWidth="3" />
          <polygon points="98,205 74,186 74,224" fill="#F59E0B" />
          <circle cx="164" cy="198" r="4" fill="#0F172A" />
          <text x="136" y="212" textAnchor="middle" fill="#0F172A" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="18">3+4</text>
          {/* Cá xanh ngọc */}
          <ellipse cx="278" cy="222" rx="46" ry="26" fill="#2DD4BF" stroke="#0F766E" strokeWidth="3" />
          <polygon points="322,222 348,202 348,242" fill="#0D9488" />
          <circle cx="252" cy="215" r="4" fill="#0F172A" />
          <text x="282" y="229" textAnchor="middle" fill="#FFFFFF" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="22">7</text>
        </>
      );

    case 5: // 05. Chọn tấm thẻ nào?
      return (
        <>
          <rect width="400" height="300" fill="#EFF6FF" />
          {/* 3 tấm thẻ nổi bật */}
          <rect x="46" y="88" width="90" height="128" rx="16" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="3" />
          <text x="91" y="164" textAnchor="middle" fill="#334155" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="34">5</text>

          <rect x="155" y="64" width="94" height="142" rx="18" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="5" />
          <text x="202" y="146" textAnchor="middle" fill="#B45309" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="40">?</text>
          <circle cx="202" cy="236" r="18" fill="#0284C7" />
          <path d="M194 236 L200 242 L211 230" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />

          <rect x="266" y="88" width="90" height="128" rx="16" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="3" />
          <text x="311" y="164" textAnchor="middle" fill="#334155" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="34">9</text>
        </>
      );

    case 6: // 06. Bắt gà
      return (
        <>
          <rect width="400" height="300" fill="#FEFCE8" />
          <path d="M0 198 Q180 170 400 200 L400 300 L0 300 Z" fill="#A7F3D0" />
          {/* Hàng rào gỗ */}
          {[40, 100, 160, 220, 280, 340].map((x) => (
            <rect key={x} x={x} y="140" width="18" height="65" rx="6" fill="#FDE68A" stroke="#D97706" strokeWidth="2.5" />
          ))}
          <rect x="24" y="158" width="352" height="12" rx="4" fill="#FCD34D" stroke="#D97706" strokeWidth="2" />
          {/* Chú gà con đáng yêu */}
          <circle cx="150" cy="215" r="34" fill="#FACC15" stroke="#CA8A04" strokeWidth="3" />
          <circle cx="176" cy="186" r="22" fill="#FDE047" stroke="#CA8A04" strokeWidth="3" />
          <polygon points="196,184 210,190 196,196" fill="#F97316" />
          <circle cx="182" cy="182" r="3.5" fill="#0F172A" />
          <text x="148" y="222" textAnchor="middle" fill="#0F172A" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="20">8-2</text>

          <circle cx="275" cy="222" r="28" fill="#FEF08A" stroke="#CA8A04" strokeWidth="3" />
          <circle cx="255" cy="198" r="18" fill="#FDE047" stroke="#CA8A04" strokeWidth="3" />
          <polygon points="238,197 226,202 238,207" fill="#F97316" />
          <circle cx="250" cy="195" r="3" fill="#0F172A" />
          <text x="276" y="229" textAnchor="middle" fill="#0369A1" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="20">6</text>
        </>
      );

    case 7: // 07. Đường đến Đảo giấu vàng
      return (
        <>
          <rect width="400" height="300" fill="#BAE6FD" />
          {/* Sóng biển */}
          <path d="M0 240 Q50 225 100 240 T200 240 T300 240 T400 240 L400 300 L0 300 Z" fill="#0284C7" fillOpacity="0.4" />
          {/* Hòn đảo cát vàng */}
          <ellipse cx="290" cy="175" rx="95" ry="62" fill="#FDE68A" stroke="#D97706" strokeWidth="3" />
          {/* Rương kho báu */}
          <rect x="260" y="138" width="66" height="44" rx="8" fill="#B45309" stroke="#78350F" strokeWidth="3" />
          <rect x="260" y="154" width="66" height="8" fill="#FACC15" />
          <rect x="287" y="150" width="12" height="16" rx="3" fill="#FEF08A" />
          {/* Đường đi chấm tròn */}
          <path d="M55 215 Q125 120 205 170 T260 165" stroke="#FFFFFF" strokeWidth="7" strokeDasharray="10 10" strokeLinecap="round" fill="none" />
          <circle cx="65" cy="205" r="18" fill="#0284C7" stroke="#FFFFFF" strokeWidth="3" />
          <text x="65" y="211" textAnchor="middle" fill="#FFFFFF" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="14">20</text>
          <circle cx="155" cy="145" r="18" fill="#0D9488" stroke="#FFFFFF" strokeWidth="3" />
          <text x="155" y="151" textAnchor="middle" fill="#FFFFFF" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="14">40</text>
        </>
      );

    case 8: // 08. Cánh cụt câu cá
      return (
        <>
          <rect width="400" height="300" fill="#E0F2FE" />
          <rect x="0" y="185" width="400" height="115" fill="#0284C7" fillOpacity="0.7" />
          {/* Tảng băng trắng */}
          <path d="M30 198 L195 178 L230 218 L45 234 Z" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="4" />
          {/* Chú chim cánh cụt */}
          <ellipse cx="128" cy="150" rx="30" ry="42" fill="#0F172A" />
          <ellipse cx="128" cy="156" rx="19" ry="29" fill="#FFFFFF" />
          <circle cx="121" cy="128" r="3.5" fill="#FFFFFF" />
          <circle cx="136" cy="128" r="3.5" fill="#FFFFFF" />
          <polygon points="124,136 134,136 129,144" fill="#F59E0B" />
          {/* Cần câu và cá số 2 chữ số */}
          <path d="M152 145 Q235 90 290 120" stroke="#0369A1" strokeWidth="5" fill="none" strokeLinecap="round" />
          <line x1="290" y1="120" x2="290" y2="215" stroke="#FFFFFF" strokeWidth="2.5" strokeDasharray="4 4" />
          <ellipse cx="290" cy="238" rx="44" ry="22" fill="#FACC15" stroke="#CA8A04" strokeWidth="3" />
          <polygon points="334,238 358,220 358,256" fill="#F59E0B" />
          <text x="286" y="245" textAnchor="middle" fill="#0F172A" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="18">25+10</text>
        </>
      );

    case 9: // 09. Cầu thang – Cầu trượt (Tập 2)
      return (
        <>
          <rect width="400" height="300" fill="#CCFBF1" />
          <rect x="44" y="42" width="312" height="216" rx="20" fill="#FFFFFF" stroke="#0F766E" strokeWidth="4" />
          {[0, 1, 2, 3].map((col) =>
            [0, 1, 2].map((row) => (
              <rect
                key={`${col}-${row}`}
                x={60 + col * 72}
                y={58 + row * 64}
                width="64"
                height="56"
                rx="10"
                fill={(col + row) % 2 === 0 ? '#CCFBF1' : '#E0F2FE'}
                stroke="#99F6E4"
                strokeWidth="2"
              />
            ))
          )}
          <text x="92" y="220" textAnchor="middle" fill="#0F766E" fontFamily="Nunito, sans-serif" fontWeight="800" fontSize="17">50</text>
          <text x="164" y="220" textAnchor="middle" fill="#0F766E" fontFamily="Nunito, sans-serif" fontWeight="800" fontSize="17">60</text>
          <text x="236" y="92" textAnchor="middle" fill="#0284C7" fontFamily="Nunito, sans-serif" fontWeight="800" fontSize="17">90</text>
          <text x="308" y="92" textAnchor="middle" fill="#D97706" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="17">100</text>
          {/* Cầu thang xanh dương */}
          <line x1="230" y1="215" x2="295" y2="95" stroke="#0284C7" strokeWidth="7" strokeLinecap="round" />
          <line x1="252" y1="222" x2="317" y2="102" stroke="#0284C7" strokeWidth="7" strokeLinecap="round" />
          <line x1="245" y1="192" x2="266" y2="199" stroke="#38BDF8" strokeWidth="5" />
          <line x1="264" y1="158" x2="285" y2="165" stroke="#38BDF8" strokeWidth="5" />
          <line x1="282" y1="124" x2="303" y2="131" stroke="#38BDF8" strokeWidth="5" />
          {/* Cầu trượt vàng cam */}
          <path d="M100 95 C145 125, 110 180, 175 215" stroke="#F59E0B" strokeWidth="14" strokeLinecap="round" fill="none" />
          <path d="M100 95 C145 125, 110 180, 175 215" stroke="#FEF08A" strokeWidth="6" strokeLinecap="round" fill="none" />
        </>
      );

    case 10: // 10. Lấy đồ chơi nào?
      return (
        <>
          <rect width="400" height="300" fill="#F0F9FF" />
          {/* Kệ đồ chơi */}
          <rect x="46" y="136" width="308" height="16" rx="8" fill="#F59E0B" />
          <rect x="46" y="232" width="308" height="16" rx="8" fill="#F59E0B" />
          {/* Khối lập phương đồ chơi */}
          <rect x="72" y="72" width="60" height="60" rx="12" fill="#38BDF8" stroke="#0284C7" strokeWidth="3" />
          <text x="102" y="110" textAnchor="middle" fill="#FFFFFF" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="26">A</text>
          {/* Đồng hồ đồ chơi */}
          <circle cx="200" cy="96" r="36" fill="#FFFFFF" stroke="#0D9488" strokeWidth="5" />
          <line x1="200" y1="96" x2="200" y2="74" stroke="#0F172A" strokeWidth="4" strokeLinecap="round" />
          <line x1="200" y1="96" x2="218" y2="96" stroke="#0284C7" strokeWidth="4" strokeLinecap="round" />
          {/* Quả bóng */}
          <circle cx="304" cy="98" r="34" fill="#FACC15" stroke="#CA8A04" strokeWidth="3" />
          <path d="M276 82 Q304 98 282 124" stroke="#FFFFFF" strokeWidth="4" fill="none" />
          {/* Thẻ giá số tầng dưới */}
          <rect x="112" y="170" width="176" height="52" rx="14" fill="#FFFFFF" stroke="#0284C7" strokeWidth="3" />
          <text x="200" y="204" textAnchor="middle" fill="#0369A1" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="24">12 + 15 = ?</text>
        </>
      );

    case 11: // 11. Hái nấm
      return (
        <>
          <rect width="400" height="300" fill="#ECFDF5" />
          <path d="M0 215 Q160 185 400 218 L400 300 L0 300 Z" fill="#6EE7B7" />
          {/* Cây nấm lớn 1 */}
          <rect x="106" y="156" width="38" height="70" rx="16" fill="#FEF9C3" stroke="#CA8A04" strokeWidth="3" />
          <path d="M62 164 C62 96, 188 96, 188 164 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="3" />
          <circle cx="102" cy="134" r="9" fill="#FEF9C3" />
          <circle cx="148" cy="128" r="7" fill="#FEF9C3" />
          <text x="125" y="198" textAnchor="middle" fill="#0F172A" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="18">45</text>

          {/* Cây nấm lớn 2 */}
          <rect x="256" y="162" width="38" height="64" rx="16" fill="#FFFFFF" stroke="#0284C7" strokeWidth="3" />
          <path d="M214 170 C214 106, 336 106, 336 170 Z" fill="#0284C7" stroke="#0369A1" strokeWidth="3" />
          <circle cx="252" cy="140" r="8" fill="#E0F2FE" />
          <circle cx="298" cy="136" r="9" fill="#E0F2FE" />
          <text x="275" y="202" textAnchor="middle" fill="#0369A1" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="18">62</text>
        </>
      );

    case 12: // 12. Đưa ong về tổ
    default:
      return (
        <>
          <rect width="400" height="300" fill="#FEFCE8" />
          {/* Tổ ong lục giác */}
          <polygon points="290,74 334,98 334,148 290,172 246,148 246,98" fill="#FACC15" stroke="#B45309" strokeWidth="4" />
          <text x="290" y="132" textAnchor="middle" fill="#78350F" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="28">70</text>
          {/* Đường bay */}
          <path d="M130 190 Q180 120 242 130" stroke="#0D9488" strokeWidth="4" strokeDasharray="7 7" fill="none" />
          {/* Chú ong vàng dễ thương */}
          <ellipse cx="105" cy="195" rx="34" ry="24" fill="#FACC15" stroke="#78350F" strokeWidth="3" />
          <path d="M92 173 V217 M112 172 V218" stroke="#1E293B" strokeWidth="7" />
          <ellipse cx="96" cy="166" rx="14" ry="10" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="2.5" />
          <ellipse cx="114" cy="166" rx="14" ry="10" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="2.5" />
          <circle cx="128" cy="190" r="3.5" fill="#0F172A" />
          <rect x="64" y="230" width="96" height="32" rx="10" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.5" />
          <text x="112" y="252" textAnchor="middle" fill="#0369A1" fontFamily="Nunito, sans-serif" fontWeight="900" fontSize="16">30 + 40</text>
        </>
      );
  }
}
