export type CurrencyCode = string;

export type CurrencyMap = Record<CurrencyCode, string>;

export type Range = '1D' | '1W' | '1M' | '3M' | '1Y' | '5Y';

export interface Pair {
  from: CurrencyCode;
  to: CurrencyCode;
}

export interface Conversion extends Pair {
  amount: number;
  rate: number;
  result: number;
  date: string;
}

export interface SeriesPoint {
  date: string;
  rate: number;
}

export interface ChartTick {
  label: string;
  position: number;
}

export interface ChartModel {
  width: number;
  height: number;
  line: string;
  area: string;
  min: number;
  max: number;
  open: number;
  last: number;
  change: number;
  changePct: number;
  lastDate: string;
  yTicks: ChartTick[];
  xTicks: ChartTick[];
}

export interface History extends Pair {
  range: Range;
  chart: ChartModel | null;
}

export interface TickerItem extends Pair {
  rate: number;
  changePct: number;
}

export interface CompareRow {
  code: CurrencyCode;
  name: string;
  rate: number;
  result: number;
}

export interface CompareResult {
  from: CurrencyCode;
  amount: number;
  date: string;
  rows: CompareRow[];
}

export interface Favorite extends Pair {
  rate: number | null;
}

export interface LogEntry extends Pair {
  id: string;
  amount: number;
  rate: number;
  result: number;
  at: string;
}

export interface ApiError {
  error: string;
}
