import { useFx } from '@/context/FxContext';
import { formatRate, formatSigned } from '@/lib/format';
import type { TickerItem } from '@/lib/types';
import ui from '@/styles/ui.module.css';
import styles from './Ticker.module.css';

function Item({
  item,
  hidden,
  onSelect,
}: {
  item: TickerItem;
  hidden?: boolean;
  onSelect: () => void;
}) {
  const up = item.changePct >= 0;
  return (
    <li className={styles.item} aria-hidden={hidden || undefined}>
      <button
        type="button"
        className={styles.button}
        onClick={onSelect}
        tabIndex={hidden ? -1 : undefined}
        aria-label={`Load ${item.from}/${item.to}, rate ${formatRate(item.rate)}, ${up ? 'up' : 'down'} ${Math.abs(item.changePct).toFixed(2)}%`}
      >
        <span className={styles.pair}>
          {item.from}/{item.to}
        </span>
        <span className={styles.rate}>{formatRate(item.rate)}</span>
        <span className={up ? ui.up : ui.down}>
          {up ? '▲' : '▼'} {formatSigned(item.changePct, 2, '%')}
        </span>
      </button>
    </li>
  );
}

export function Ticker() {
  const { ticker, setPair } = useFx();

  return (
    <section className={styles.ticker} aria-label="Live markets" aria-busy={ticker.length === 0}>
      <p className={styles.badge}>
        <span className={styles.dot} aria-hidden="true" />
        Live markets
      </p>
      {ticker.length === 0 ? (
        <p className={styles.placeholder}>Loading markets…</p>
      ) : (
        <TickerTrack ticker={ticker} onSelect={setPair} />
      )}
    </section>
  );
}

function TickerTrack({
  ticker,
  onSelect: setPair,
}: {
  ticker: TickerItem[];
  onSelect: (pair: TickerItem) => void;
}) {
  return (
    <div className={styles.viewport}>
      <ul className={styles.track}>
        {ticker.map((item) => (
          <Item key={`${item.from}${item.to}`} item={item} onSelect={() => setPair(item)} />
        ))}
        {ticker.map((item) => (
          <Item
            key={`dup-${item.from}${item.to}`}
            item={item}
            hidden
            onSelect={() => setPair(item)}
          />
        ))}
      </ul>
    </div>
  );
}
