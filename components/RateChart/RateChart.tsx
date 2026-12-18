import { useId } from 'react';
import { formatDate, formatRate } from '@/lib/format';
import type { ChartModel, Pair } from '@/lib/types';
import ui from '@/styles/ui.module.css';
import styles from './RateChart.module.css';

interface RateChartProps {
  pair: Pair;
  chart: ChartModel | null;
  loading: boolean;
}

export function RateChart({ pair, chart, loading }: RateChartProps) {
  const gradientId = useId();
  const title = `${pair.from}/${pair.to}`;

  return (
    <figure className={`${ui.card} ${styles.card}`} aria-busy={loading}>
      <figcaption className={styles.caption}>
        <span className={styles.title}>{title}</span>
        {chart && (
          <span className={styles.meta}>
            {formatRate(chart.last)} · {formatDate(chart.lastDate)} ECB fixing
          </span>
        )}
      </figcaption>

      {chart ? (
        <div className={`${styles.plot} ${loading ? styles.loading : ''}`}>
          <ul className={styles.yAxis} aria-hidden="true">
            {chart.yTicks.map((tick) => (
              <li key={tick.label} style={{ top: `${(tick.position / chart.height) * 100}%` }}>
                {tick.label}
              </li>
            ))}
          </ul>
          <svg
            className={styles.svg}
            viewBox={`0 0 ${chart.width} ${chart.height}`}
            preserveAspectRatio="none"
            role="img"
            aria-label={`${title} rate history from ${formatRate(chart.open)} to ${formatRate(chart.last)}, low ${formatRate(chart.min)}, high ${formatRate(chart.max)}.`}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.55" />
                <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
              </linearGradient>
            </defs>
            {chart.yTicks.map((tick) => (
              <line
                key={tick.label}
                className={styles.grid}
                x1="0"
                x2={chart.width}
                y1={tick.position}
                y2={tick.position}
              />
            ))}
            <path d={chart.area} fill={`url(#${gradientId})`} />
            <path d={chart.line} className={styles.line} />
          </svg>
          <ul className={styles.xAxis} aria-hidden="true">
            {chart.xTicks.map((tick, index) => (
              <li
                key={`${tick.label}-${index}`}
                style={{ left: `${(tick.position / chart.width) * 100}%` }}
              >
                {tick.label}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className={ui.empty}>{loading ? 'Loading history…' : 'No history available.'}</p>
      )}
    </figure>
  );
}
