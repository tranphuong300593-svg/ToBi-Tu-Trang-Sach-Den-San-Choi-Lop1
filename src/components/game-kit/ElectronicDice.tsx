import { useState } from 'react';
import { soundEngine } from '../../utils/soundEngine';

interface ElectronicDiceProps {
  value?: number;
  disabled?: boolean;
  label?: string;
  onRoll?: (rolledValue: number) => void;
}

const PIP_POSITIONS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 26],
    [72, 26],
    [28, 50],
    [72, 50],
    [28, 74],
    [72, 74],
  ],
};

/**
 * Thành phần dùng chung: Xúc xắc điện tử (1–6 chấm tròn rõ ràng cho học sinh lớp 1).
 */
export function ElectronicDice({
  value = 1,
  disabled = false,
  label = 'Tung xúc xắc',
  onRoll,
}: ElectronicDiceProps) {
  const [displayValue, setDisplayValue] = useState(value);
  const [isRolling, setIsRolling] = useState(false);

  const handleRoll = () => {
    if (disabled || isRolling) return;
    setIsRolling(true);
    soundEngine.playDice();

    let ticks = 0;
    const timer = window.setInterval(() => {
      ticks += 1;
      const randomFace = Math.floor(Math.random() * 6) + 1;
      setDisplayValue(randomFace);
      if (ticks >= 7) {
        window.clearInterval(timer);
        const finalValue = Math.floor(Math.random() * 6) + 1;
        setDisplayValue(finalValue);
        setIsRolling(false);
        onRoll?.(finalValue);
      }
    }, 65);
  };

  const pips = PIP_POSITIONS[displayValue] ?? PIP_POSITIONS[1];

  return (
    <div className="inline-flex flex-col items-center gap-2.5">
      <button
        type="button"
        onClick={handleRoll}
        disabled={disabled || isRolling}
        aria-label={`${label}, mặt hiện tại ${displayValue}`}
        className={`w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white border-2 border-sky-300 shadow-md flex items-center justify-center transition-transform duration-150 cursor-pointer hover:border-sky-500 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed ${
          isRolling ? 'scale-105 rotate-6' : ''
        }`}
      >
        <svg viewBox="0 0 100 100" className="w-16 h-16 sm:w-20 sm:h-20" aria-hidden="true">
          <rect x="6" y="6" width="88" height="88" rx="18" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="4" />
          {pips.map(([cx, cy], idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r="9"
              fill={displayValue === 1 || displayValue === 6 ? '#0284C7' : '#0F172A'}
            />
          ))}
        </svg>
      </button>
      <button
        type="button"
        onClick={handleRoll}
        disabled={disabled || isRolling}
        className="min-h-[44px] px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-60"
      >
        {isRolling ? 'Đang tung...' : label}
      </button>
    </div>
  );
}
