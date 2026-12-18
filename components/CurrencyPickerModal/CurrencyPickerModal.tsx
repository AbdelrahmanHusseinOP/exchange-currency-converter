import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Modal } from '@/components/Modal/Modal';
import { flagEmoji } from '@/lib/format';
import type { CurrencyMap } from '@/lib/types';
import styles from './CurrencyPickerModal.module.css';

interface CurrencyPickerModalProps {
  open: boolean;
  title: string;
  currencies: CurrencyMap;
  selected?: string;
  exclude?: string[];
  onSelect: (code: string) => void;
  onClose: () => void;
}

export function CurrencyPickerModal({
  open,
  title,
  currencies,
  selected,
  exclude = [],
  onSelect,
  onClose,
}: CurrencyPickerModalProps) {
  const searchRef = useRef<HTMLInputElement>(null);
  return (
    <Modal open={open} title={title} onClose={onClose} initialFocusRef={searchRef}>
      <PickerBody
        searchRef={searchRef}
        currencies={currencies}
        selected={selected}
        exclude={exclude}
        onSelect={(code) => {
          onSelect(code);
          onClose();
        }}
      />
    </Modal>
  );
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

interface PickerBodyProps {
  searchRef: React.RefObject<HTMLInputElement | null>;
  currencies: CurrencyMap;
  selected?: string;
  exclude: string[];
  onSelect: (code: string) => void;
}

function PickerBody({ searchRef, currencies, selected, exclude, onSelect }: PickerBodyProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const listId = useId();

  const options = useMemo(() => {
    const needle = normalize(query.trim());
    return Object.entries(currencies)
      .filter(([code]) => !exclude.includes(code))
      .filter(
        ([code, name]) =>
          !needle || normalize(code).includes(needle) || normalize(name).includes(needle),
      )
      .sort(([a], [b]) => a.localeCompare(b));
  }, [currencies, exclude, query]);

  const active = options[Math.min(activeIndex, options.length - 1)];
  const optionId = (code: string) => `${listId}-${code}`;

  useEffect(() => {
    if (!active) return;
    document.getElementById(optionId(active[0]))?.scrollIntoView({ block: 'nearest' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const last = options.length - 1;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, last));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Home' && event.ctrlKey) {
      setActiveIndex(0);
    } else if (event.key === 'End' && event.ctrlKey) {
      setActiveIndex(last);
    } else if (event.key === 'Enter' && active) {
      event.preventDefault();
      onSelect(active[0]);
    }
  }

  return (
    <div className={styles.body}>
      <label className={styles.searchLabel}>
        <span className="visually-hidden">Search currencies</span>
        <svg
          className={styles.searchIcon}
          width="16"
          height="16"
          viewBox="0 0 16 16"
          aria-hidden="true"
        >
          <circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M11 11l3.5 3.5" stroke="currentColor" strokeWidth="1.5" />
        </svg>
        <input
          ref={searchRef}
          className={styles.search}
          type="search"
          placeholder="Search by code or name"
          autoComplete="off"
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={active ? optionId(active[0]) : undefined}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={onKeyDown}
        />
      </label>

      {options.length === 0 ? (
        <p className={styles.empty} role="status">
          No currencies match “{query}”.
        </p>
      ) : (
        <ul id={listId} className={styles.list} role="listbox" aria-label="Currencies">
          {options.map(([code, name], index) => (
            <li
              key={code}
              id={optionId(code)}
              role="option"
              aria-selected={code === selected}
              className={`${styles.option} ${active?.[0] === code ? styles.active : ''}`}
              onMouseMove={() => setActiveIndex(index)}
              onClick={() => onSelect(code)}
            >
              <span className={styles.flag} aria-hidden="true">
                {flagEmoji(code)}
              </span>
              <span className={styles.code}>{code}</span>
              <span className={styles.name}>{name}</span>
              {code === selected && (
                <svg
                  className={styles.check}
                  width="14"
                  height="14"
                  viewBox="0 0 14 14"
                  aria-hidden="true"
                >
                  <path d="M2 7.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" />
                </svg>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
