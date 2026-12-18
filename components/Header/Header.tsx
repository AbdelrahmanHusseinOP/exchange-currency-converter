import Link from 'next/link';
import { useFx } from '@/context/FxContext';
import styles from './Header.module.css';

export function Header() {
  const { currencies } = useFx();
  const count = Object.keys(currencies).length;
  return (
    <header className={styles.header}>
      <Link className={styles.logo} href="/" aria-label="FX Checker home">
        <span className={styles.mark} aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 14 14">
            <path d="M9 1.5 5 12.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </span>
        FX_CHECKER
      </Link>
      <p className={styles.meta}>
        {count > 0 && <span>{count} currencies</span>}
        <span>EOD</span>
        <span>ECB data</span>
      </p>
    </header>
  );
}
