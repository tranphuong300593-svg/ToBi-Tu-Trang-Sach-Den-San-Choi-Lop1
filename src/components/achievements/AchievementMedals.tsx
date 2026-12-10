import { Crown, Lock, Sparkles, Star } from 'lucide-react';
import { getGameBadgeConfig } from '../../data/gameBadges';
import type { GameBadgeStatus } from '../../types/game';
import { TobiMascot } from '../TobiMascot';

function renderBadgeMotifSvg(gameId: string, primary: string, secondary: string) {
  switch (gameId) {
    case 'tap1-nhat-trung':
      return (
        <g>
          {/* Quả trứng đáng yêu */}
          <ellipse cx="46" cy="48" rx="11" ry="15" fill="#FEF9C3" stroke="#92400E" strokeWidth="2.4" />
          <circle cx="43" cy="43" r="2" fill="#F59E0B" />
          <ellipse cx="64" cy="44" rx="12" ry="16" fill="#FDE68A" stroke="#92400E" strokeWidth="2.4" />
          <circle cx="67" cy="40" r="2.2" fill="#EA580C" />
          <ellipse cx="78" cy="50" rx="10" ry="14" fill="#FED7AA" stroke="#92400E" strokeWidth="2.4" />
          {/* Giỏ đan */}
          <path d="M28 56 H92 L83 84 C81 88 76 90 71 90 H49 C44 90 39 88 37 84 Z" fill={primary} stroke="#78350F" strokeWidth="2.6" strokeLinejoin="round" />
          <rect x="25" y="52" width="70" height="8" rx="4" fill={secondary} stroke="#78350F" strokeWidth="2.4" />
          <line x1="45" y1="62" x2="48" y2="87" stroke="#78350F" strokeWidth="2" opacity="0.55" />
          <line x1="60" y1="62" x2="60" y2="88" stroke="#78350F" strokeWidth="2" opacity="0.55" />
          <line x1="75" y1="62" x2="72" y2="87" stroke="#78350F" strokeWidth="2" opacity="0.55" />
        </g>
      );
    case 'tap1-cau-thang-cau-truot':
      return (
        <g>
          {/* Đồi cỏ */}
          <path d="M18 88 Q60 74 102 88 L102 104 H18 Z" fill="#86EFAC" />
          {/* Cầu thang */}
          <line x1="34" y1="38" x2="34" y2="86" stroke="#92400E" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="50" y1="38" x2="50" y2="86" stroke="#92400E" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="34" y1="48" x2="50" y2="48" stroke="#B45309" strokeWidth="3" />
          <line x1="34" y1="60" x2="50" y2="60" stroke="#B45309" strokeWidth="3" />
          <line x1="34" y1="72" x2="50" y2="72" stroke="#B45309" strokeWidth="3" />
          {/* Cầu trượt */}
          <path d="M54 44 C68 44 70 78 92 80" stroke={primary} strokeWidth="9" strokeLinecap="round" fill="none" />
          <path d="M54 44 C68 44 70 78 92 80" stroke="#DCFCE7" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          {/* Lá cờ chiến thắng */}
          <line x1="58" y1="22" x2="58" y2="44" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M59 23 L81 30 L59 37 Z" fill="#EF4444" stroke="#991B1B" strokeWidth="1.8" strokeLinejoin="round" />
        </g>
      );
    case 'tap1-cap-the-anh-em':
      return (
        <g>
          {/* Thẻ phép tính 1 */}
          <g transform="rotate(-10 46 60)">
            <rect x="26" y="34" width="40" height="52" rx="8" fill="#FFFFFF" stroke={primary} strokeWidth="3" />
            <text x="46" y="64" textAnchor="middle" fill="#BE185D" fontSize="14" fontWeight="900" fontFamily="Nunito, sans-serif">
              2+3
            </text>
          </g>
          {/* Thẻ kết quả 2 */}
          <g transform="rotate(10 74 60)">
            <rect x="54" y="34" width="40" height="52" rx="8" fill="#FDF2F8" stroke={secondary} strokeWidth="3" />
            <text x="74" y="67" textAnchor="middle" fill="#9D174D" fontSize="22" fontWeight="900" fontFamily="Nunito, sans-serif">
              5
            </text>
          </g>
          {/* Trái tim nhỏ gắn kết */}
          <path d="M60 28 C57 23 50 25 50 30 C50 35 60 40 60 40 C60 40 70 35 70 30 C70 25 63 23 60 28 Z" fill="#F43F5E" />
        </g>
      );
    case 'tap1-cau-ca':
      return (
        <g>
          {/* Sóng nước xanh */}
          <path d="M16 78 Q38 70 60 78 T104 78 L104 104 H16 Z" fill="#38BDF8" opacity="0.7" />
          {/* Cần câu */}
          <path d="M26 78 Q42 26 74 28" stroke="#92400E" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <line x1="74" y1="28" x2="74" y2="54" stroke="#0369A1" strokeWidth="2" />
          {/* Chú cá vàng */}
          <ellipse cx="66" cy="64" rx="17" ry="11" fill="#FACC15" stroke="#B45309" strokeWidth="2.4" />
          <path d="M82 64 L95 55 L92 64 L95 73 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="57" cy="62" r="2.3" fill="#1E293B" />
          <path d="M54 67 Q59 70 63 67" stroke="#B45309" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    case 'tap1-chon-tam-the-nao':
      return (
        <g>
          {/* Tấm thẻ phép tính */}
          <rect x="28" y="34" width="60" height="56" rx="11" fill="#FFFFFF" stroke={primary} strokeWidth="3" />
          <rect x="34" y="40" width="48" height="44" rx="7" fill="#FAF5FF" />
          <text x="58" y="68" textAnchor="middle" fill="#6B21A8" fontSize="19" fontWeight="900" fontFamily="Nunito, sans-serif">
            4 + 2
          </text>
          {/* Ngôi sao vàng lấp lánh */}
          <path
            d="M84 22 L88 30 L97 31 L90 37 L92 46 L84 42 L76 46 L78 37 L71 31 L80 30 Z"
            fill="#FACC15"
            stroke="#B45309"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </g>
      );
    case 'tap1-bat-ga':
      return (
        <g>
          {/* Giỏ đựng */}
          <path d="M48 64 H94 L87 88 H55 Z" fill="#FDBA74" stroke="#9A3412" strokeWidth="2.4" strokeLinejoin="round" />
          <rect x="45" y="60" width="52" height="7" rx="3.5" fill={primary} stroke="#9A3412" strokeWidth="2.2" />
          {/* Chú gà con đáng yêu */}
          <circle cx="46" cy="64" r="16" fill="#FDE047" stroke="#B45309" strokeWidth="2.4" />
          <circle cx="44" cy="44" r="12" fill="#FEF08A" stroke="#B45309" strokeWidth="2.4" />
          {/* Mào đỏ */}
          <path d="M40 32 Q44 24 49 32 Q53 26 54 34" fill="#EF4444" stroke="#991B1B" strokeWidth="1.6" />
          <circle cx="40" cy="42" r="2" fill="#1E293B" />
          <path d="M32 45 L25 48 L32 51 Z" fill="#F97316" stroke="#9A3412" strokeWidth="1.5" />
          <path d="M47 62 Q55 58 55 68 Q48 70 47 62 Z" fill="#FACC15" stroke="#B45309" strokeWidth="1.6" />
        </g>
      );
    case 'tap2-duong-den-dao-giau-vang':
      return (
        <g>
          {/* Bản đồ cuộn phía sau */}
          <rect x="24" y="30" width="44" height="34" rx="5" fill="#FEF3C7" stroke="#92400E" strokeWidth="2.2" />
          <path d="M32 52 Q44 40 58 46" stroke="#DC2626" strokeWidth="2.2" strokeDasharray="4 3" fill="none" />
          {/* Rương kho báu */}
          <path d="M34 54 H88 V86 H34 Z" fill="#B45309" stroke="#78350F" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M32 54 C32 40 90 40 90 54 Z" fill="#D97706" stroke="#78350F" strokeWidth="2.6" />
          <rect x="55" y="50" width="12" height="12" rx="3" fill="#FACC15" stroke="#78350F" strokeWidth="2" />
          {/* Đồng tiền vàng */}
          <circle cx="48" cy="52" r="6" fill="#FDE047" stroke="#B45309" strokeWidth="1.8" />
          <circle cx="74" cy="51" r="6" fill="#FACC15" stroke="#B45309" strokeWidth="1.8" />
          <circle cx="84" cy="82" r="8" fill="#FACC15" stroke="#92400E" strokeWidth="2" />
        </g>
      );
    case 'tap2-canh-cut-cau-ca':
      return (
        <g>
          {/* Mặt băng */}
          <path d="M18 82 Q60 72 102 82 L102 104 H18 Z" fill="#BAE6FD" />
          {/* Chú cánh cụt */}
          <ellipse cx="48" cy="60" rx="18" ry="24" fill="#0F172A" />
          <ellipse cx="48" cy="64" rx="12" ry="18" fill="#FFFFFF" />
          <circle cx="43" cy="48" r="2" fill="#0F172A" />
          <circle cx="53" cy="48" r="2" fill="#0F172A" />
          <path d="M45 52 L51 52 L48 56 Z" fill="#F97316" />
          <rect x="35" y="57" width="26" height="6" rx="3" fill="#EF4444" />
          {/* Chú cá xanh cam */}
          <ellipse cx="82" cy="64" rx="13" ry="8.5" fill="#38BDF8" stroke="#0369A1" strokeWidth="2" />
          <path d="M94 64 L103 57 L101 64 L103 71 Z" fill="#0284C7" />
          <circle cx="76" cy="63" r="1.8" fill="#0F172A" />
        </g>
      );
    case 'tap2-cau-thang-cau-truot':
      return (
        <g>
          {/* Bậc thang ngọc */}
          <path d="M24 84 H42 V70 H58 V56 H74 V84 Z" fill={primary} stroke="#115E59" strokeWidth="2.4" strokeLinejoin="round" />
          {/* Cúp vàng chiến thắng */}
          <path d="M62 28 H90 V44 C90 54 83 60 76 60 C69 60 62 54 62 44 Z" fill="#FACC15" stroke="#B45309" strokeWidth="2.4" />
          <path d="M62 32 H54 C53 42 57 47 63 47" stroke="#B45309" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <path d="M90 32 H98 C99 42 95 47 89 47" stroke="#B45309" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <rect x="72" y="60" width="8" height="10" fill="#D97706" />
          <rect x="65" y="70" width="22" height="7" rx="3" fill="#B45309" />
        </g>
      );
    case 'tap2-lay-do-choi-nao':
      return (
        <g>
          {/* Gấu bông bên phải */}
          <circle cx="72" cy="36" r="6" fill="#D97706" stroke="#78350F" strokeWidth="2" />
          <circle cx="90" cy="36" r="6" fill="#D97706" stroke="#78350F" strokeWidth="2" />
          <circle cx="81" cy="46" r="13" fill="#FBBF24" stroke="#78350F" strokeWidth="2.2" />
          <ellipse cx="81" cy="68" rx="14" ry="15" fill="#F59E0B" stroke="#78350F" strokeWidth="2.2" />
          <circle cx="77" cy="44" r="1.8" fill="#1E293B" />
          <circle cx="85" cy="44" r="1.8" fill="#1E293B" />
          <ellipse cx="81" cy="49" rx="4" ry="3" fill="#FEF3C7" />
          {/* Ô tô đồ chơi bên trái */}
          <path d="M24 72 L30 56 H54 L60 72 Z" fill={secondary} stroke="#9F1239" strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="20" y="68" width="44" height="14" rx="5" fill={primary} stroke="#9F1239" strokeWidth="2.2" />
          <circle cx="31" cy="83" r="6" fill="#1E293B" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="53" cy="83" r="6" fill="#1E293B" stroke="#FFFFFF" strokeWidth="2" />
        </g>
      );
    case 'tap2-hai-nam':
      return (
        <g>
          {/* Thảm cỏ */}
          <path d="M18 82 Q60 74 102 82 L102 104 H18 Z" fill="#86EFAC" />
          {/* Nấm nhỏ trái */}
          <rect x="33" y="62" width="10" height="18" rx="4" fill="#FEF3C7" stroke="#92400E" strokeWidth="2" />
          <path d="M24 64 C24 48 52 48 52 64 Z" fill="#FBBF24" stroke="#92400E" strokeWidth="2" />
          {/* Nấm lớn giữa */}
          <rect x="54" y="54" width="14" height="28" rx="5" fill="#FFFBEB" stroke="#78350F" strokeWidth="2.2" />
          <path d="M38 56 C38 30 84 30 84 56 Z" fill="#EF4444" stroke="#991B1B" strokeWidth="2.4" />
          <circle cx="52" cy="44" r="3.5" fill="#FFFFFF" />
          <circle cx="67" cy="41" r="3" fill="#FFFFFF" />
          <circle cx="61" cy="50" r="2.5" fill="#FFFFFF" />
          {/* Nấm nhỏ phải */}
          <rect x="78" y="64" width="9" height="16" rx="4" fill="#FEF3C7" stroke="#92400E" strokeWidth="2" />
          <path d="M70 66 C70 52 95 52 95 66 Z" fill={secondary} stroke="#166534" strokeWidth="2" />
        </g>
      );
    case 'tap2-dua-ong-ve-to':
    default:
      return (
        <g>
          {/* Tổ ong vàng */}
          <ellipse cx="78" cy="52" rx="16" ry="20" fill="#F59E0B" stroke="#92400E" strokeWidth="2.4" />
          <path d="M64 46 H92 M63 54 H93 M66 62 H90" stroke="#92400E" strokeWidth="2" />
          <circle cx="78" cy="59" r="5" fill="#78350F" />
          {/* Đồng hồ nhỏ */}
          <circle cx="40" cy="72" r="15" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.6" />
          <line x1="40" y1="72" x2="40" y2="62" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="40" y1="72" x2="48" y2="72" stroke="#D97706" strokeWidth="2.4" strokeLinecap="round" />
          {/* Chú ong chăm chỉ */}
          <ellipse cx="42" cy="41" rx="7" ry="10" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="1.6" />
          <ellipse cx="44" cy="48" rx="13" ry="9" fill="#FACC15" stroke="#78350F" strokeWidth="2.2" />
          <line x1="41" y1="40" x2="41" y2="56" stroke="#1E293B" strokeWidth="2.8" />
          <line x1="48" y1="40" x2="48" y2="56" stroke="#1E293B" strokeWidth="2.8" />
          <circle cx="36" cy="47" r="1.8" fill="#1E293B" />
        </g>
      );
  }
}

export function CircularGameBadge({
  gameId,
  status,
  size = 'md',
  glowEffect = false,
}: {
  gameId: string;
  status: GameBadgeStatus;
  size?: 'sm' | 'md' | 'lg';
  glowEffect?: boolean;
}) {
  const cfg = getGameBadgeConfig(gameId);
  const primary = cfg?.primaryColor ?? '#0284C7';
  const secondary = cfg?.secondaryColor ?? '#38BDF8';
  const softTint = cfg?.softTint ?? '#E0F2FE';

  const outerDim =
    size === 'sm'
      ? 'w-20 h-20'
      : size === 'lg'
        ? 'w-36 h-36 sm:w-40 sm:h-40'
        : 'w-24 h-24 sm:w-28 sm:h-28';

  const rimClass =
    status === 'upgraded'
      ? 'bg-gradient-to-br from-amber-300 via-yellow-200 to-amber-500 p-1.5 shadow-lg shadow-amber-300/60'
      : status === 'unlocked'
        ? 'bg-gradient-to-br from-slate-200 via-white to-slate-400 p-1.5 shadow-md shadow-sky-200/60'
        : 'bg-gradient-to-br from-slate-200 to-slate-300 p-1.5 shadow-2xs';

  return (
    <div className="relative inline-flex items-center justify-center select-none">
      {/* Hiệu ứng ánh sáng nhẹ tỏa ra khi huy hiệu đã mở khóa / vừa nhận */}
      {(status !== 'locked' || glowEffect) && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-2 rounded-full blur-md transition-opacity ${
            status === 'upgraded'
              ? 'bg-amber-300/45'
              : status === 'unlocked'
                ? 'bg-sky-300/35'
                : 'bg-amber-200/40'
          }`}
        />
      )}

      {/* Vương miện / ngôi sao vàng phía trên khi ĐÃ CHINH PHỤC (trạng thái 3) */}
      {status === 'upgraded' && (
        <span
          aria-hidden="true"
          className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 w-8 h-8 rounded-full bg-gradient-to-b from-yellow-300 to-amber-500 border-2 border-white text-amber-950 shadow-md flex items-center justify-center"
        >
          <Crown className="w-4 h-4 fill-amber-100" />
        </span>
      )}

      {/* Thân huy hiệu hình tròn có viền nổi */}
      <div className={`relative z-10 rounded-full ${outerDim} ${rimClass}`}>
        <div
          className="relative w-full h-full rounded-full overflow-hidden border-2 border-white/90 flex items-center justify-center"
          style={{
            background:
              status === 'locked'
                ? '#F1F5F9'
                : `radial-gradient(circle at 30% 25%, #FFFFFF 0%, ${softTint} 68%, #FFFFFF 100%)`,
          }}
        >
          {/* Vệt sáng chéo nhẹ kiểu huy hiệu sưu tập */}
          {status !== 'locked' && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-1/2 -left-1/4 w-2/3 h-[200%] bg-white/35 rotate-25"
            />
          )}

          <svg
            viewBox="0 0 120 120"
            aria-hidden="true"
            className={`w-full h-full relative z-10 transition-all ${
              status === 'locked' ? 'grayscale opacity-75' : ''
            }`}
          >
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke={status === 'locked' ? '#CBD5E1' : primary}
              strokeOpacity={status === 'locked' ? 0.8 : 0.28}
              strokeWidth="2.5"
              strokeDasharray={status === 'locked' ? '4 4' : undefined}
            />
            {renderBadgeMotifSvg(gameId, primary, secondary)}
          </svg>
        </div>
      </div>

      {/* Ổ khóa nhỏ khi CHƯA KHÁM PHÁ (trạng thái 1) */}
      {status === 'locked' && (
        <span
          aria-label="Huy hiệu chưa mở khóa"
          className="absolute -bottom-1 -right-1 z-20 w-7 h-7 rounded-full bg-slate-600 border-2 border-white text-white shadow-sm flex items-center justify-center"
        >
          <Lock className="w-3.5 h-3.5" />
        </span>
      )}
    </div>
  );
}

/**
 * Huy chương / Cúp vàng / Vương miện cho 6 DANH HIỆU ĐẶC BIỆT (Mục 8).
 */
export function SpecialMilestoneMedal({
  awardType = 'medal',
  earned,
  size = 'md',
}: {
  awardType?: 'trophy' | 'medal' | 'crown';
  earned: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  const boxSize =
    size === 'sm' ? 'w-16 h-16' : size === 'lg' ? 'w-28 h-28' : 'w-20 h-20 sm:w-24 sm:h-24';

  return (
    <div className="relative inline-flex items-center justify-center">
      {earned && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1.5 rounded-full bg-amber-300/45 blur-md"
        />
      )}
      <div
        className={`relative z-10 rounded-full p-1.5 ${boxSize} ${
          earned
            ? 'bg-gradient-to-br from-amber-300 via-yellow-100 to-amber-500 shadow-lg shadow-amber-200/70'
            : 'bg-slate-200 shadow-2xs'
        }`}
      >
        <div
          className={`w-full h-full rounded-full border-2 border-white flex items-center justify-center ${
            earned
              ? 'bg-gradient-to-b from-amber-50 via-yellow-50 to-purple-50'
              : 'bg-slate-100'
          }`}
        >
          <svg
            viewBox="0 0 80 80"
            aria-hidden="true"
            className={`w-4/5 h-4/5 ${earned ? '' : 'grayscale opacity-65'}`}
          >
            {awardType === 'trophy' ? (
              <g>
                <path
                  d="M22 18 H58 V36 C58 47 50 54 40 54 C30 54 22 47 22 36 Z"
                  fill="#FBBF24"
                  stroke="#B45309"
                  strokeWidth="2.5"
                />
                <path
                  d="M22 23 H14 C13 33 17 38 23 38"
                  stroke="#B45309"
                  strokeWidth="2.4"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d="M58 23 H66 C67 33 63 38 57 38"
                  stroke="#B45309"
                  strokeWidth="2.4"
                  fill="none"
                  strokeLinecap="round"
                />
                <rect x="36" y="54" width="8" height="9" fill="#D97706" />
                <rect x="26" y="62" width="28" height="7" rx="3" fill="#B45309" />
                <path
                  d="M40 26 L43 32 L49 33 L44 37 L45 43 L40 40 L35 43 L36 37 L31 33 L37 32 Z"
                  fill="#FFFFFF"
                />
              </g>
            ) : awardType === 'crown' ? (
              <g>
                <path
                  d="M14 54 L18 26 L30 39 L40 20 L50 39 L62 26 L66 54 Z"
                  fill="#FACC15"
                  stroke="#B45309"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                <rect x="14" y="54" width="52" height="9" rx="4" fill="#A855F7" stroke="#6B21A8" strokeWidth="2" />
                <circle cx="18" cy="24" r="3.5" fill="#EC4899" />
                <circle cx="40" cy="18" r="4" fill="#0EA5E9" />
                <circle cx="62" cy="24" r="3.5" fill="#EC4899" />
              </g>
            ) : (
              <g>
                {/* Ruy băng tím + huy chương vàng */}
                <path d="M28 12 L36 30 H24 L18 12 Z" fill="#9333EA" />
                <path d="M52 12 L44 30 H56 L62 12 Z" fill="#A855F7" />
                <circle cx="40" cy="46" r="20" fill="#FACC15" stroke="#B45309" strokeWidth="2.6" />
                <circle cx="40" cy="46" r="14" fill="#FDE047" />
                <path
                  d="M40 35 L43 42 L51 43 L45 48 L47 56 L40 52 L33 56 L35 48 L29 43 L37 42 Z"
                  fill="#FFFFFF"
                />
              </g>
            )}
          </svg>
        </div>
      </div>
    </div>
  );
}

/**
 * Khung hình đám mây mềm mại cuối trang với TOBI ôm ngôi sao vàng (Mục 16).
 */
export function TobiCloudEncouragement({
  onExploreGames,
}: {
  onExploreGames: () => void;
}) {
  return (
    <section
      aria-label="Lời động viên từ TOBI"
      className="relative rounded-[42px] bg-gradient-to-br from-[#EFF6FF] via-[#FAF5FF] to-[#FEFCE8] border-2 border-purple-200/90 p-6 sm:p-9 shadow-md overflow-hidden"
    >
      {/* Mây tròn trang trí mềm mại ở các góc */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 -left-10 w-36 h-36 rounded-full bg-white/75"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-12 -right-8 w-44 h-44 rounded-full bg-amber-100/60"
      />

      <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-3 shrink-0">
          <TobiMascot mood="complete" size="md" floating />
          <div className="relative flex flex-col items-center">
            <span className="w-16 h-16 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 border-4 border-white shadow-md flex items-center justify-center">
              <Star className="w-9 h-9 text-white fill-white" />
            </span>
            <Sparkles className="w-5 h-5 text-purple-500 -mt-2" aria-hidden="true" />
          </div>
        </div>

        <div className="flex-1 text-center md:text-left space-y-1.5">
          <p className="font-display text-lg sm:text-xl font-black text-sky-950 leading-snug">
            MỖI NGÔI SAO LÀ MỘT SỰ CỐ GẮNG.
          </p>
          <p className="font-display text-lg sm:text-xl font-black text-purple-900 leading-snug">
            MỖI HUY HIỆU LÀ MỘT BƯỚC TIẾN.
          </p>
          <p className="font-display text-lg sm:text-xl font-black text-amber-700 leading-snug">
            TÔ BI LUÔN TỰ HÀO VỀ BẠN!
          </p>
        </div>

        <button
          type="button"
          onClick={onExploreGames}
          className="min-h-[54px] px-7 py-3.5 rounded-full bg-gradient-to-r from-sky-600 via-blue-600 to-purple-600 hover:from-sky-700 hover:to-purple-700 active:scale-[0.98] text-white font-display font-black text-base sm:text-lg shadow-md transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          TIẾP TỤC KHÁM PHÁ
        </button>
      </div>
    </section>
  );
}
