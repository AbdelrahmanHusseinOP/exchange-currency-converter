import { RangeTabs } from '@/components/RangeTabs/RangeTabs';
import { RateChart } from '@/components/RateChart/RateChart';
import { useFx } from '@/context/FxContext';
import { formatRate, formatSigned } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import styles from './HistoryPanel.module.css';

export function HistoryPanel() {
  const { pair, range, history, historyLoading, setRange } = useFx();
  const chart =
    history && history.from === pair.from && history.to === pair.to ? history.chart : null;
  const trend = chart ? (chart.change > 0 ? ui.up : chart.change < 0 ? ui.down : '') : '';

  const stats = chart
    ? [
        { label: 'Open', value: formatRate(chart.open) },
        { label: 'Last', value: formatRate(chart.last) },
        { label: 'Change', value: formatSigned(chart.change), className: trend },
        {
          label: '% Change',
          value: `${chart.change >= 0 ? '▲' : '▼'} ${formatSigned(chart.changePct, 2, '%')}`,
          className: trend,
        },
      ]
    : [];

  return (
    <div className={styles.panel}>
      <div className={styles.toolbar}>
        <dl className={styles.stats}>
          {stats.map((stat) => (
            <div key={stat.label} className={styles.stat}>
              <dt className={ui.label}>{stat.label}</dt>
              <dd className={`${styles.value} ${stat.className ?? ''}`}>{stat.value}</dd>
            </div>
          ))}
        </dl>
        <RangeTabs value={range} onChange={setRange} />
      </div>
      <RateChart pair={pair} chart={chart} loading={historyLoading} />
      {range === '1D' && (
        <p className={styles.note}>
          ECB publishes one reference rate per business day, so 1D compares the last two fixings.
        </p>
      )}
    </div>
  );
}
