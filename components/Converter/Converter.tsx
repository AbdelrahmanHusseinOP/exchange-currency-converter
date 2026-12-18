import { useId, useState, type FormEvent } from 'react';
import { CurrencyPickerModal } from '@/components/CurrencyPickerModal/CurrencyPickerModal';
import { SwapButton } from '@/components/SwapButton/SwapButton';
import { useFx } from '@/context/FxContext';
import { flagEmoji, formatDate, formatMoney, formatRate } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import styles from './Converter.module.css';

type PickerTarget = 'from' | 'to' | null;

function CurrencyButton({
  code,
  label,
  onClick,
}: {
  code: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={styles.currency}
      onClick={onClick}
      aria-haspopup="dialog"
      aria-label={`${label} currency: ${code}. Change`}
    >
      <span className={styles.flag} aria-hidden="true">
        {flagEmoji(code)}
      </span>
      {code}
      <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
        <path d="M1 3l4 4 4-4" fill="currentColor" />
      </svg>
    </button>
  );
}

export function Converter() {
  const {
    currencies,
    pair,
    amountInput,
    amount,
    conversion,
    converting,
    isFavorite,
    setAmount,
    setFrom,
    setTo,
    swap,
    toggleFavorite,
    logConversion,
  } = useFx();
  const [picker, setPicker] = useState<PickerTarget>(null);
  const [logging, setLogging] = useState(false);
  const amountId = useId();
  const resultId = useId();

  const current =
    conversion && conversion.from === pair.from && conversion.to === pair.to ? conversion : null;
  const stale = converting || !current || current.amount !== amount;
  const result = amount !== null && current ? amount * current.rate : null;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLogging(true);
    await logConversion();
    setLogging(false);
  }

  return (
    <section aria-labelledby="converter-heading">
      <h1 id="converter-heading" className={styles.heading}>
        Check the rate
      </h1>
      <form className={`${ui.card} ${styles.card}`} onSubmit={onSubmit}>
        <div className={styles.panels}>
          <div className={styles.panel}>
            <label htmlFor={amountId} className={ui.label}>
              Send
            </label>
            <div className={styles.row}>
              <input
                id={amountId}
                className={styles.amount}
                inputMode="decimal"
                autoComplete="off"
                value={amountInput}
                aria-invalid={amount === null}
                aria-describedby={amount === null ? `${amountId}-error` : undefined}
                onChange={(event) => setAmount(event.target.value)}
                onBlur={() => {
                  if (amount !== null) {
                    setAmount(
                      new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(amount),
                    );
                  }
                }}
              />
              <CurrencyButton code={pair.from} label="Send" onClick={() => setPicker('from')} />
            </div>
            {amount === null && (
              <p id={`${amountId}-error`} className={styles.error} role="alert">
                Enter a valid number.
              </p>
            )}
          </div>

          <SwapButton from={pair.from} to={pair.to} onSwap={swap} />

          <div className={styles.panel}>
            <span className={ui.label} id={`${resultId}-label`}>
              Receive
            </span>
            <div className={styles.row}>
              <output
                id={resultId}
                className={`${styles.result} ${stale ? styles.stale : ''}`}
                aria-labelledby={`${resultId}-label`}
                aria-live="polite"
              >
                {result === null ? '—' : formatMoney(result)}
              </output>
              <CurrencyButton code={pair.to} label="Receive" onClick={() => setPicker('to')} />
            </div>
          </div>
        </div>

        <div className={styles.footer}>
          <p className={styles.rate}>
            {current ? (
              <>
                1 {pair.from} = {formatRate(current.rate)} {pair.to}
                <span className={styles.date}> · ECB {formatDate(current.date)}</span>
              </>
            ) : (
              'Rate unavailable'
            )}
          </p>
          <div className={styles.actions}>
            <button
              type="button"
              className={isFavorite ? ui.buttonFilled : ui.buttonAccent}
              aria-pressed={isFavorite}
              onClick={() => toggleFavorite()}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                <path
                  d="M6 .8l1.6 3.3 3.6.5-2.6 2.5.6 3.6L6 9l-3.2 1.7.6-3.6L.8 4.6l3.6-.5z"
                  fill={isFavorite ? 'currentColor' : 'none'}
                  stroke="currentColor"
                />
              </svg>
              {isFavorite ? 'Favorited' : 'Favorite'}
            </button>
            <button
              type="submit"
              className={ui.buttonAccent}
              disabled={logging || amount === null || amount <= 0}
            >
              Log conversion
            </button>
          </div>
        </div>
      </form>

      <CurrencyPickerModal
        open={picker !== null}
        title={picker === 'to' ? 'Receive currency' : 'Send currency'}
        currencies={currencies}
        selected={picker === 'to' ? pair.to : pair.from}
        onSelect={picker === 'to' ? setTo : setFrom}
        onClose={() => setPicker(null)}
      />
    </section>
  );
}
