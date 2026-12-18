import { useState } from 'react';
import { ConfirmModal } from '@/components/ConfirmModal/ConfirmModal';
import { useFx } from '@/context/FxContext';
import { formatDateTime, formatMoney, formatRate } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import styles from './ConversionLog.module.css';

export function ConversionLog() {
  const { log, deleteLogEntry, clearLog } = useFx();
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (log.length === 0) {
    return (
      <p className={ui.empty}>
        Your log is empty. Use Log conversion on the converter to save one.
      </p>
    );
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.toolbar}>
        <p className={styles.summary}>
          {log.length} saved {log.length === 1 ? 'conversion' : 'conversions'}
        </p>
        <button
          type="button"
          className={ui.button}
          onClick={() => setConfirmOpen(true)}
          aria-haspopup="dialog"
        >
          Clear log
        </button>
      </div>

      <ol className={`${ui.card} ${styles.list}`}>
        {log.map((entry) => (
          <li key={entry.id} className={styles.entry}>
            <time className={styles.time} dateTime={entry.at}>
              {formatDateTime(entry.at)} UTC
            </time>
            <p className={styles.conversion}>
              {formatMoney(entry.amount)} {entry.from}
              <span className={styles.arrow} aria-label="to">
                {' → '}
              </span>
              <strong>
                {formatMoney(entry.result)} {entry.to}
              </strong>
            </p>
            <p className={styles.rate}>@ {formatRate(entry.rate)}</p>
            <button
              type="button"
              className={ui.iconButton}
              aria-label={`Delete conversion of ${entry.amount} ${entry.from} to ${entry.to}`}
              onClick={() => deleteLogEntry(entry.id)}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </button>
          </li>
        ))}
      </ol>

      <ConfirmModal
        open={confirmOpen}
        title="Clear conversion log"
        message={`This permanently removes all ${log.length} saved conversions.`}
        confirmLabel="Clear log"
        onConfirm={clearLog}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  );
}
