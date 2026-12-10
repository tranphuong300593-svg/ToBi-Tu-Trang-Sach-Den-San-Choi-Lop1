/**
 * Bộ tổng hợp NHẠC NỀN không lời bằng Web Audio API cho toàn bộ 12 trò chơi Toán 1.
 * - Giai điệu nguyên bản vui tươi, trong sáng, tiết tấu vừa phải (86–102 BPM), không trống mạnh, không gây căng thẳng.
 * - Âm sắc nhẹ nhàng: Piano, Ukulele, Marimba, Chuông gỗ (Woodblock) và Chuông nhỏ (Celesta).
 * - Lặp mượt mà (lookahead scheduler), tự động đi qua Music Gain + Audio Ducking của gameAudioMaster.
 * - Chỉ phát khi người chơi thực sự đang ở trong màn chơi (stage === 'playing' && chưa thắng),
 *   không khởi động lại khi đổi lượt, tự tắt êm khi chiến thắng hoặc rời bàn chơi.
 */
import { useEffect } from 'react';
import { gameAudioMaster } from './gameAudioMaster';

export type BgmTimbre = 'piano' | 'ukulele' | 'marimba' | 'celesta';

export interface BgmTheme {
  id: string;
  label: string;
  bpm: number;
  leadTimbre: BgmTimbre;
  padTimbre: BgmTimbre;
  useWoodTick: boolean;
  /** 16 nốt theo thang nhịp 8th-note (0 = nghỉ, >0 = tần số Hz) */
  melody: number[];
  /** 16 nốt đệm nhẹ nhàng (0 = nghỉ) */
  harmony: number[];
  /** 16 nốt bass trầm ấm nhẹ (0 = nghỉ) */
  bass: number[];
}

// Tần số nốt nhạc chuẩn (quãng C4 – A5 êm dịu, sáng trong)
const N = {
  _: 0,
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  Fs3: 185.0,
  G3: 196.0,
  A3: 220.0,
  Bb3: 233.08,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  Fs4: 369.99,
  G4: 392.0,
  A4: 440.0,
  Bb4: 466.16,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  Fs5: 739.99,
  G5: 783.99,
  A5: 880.0,
};

export const BGM_THEMES: Record<string, BgmTheme> = {
  // 1. Nhặt trứng – Trang trại gà vui tươi, nhẹ nhàng (C major, 94 BPM)
  'tap1-nhat-trung': {
    id: 'tap1-nhat-trung',
    label: 'Trang trại vui tươi',
    bpm: 94,
    leadTimbre: 'ukulele',
    padTimbre: 'marimba',
    useWoodTick: true,
    melody: [
      N.E5, N.G5, N.E5, N.C5, N.D5, N.E5, N.G5, N._,
      N.A5, N.G5, N.E5, N.D5, N.C5, N.D5, N.E5, N._,
      N.G5, N.E5, N.C5, N.D5, N.E5, N.G5, N.A5, N._,
      N.G5, N.E5, N.D5, N.C5, N.D5, N.E5, N.C5, N._,
    ],
    harmony: [
      N.C4, N._, N.G4, N._, N.G4, N._, N.D4, N._,
      N.F4, N._, N.C4, N._, N.G4, N._, N.C4, N._,
      N.E4, N._, N.C4, N._, N.G4, N._, N.F4, N._,
      N.E4, N._, N.G4, N._, N.G4, N._, N.E4, N._,
    ],
    bass: [
      N.C3, N._, N._, N._, N.G3, N._, N._, N._,
      N.F3, N._, N._, N._, N.G3, N._, N._, N._,
      N.C3, N._, N._, N._, N.G3, N._, N.F3, N._,
      N.C3, N._, N.G3, N._, N.C3, N._, N._, N._,
    ],
  },

  // 2. Cầu thang – Cầu trượt Tập 1 – Nhí nhảnh, dễ thương (G major, 96 BPM)
  'tap1-cau-thang-cau-truot': {
    id: 'tap1-cau-thang-cau-truot',
    label: 'Nhí nhảnh dễ thương',
    bpm: 96,
    leadTimbre: 'marimba',
    padTimbre: 'piano',
    useWoodTick: true,
    melody: [
      N.G4, N.B4, N.D5, N.G5, N.E5, N.D5, N.B4, N._,
      N.C5, N.E5, N.D5, N.B4, N.A4, N.B4, N.G4, N._,
      N.D5, N.E5, N.G5, N.E5, N.D5, N.B4, N.A4, N._,
      N.B4, N.D5, N.E5, N.D5, N.B4, N.A4, N.G4, N._,
    ],
    harmony: [
      N.G4, N._, N.D4, N._, N.C4, N._, N.G4, N._,
      N.E4, N._, N.G4, N._, N.D4, N._, N.G4, N._,
      N.B4, N._, N.G4, N._, N.D4, N._, N.D4, N._,
      N.G4, N._, N.C4, N._, N.D4, N._, N.G4, N._,
    ],
    bass: [
      N.G3, N._, N._, N._, N.C3, N._, N._, N._,
      N.A3, N._, N._, N._, N.D3, N._, N.G3, N._,
      N.G3, N._, N.C3, N._, N.G3, N._, N.D3, N._,
      N.G3, N._, N.C3, N._, N.D3, N._, N.G3, N._,
    ],
  },

  // 3. Cặp tấm thẻ anh em – Dịu nhẹ, tập trung suy nghĩ (F major, 86 BPM)
  'tap1-cap-the-anh-em': {
    id: 'tap1-cap-the-anh-em',
    label: 'Êm dịu suy nghĩ',
    bpm: 86,
    leadTimbre: 'piano',
    padTimbre: 'celesta',
    useWoodTick: false,
    melody: [
      N.A4, N._, N.C5, N.F5, N.E5, N._, N.C5, N._,
      N.D5, N._, N.C5, N.A4, N.G4, N._, N.A4, N._,
      N.Bb4, N._, N.A4, N.G4, N.F4, N._, N.A4, N._,
      N.C5, N._, N.D5, N.C5, N.A4, N._, N.F4, N._,
    ],
    harmony: [
      N.F4, N.A4, N.C5, N._, N.C4, N.E4, N.G4, N._,
      N.D4, N.F4, N.A4, N._, N.C4, N.E4, N.G4, N._,
      N.D4, N.Bb4, N.F4, N._, N.F4, N.A4, N.C5, N._,
      N.C4, N.G4, N.E4, N._, N.F4, N.A4, N.C4, N._,
    ],
    bass: [
      N.F3, N._, N._, N._, N.C3, N._, N._, N._,
      N.D3, N._, N._, N._, N.C3, N._, N._, N._,
      N.G3, N._, N._, N._, N.F3, N._, N._, N._,
      N.C3, N._, N._, N._, N.F3, N._, N._, N._,
    ],
  },

  // 4. Câu cá – Thư giãn, đại dương trong lành (D major, 88 BPM)
  'tap1-cau-ca': {
    id: 'tap1-cau-ca',
    label: 'Đại dương thư giãn',
    bpm: 88,
    leadTimbre: 'celesta',
    padTimbre: 'marimba',
    useWoodTick: false,
    melody: [
      N.Fs5, N._, N.D5, N.A4, N.B4, N.D5, N.E5, N._,
      N.D5, N._, N.B4, N.A4, N.Fs4, N.A4, N.B4, N._,
      N.A4, N.D5, N.Fs5, N._, N.E5, N.D5, N.B4, N._,
      N.D5, N.E5, N.Fs5, N.E5, N.D5, N._, N.D5, N._,
    ],
    harmony: [
      N.D4, N.Fs4, N.A4, N._, N.G4, N.B4, N.D4, N._,
      N.B4, N.D4, N.G4, N._, N.D4, N.Fs4, N.A4, N._,
      N.D4, N.A4, N.Fs4, N._, N.G4, N.B4, N.E4, N._,
      N.A4, N.E4, N.A4, N._, N.D4, N.Fs4, N.A4, N._,
    ],
    bass: [
      N.D3, N._, N._, N._, N.G3, N._, N._, N._,
      N.B3, N._, N._, N._, N.D3, N._, N._, N._,
      N.D3, N._, N._, N._, N.G3, N._, N._, N._,
      N.A3, N._, N._, N._, N.D3, N._, N._, N._,
    ],
  },

  // 5. Chọn tấm thẻ nào? – Vui tươi, nhịp nhẹ (C major, 98 BPM)
  'tap1-chon-tam-the-nao': {
    id: 'tap1-chon-tam-the-nao',
    label: 'Nhịp thẻ rạng rỡ',
    bpm: 98,
    leadTimbre: 'piano',
    padTimbre: 'ukulele',
    useWoodTick: true,
    melody: [
      N.C5, N.E5, N.G5, N.E5, N.F5, N.E5, N.D5, N._,
      N.D5, N.F5, N.E5, N.D5, N.C5, N.D5, N.E5, N._,
      N.C5, N.E5, N.G5, N.A5, N.G5, N.E5, N.D5, N._,
      N.E5, N.G5, N.F5, N.D5, N.C5, N._, N.C5, N._,
    ],
    harmony: [
      N.C4, N.G4, N.E4, N.G4, N.F4, N.A4, N.G4, N._,
      N.G4, N.D4, N.G4, N.B4, N.C4, N.G4, N.E4, N._,
      N.C4, N.G4, N.E4, N.F4, N.E4, N.G4, N.D4, N._,
      N.C4, N.E4, N.G4, N.D4, N.C4, N.E4, N.G4, N._,
    ],
    bass: [
      N.C3, N._, N.G3, N._, N.F3, N._, N.G3, N._,
      N.G3, N._, N.D3, N._, N.C3, N._, N.G3, N._,
      N.C3, N._, N.E3, N._, N.C3, N._, N.G3, N._,
      N.C3, N._, N.G3, N._, N.C3, N._, N._, N._,
    ],
  },

  // 6. Bắt gà – Trang trại sinh động, rộn ràng nhẹ nhàng (G major, 102 BPM)
  'tap1-bat-ga': {
    id: 'tap1-bat-ga',
    label: 'Trang trại sinh động',
    bpm: 102,
    leadTimbre: 'ukulele',
    padTimbre: 'marimba',
    useWoodTick: true,
    melody: [
      N.D5, N.G5, N.G5, N.E5, N.D5, N.B4, N.D5, N._,
      N.C5, N.E5, N.D5, N.B4, N.A4, N.B4, N.G4, N._,
      N.B4, N.D5, N.E5, N.G5, N.E5, N.D5, N.B4, N._,
      N.C5, N.D5, N.E5, N.D5, N.B4, N.A4, N.G4, N._,
    ],
    harmony: [
      N.G4, N.D4, N.B4, N.D4, N.G4, N.B4, N.D4, N._,
      N.C4, N.G4, N.G4, N.D4, N.D4, N.Fs4, N.G4, N._,
      N.G4, N.D4, N.C4, N.G4, N.C4, N.G4, N.B4, N._,
      N.E4, N.G4, N.C4, N.G4, N.D4, N.Fs4, N.G4, N._,
    ],
    bass: [
      N.G3, N._, N.D3, N._, N.G3, N._, N.D3, N._,
      N.C3, N._, N.G3, N._, N.D3, N._, N.G3, N._,
      N.G3, N._, N.C3, N._, N.G3, N._, N.D3, N._,
      N.C3, N._, N.D3, N._, N.G3, N._, N._, N._,
    ],
  },

  // 7. Đường đến Đảo giấu vàng – Phiêu lưu khám phá nhẹ nhàng (D major, 95 BPM)
  'tap2-duong-den-dao-giau-vang': {
    id: 'tap2-duong-den-dao-giau-vang',
    label: 'Phiêu lưu khám phá',
    bpm: 95,
    leadTimbre: 'marimba',
    padTimbre: 'ukulele',
    useWoodTick: true,
    melody: [
      N.D5, N.Fs5, N.A5, N.Fs5, N.E5, N.D5, N.B4, N._,
      N.D5, N.E5, N.Fs5, N.E5, N.D5, N.B4, N.A4, N._,
      N.A4, N.D5, N.Fs5, N.A5, N.G5, N.Fs5, N.E5, N._,
      N.Fs5, N.E5, N.D5, N.E5, N.D5, N._, N.D5, N._,
    ],
    harmony: [
      N.D4, N.A4, N.Fs4, N.A4, N.G4, N.B4, N.D4, N._,
      N.D4, N.A4, N.A4, N.E4, N.D4, N.G4, N.A4, N._,
      N.D4, N.Fs4, N.A4, N.D4, N.G4, N.B4, N.E4, N._,
      N.A4, N.E4, N.Fs4, N.A4, N.D4, N.Fs4, N.A4, N._,
    ],
    bass: [
      N.D3, N._, N.A3, N._, N.G3, N._, N.D3, N._,
      N.D3, N._, N.A3, N._, N.G3, N._, N.A3, N._,
      N.D3, N._, N.Fs3, N._, N.G3, N._, N.A3, N._,
      N.D3, N._, N.A3, N._, N.D3, N._, N._, N._,
    ],
  },

  // 8. Cánh cụt câu cá – Trong trẻo, mùa đông vui tươi (C/G pha lê, 92 BPM)
  'tap2-canh-cut-cau-ca': {
    id: 'tap2-canh-cut-cau-ca',
    label: 'Băng tuyết trong trẻo',
    bpm: 92,
    leadTimbre: 'celesta',
    padTimbre: 'piano',
    useWoodTick: false,
    melody: [
      N.G5, N.E5, N.C5, N.G4, N.A4, N.C5, N.E5, N._,
      N.F5, N.E5, N.D5, N.C5, N.D5, N.E5, N.G5, N._,
      N.A5, N.G5, N.E5, N.C5, N.D5, N.E5, N.F5, N._,
      N.E5, N.D5, N.C5, N.G4, N.E5, N.D5, N.C5, N._,
    ],
    harmony: [
      N.C4, N.E4, N.G4, N._, N.F4, N.A4, N.C5, N._,
      N.D4, N.F4, N.G4, N._, N.C4, N.E4, N.G4, N._,
      N.F4, N.A4, N.C5, N._, N.G4, N.B4, N.D5, N._,
      N.C4, N.G4, N.E4, N._, N.G4, N.C4, N.E4, N._,
    ],
    bass: [
      N.C3, N._, N._, N._, N.F3, N._, N._, N._,
      N.G3, N._, N._, N._, N.C3, N._, N._, N._,
      N.F3, N._, N._, N._, N.G3, N._, N._, N._,
      N.C3, N._, N.G3, N._, N.C3, N._, N._, N._,
    ],
  },

  // 9. Cầu thang – Cầu trượt Tập 2 – Hào hứng, chinh phục (F major, 100 BPM)
  'tap2-cau-thang-cau-truot': {
    id: 'tap2-cau-thang-cau-truot',
    label: 'Hào hứng chinh phục',
    bpm: 100,
    leadTimbre: 'piano',
    padTimbre: 'marimba',
    useWoodTick: true,
    melody: [
      N.F4, N.A4, N.C5, N.F5, N.D5, N.C5, N.A4, N._,
      N.Bb4, N.D5, N.C5, N.A4, N.G4, N.A4, N.C5, N._,
      N.F5, N.E5, N.D5, N.C5, N.Bb4, N.A4, N.G4, N._,
      N.A4, N.C5, N.D5, N.C5, N.A4, N.G4, N.F4, N._,
    ],
    harmony: [
      N.F4, N.C4, N.A4, N.C4, N.Bb4, N.D4, N.F4, N._,
      N.G4, N.Bb4, N.F4, N.C4, N.C4, N.E4, N.G4, N._,
      N.F4, N.A4, N.Bb4, N.A4, N.G4, N.F4, N.E4, N._,
      N.F4, N.A4, N.Bb4, N.C4, N.F4, N.E4, N.F4, N._,
    ],
    bass: [
      N.F3, N._, N.C3, N._, N.Bb3, N._, N.F3, N._,
      N.G3, N._, N.C3, N._, N.C3, N._, N.F3, N._,
      N.F3, N._, N.Bb3, N._, N.G3, N._, N.C3, N._,
      N.F3, N._, N.C3, N._, N.F3, N._, N._, N._,
    ],
  },

  // 10. Lấy đồ chơi nào? – Dễ thương, vui nhộn phòng đồ chơi (C major, 98 BPM)
  'tap2-lay-do-choi-nao': {
    id: 'tap2-lay-do-choi-nao',
    label: 'Hộp đồ chơi đáng yêu',
    bpm: 98,
    leadTimbre: 'celesta',
    padTimbre: 'ukulele',
    useWoodTick: true,
    melody: [
      N.E5, N.D5, N.C5, N.E5, N.G5, N.E5, N.D5, N._,
      N.C5, N.D5, N.E5, N.G5, N.A5, N.G5, N.E5, N._,
      N.F5, N.E5, N.D5, N.C5, N.D5, N.E5, N.G5, N._,
      N.E5, N.D5, N.C5, N.D5, N.C5, N._, N.C5, N._,
    ],
    harmony: [
      N.C4, N.E4, N.G4, N.E4, N.G4, N.C4, N.G4, N._,
      N.E4, N.G4, N.C4, N.E4, N.F4, N.A4, N.G4, N._,
      N.F4, N.A4, N.G4, N.E4, N.G4, N.B4, N.G4, N._,
      N.C4, N.G4, N.E4, N.G4, N.C4, N.E4, N.C4, N._,
    ],
    bass: [
      N.C3, N._, N.G3, N._, N.C3, N._, N.G3, N._,
      N.C3, N._, N.E3, N._, N.F3, N._, N.C3, N._,
      N.F3, N._, N.G3, N._, N.G3, N._, N.C3, N._,
      N.C3, N._, N.G3, N._, N.C3, N._, N._, N._,
    ],
  },

  // 11. Hái nấm – Cổ tích, khu rừng thân thiện (G major, 90 BPM)
  'tap2-hai-nam': {
    id: 'tap2-hai-nam',
    label: 'Khu rừng cổ tích',
    bpm: 90,
    leadTimbre: 'marimba',
    padTimbre: 'celesta',
    useWoodTick: false,
    melody: [
      N.B4, N.D5, N.G5, N.Fs5, N.E5, N.D5, N.B4, N._,
      N.A4, N.B4, N.D5, N.E5, N.D5, N.B4, N.A4, N._,
      N.G4, N.B4, N.D5, N.G5, N.E5, N.D5, N.B4, N._,
      N.C5, N.D5, N.E5, N.D5, N.B4, N.A4, N.G4, N._,
    ],
    harmony: [
      N.G4, N.B4, N.D5, N._, N.C4, N.E4, N.G4, N._,
      N.D4, N.Fs4, N.A4, N._, N.G4, N.B4, N.D4, N._,
      N.G4, N.D4, N.B4, N._, N.C4, N.E4, N.G4, N._,
      N.A4, N.C5, N.D4, N._, N.G4, N.B4, N.G4, N._,
    ],
    bass: [
      N.G3, N._, N._, N._, N.C3, N._, N._, N._,
      N.D3, N._, N._, N._, N.G3, N._, N._, N._,
      N.G3, N._, N._, N._, N.C3, N._, N._, N._,
      N.D3, N._, N._, N._, N.G3, N._, N._, N._,
    ],
  },

  // 12. Đưa ong về tổ – Tươi sáng, thiên nhiên vườn hoa (F major, 96 BPM)
  'tap2-dua-ong-ve-to': {
    id: 'tap2-dua-ong-ve-to',
    label: 'Vườn hoa rực nắng',
    bpm: 96,
    leadTimbre: 'ukulele',
    padTimbre: 'celesta',
    useWoodTick: true,
    melody: [
      N.C5, N.A4, N.F4, N.A4, N.C5, N.D5, N.C5, N._,
      N.Bb4, N.A4, N.G4, N.A4, N.Bb4, N.C5, N.A4, N._,
      N.C5, N.D5, N.F5, N.D5, N.C5, N.A4, N.G4, N._,
      N.A4, N.Bb4, N.C5, N.A4, N.G4, N._, N.F4, N._,
    ],
    harmony: [
      N.F4, N.A4, N.C5, N.A4, N.F4, N.Bb4, N.A4, N._,
      N.G4, N.Bb4, N.E4, N.G4, N.G4, N.C4, N.F4, N._,
      N.F4, N.Bb4, N.D5, N.Bb4, N.F4, N.A4, N.C4, N._,
      N.F4, N.G4, N.A4, N.F4, N.C4, N.E4, N.F4, N._,
    ],
    bass: [
      N.F3, N._, N.C3, N._, N.F3, N._, N.C3, N._,
      N.G3, N._, N.C3, N._, N.G3, N._, N.F3, N._,
      N.F3, N._, N.Bb3, N._, N.F3, N._, N.C3, N._,
      N.F3, N._, N.C3, N._, N.F3, N._, N._, N._,
    ],
  },
};

export function getBgmThemeForGame(gameId: string): BgmTheme {
  return BGM_THEMES[gameId] ?? BGM_THEMES['tap1-nhat-trung'];
}

class BgmEngine {
  private activeGameId: string | null = null;
  private isPlayingState = false;
  private isVictoryPaused = false;
  private isGamePaused = false;
  private stepIndex = 0;
  private nextStepTime = 0;
  private schedulerId: number | null = null;
  private scheduledSources = new Set<AudioScheduledSourceNode>();

  public isRunning(): boolean {
    return this.isPlayingState;
  }

  public getActiveGameId(): string | null {
    return this.activeGameId;
  }

  /** Bắt đầu phát nhạc nền cho một trò chơi (nếu đang phát cùng trò đó và chưa dừng thì giữ nguyên mạch nhạc) */
  public start(gameId: string): void {
    if (typeof window === 'undefined') return;
    gameAudioMaster.setVictorySilence(false);
    this.isVictoryPaused = false;

    if (this.isPlayingState && this.activeGameId === gameId && this.schedulerId !== null) {
      return;
    }

    this.stopInternal(false);
    this.activeGameId = gameId;
    this.isPlayingState = true;
    this.isGamePaused = false;
    this.stepIndex = 0;

    const bus = gameAudioMaster.getMusicBus();
    if (!bus) return;
    this.nextStepTime = bus.ctx.currentTime + 0.08;

    this.schedulerId = window.setInterval(() => {
      this.pumpScheduler();
    }, 100);
    this.pumpScheduler();
  }

  /** Tạm dừng hoặc tiếp tục nhạc nền khi mở/đóng cửa sổ Tạm dừng trò chơi (giữ nguyên âm lượng & bước nhạc) */
  public setGamePaused(paused: boolean): void {
    if (typeof window === 'undefined' || this.isGamePaused === paused) return;
    this.isGamePaused = paused;

    if (paused) {
      if (this.schedulerId !== null) {
        window.clearInterval(this.schedulerId);
        this.schedulerId = null;
      }
      this.stopScheduledNodes();
      return;
    }

    if (!this.isPlayingState || this.isVictoryPaused || !this.activeGameId) {
      return;
    }
    const bus = gameAudioMaster.getMusicBus();
    if (!bus) return;
    this.nextStepTime = bus.ctx.currentTime + 0.06;
    if (this.schedulerId === null) {
      this.schedulerId = window.setInterval(() => {
        this.pumpScheduler();
      }, 100);
    }
    this.pumpScheduler();
  }

  /** Tạm dừng êm dịu khi có kết quả chiến thắng (không trùng lặp với Victory Fanfare) */
  public pauseForVictory(): void {
    this.isVictoryPaused = true;
    gameAudioMaster.setVictorySilence(true);
    if (this.schedulerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    this.isPlayingState = false;
    // Dừng các nốt nhạc nền còn xếp lịch sau một nhịp fade out ngắn
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        if (this.isVictoryPaused) {
          this.stopScheduledNodes();
        }
      }, 320);
    }
  }

  /** Dừng hoàn toàn nhạc nền khi rời màn chơi / đổi trò chơi / quay về trang chủ */
  public stop(): void {
    this.stopInternal(true);
  }

  private stopInternal(clearDucks: boolean): void {
    this.isPlayingState = false;
    this.isVictoryPaused = false;
    this.isGamePaused = false;
    this.activeGameId = null;
    if (this.schedulerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    this.stopScheduledNodes();
    if (clearDucks) {
      gameAudioMaster.resetDucks();
    }
  }

  private stopScheduledNodes(): void {
    for (const src of this.scheduledSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Bỏ qua nếu node đã kết thúc
      }
    }
    this.scheduledSources.clear();
  }

  private pumpScheduler(): void {
    if (!this.isPlayingState || this.isVictoryPaused || this.isGamePaused || !this.activeGameId) return;
    const bus = gameAudioMaster.getMusicBus();
    if (!bus) return;
    const { ctx, out } = bus;

    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
      return;
    }

    const theme = getBgmThemeForGame(this.activeGameId);
    const stepDurationSec = 60 / theme.bpm / 2; // 8th-note mượt mà
    const lookaheadSec = 0.28;

    // Tránh chạy bù quá nhiều bước nếu tab bị tạm treo
    if (this.nextStepTime < ctx.currentTime - 0.5) {
      this.nextStepTime = ctx.currentTime + 0.05;
    }

    while (this.nextStepTime < ctx.currentTime + lookaheadSec) {
      this.scheduleStep(ctx, out, theme, this.stepIndex, this.nextStepTime, stepDurationSec);
      this.nextStepTime += stepDurationSec;
      this.stepIndex = (this.stepIndex + 1) % theme.melody.length;
    }
  }

  private scheduleStep(
    ctx: AudioContext,
    out: GainNode,
    theme: BgmTheme,
    step: number,
    time: number,
    stepDur: number
  ): void {
    if (!gameAudioMaster.isMusicEnabled() || gameAudioMaster.getMusicVolume() <= 0.001) {
      return;
    }

    const leadFreq = theme.melody[step];
    const harmFreq = theme.harmony[step];
    const bassFreq = theme.bass[step];

    if (leadFreq > 0) {
      this.playTimbreNote(ctx, out, leadFreq, time, stepDur * 1.45, theme.leadTimbre, 0.14);
    }

    if (harmFreq > 0) {
      this.playTimbreNote(ctx, out, harmFreq, time, stepDur * 1.6, theme.padTimbre, 0.065);
    }

    if (bassFreq > 0) {
      this.playWarmBass(ctx, out, bassFreq, time, stepDur * 1.85, 0.085);
    }

    // Nhịp chuông gỗ siêu nhẹ trên phách 2 và 6 mỗi ô nhịp 8 bước (tạo độ tươi vui, không dùng trống mạnh)
    if (theme.useWoodTick && (step % 8 === 2 || step % 8 === 6)) {
      this.playSoftWoodTick(ctx, out, time, step % 8 === 2 ? 780 : 660, 0.035);
    }
  }

  private registerSource(node: AudioScheduledSourceNode): void {
    this.scheduledSources.add(node);
    node.onended = () => {
      this.scheduledSources.delete(node);
    };
  }

  private playTimbreNote(
    ctx: AudioContext,
    out: GainNode,
    freq: number,
    startTime: number,
    dur: number,
    timbre: BgmTimbre,
    peakGain: number
  ): void {
    try {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      filter.type = 'lowpass';

      if (timbre === 'piano') {
        osc.type = 'triangle';
        filter.frequency.setValueAtTime(Math.min(2600, freq * 3.2), startTime);
        filter.frequency.exponentialRampToValueAtTime(Math.max(450, freq * 1.4), startTime + dur);
        gain.gain.setValueAtTime(0.0005, startTime);
        gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0008, startTime + dur);
      } else if (timbre === 'ukulele') {
        osc.type = 'triangle';
        filter.frequency.setValueAtTime(Math.min(2200, freq * 2.8), startTime);
        filter.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 1.15), startTime + dur * 0.85);
        gain.gain.setValueAtTime(0.0005, startTime);
        gain.gain.linearRampToValueAtTime(peakGain * 1.05, startTime + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0008, startTime + dur * 0.9);
      } else if (timbre === 'marimba') {
        osc.type = 'sine';
        filter.frequency.setValueAtTime(2400, startTime);
        gain.gain.setValueAtTime(0.0005, startTime);
        gain.gain.linearRampToValueAtTime(peakGain * 1.08, startTime + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0008, startTime + Math.min(dur, 0.34));
      } else {
        // celesta / chuông nhỏ trong trẻo
        osc.type = 'sine';
        filter.frequency.setValueAtTime(3200, startTime);
        gain.gain.setValueAtTime(0.0005, startTime);
        gain.gain.linearRampToValueAtTime(peakGain * 0.85, startTime + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0008, startTime + dur * 1.15);
      }

      osc.frequency.setValueAtTime(freq, startTime);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);

      this.registerSource(osc);
      osc.start(startTime);
      osc.stop(startTime + dur + 0.04);
    } catch {
      // Bỏ qua lỗi Web Audio
    }
  }

  private playWarmBass(
    ctx: AudioContext,
    out: GainNode,
    freq: number,
    startTime: number,
    dur: number,
    peakGain: number
  ): void {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.0005, startTime);
      gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + dur);

      osc.connect(gain);
      gain.connect(out);
      this.registerSource(osc);
      osc.start(startTime);
      osc.stop(startTime + dur + 0.03);
    } catch {
      // Bỏ qua lỗi Web Audio
    }
  }

  private playSoftWoodTick(
    ctx: AudioContext,
    out: GainNode,
    startTime: number,
    pitch: number,
    peakGain: number
  ): void {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch, startTime);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.65, startTime + 0.038);

      gain.gain.setValueAtTime(0.0005, startTime);
      gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.042);

      osc.connect(gain);
      gain.connect(out);
      this.registerSource(osc);
      osc.start(startTime);
      osc.stop(startTime + 0.055);
    } catch {
      // Bỏ qua lỗi Web Audio
    }
  }
}

export const bgmEngine = new BgmEngine();

/**
 * Hook quản lý vòng đời nhạc nền thống nhất cho cả 12 trò chơi:
 * - CHỈ phát khi đang ở màn chơi (isPlayingActive = stage === 'playing' && chưa có người thắng).
 * - Khi có người thắng -> giảm êm & tạm dừng để fanfare chúc mừng vang lên trọn vẹn.
 * - Khi đổi lượt -> KHÔNG khởi động lại từ đầu (nhờ giữ nguyên gameId & isPlayingActive === true).
 * - Khi rời bàn chơi / thoát về trang chủ / chuyển trò khác -> dừng sạch ngay lập tức.
 */
export function useGameBgm(
  gameId: string,
  stage: 'guide' | 'choose_level' | 'choose_mode' | 'playing',
  isFinished: boolean
): void {
  useEffect(() => {
    if (stage !== 'playing') {
      bgmEngine.stop();
      return;
    }

    if (isFinished) {
      bgmEngine.pauseForVictory();
      return;
    }

    bgmEngine.start(gameId);
  }, [gameId, stage, isFinished]);

  useEffect(() => {
    return () => {
      bgmEngine.stop();
    };
  }, []);
}
