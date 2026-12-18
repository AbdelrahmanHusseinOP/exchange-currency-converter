import styles from './SwapButton.module.css';

interface SwapButtonProps {
  from: string;
  to: string;
  onSwap: () => void;
}

export function SwapButton({ from, to, onSwap }: SwapButtonProps) {
  return (
    <button
      type="button"
      className={styles.swap}
      onClick={onSwap}
      aria-label={`Swap currencies: convert ${to} to ${from}`}
      title="Swap currencies"
    >
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <path
          d="M3 6h11m0 0-3-3m3 3-3 3M15 12H4m0 0 3-3m-3 3 3 3"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
