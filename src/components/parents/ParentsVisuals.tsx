import { getMediaAsset } from '../../config/mediaAssets';

/**
 * Chân dung cô giáo Trần Thị Phượng mặc áo dài hồng,
 * tái sử dụng trực tiếp từ ảnh thật đã có trên website (không tạo mới khuôn mặt).
 */
export function TeacherPhuongPortrait({ className = '' }: { className?: string }) {
  const footerBanner = getMediaAsset('banner-footer');

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border-2 border-amber-200 bg-gradient-to-b from-sky-100 to-amber-50 shadow-sm ${className}`}
    >
      {footerBanner.src ? (
        <svg
          viewBox="24 52 505 560"
          role="img"
          aria-label="Cô giáo Trần Thị Phượng mặc áo dài hồng"
          className="w-full h-full block"
          preserveAspectRatio="xMidYMid slice"
        >
          <image href={footerBanner.src} x="0" y="0" width="1671" height="941" />
        </svg>
      ) : (
        <div className="w-full h-full flex items-center justify-center p-4 text-center font-display font-bold text-sm text-sky-900">
          Cô giáo Trần Thị Phượng
        </div>
      )}
    </div>
  );
}

/**
 * Minh họa thẻ "HƯỚNG DẪN ĐỒNG HÀNH": Cha mẹ và con cùng học Toán 1 vui vẻ.
 */
export function ParentGuideIllustration({ className = 'w-28 h-24' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 140"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Nền tròn pastel dịu */}
      <ellipse cx="90" cy="76" rx="76" ry="56" fill="#E0F2FE" />
      <ellipse cx="90" cy="118" rx="64" ry="12" fill="#BAE6FD" opacity="0.6" />

      {/* Quyển sách Toán mở trên bàn */}
      <path d="M46 106 L90 98 L134 106 L130 120 L90 114 L50 120 Z" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.5" strokeLinejoin="round" />
      <line x1="90" y1="98" x2="90" y2="114" stroke="#0284C7" strokeWidth="2.5" />
      <rect x="58" y="104" width="20" height="4" rx="2" fill="#F59E0B" />
      <rect x="102" y="104" width="20" height="4" rx="2" fill="#38BDF8" />

      {/* Nhân vật Cha/Mẹ bên trái */}
      <circle cx="66" cy="52" r="18" fill="#FDE68A" stroke="#1E293B" strokeWidth="2.2" />
      <path d="M48 50 C49 32 82 32 84 50 C78 42 56 42 48 50 Z" fill="#334155" />
      <circle cx="60" cy="53" r="2" fill="#1E293B" />
      <circle cx="72" cy="53" r="2" fill="#1E293B" />
      <path d="M62 60 Q66 64 70 60" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
      <path d="M44 98 C45 78 87 78 88 98 Z" fill="#0284C7" stroke="#0369A1" strokeWidth="2" />

      {/* Nhân vật Bé bên phải */}
      <circle cx="114" cy="62" r="15" fill="#FDE68A" stroke="#1E293B" strokeWidth="2.2" />
      <path d="M99 58 C101 44 127 44 129 58 C122 52 106 52 99 58 Z" fill="#475569" />
      <circle cx="109" cy="63" r="1.8" fill="#1E293B" />
      <circle cx="119" cy="63" r="1.8" fill="#1E293B" />
      <path d="M111 69 Q114 72 117 69" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M96 100 C97 83 131 83 132 100 Z" fill="#F59E0B" stroke="#D97706" strokeWidth="2" />

      {/* Trái tim & ngôi sao gắn kết */}
      <path
        d="M90 36 C86 30 78 32 78 38 C78 44 90 50 90 50 C90 50 102 44 102 38 C102 32 94 30 90 36 Z"
        fill="#FB7185"
      />
      <path
        d="M144 38 L147 44 L154 45 L149 50 L150 57 L144 53 L138 57 L139 50 L134 45 L141 44 Z"
        fill="#FBBF24"
      />
    </svg>
  );
}

/**
 * Minh họa thẻ "THEO DÕI THÀNH TÍCH": Cúp vàng, ngôi sao, huy hiệu và cột tiến bộ.
 */
export function ParentProgressIllustration({ className = 'w-28 h-24' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 140"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <ellipse cx="90" cy="76" rx="76" ry="56" fill="#FEF3C7" />
      <ellipse cx="90" cy="118" rx="64" ry="12" fill="#FDE68A" opacity="0.8" />

      {/* Cột tiến bộ phía sau */}
      <rect x="34" y="84" width="16" height="28" rx="5" fill="#38BDF8" />
      <rect x="54" y="68" width="16" height="44" rx="5" fill="#0EA5E9" />

      {/* Cúp vàng trung tâm */}
      <path d="M72 44 H116 V66 C116 80 106 90 94 90 C82 90 72 80 72 66 Z" fill="#FBBF24" stroke="#B45309" strokeWidth="2.4" />
      <path d="M72 50 H60 C58 64 64 72 73 72" stroke="#B45309" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M116 50 H128 C130 64 124 72 115 72" stroke="#B45309" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="89" y="90" width="10" height="14" fill="#D97706" />
      <rect x="76" y="104" width="36" height="10" rx="4" fill="#B45309" />

      {/* Ngôi sao trên cúp */}
      <path
        d="M94 53 L97 60 L104 61 L99 66 L100 73 L94 69 L88 73 L89 66 L84 61 L91 60 Z"
        fill="#FFFFFF"
      />

      {/* Huy hiệu bên phải */}
      <circle cx="136" cy="84" r="16" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.4" />
      <circle cx="136" cy="84" r="10" fill="#38BDF8" />
      <path d="M132 84 L135 87 L141 80" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />

      {/* Ngôi sao lấp lánh */}
      <path
        d="M52 34 L55 40 L61 41 L56 45 L57 51 L52 48 L47 51 L48 45 L43 41 L49 40 Z"
        fill="#F59E0B"
      />
      <path
        d="M136 32 L138 37 L143 38 L139 41 L140 46 L136 43 L132 46 L133 41 L129 38 L134 37 Z"
        fill="#FB7185"
      />
    </svg>
  );
}

/**
 * Minh họa đồng hồ 10–15 phút và gia đình học vui mỗi ngày.
 */
export function ClockFamilyIllustration({ className = 'w-28 h-28' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 140 140"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="70" cy="70" r="60" fill="#EFF6FF" stroke="#BAE6FD" strokeWidth="3" />
      <circle cx="70" cy="70" r="46" fill="#FFFFFF" stroke="#0284C7" strokeWidth="4" />
      {/* Vùng tô 15 phút (từ 12 giờ đến 3 giờ) */}
      <path d="M70 70 L70 30 A40 40 0 0 1 110 70 Z" fill="#FEF3C7" />
      {/* Vạch giờ */}
      <line x1="70" y1="30" x2="70" y2="36" stroke="#0284C7" strokeWidth="3" strokeLinecap="round" />
      <line x1="110" y1="70" x2="104" y2="70" stroke="#0284C7" strokeWidth="3" strokeLinecap="round" />
      <line x1="70" y1="110" x2="70" y2="104" stroke="#0284C7" strokeWidth="3" strokeLinecap="round" />
      <line x1="30" y1="70" x2="36" y2="70" stroke="#0284C7" strokeWidth="3" strokeLinecap="round" />
      {/* Kim đồng hồ chỉ khoảng 10–15 phút */}
      <line x1="70" y1="70" x2="70" y2="44" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="70" y1="70" x2="96" y2="70" stroke="#F59E0B" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="70" cy="70" r="5" fill="#0284C7" />
      {/* Nhãn 15' */}
      <rect x="44" y="98" width="52" height="22" rx="11" fill="#F59E0B" />
      <text
        x="70"
        y="113"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="11"
        fontWeight="800"
        fontFamily="Nunito, sans-serif"
      >
        10–15 PHÚT
      </text>
    </svg>
  );
}
