type EmblemProps = {
  /** Размер эмблемы в пикселях (квадрат). */
  size?: number;
  className?: string;
};

/**
 * Фирменная эмблема Specki & Astra:
 * золотые пятна гепарда внизу слева плавно переходят
 * в голубые звёзды созвездия вверху справа.
 */
export function Emblem({ size = 32, className }: EmblemProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      role="img"
      aria-label="Specki и Astra"
    >
      <circle cx="32" cy="32" r="30" stroke="#D4A72C" strokeOpacity="0.35" strokeWidth="1.5" />
      <path
        d="M14 47C25 41 34 31 50 15"
        stroke="#74C9FF"
        strokeOpacity="0.55"
        strokeWidth="1.3"
        strokeDasharray="2 3"
        strokeLinecap="round"
      />
      <circle cx="14" cy="47" r="4.2" fill="#D4A72C" />
      <circle cx="21.5" cy="42" r="2.7" fill="#E6C15A" />
      <circle cx="27.5" cy="36.5" r="3.6" fill="#D4A72C" />
      <circle cx="35.5" cy="30" r="2.4" fill="#74C9FF" />
      <circle cx="43" cy="23" r="3.1" fill="#74C9FF" />
      <circle cx="50" cy="15" r="2.2" fill="#93D5FF" />
      <path d="M43 19.5v7M39.5 23h7" stroke="#74C9FF" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}