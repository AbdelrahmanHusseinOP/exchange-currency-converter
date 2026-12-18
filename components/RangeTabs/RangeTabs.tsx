import { RANGES } from '@/lib/constants';
import type { Range } from '@/lib/types';
import styles from './RangeTabs.module.css';

const LABELS: Record<Range, string> = {
  '1D': '1 day',
  '1W': '1 week',
  '1M': '1 month',
  '3M': '3 months',
  '1Y': '1 year',
  '5Y': '5 years',
};

interface RangeTabsProps {
  value: Range;
  onChange: (range: Range) => void;
}

export function RangeTabs({ value, onChange }: RangeTabsProps) {
  return (
    <div className={styles.group} role="group" aria-label="Chart range">
      {RANGES.map((range) => (
        <button
          key={range}
          type="button"
          className={styles.option}
          aria-pressed={range === value}
          aria-label={LABELS[range]}
          onClick={() => onChange(range)}
        >
          {range}
        </button>
      ))}
    </div>
  );
}
