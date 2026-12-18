import { useEffect } from 'react';
import { useFx } from '@/context/FxContext';
import styles from './StatusBar.module.css';

const NOTICE_MS = 3000;

export function ErrorAlert() {
  const { error } = useFx();
  return (
    <div role="alert" className={styles.alertRegion}>
      {error && <p className={styles.error}>{error}</p>}
    </div>
  );
}

export function Toast() {
  const { notice, dismissNotice } = useFx();

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(dismissNotice, NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice, dismissNotice]);

  return (
    <div role="status" aria-live="polite" className={styles.toastRegion}>
      {notice && <p className={styles.toast}>{notice}</p>}
    </div>
  );
}
