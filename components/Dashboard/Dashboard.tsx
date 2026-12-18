import { CompareTable } from '@/components/CompareTable/CompareTable';
import { ConversionLog } from '@/components/ConversionLog/ConversionLog';
import { Converter } from '@/components/Converter/Converter';
import { Favorites } from '@/components/Favorites/Favorites';
import { Header } from '@/components/Header/Header';
import { HistoryPanel } from '@/components/HistoryPanel/HistoryPanel';
import { ErrorAlert, Toast } from '@/components/StatusBar/StatusBar';
import { Tabs } from '@/components/Tabs/Tabs';
import { Ticker } from '@/components/Ticker/Ticker';
import { useFx } from '@/context/FxContext';
import styles from './Dashboard.module.css';

export function Dashboard() {
  const { favorites, log } = useFx();
  return (
    <div className={styles.app}>
      <a className={styles.skip} href="#main">
        Skip to converter
      </a>
      <Header />
      <Ticker />
      <main id="main" className={styles.main} tabIndex={-1}>
        <div>
          <ErrorAlert />
          <Converter />
        </div>
        <section aria-label="Market details">
          <Tabs
            label="Market details"
            items={[
              { id: 'history', label: 'History', content: <HistoryPanel /> },
              { id: 'compare', label: 'Compare', content: <CompareTable /> },
              {
                id: 'favorites',
                label: 'Favorites',
                badge: favorites.length,
                content: <Favorites />,
              },
              { id: 'log', label: 'Log', badge: log.length, content: <ConversionLog /> },
            ]}
          />
        </section>
      </main>
      <footer className={styles.footer}>
        Rates: European Central Bank via Frankfurter. Reference rates, not for trading.
      </footer>
      <Toast />
    </div>
  );
}
