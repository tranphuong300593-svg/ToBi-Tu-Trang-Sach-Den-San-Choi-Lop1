/**
 * HỆ THỐNG QUẢN LÝ TÀI NGUYÊN TẬP TRUNG (ẢNH & VIDEO)
 * ----------------------------------------------------
 * Toàn bộ tài nguyên hình ảnh và video chính thức được lưu tại:
 *   src/assets/media/
 *
 * - 18 tệp ảnh chính thức (banner-header, banner-footer, banner-toan-tap-1, banner-toan-tap-2,
 *   banner-thanh-tich, banner-phu-huynh và game-01 -> game-12) được nạp trực tiếp dạng module tĩnh
 *   để Vite đóng gói bền vững khi tải lại trang và triển khai.
 * - Các tệp bổ sung sau này (tobi.png, tobi-intro-poster.png, tobi-intro.mp4, guide-01.mp4 -> guide-12.mp4)
 *   sẽ được tự động nhận diện ngay khi đưa vào thư mục src/assets/media/.
 */

import bannerHeaderImg from '../assets/media/banner-header.webp';
import bannerFooterImg from '../assets/media/banner-footer.webp';
import bannerToanTap1Img from '../assets/media/banner-toan-tap-1.webp';
import bannerToanTap2Img from '../assets/media/banner-toan-tap-2.webp';
import bannerThanhTichImg from '../assets/media/banner-thanh-tich.webp';
import bannerPhuHuynhImg from '../assets/media/banner-phu-huynh.webp';
import game01Img from '../assets/media/game-01.webp';
import game02Img from '../assets/media/game-02.webp';
import game03Img from '../assets/media/game-03.webp';
import game04Img from '../assets/media/game-04.webp';
import game05Img from '../assets/media/game-05.webp';
import game06Img from '../assets/media/game-06.webp';
import game07Img from '../assets/media/game-07.webp';
import game08Img from '../assets/media/game-08.webp';
import game09Img from '../assets/media/game-09.webp';
import game10Img from '../assets/media/game-10.webp';
import game11Img from '../assets/media/game-11.webp';
import game12Img from '../assets/media/game-12.webp';

export interface MediaAssetEntry {
  key: string;
  fileName: string;
  type: 'image' | 'video';
  aspectRatio: '16:9' | '4:3' | '1:1' | 'auto';
  description: string;
  /** URL thực tế của tài nguyên đã đóng gói (null nếu chưa cung cấp tệp) */
  src: string | null;
}

// Tự động quét thêm các tệp bổ sung sau này (video mp4, tobi.png, poster...) trong src/assets/media/
const discoveredOptionalFiles = import.meta.glob(
  '/src/assets/media/{tobi,tobi-intro-poster,tobi-intro,guide-*}.{png,jpg,jpeg,webp,mp4,webm}',
  {
    eager: true,
    query: '?url',
    import: 'default',
  }
) as Record<string, string>;

function resolveOptionalAssetUrl(fileName: string): string | null {
  const exactPath = `/src/assets/media/${fileName}`;
  if (discoveredOptionalFiles[exactPath]) {
    return discoveredOptionalFiles[exactPath];
  }
  const baseName = fileName.replace(/\.[^.]+$/, '');
  const matchedKey = Object.keys(discoveredOptionalFiles).find((path) => {
    const filePart = path.split('/').pop() ?? '';
    return filePart.replace(/\.[^.]+$/, '') === baseName;
  });
  return matchedKey ? discoveredOptionalFiles[matchedKey] : null;
}

export const MEDIA_ASSET_MANIFEST: Record<string, MediaAssetEntry> = {
  // Ảnh & video chung
  'banner-header': {
    key: 'banner-header',
    fileName: 'banner-header.webp',
    type: 'image',
    aspectRatio: '16:9',
    description: 'Banner đầu trang: Cô Phượng, TOBI, Trường Tiểu học Trần Đại Nghĩa và tên website',
    src: bannerHeaderImg,
  },
  'banner-footer': {
    key: 'banner-footer',
    fileName: 'banner-footer.webp',
    type: 'image',
    aspectRatio: '16:9',
    description: 'Banner chân trang: Cô Phượng và TOBI cùng thông điệp Chúc các em học tốt!',
    src: bannerFooterImg,
  },
  'banner-toan-tap-1': {
    key: 'banner-toan-tap-1',
    fileName: 'banner-toan-tap-1.webp',
    type: 'image',
    aspectRatio: 'auto',
    description: 'Banner tiêu đề kho trò chơi Toán 1 – Tập một',
    src: bannerToanTap1Img,
  },
  'banner-toan-tap-2': {
    key: 'banner-toan-tap-2',
    fileName: 'banner-toan-tap-2.webp',
    type: 'image',
    aspectRatio: 'auto',
    description: 'Banner tiêu đề kho trò chơi Toán 1 – Tập hai',
    src: bannerToanTap2Img,
  },
  'banner-thanh-tich': {
    key: 'banner-thanh-tich',
    fileName: 'banner-thanh-tich.webp',
    type: 'image',
    aspectRatio: 'auto',
    description: 'Banner đầu trang riêng Thành tích của em',
    src: bannerThanhTichImg,
  },
  'banner-phu-huynh': {
    key: 'banner-phu-huynh',
    fileName: 'banner-phu-huynh.webp',
    type: 'image',
    aspectRatio: 'auto',
    description: 'Banner đầu trang riêng Góc phụ huynh – Đồng hành cùng con',
    src: bannerPhuHuynhImg,
  },
  tobi: {
    key: 'tobi',
    fileName: 'tobi.png',
    type: 'image',
    aspectRatio: '1:1',
    description: 'Nhân vật đồng hành rô-bốt TOBI',
    src: resolveOptionalAssetUrl('tobi.png'),
  },
  'tobi-intro-poster': {
    key: 'tobi-intro-poster',
    fileName: 'tobi-intro-poster.png',
    type: 'image',
    aspectRatio: '16:9',
    description: 'Ảnh đại diện video TOBI giới thiệu website',
    src: resolveOptionalAssetUrl('tobi-intro-poster.png'),
  },
  'tobi-intro': {
    key: 'tobi-intro',
    fileName: 'GIOI_THIEU_a328ab94.mp4',
    type: 'video',
    aspectRatio: '16:9',
    description: 'Video giới thiệu nhân vật TOBI – Cùng TOBI khám phá thế giới Toán học',
    src: '/assets/aistudio/GIOI_THIEU_a328ab94.mp4',
  },

  // Ảnh đại diện 12 trò chơi (Toán 1 – Tập một: 01 -> 06, Toán 1 – Tập hai: 07 -> 12)
  'game-01': {
    key: 'game-01',
    fileName: 'game-01.webp',
    type: 'image',
    aspectRatio: '4:3',
    description: 'Ảnh đại diện trò chơi 01: Nhặt trứng',
    src: game01Img,
  },
  'game-02': {
    key: 'game-02',
    fileName: 'game-02.webp',
    type: 'image',
    aspectRatio: '4:3',
    description: 'Ảnh đại diện trò chơi 02: Cầu thang – Cầu trượt (Tập một)',
    src: game02Img,
  },
  'game-03': {
    key: 'game-03',
    fileName: 'game-03.webp',
    type: 'image',
    aspectRatio: '4:3',
    description: 'Ảnh đại diện trò chơi 03: Cặp thẻ anh em',
    src: game03Img,
  },
  'game-04': {
    key: 'game-04',
    fileName: 'game-04.webp',
    type: 'image',
    aspectRatio: '4:3',
    description: 'Ảnh đại diện trò chơi 04: Câu cá',
    src: game04Img,
  },
  'game-05': {
    key: 'game-05',
    fileName: 'game-05.webp',
    type: 'image',
    aspectRatio: '4:3',
    description: 'Ảnh đại diện trò chơi 05: Chọn tấm thẻ nào?',
    src: game05Img,
  },
  'game-06': {
    key: 'game-06',
    fileName: 'game-06.webp',
    type: 'image',
    aspectRatio: '4:3',
    description: 'Ảnh đại diện trò chơi 06: Bắt gà',
    src: game06Img,
  },
  'game-07': {
    key: 'game-07',
    fileName: 'game-07.webp',
    type: 'image',
    aspectRatio: '4:3',
    description: 'Ảnh đại diện trò chơi 07: Đường đến Đảo giấu vàng',
    src: game07Img,
  },
  'game-08': {
    key: 'game-08',
    fileName: 'game-08.webp',
    type: 'image',
    aspectRatio: '4:3',
    description: 'Ảnh đại diện trò chơi 08: Cánh cụt câu cá',
    src: game08Img,
  },
  'game-09': {
    key: 'game-09',
    fileName: 'game-09.webp',
    type: 'image',
    aspectRatio: '4:3',
    description: 'Ảnh đại diện trò chơi 09: Cầu thang – Cầu trượt (Tập hai)',
    src: game09Img,
  },
  'game-10': {
    key: 'game-10',
    fileName: 'game-10.webp',
    type: 'image',
    aspectRatio: '4:3',
    description: 'Ảnh đại diện trò chơi 10: Lấy đồ chơi nào?',
    src: game10Img,
  },
  'game-11': {
    key: 'game-11',
    fileName: 'game-11.webp',
    type: 'image',
    aspectRatio: '4:3',
    description: 'Ảnh đại diện trò chơi 11: Hái nấm',
    src: game11Img,
  },
  'game-12': {
    key: 'game-12',
    fileName: 'game-12.webp',
    type: 'image',
    aspectRatio: '4:3',
    description: 'Ảnh đại diện trò chơi 12: Đưa ong về tổ',
    src: game12Img,
  },

  // Video hướng dẫn 12 trò chơi
  'guide-01': {
    key: 'guide-01',
    fileName: 'H__ng_d_n_tr__ch_i_Nh_t_tr_ng_fbd7ca88.mp4',
    type: 'video',
    aspectRatio: '16:9',
    description: 'Video TOBI hướng dẫn trò chơi 01: Nhặt trứng',
    src: '/assets/aistudio/H__ng_d_n_tr__ch_i_Nh_t_tr_ng_fbd7ca88.mp4',
  },
  'guide-02': {
    key: 'guide-02',
    fileName: 'H__ng_d_n_tr__C_u_thang_c_u_tr__t_T_p_1_e74bcfd0.mp4',
    type: 'video',
    aspectRatio: '16:9',
    description: 'Video TOBI hướng dẫn trò chơi 02: Cầu thang – Cầu trượt (Tập một)',
    src: '/assets/aistudio/H__ng_d_n_tr__C_u_thang_c_u_tr__t_T_p_1_e74bcfd0.mp4',
  },
  'guide-03': {
    key: 'guide-03',
    fileName: 'video_h__ng_d_n_C_p_th__anh_em_0c39c0ac.mp4',
    type: 'video',
    aspectRatio: '16:9',
    description: 'Video TOBI hướng dẫn trò chơi 03: Cặp tấm thẻ anh em',
    src: '/assets/aistudio/video_h__ng_d_n_C_p_th__anh_em_0c39c0ac.mp4',
  },
  'guide-04': {
    key: 'guide-04',
    fileName: 'video_hd_C_u_c__8cd0adbf.mp4',
    type: 'video',
    aspectRatio: '16:9',
    description: 'Video TOBI hướng dẫn trò chơi 04: Câu cá',
    src: '/assets/aistudio/video_hd_C_u_c__8cd0adbf.mp4',
  },
  'guide-05': {
    key: 'guide-05',
    fileName: 'video_hd_Ch_n_t_n_th__n_o_108d1c79.mp4',
    type: 'video',
    aspectRatio: '16:9',
    description: 'Video TOBI hướng dẫn trò chơi 05: Chọn tấm thẻ nào?',
    src: '/assets/aistudio/video_hd_Ch_n_t_n_th__n_o_108d1c79.mp4',
  },
  'guide-06': {
    key: 'guide-06',
    fileName: 'h__ng_d_n_tr__B_t_g__8b43645e.mp4',
    type: 'video',
    aspectRatio: '16:9',
    description: 'Video TOBI hướng dẫn trò chơi 06: Bắt gà',
    src: '/assets/aistudio/h__ng_d_n_tr__B_t_g__8b43645e.mp4',
  },
  'guide-07': {
    key: 'guide-07',
    fileName: 'h__ng_d_n____ng___n___o_gi_u_v_ng_9d60b3cd.mp4',
    type: 'video',
    aspectRatio: '16:9',
    description: 'Video TOBI hướng dẫn trò chơi 07: Đường đến Đảo giấu vàng',
    src: '/assets/aistudio/h__ng_d_n____ng___n___o_gi_u_v_ng_9d60b3cd.mp4',
  },
  'guide-08': {
    key: 'guide-08',
    fileName: 'video_hd_tr__C_nh_c_t_c_u_c__65d822fe.mp4',
    type: 'video',
    aspectRatio: '16:9',
    description: 'Video TOBI hướng dẫn trò chơi 08: Cánh cụt câu cá',
    src: '/assets/aistudio/video_hd_tr__C_nh_c_t_c_u_c__65d822fe.mp4',
  },
  'guide-09': {
    key: 'guide-09',
    fileName: 'video_hd_C_u_thang_c_u_tr__t_t_p_2_e4a29cef.mp4',
    type: 'video',
    aspectRatio: '16:9',
    description: 'Video TOBI hướng dẫn trò chơi 09: Cầu thang – Cầu trượt (Tập hai)',
    src: '/assets/aistudio/video_hd_C_u_thang_c_u_tr__t_t_p_2_e4a29cef.mp4',
  },
  'guide-10': {
    key: 'guide-10',
    fileName: 'video_h__ng_d_n_L_y____ch_i_n_o_e82b4ece.mp4',
    type: 'video',
    aspectRatio: '16:9',
    description: 'Video TOBI hướng dẫn trò chơi 10: Lấy đồ chơi nào?',
    src: '/assets/aistudio/video_h__ng_d_n_L_y____ch_i_n_o_e82b4ece.mp4',
  },
  'guide-11': {
    key: 'guide-11',
    fileName: 'h__ng_d_n_tr__H_i_n_m_278a1f74.mp4',
    type: 'video',
    aspectRatio: '16:9',
    description: 'Video TOBI hướng dẫn trò chơi 11: Hái nấm',
    src: '/assets/aistudio/h__ng_d_n_tr__H_i_n_m_278a1f74.mp4',
  },
  'guide-12': {
    key: 'guide-12',
    fileName: 'h__ng_d_n_tr____a_ong_v__t__7c4bb167.mp4',
    type: 'video',
    aspectRatio: '16:9',
    description: 'Video TOBI hướng dẫn trò chơi 12: Đưa ong về tổ',
    src: '/assets/aistudio/h__ng_d_n_tr____a_ong_v__t__7c4bb167.mp4',
  },
};

export function getMediaAsset(key: string): MediaAssetEntry {
  const entry = MEDIA_ASSET_MANIFEST[key];
  if (entry) {
    return entry;
  }
  return {
    key,
    fileName: `${key}.png`,
    type: 'image',
    aspectRatio: '4:3',
    description: key,
    src: null,
  };
}
