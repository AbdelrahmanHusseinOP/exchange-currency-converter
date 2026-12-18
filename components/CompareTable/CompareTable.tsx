import { useState } from 'react';
import { CurrencyPickerModal } from '@/components/CurrencyPickerModal/CurrencyPickerModal';
import { useFx } from '@/context/FxContext';
import { MAX_COMPARE_TARGETS } from '@/lib/constants';
import { flagEmoji, formatMoney, formatRate } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import styles from './CompareTable.module.css';

export function CompareTable() {
  const {
    currencies,
    pair,
    amount,
    compare,
    compareLoading,
    compareTargets,
    addCompareTarget,
    removeCompareTarget,
    setPair,
  } = useFx();
  const [pickerOpen, setPickerOpen] = useState(false);
  const rows = compare && compare.from === pair.from ? compare.rows : [];
  const visible = rows.filter((row) => compareTargets.includes(row.code) && row.code !== pair.from);

  return (
    <div className={styles.wrapper}>
      <div className={styles.toolbar}>
        <p className={styles.summary}>
          {amount !== null ? formatMoney(amount) : '—'} {pair.from} in {visible.length} currencies
        </p>
        <button
          type="button"
          className={ui.buttonAccent}
          onClick={() => setPickerOpen(true)}
          disabled={compareTargets.length >= MAX_COMPARE_TARGETS}
          aria-haspopup="dialog"
        >
          + Add currency
        </button>
      </div>

      {visible.length === 0 ? (
        <p className={ui.empty}>
          {compareLoading ? 'Loading…' : 'Add currencies to compare them side by side.'}
        </p>
      ) : (
        <div className={`${ui.card} ${styles.tableWrap}`} aria-busy={compareLoading}>
          <table className={`${styles.table} ${compareLoading ? styles.loading : ''}`}>
            <caption className="visually-hidden">
              {pair.from} amount converted into several currencies
            </caption>
            <thead>
              <tr>
                <th scope="col">Currency</th>
                <th scope="col" className={styles.num}>
                  Amount
                </th>
                <th scope="col" className={`${styles.num} ${styles.rateCol}`}>
                  Rate
                </th>
                <th scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => (
                <tr key={row.code}>
                  <th scope="row">
                    <span className={styles.currency}>
                      <span aria-hidden="true">{flagEmoji(row.code)}</span>
                      <span>
                        <span className={styles.code}>{row.code}</span>
                        <span className={styles.name}>{row.name}</span>
                      </span>
                    </span>
                  </th>
                  <td className={`${styles.num} ${styles.amount}`}>{formatMoney(row.result)}</td>
                  <td className={`${styles.num} ${styles.rateCol}`}>{formatRate(row.rate)}</td>
                  <td className={styles.actions}>
                    <button
                      type="button"
                      className={ui.button}
                      onClick={() => setPair({ from: pair.from, to: row.code })}
                    >
                      Load
                    </button>
                    <button
                      type="button"
                      className={ui.iconButton}
                      aria-label={`Remove ${row.code} from comparison`}
                      onClick={() => removeCompareTarget(row.code)}
                    >
                      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                        <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.5" />
                      </svg>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <CurrencyPickerModal
        open={pickerOpen}
        title="Add currency to compare"
        currencies={currencies}
        exclude={[pair.from, ...compareTargets]}
        onSelect={addCompareTarget}
        onClose={() => setPickerOpen(false)}
      />
    </div>
  );
}
