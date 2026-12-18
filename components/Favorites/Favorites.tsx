import { useFx } from '@/context/FxContext';
import { formatRate } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import styles from './Favorites.module.css';

export function Favorites() {
  const { favorites, pair, setPair, toggleFavorite } = useFx();

  if (favorites.length === 0) {
    return (
      <p className={ui.empty}>
        No favorites yet. Use the Favorite button on the converter to pin a pair.
      </p>
    );
  }

  return (
    <ul className={styles.grid}>
      {favorites.map((favorite) => {
        const active = favorite.from === pair.from && favorite.to === pair.to;
        const name = `${favorite.from}/${favorite.to}`;
        return (
          <li key={name} className={`${ui.card} ${styles.item} ${active ? styles.active : ''}`}>
            <div>
              <p className={styles.pair}>{name}</p>
              <p className={styles.rate}>
                {favorite.rate === null ? 'Rate unavailable' : formatRate(favorite.rate)}
              </p>
            </div>
            <div className={styles.actions}>
              <button
                type="button"
                className={ui.button}
                onClick={() => setPair({ from: favorite.from, to: favorite.to })}
                disabled={active}
                aria-label={active ? `${name} is loaded` : `Load ${name} into the converter`}
              >
                {active ? 'Loaded' : 'Load'}
              </button>
              <button
                type="button"
                className={ui.iconButton}
                aria-label={`Unpin ${name}`}
                onClick={() => toggleFavorite(favorite)}
              >
                <svg width="14" height="14" viewBox="0 0 12 12" aria-hidden="true">
                  <path
                    d="M6 .8l1.6 3.3 3.6.5-2.6 2.5.6 3.6L6 9l-3.2 1.7.6-3.6L.8 4.6l3.6-.5z"
                    fill="var(--color-accent)"
                  />
                </svg>
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
