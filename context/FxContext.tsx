import { useRouter } from 'next/router';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from 'react';
import { api, ApiRequestError } from '@/lib/api-client';
import { MAX_COMPARE_TARGETS } from '@/lib/constants';
import { parseAmount } from '@/lib/format';
import type {
  CompareResult,
  Conversion,
  CurrencyMap,
  Favorite,
  History,
  LogEntry,
  Pair,
  Range,
  TickerItem,
} from '@/lib/types';

export interface FxInitialData {
  currencies: CurrencyMap;
  pair: Pair;
  amount: number;
  range: Range;
  conversion: Conversion | null;
  history: History | null;
  ticker: TickerItem[];
  favorites: Favorite[];
  log: LogEntry[];
  compareTargets: string[];
  compare: CompareResult | null;
  error: string | null;
}

interface FxState extends Omit<FxInitialData, 'amount'> {
  amountInput: string;
  converting: boolean;
  historyLoading: boolean;
  compareLoading: boolean;
  notice: string | null;
}

type Action =
  | { type: 'setPair'; pair: Pair }
  | { type: 'setAmount'; value: string }
  | { type: 'setRange'; range: Range }
  | { type: 'converting' }
  | { type: 'converted'; conversion: Conversion }
  | { type: 'historyLoading' }
  | { type: 'historyLoaded'; history: History }
  | { type: 'compareLoading' }
  | { type: 'compareLoaded'; compare: CompareResult }
  | { type: 'setCompareTargets'; targets: string[] }
  | { type: 'setTicker'; ticker: TickerItem[] }
  | { type: 'setFavorites'; favorites: Favorite[] }
  | { type: 'setLog'; log: LogEntry[] }
  | { type: 'error'; message: string }
  | { type: 'notice'; message: string | null };

function reducer(state: FxState, action: Action): FxState {
  switch (action.type) {
    case 'setPair':
      return { ...state, pair: action.pair, error: null };
    case 'setAmount':
      return { ...state, amountInput: action.value };
    case 'setRange':
      return { ...state, range: action.range };
    case 'converting':
      return { ...state, converting: true };
    case 'converted':
      return { ...state, converting: false, conversion: action.conversion, error: null };
    case 'historyLoading':
      return { ...state, historyLoading: true };
    case 'historyLoaded':
      return { ...state, historyLoading: false, history: action.history };
    case 'compareLoading':
      return { ...state, compareLoading: true };
    case 'compareLoaded':
      return { ...state, compareLoading: false, compare: action.compare };
    case 'setCompareTargets':
      return { ...state, compareTargets: action.targets };
    case 'setTicker':
      return { ...state, ticker: action.ticker };
    case 'setFavorites':
      return { ...state, favorites: action.favorites };
    case 'setLog':
      return { ...state, log: action.log };
    case 'error':
      return {
        ...state,
        converting: false,
        historyLoading: false,
        compareLoading: false,
        error: action.message,
      };
    case 'notice':
      return { ...state, notice: action.message };
  }
}

interface FxContextValue extends FxState {
  amount: number | null;
  isFavorite: boolean;
  setFrom: (code: string) => void;
  setTo: (code: string) => void;
  setPair: (pair: Pair) => void;
  swap: () => void;
  setAmount: (value: string) => void;
  setRange: (range: Range) => void;
  toggleFavorite: (pair?: Pair) => Promise<void>;
  logConversion: () => Promise<void>;
  deleteLogEntry: (id: string) => Promise<void>;
  clearLog: () => Promise<void>;
  addCompareTarget: (code: string) => void;
  removeCompareTarget: (code: string) => void;
  dismissNotice: () => void;
}

const FxContext = createContext<FxContextValue | null>(null);

const DEBOUNCE_MS = 250;

function messageOf(error: unknown): string {
  return error instanceof ApiRequestError ? error.message : 'Network error. Please try again.';
}

function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

export function FxProvider({ initial, children }: { initial: FxInitialData; children: ReactNode }) {
  const router = useRouter();
  const [state, dispatch] = useReducer(reducer, initial, ({ amount, ...rest }) => ({
    ...rest,
    amountInput: new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(amount),
    converting: false,
    historyLoading: rest.history === null,
    compareLoading: false,
    notice: null,
  }));

  const amount = parseAmount(state.amountInput);
  const { pair, range, compareTargets } = state;

  const convertKey = useRef(
    initial.conversion ? `${initial.pair.from}:${initial.pair.to}:${initial.amount}` : '',
  );
  useEffect(() => {
    if (amount === null) return;
    const key = `${pair.from}:${pair.to}:${amount}`;
    if (key === convertKey.current) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      dispatch({ type: 'converting' });
      try {
        const conversion = await api.convert(pair, amount, controller.signal);
        convertKey.current = key;
        dispatch({ type: 'converted', conversion });
      } catch (error) {
        if (!isAbort(error)) dispatch({ type: 'error', message: messageOf(error) });
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [pair, amount]);

  const historyKey = useRef(
    initial.history ? `${initial.pair.from}:${initial.pair.to}:${initial.range}` : '',
  );
  useEffect(() => {
    const key = `${pair.from}:${pair.to}:${range}`;
    if (key === historyKey.current) return;
    const controller = new AbortController();
    dispatch({ type: 'historyLoading' });
    api
      .history(pair, range, controller.signal)
      .then((history) => {
        historyKey.current = key;
        dispatch({ type: 'historyLoaded', history });
      })
      .catch((error) => {
        if (!isAbort(error)) dispatch({ type: 'error', message: messageOf(error) });
      });
    return () => controller.abort();
  }, [pair, range]);

  const compareKey = useRef(
    initial.compare
      ? `${initial.pair.from}:${initial.amount}:${initial.compareTargets.join(',')}`
      : '',
  );
  useEffect(() => {
    if (amount === null || compareTargets.length === 0) return;
    const key = `${pair.from}:${amount}:${compareTargets.join(',')}`;
    if (key === compareKey.current) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      dispatch({ type: 'compareLoading' });
      try {
        const compare = await api.compare(pair.from, amount, compareTargets, controller.signal);
        compareKey.current = key;
        dispatch({ type: 'compareLoaded', compare });
      } catch (error) {
        if (!isAbort(error)) dispatch({ type: 'error', message: messageOf(error) });
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [pair.from, amount, compareTargets]);

  const hasTicker = state.ticker.length > 0;
  useEffect(() => {
    if (hasTicker) return;
    const controller = new AbortController();
    api
      .ticker(controller.signal)
      .then(({ items }) => dispatch({ type: 'setTicker', ticker: items }))
      .catch(() => {
        // The ticker is decorative; the converter keeps working without it.
      });
    return () => controller.abort();
  }, [hasTicker]);

  useEffect(() => {
    if (amount === null) return;
    const timer = setTimeout(() => {
      const query = { from: pair.from, to: pair.to, amount: String(amount), range };
      const current = router.query;
      if (
        current.from === query.from &&
        current.to === query.to &&
        current.amount === query.amount &&
        current.range === query.range
      ) {
        return;
      }
      router.replace({ pathname: router.pathname, query }, undefined, {
        shallow: true,
        scroll: false,
      });
    }, 400);
    return () => clearTimeout(timer);
  }, [pair, amount, range, router]);

  const setPair = useCallback((next: Pair) => dispatch({ type: 'setPair', pair: next }), []);
  const setFrom = useCallback(
    (code: string) => dispatch({ type: 'setPair', pair: { from: code, to: pair.to } }),
    [pair.to],
  );
  const setTo = useCallback(
    (code: string) => dispatch({ type: 'setPair', pair: { from: pair.from, to: code } }),
    [pair.from],
  );
  const swap = useCallback(
    () => dispatch({ type: 'setPair', pair: { from: pair.to, to: pair.from } }),
    [pair],
  );
  const setAmount = useCallback((value: string) => dispatch({ type: 'setAmount', value }), []);
  const setRange = useCallback((next: Range) => dispatch({ type: 'setRange', range: next }), []);

  const isFavorite = state.favorites.some(
    (favorite) => favorite.from === pair.from && favorite.to === pair.to,
  );

  const toggleFavorite = useCallback(
    async (target?: Pair) => {
      const subject = target ?? pair;
      const pinned = state.favorites.some(
        (favorite) => favorite.from === subject.from && favorite.to === subject.to,
      );
      try {
        const { favorites } = pinned
          ? await api.removeFavorite(subject)
          : await api.addFavorite(subject);
        dispatch({ type: 'setFavorites', favorites });
        dispatch({
          type: 'notice',
          message: `${subject.from}/${subject.to} ${pinned ? 'removed from' : 'added to'} favorites.`,
        });
      } catch (error) {
        dispatch({ type: 'error', message: messageOf(error) });
      }
    },
    [pair, state.favorites],
  );

  const logConversion = useCallback(async () => {
    if (amount === null || amount <= 0) {
      dispatch({ type: 'error', message: 'Enter an amount greater than zero to log it.' });
      return;
    }
    try {
      const { log } = await api.addLog(pair, amount);
      dispatch({ type: 'setLog', log });
      dispatch({ type: 'notice', message: 'Conversion added to the log.' });
    } catch (error) {
      dispatch({ type: 'error', message: messageOf(error) });
    }
  }, [pair, amount]);

  const deleteLogEntry = useCallback(async (id: string) => {
    try {
      dispatch({ type: 'setLog', log: (await api.deleteLog(id)).log });
    } catch (error) {
      dispatch({ type: 'error', message: messageOf(error) });
    }
  }, []);

  const clearLog = useCallback(async () => {
    try {
      dispatch({ type: 'setLog', log: (await api.deleteLog()).log });
      dispatch({ type: 'notice', message: 'Conversion log cleared.' });
    } catch (error) {
      dispatch({ type: 'error', message: messageOf(error) });
    }
  }, []);

  const addCompareTarget = useCallback(
    (code: string) => {
      if (compareTargets.includes(code) || compareTargets.length >= MAX_COMPARE_TARGETS) return;
      dispatch({ type: 'setCompareTargets', targets: [...compareTargets, code] });
    },
    [compareTargets],
  );
  const removeCompareTarget = useCallback(
    (code: string) =>
      dispatch({
        type: 'setCompareTargets',
        targets: compareTargets.filter((target) => target !== code),
      }),
    [compareTargets],
  );
  const dismissNotice = useCallback(() => dispatch({ type: 'notice', message: null }), []);

  const value = useMemo<FxContextValue>(
    () => ({
      ...state,
      amount,
      isFavorite,
      setFrom,
      setTo,
      setPair,
      swap,
      setAmount,
      setRange,
      toggleFavorite,
      logConversion,
      deleteLogEntry,
      clearLog,
      addCompareTarget,
      removeCompareTarget,
      dismissNotice,
    }),
    [
      state,
      amount,
      isFavorite,
      setFrom,
      setTo,
      setPair,
      swap,
      setAmount,
      setRange,
      toggleFavorite,
      logConversion,
      deleteLogEntry,
      clearLog,
      addCompareTarget,
      removeCompareTarget,
      dismissNotice,
    ],
  );

  return <FxContext.Provider value={value}>{children}</FxContext.Provider>;
}

export function useFx(): FxContextValue {
  const context = useContext(FxContext);
  if (!context) throw new Error('useFx must be used inside <FxProvider>.');
  return context;
}
