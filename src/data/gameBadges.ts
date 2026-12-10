export interface GameBadgeConfig {
  gameId: string;
  order: number;
  volume: 1 | 2;
  badgeTitle: string;
  gameTitle: string;
  motifDescription: string;
  primaryColor: string;
  secondaryColor: string;
  softTint: string;
}

export const GAME_BADGES: readonly GameBadgeConfig[] = [
  // TOÁN 1 – TẬP 1
  {
    gameId: 'tap1-nhat-trung',
    order: 1,
    volume: 1,
    badgeTitle: 'BÉ NHẶT TRỨNG TÀI BA',
    gameTitle: 'Nhặt trứng',
    motifDescription: 'Giỏ trứng và những quả trứng đáng yêu',
    primaryColor: '#F59E0B',
    secondaryColor: '#EA580C',
    softTint: '#FEF3C7',
  },
  {
    gameId: 'tap1-cau-thang-cau-truot',
    order: 2,
    volume: 1,
    badgeTitle: 'NHÀ LEO NÚI NHÍ',
    gameTitle: 'Cầu thang – Cầu trượt',
    motifDescription: 'Cầu thang, cầu trượt và lá cờ',
    primaryColor: '#16A34A',
    secondaryColor: '#22C55E',
    softTint: '#DCFCE7',
  },
  {
    gameId: 'tap1-cap-the-anh-em',
    order: 3,
    volume: 1,
    badgeTitle: 'BẬC THẦY GHÉP THẺ',
    gameTitle: 'Cặp tấm thẻ anh em',
    motifDescription: 'Hai tấm thẻ Toán học',
    primaryColor: '#EC4899',
    secondaryColor: '#F472B6',
    softTint: '#FCE7F3',
  },
  {
    gameId: 'tap1-cau-ca',
    order: 4,
    volume: 1,
    badgeTitle: 'TAY CÂU CỪ KHÔI',
    gameTitle: 'Câu cá',
    motifDescription: 'Cần câu và chú cá vàng',
    primaryColor: '#0284C7',
    secondaryColor: '#0EA5E9',
    softTint: '#E0F2FE',
  },
  {
    gameId: 'tap1-chon-tam-the-nao',
    order: 5,
    volume: 1,
    badgeTitle: 'SIÊU SAO TÍNH NHẨM',
    gameTitle: 'Chọn tấm thẻ nào?',
    motifDescription: 'Thẻ phép tính và ngôi sao',
    primaryColor: '#9333EA',
    secondaryColor: '#A855F7',
    softTint: '#F3E8FF',
  },
  {
    gameId: 'tap1-bat-ga',
    order: 6,
    volume: 1,
    badgeTitle: 'NÔNG DÂN TÀI BA',
    gameTitle: 'Bắt gà',
    motifDescription: 'Chú gà con và giỏ đựng',
    primaryColor: '#EA580C',
    secondaryColor: '#EF4444',
    softTint: '#FFEDD5',
  },

  // TOÁN 1 – TẬP 2
  {
    gameId: 'tap2-duong-den-dao-giau-vang',
    order: 7,
    volume: 2,
    badgeTitle: 'NHÀ THÁM HIỂM NHÍ',
    gameTitle: 'Đường đến Đảo giấu vàng',
    motifDescription: 'Rương kho báu, bản đồ và đồng tiền vàng',
    primaryColor: '#D97706',
    secondaryColor: '#FACC15',
    softTint: '#FEF9C3',
  },
  {
    gameId: 'tap2-canh-cut-cau-ca',
    order: 8,
    volume: 2,
    badgeTitle: 'BẠN CỦA CÁNH CỤT',
    gameTitle: 'Cánh cụt câu cá',
    motifDescription: 'Chú cánh cụt và cá',
    primaryColor: '#0EA5E9',
    secondaryColor: '#38BDF8',
    softTint: '#E0F2FE',
  },
  {
    gameId: 'tap2-cau-thang-cau-truot',
    order: 9,
    volume: 2,
    badgeTitle: 'NHÀ CHINH PHỤC',
    gameTitle: 'Cầu thang – Cầu trượt',
    motifDescription: 'Cầu thang và cúp chiến thắng',
    primaryColor: '#0D9488',
    secondaryColor: '#14B8A6',
    softTint: '#CCFBF1',
  },
  {
    gameId: 'tap2-lay-do-choi-nao',
    order: 10,
    volume: 2,
    badgeTitle: 'BÉ SƯU TẦM ĐỒ CHƠI',
    gameTitle: 'Lấy đồ chơi nào?',
    motifDescription: 'Ô tô và gấu bông',
    primaryColor: '#F97316',
    secondaryColor: '#FB7185',
    softTint: '#FFE4E6',
  },
  {
    gameId: 'tap2-hai-nam',
    order: 11,
    volume: 2,
    badgeTitle: 'NHÀ KHÁM PHÁ RỪNG XANH',
    gameTitle: 'Hái nấm',
    motifDescription: 'Những cây nấm nhiều màu sắc',
    primaryColor: '#15803D',
    secondaryColor: '#4ADE80',
    softTint: '#DCFCE7',
  },
  {
    gameId: 'tap2-dua-ong-ve-to',
    order: 12,
    volume: 2,
    badgeTitle: 'ONG VÀNG CHĂM CHỈ',
    gameTitle: 'Đưa ong về tổ',
    motifDescription: 'Chú ong, tổ ong và đồng hồ',
    primaryColor: '#EAB308',
    secondaryColor: '#F59E0B',
    softTint: '#FEF3C7',
  },
] as const;

export const GAME_BADGE_MAP: Readonly<Record<string, GameBadgeConfig>> = Object.fromEntries(
  GAME_BADGES.map((b) => [b.gameId, b])
);

export function getGameBadgeConfig(gameId: string): GameBadgeConfig | undefined {
  return GAME_BADGE_MAP[gameId];
}
